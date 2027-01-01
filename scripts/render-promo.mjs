#!/usr/bin/env node
/**
 * Dogfooding promo & screenshot generator for Video Workbench.
 * Uses ONLY Node built-ins (Node >= 22.18 with global WebSocket + fetch) + local Chrome + ffmpeg.
 *
 * Usage:
 *   node scripts/render-promo.mjs                    # Full: UI screenshots + promo MP4 + GIF
 *   node scripts/render-promo.mjs --only-screenshots # Only capture Web UI screenshots
 */
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DOCS_ASSETS = path.join(ROOT, "docs", "assets");
const TMP_DIR = path.join(ROOT, ".cache", "promo");
const BASE_URL = process.env.WORKBENCH_URL || "http://127.0.0.1:4310";
const onlyScreenshots = process.argv.includes("--only-screenshots");
const reuseClips = process.argv.includes("--reuse-clips");

mkdirSync(DOCS_ASSETS, { recursive: true });
mkdirSync(TMP_DIR, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findChrome() {
  if (process.env.REMOTION_BROWSER_EXECUTABLE && existsSync(process.env.REMOTION_BROWSER_EXECUTABLE)) return process.env.REMOTION_BROWSER_EXECUTABLE;
  const candidates = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];
  for (const c of candidates) if (existsSync(c)) return c;
  throw new Error("Chrome/Chromium not found. Set REMOTION_BROWSER_EXECUTABLE.");
}

function runCli(args) {
  console.log("[promo] $ node scripts/workbench-cli.ts " + args.join(" "));
  const out = execFileSync(process.execPath, [path.join(ROOT, "scripts", "workbench-cli.ts"), ...args], {
    cwd: ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
    maxBuffer: 20 * 1024 * 1024,
  });
  return JSON.parse(out);
}

function runFfmpeg(args) {
  execFileSync("ffmpeg", args, { cwd: ROOT, stdio: ["ignore", "ignore", "pipe"] });
}

class PageCdp {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve, { once: true });
      this.ws.addEventListener("error", reject, { once: true });
    });
    this.ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(typeof ev.data === "string" ? ev.data : String(ev.data));
      if (msg.id && this.pending.has(msg.id)) {
        const p = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) p.reject(new Error(msg.error.message));
        else p.resolve(msg.result);
      }
    });
  }
  async send(method, params = {}) {
    await this.ready;
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() { this.ws.close(); }
}

async function captureUiScreenshots() {
  console.log("[promo] Capturing real Web UI screenshots via Chrome CDP...");
  // Kill any orphaned Chrome from a previous interrupted promo run
  try { execFileSync("pkill", ["-9", "-f", path.join(TMP_DIR, "chrome")], { stdio: "ignore" }); } catch {}
  await sleep(400);
  const profile = path.join(TMP_DIR, "chrome-" + Date.now());
  mkdirSync(profile, { recursive: true });
  const chrome = spawn(findChrome(), [
    "--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
    "--no-first-run", "--no-default-browser-check",
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding",
    "--remote-debugging-port=0",
    "--user-data-dir=" + profile,
    "--window-size=1600,1000",
    "about:blank",
  ], { stdio: "ignore" });

  let wsUrl = null;
  let dbgPort = 0;
  for (let i = 0; i < 60; i += 1) {
    const portFile = path.join(profile, "DevToolsActivePort");
    if (existsSync(portFile)) {
      const lines = readFileSync(portFile, "utf8").trim().split("\n");
      const port = Number(lines[0]);
      if (port > 0) {
        try {
          const created = await (await fetch("http://127.0.0.1:" + port + "/json/new?about:blank", { method: "PUT" })).json();
          if (created && created.webSocketDebuggerUrl) { wsUrl = created.webSocketDebuggerUrl; dbgPort = port; break; }
        } catch {}
      }
    }
    await sleep(300);
  }
  if (!wsUrl) { chrome.kill("SIGKILL"); throw new Error("Could not attach to Chrome CDP"); }
  const cdp = new PageCdp(wsUrl);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1600, height: 1000, deviceScaleFactor: 2, mobile: false });

  const navClick = async (label) => {
    await cdp.send("Runtime.evaluate", {
      expression: "(() => { const btns = Array.from(document.querySelectorAll(\"nav button\")); const b = btns.find(x => x.textContent.includes(" + JSON.stringify(label) + ")); if (b) b.click(); return Boolean(b); })()",
    });
  };

  const snap = async (filename) => {
    const res = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 90 });
    const buf = Buffer.from(res.data, "base64");
    if (buf.length < 120000) throw new Error("Screenshot too small (likely blank): " + filename + " (" + buf.length + " bytes)");
    writeFileSync(path.join(DOCS_ASSETS, filename), buf);
    console.log("[promo] Saved docs/assets/" + filename + " (" + Math.round(buf.length / 1024) + " KB)");
  };

  const waitForStudio = async () => {
    for (let i = 0; i < 40; i += 1) {
      const r = await cdp.send("Runtime.evaluate", { expression: "document.readyState === \"complete\" && document.querySelectorAll(\"nav button\").length >= 4 && document.querySelectorAll(\"img\").length > 5", returnByValue: true });
      if (r.result && r.result.value === true) return;
      await sleep(300);
    }
    throw new Error("Studio DOM did not become ready");
  };
  try {
    await cdp.send("Page.navigate", { url: BASE_URL });
    await waitForStudio();
    await sleep(1800);
    await snap("ui-studio.jpg");

    await navClick("素材抽屉");
    await sleep(3200);
    await snap("ui-assets.jpg");

    await navClick("品牌色卡");
    await sleep(900);
    await snap("ui-brandkits.jpg");

    await navClick("审片与成片");
    await sleep(2200);
    await snap("ui-review.jpg");
  } finally {
    cdp.close();
    chrome.kill("SIGKILL");
  }
}

function synthSoundtrack(durationSec, outWav) {
  const py = [
    "import wave, math, struct, sys",
    "sr=44100; dur=float(sys.argv[1]); out=sys.argv[2]",
    "n=int(sr*dur); buf=[0.0]*n",
    "chords=[(261.63,[1,5/4,3/2,15/8]),(220.00,[1,6/5,3/2,9/5]),(174.61,[1,5/4,3/2,15/8]),(196.00,[1,5/4,3/2,9/8])]",
    "bar=2.5",
    "def add_note(start, freq, length, amp):",
    "    s0=int(start*sr); ln=int(length*sr)",
    "    for i in range(ln):",
    "        if s0+i>=n: break",
    "        t=i/sr",
    "        env=(1-math.exp(-t*60))*math.exp(-t*2.0)",
    "        v=(math.sin(2*math.pi*freq*t)+0.22*math.sin(2*math.pi*freq*2*t)+0.07*math.sin(2*math.pi*freq*3*t))*env*amp",
    "        buf[s0+i]+=v",
    "for b in range(int(dur/bar)+1):",
    "    st=b*bar",
    "    root, ratios = chords[b % len(chords)]",
    "    add_note(st, root/2, bar*1.15, 0.16)",
    "    for r in ratios: add_note(st, root*r, bar*1.2, 0.045)",
    "    arp=[ratios[0], ratios[1], ratios[2], ratios[3], ratios[2], ratios[1]]",
    "    for k, r in enumerate(arp): add_note(st+k*0.4167, root*r*2, 0.7, 0.038)",
    "peak=max(abs(x) for x in buf) or 1.0",
    "scale=0.55/peak",
    "frames=bytearray()",
    "for v in buf:",
    "    s=int(max(-1,min(1,v*scale))*32767)",
    "    frames+=struct.pack(\"<hh\", s, s)",
    "w=wave.open(out, \"wb\"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes(bytes(frames)); w.close()"
  ].join("\n");
  const pyFile = path.join(TMP_DIR, "synth.py");
  writeFileSync(pyFile, py);
  execFileSync("python3", [pyFile, String(durationSec), outWav], { stdio: "inherit" });
}

async function renderPromoClips() {
  console.log("[promo] Dogfooding: rendering 3 template clips through workbench CLI...");
  runCli(["render-still", "--composition", "BrandLaunchHypercut-16x9", "--frames", "20,95,165,220", "--scale", "0.75", "--out", "promo-review"]);
  runCli(["render-video", "--composition", "BrandLaunchHypercut-16x9", "--out", "promo-seg-a.mp4"]);
  runCli(["render-video", "--composition", "CliTyperDemo-16x9", "--out", "promo-seg-b.mp4"]);
  runCli(["render-video", "--composition", "FisheyeFocusCallout-16x9", "--out", "promo-seg-c.mp4"]);
}
async function assemblePromoVideo() {
  const dirV = path.join(ROOT, "storage", "renders", "videos");
  const segA = path.join(dirV, "promo-seg-a.mp4");
  const segB = path.join(dirV, "promo-seg-b.mp4");
  const segC = path.join(dirV, "promo-seg-c.mp4");

  // Smooth camera push-in over real Web UI screenshot
  const segUi = path.join(TMP_DIR, "seg-ui.mp4");
  runFfmpeg(["-y", "-loop", "1", "-i", path.join(DOCS_ASSETS, "ui-studio.jpg"), "-vf",
    "scale=1728:1080,pad=1920:1080:96:0:color=0xF4EFE6,zoompan=z='min(zoom+0.0009,1.10)':d=108:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1920x1080:fps=30,setsar=1,format=yuv420p",
    "-t", "3.6", "-c:v", "libx264", "-preset", "fast", "-crf", "20", segUi]);

  // Crossfade 4 segments (durations 8.0, 3.6, 7.0, 6.0; fade 0.6s -> total 22.8s)
  const fade = 0.6;
  const dA = 8.0, dU = 3.6, dB = 7.0, dC = 6.0;
  const o1 = (dA - fade).toFixed(3);
  const t1 = dA + dU - fade;
  const o2 = (t1 - fade).toFixed(3);
  const t2 = t1 + dB - fade;
  const o3 = (t2 - fade).toFixed(3);
  const totalDur = t2 + dC - fade;
  const filter = [
    "[0:v]settb=AVTB,format=yuv420p[v0]",
    "[1:v]settb=AVTB,format=yuv420p[v1]",
    "[2:v]settb=AVTB,format=yuv420p[v2]",
    "[3:v]settb=AVTB,format=yuv420p[v3]",
    "[v0][v1]xfade=transition=fade:duration=" + fade + ":offset=" + o1 + "[x1]",
    "[x1][v2]xfade=transition=fade:duration=" + fade + ":offset=" + o2 + "[x2]",
    "[x2][v3]xfade=transition=fade:duration=" + fade + ":offset=" + o3 + "[vout]",
  ].join(";");

  const silentJoin = path.join(TMP_DIR, "join.mp4");
  runFfmpeg(["-y", "-i", segA, "-i", segUi, "-i", segB, "-i", segC, "-filter_complex", filter, "-map", "[vout]", "-c:v", "libx264", "-preset", "medium", "-crf", "22", "-r", "30", "-pix_fmt", "yuv420p", silentJoin]);

  const wav = path.join(TMP_DIR, "soundtrack.wav");
  synthSoundtrack(totalDur, wav);

  const outMp4 = path.join(DOCS_ASSETS, "promo.mp4");
  runFfmpeg(["-y", "-i", silentJoin, "-i", wav, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-t", String(totalDur), "-movflags", "+faststart", outMp4]);

  const outGif = path.join(DOCS_ASSETS, "promo-preview.gif");
  // Inline GIF uses the 8s hero template clip for fast loading; full 23s promo is in promo.mp4
  runFfmpeg(["-y", "-i", segA, "-vf", "fps=12,scale=880:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=160:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3", "-loop", "0", outGif]);

  // Gallery posters from rendered stills (pure code renders)
  const stillsDir = path.join(ROOT, "storage", "renders", "stills");
  const stillFiles = (await import("node:fs")).readdirSync(stillsDir);
  const pickLatest = (prefix) => stillFiles.filter((f) => f.startsWith(prefix)).sort().pop();
  const posterPairs = [
    [pickLatest("promo-review-f20"), "template-brand-launch.jpg"],
  ];
  for (const [src, dst] of posterPairs) {
    if (src) runFfmpeg(["-y", "-i", path.join(stillsDir, src), "-vf", "scale=1280:-1", "-q:v", "4", path.join(DOCS_ASSETS, dst)]);
  }
  runCli(["render-still", "--composition", "CliTyperDemo-16x9", "--frame", "168", "--out", "gallery-cli"]);
  runCli(["render-still", "--composition", "FisheyeFocusCallout-16x9", "--frame", "125", "--out", "gallery-fisheye"]);
  const s2 = (await import("node:fs")).readdirSync(stillsDir);
  const cliPng = s2.filter((f) => f.startsWith("gallery-cli")).sort().pop();
  const fishPng = s2.filter((f) => f.startsWith("gallery-fisheye")).sort().pop();
  if (cliPng) runFfmpeg(["-y", "-i", path.join(stillsDir, cliPng), "-vf", "scale=1280:-1", "-q:v", "4", path.join(DOCS_ASSETS, "template-cli-typer.jpg")]);
  if (fishPng) runFfmpeg(["-y", "-i", path.join(stillsDir, fishPng), "-vf", "scale=1280:-1", "-q:v", "4", path.join(DOCS_ASSETS, "template-fisheye.jpg")]);

  const probe = JSON.parse(execFileSync("ffprobe", ["-v", "quiet", "-print_format", "json", "-show_format", outMp4], { encoding: "utf8" }));
  console.log("[promo] Done! MP4:", probe.format.duration + "s", Math.round(Number(probe.format.size) / 1024 / 1024 * 100) / 100 + "MB");
}

async function main() {
  try {
    const r = await fetch(BASE_URL + "/api/health");
    if (!r.ok) throw new Error("bad status");
  } catch {
    throw new Error("Workbench server not reachable at " + BASE_URL + ". Run `pnpm start` in another terminal first.");
  }

  if (!onlyScreenshots) {
    if (!reuseClips) {
      await renderPromoClips();
    }
    // Capture fresh UI screenshots FIRST (so Review tab may not yet have clips, capture studio first)
    await captureUiScreenshots();
    await assemblePromoVideo();
    // Re-capture Review tab now that renders exist in storage history
    await captureUiScreenshots();
  } else {
    await captureUiScreenshots();
  }
}

main().catch((err) => { console.error("[promo] Failed:", err); process.exit(1); });
