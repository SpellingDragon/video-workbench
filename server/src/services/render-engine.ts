import { execFile, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import {
  MANIFESTS_DIR,
  REMOTION_DIR,
  RENDERS_STILLS_DIR,
  RENDERS_VIDEOS_DIR,
  WORKBENCH_ROOT,
  ensureWorkbenchDirs,
  resolveBrowserExecutable,
  resolveConfinedPath,
} from "../config.ts";
import { getAllCompositions, getSerializableCatalog, parseCompositionId } from "../../../remotion/templates/catalog.js";
import { materializeAssetRefForRemotion } from "./asset-store.ts";
import { probeMediaFile, type MediaProbeResult } from "./media-probe.ts";
import { checkOpenMotionLiveStatus, getOpenMotionCheckoutSummary } from "./openmotion-bridge.ts";

const execFileAsync = promisify(execFile);
const RENDER_HISTORY_PATH = path.join(MANIFESTS_DIR, "projects.json");

export type RenderJobKind = "still" | "video";
export type RenderJobStatus = "running" | "completed" | "failed";

export interface RenderJobRecord {
  id: string;
  kind: RenderJobKind;
  compositionId: string;
  templateId: string;
  aspectKey: string;
  frame?: number;
  status: RenderJobStatus;
  outputPath?: string;
  relativePath?: string;
  previewUrl?: string;
  probePath?: string;
  probe?: MediaProbeResult;
  propsSnapshot: Record<string, unknown>;
  stillReviewIds?: string[];
  durationMs?: number;
  error?: string;
  logsTail?: string;
  createdAt: string;
  finishedAt?: string;
}

function readRenderHistory(): RenderJobRecord[] {
  ensureWorkbenchDirs();
  if (!existsSync(RENDER_HISTORY_PATH)) return [];
  try {
    const data = JSON.parse(readFileSync(RENDER_HISTORY_PATH, "utf8")) as { jobs?: RenderJobRecord[] };
    return Array.isArray(data.jobs) ? data.jobs : [];
  } catch {
    return [];
  }
}

function writeRenderHistory(jobs: RenderJobRecord[]): void {
  ensureWorkbenchDirs();
  writeFileSync(
    RENDER_HISTORY_PATH,
    JSON.stringify({ schemaVersion: 1, updatedAt: new Date().toISOString(), jobs: jobs.slice(0, 120) }, null, 2) + "\n",
    "utf8"
  );
}

function upsertRenderJob(record: RenderJobRecord): void {
  const jobs = readRenderHistory();
  const idx = jobs.findIndex((j) => j.id === record.id);
  if (idx >= 0) jobs[idx] = record;
  else jobs.unshift(record);
  writeRenderHistory(jobs);
}

export function listRenderJobs(kind?: RenderJobKind): RenderJobRecord[] {
  const all = readRenderHistory();
  return kind ? all.filter((j) => j.kind === kind) : all;
}

export function getRenderJob(id: string): RenderJobRecord | null {
  return readRenderHistory().find((j) => j.id === id) ?? null;
}

function resolveRemotionCliBin(): string {
  const cliPkgPath = path.join(REMOTION_DIR, "node_modules", "@remotion", "cli", "package.json");
  if (!existsSync(cliPkgPath)) {
    throw new Error("Remotion CLI not installed. Run pnpm install inside video-workbench.");
  }
  const pkg = JSON.parse(readFileSync(cliPkgPath, "utf8")) as { bin?: string | { remotion?: string } };
  const relBin = typeof pkg.bin === "string" ? pkg.bin : pkg.bin?.remotion;
  if (!relBin) throw new Error("Invalid @remotion/cli bin entry.");
  return path.resolve(path.dirname(cliPkgPath), relBin);
}

async function runCmdVersion(bin: string, args: string[]): Promise<{ ok: boolean; version?: string; error?: string }> {
  try {
    const { stdout } = await execFileAsync(bin, args, { timeout: 5000 });
    return { ok: true, version: stdout.trim().split("\n")[0] };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export async function runDoctor() {
  ensureWorkbenchDirs();
  const [ffmpeg, ffprobe, pnpmVer, openMotionLive] = await Promise.all([
    runCmdVersion("ffmpeg", ["-version"]),
    runCmdVersion("ffprobe", ["-version"]),
    runCmdVersion("pnpm", ["-v"]),
    checkOpenMotionLiveStatus(),
  ]);
  const browserExecutable = resolveBrowserExecutable();
  let remotionCliPath: string | null = null;
  let remotionCliReady = false;
  try {
    remotionCliPath = resolveRemotionCliBin();
    remotionCliReady = existsSync(remotionCliPath);
  } catch {}
  const openMotionLocal = getOpenMotionCheckoutSummary();
  const compositions = getAllCompositions();
  const ready = Boolean(ffmpeg.ok && ffprobe.ok && browserExecutable && remotionCliReady);
  return {
    ready,
    checkedAt: new Date().toISOString(),
    workbenchRoot: WORKBENCH_ROOT,
    runtime: {
      nodeVersion: process.version,
      pnpm: pnpmVer,
      ffmpeg,
      ffprobe,
      browserExecutable,
      remotionCliReady,
      remotionCliPath,
    },
    vibeMotion: {
      templateCount: getSerializableCatalog().length,
      compositionCount: compositions.length,
    },
    openMotion: {
      localCheckout: openMotionLocal,
      liveApi: openMotionLive,
    },
  };
}

export function listRegisteredTemplatesAndCompositions() {
  return {
    templates: getSerializableCatalog(),
    compositions: getAllCompositions(),
  };
}

async function prepareValidatedProps(compositionId: string, rawProps: Record<string, unknown> = {}) {
  const parsed = parseCompositionId(compositionId);
  if (!parsed) {
    throw new Error(`Unknown Vibe Motion compositionId: ${compositionId}`);
  }
  const validated = parsed.template.schema.parse(rawProps) as Record<string, unknown>;
  const resolved: Record<string, unknown> = { ...validated };
  for (const slot of parsed.template.assetSlots) {
    const current = resolved[slot.key];
    if (typeof current === "string" && current.trim().length > 0) {
      resolved[slot.key] = await materializeAssetRefForRemotion(current);
    }
  }
  return { parsed, validatedProps: validated, remotionProps: resolved };
}

async function execRemotionCli(args: string[]): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  const bin = resolveRemotionCliBin();
  const browser = resolveBrowserExecutable();
  const fullArgs = [...args];
  if (browser && !fullArgs.includes("--browser-executable")) {
    fullArgs.push("--browser-executable", browser);
  }
  const env = {
    ...process.env,
    ...(browser ? { REMOTION_BROWSER_EXECUTABLE: browser } : {}),
  };
  return await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [bin, ...fullArgs], {
      cwd: REMOTION_DIR,
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => {
      stdout += String(d);
    });
    child.stderr.on("data", (d) => {
      stderr += String(d);
    });
    child.on("error", reject);
    child.on("close", (code) => {
      resolve({ stdout, stderr, exitCode: code ?? 1 });
    });
  });
}

export async function renderStill(opts: {
  compositionId: string;
  frame: number;
  props?: Record<string, unknown>;
  format?: "png" | "jpeg";
  scale?: number;
  outName?: string;
}): Promise<RenderJobRecord> {
  ensureWorkbenchDirs();
  const { parsed, validatedProps, remotionProps } = await prepareValidatedProps(opts.compositionId, opts.props);
  const frame = Math.max(0, Math.min(parsed.template.durationInFrames - 1, Math.round(Number(opts.frame) || 0)));
  const format = opts.format === "jpeg" ? "jpeg" : "png";
  const ext = format === "jpeg" ? "jpg" : "png";
  const scale = Math.min(2, Math.max(0.25, Number(opts.scale || 1)));
  const jobId = `still-${randomUUID().slice(0, 8)}`;
  const safeName = (opts.outName || `${opts.compositionId}-f${String(frame).padStart(3, "0")}-${jobId}`).replace(/[^a-zA-Z0-9._-]+/g, "-");
  const fileName = safeName.endsWith(`.${ext}`) ? safeName : `${safeName}.${ext}`;
  const outputPath = resolveConfinedPath(RENDERS_STILLS_DIR, fileName);
  const tmpPropsPath = resolveConfinedPath(MANIFESTS_DIR, `.tmp-props-${jobId}.json`);
  const startedAt = Date.now();

  const record: RenderJobRecord = {
    id: jobId,
    kind: "still",
    compositionId: opts.compositionId,
    templateId: parsed.template.id,
    aspectKey: parsed.aspect.key,
    frame,
    status: "running",
    outputPath,
    relativePath: path.relative(WORKBENCH_ROOT, outputPath),
    previewUrl: `/media/renders/stills/${encodeURIComponent(fileName)}`,
    propsSnapshot: validatedProps,
    createdAt: new Date().toISOString(),
  };
  upsertRenderJob(record);

  try {
    writeFileSync(tmpPropsPath, JSON.stringify(remotionProps), "utf8");
    const res = await execRemotionCli([
      "still",
      opts.compositionId,
      outputPath,
      `--frame=${frame}`,
      `--props=${tmpPropsPath}`,
      `--image-format=${format}`,
      `--scale=${scale}`,
      "--log=error",
    ]);
    if (res.exitCode !== 0 || !existsSync(outputPath)) {
      throw new Error(`Remotion still failed (exit ${res.exitCode}): ${(res.stderr || res.stdout).slice(-600)}`);
    }
    const probe = await probeMediaFile(outputPath);
    record.status = "completed";
    record.probe = probe;
    record.durationMs = Date.now() - startedAt;
    record.logsTail = (res.stdout + "\n" + res.stderr).trim().slice(-600);
    record.finishedAt = new Date().toISOString();
    upsertRenderJob(record);
    return record;
  } catch (e) {
    record.status = "failed";
    record.error = e instanceof Error ? e.message : String(e);
    record.durationMs = Date.now() - startedAt;
    record.finishedAt = new Date().toISOString();
    upsertRenderJob(record);
    throw e;
  } finally {
    try {
      if (existsSync(tmpPropsPath)) rmSync(tmpPropsPath, { force: true });
    } catch {}
  }
}

export async function renderVideo(opts: {
  compositionId: string;
  props?: Record<string, unknown>;
  codec?: "h264" | "h265" | "vp8" | "vp9";
  crf?: number;
  scale?: number;
  outName?: string;
  stillReviewIds?: string[];
}): Promise<RenderJobRecord> {
  ensureWorkbenchDirs();
  const { parsed, validatedProps, remotionProps } = await prepareValidatedProps(opts.compositionId, opts.props);
  const codec = opts.codec || "h264";
  const crf = Math.min(35, Math.max(12, Math.round(Number(opts.crf ?? 18))));
  const scale = Math.min(2, Math.max(0.25, Number(opts.scale || 1)));
  const jobId = `vid-${randomUUID().slice(0, 8)}`;
  const ext = codec === "vp8" || codec === "vp9" ? "webm" : "mp4";
  const safeName = (opts.outName || `${opts.compositionId}-${jobId}`).replace(/[^a-zA-Z0-9._-]+/g, "-");
  const fileName = safeName.endsWith(`.${ext}`) ? safeName : `${safeName}.${ext}`;
  const outputPath = resolveConfinedPath(RENDERS_VIDEOS_DIR, fileName);
  const probePath = `${outputPath}.probe.json`;
  const tmpPropsPath = resolveConfinedPath(MANIFESTS_DIR, `.tmp-props-${jobId}.json`);
  const startedAt = Date.now();

  const record: RenderJobRecord = {
    id: jobId,
    kind: "video",
    compositionId: opts.compositionId,
    templateId: parsed.template.id,
    aspectKey: parsed.aspect.key,
    status: "running",
    outputPath,
    relativePath: path.relative(WORKBENCH_ROOT, outputPath),
    previewUrl: `/media/renders/videos/${encodeURIComponent(fileName)}`,
    probePath,
    propsSnapshot: validatedProps,
    stillReviewIds: opts.stillReviewIds || [],
    createdAt: new Date().toISOString(),
  };
  upsertRenderJob(record);

  try {
    writeFileSync(tmpPropsPath, JSON.stringify(remotionProps), "utf8");
    const args = [
      "render",
      opts.compositionId,
      outputPath,
      `--props=${tmpPropsPath}`,
      `--codec=${codec}`,
      `--crf=${crf}`,
      `--scale=${scale}`,
      "--pixel-format=yuv420p",
      "--log=error",
    ];
    const res = await execRemotionCli(args);
    if (res.exitCode !== 0 || !existsSync(outputPath)) {
      throw new Error(`Remotion render failed (exit ${res.exitCode}): ${(res.stderr || res.stdout).slice(-800)}`);
    }
    const probe = await probeMediaFile(outputPath);
    writeFileSync(probePath, JSON.stringify(probe, null, 2) + "\n", "utf8");
    record.status = "completed";
    record.probe = probe;
    record.durationMs = Date.now() - startedAt;
    record.logsTail = (res.stdout + "\n" + res.stderr).trim().slice(-600);
    record.finishedAt = new Date().toISOString();
    upsertRenderJob(record);
    return record;
  } catch (e) {
    record.status = "failed";
    record.error = e instanceof Error ? e.message : String(e);
    record.durationMs = Date.now() - startedAt;
    record.finishedAt = new Date().toISOString();
    upsertRenderJob(record);
    throw e;
  } finally {
    try {
      if (existsSync(tmpPropsPath)) rmSync(tmpPropsPath, { force: true });
    } catch {}
  }
}

export async function probeWorkspaceMedia(candidatePath: string): Promise<MediaProbeResult> {
  const confined = resolveConfinedPath(WORKBENCH_ROOT, candidatePath);
  if (!existsSync(confined)) {
    throw new Error(`File not found inside workspace: ${candidatePath}`);
  }
  return await probeMediaFile(confined);
}
