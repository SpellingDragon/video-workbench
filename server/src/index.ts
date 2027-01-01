import { serve } from "@hono/node-server";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { Hono } from "hono";
import { cors } from "hono/cors";
import {
  ASSETS_DIR,
  RENDERS_STILLS_DIR,
  RENDERS_VIDEOS_DIR,
  SERVER_HOST,
  SERVER_PORT,
  WEB_DIST_DIR,
  ensureWorkbenchDirs,
  loadOpenMotionConfig,
  resolveConfinedPath,
  saveOpenMotionConfig,
} from "./config.ts";
import {
  deleteLocalAsset,
  importOpenMotionBrandkit,
  importOpenMotionLiveAssetById,
  importOpenMotionLocalAsset,
  importOpenMotionReferenceGuide,
  listAllBrandkits,
  listLocalAssets,
  listMotionGuides,
  saveLocalAssetFromBuffer,
  saveLocalBrandkit,
  saveMotionGuide,
  scanLocalAssetsDirectory,
  seedDefaultsIfNeeded,
  updateLocalAssetMeta,
} from "./services/asset-store.ts";
import { classifyFileExt } from "./services/media-probe.ts";
import {
  callOpenMotionLiveMcp,
  checkOpenMotionLiveStatus,
  getOpenMotionCheckoutSummary,
  getOpenMotionLocalIndex,
  listOpenMotionLiveAssets,
  listOpenMotionLocalAssets,
  listOpenMotionReferences,
  readOpenMotionReferenceMarkdown,
  resolveOpenMotionLocalFile,
} from "./services/openmotion-bridge.ts";
import {
  getRenderJob,
  listRegisteredTemplatesAndCompositions,
  listRenderJobs,
  probeWorkspaceMedia,
  renderStill,
  renderVideo,
  runDoctor,
} from "./services/render-engine.ts";

ensureWorkbenchDirs();
seedDefaultsIfNeeded();

const app = new Hono();
app.use("/api/*", cors());
app.use("/media/*", cors());

function serveStaticFileWithRange(req: Request, filePath: string): Response {
  if (!existsSync(filePath)) {
    return new Response("Not Found", { status: 404 });
  }
  const info = statSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const mimeMap: Record<string, string> = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".wav": "audio/wav",
    ".mp3": "audio/mpeg",
    ".woff2": "font/woff2",
  };
  const contentType = mimeMap[ext] || classifyFileExt(filePath).mimeType;
  const range = req.headers.get("range");
  const data = readFileSync(filePath);
  if (range && range.startsWith("bytes=")) {
    const [s, e] = range.replace("bytes=", "").split("-");
    const start = Number(s) || 0;
    const end = e ? Math.min(info.size - 1, Number(e)) : info.size - 1;
    const chunk = data.subarray(start, end + 1);
    return new Response(chunk, {
      status: 206,
      headers: {
        "Content-Type": contentType,
        "Accept-Ranges": "bytes",
        "Content-Range": `bytes ${start}-${end}/${info.size}`,
        "Content-Length": String(chunk.length),
      },
    });
  }
  return new Response(data, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Accept-Ranges": "bytes",
      "Content-Length": String(info.size),
      "Cache-Control": "no-cache",
    },
  });
}

// --- Health & Doctor ---
app.get("/api/health", (c) => c.json({ ok: true, service: "video-workbench", timestamp: new Date().toISOString() }));
app.get("/api/doctor", async (c) => c.json(await runDoctor()));

// --- OpenMotion Bridge (Local Checkout + Live /motion-api/assets + /mcp) ---
app.get("/api/openmotion/status", async (c) => {
  const [live, local] = await Promise.all([checkOpenMotionLiveStatus(), Promise.resolve(getOpenMotionCheckoutSummary())]);
  return c.json({ local, live });
});

app.post("/api/openmotion/refresh", (c) => {
  getOpenMotionLocalIndex(true);
  return c.json({ ok: true, local: getOpenMotionCheckoutSummary() });
});

app.get("/api/openmotion/config", (c) => {
  const cfg = loadOpenMotionConfig();
  return c.json({ apiUrl: cfg.apiUrl, hasToken: Boolean(cfg.apiToken) });
});

app.put("/api/openmotion/config", async (c) => {
  const body = (await c.req.json()) as { apiUrl?: string; apiToken?: string };
  const saved = saveOpenMotionConfig(body);
  const live = await checkOpenMotionLiveStatus();
  return c.json({ apiUrl: saved.apiUrl, hasToken: Boolean(saved.apiToken), live });
});

app.get("/api/openmotion/local-assets", (c) => {
  return c.json(
    listOpenMotionLocalAssets({
      category: c.req.query("category"),
      q: c.req.query("q"),
      collection: c.req.query("collection"),
      limit: Number(c.req.query("limit") || 48),
      offset: Number(c.req.query("offset") || 0),
    })
  );
});

app.get("/api/openmotion/references", (c) => {
  return c.json(
    listOpenMotionReferences({
      q: c.req.query("q"),
      limit: Number(c.req.query("limit") || 30),
      offset: Number(c.req.query("offset") || 0),
    })
  );
});

app.get("/api/openmotion/references/:templateId/markdown", (c) => {
  const doc = readOpenMotionReferenceMarkdown(c.req.param("templateId"));
  if (!doc) return c.json({ error: "Reference not found" }, 404);
  return c.json(doc);
});

app.get("/api/openmotion/local-file", (c) => {
  const rel = c.req.query("rel");
  if (!rel) return c.json({ error: "Missing rel query param" }, 400);
  try {
    const abs = resolveOpenMotionLocalFile(rel);
    return serveStaticFileWithRange(c.req.raw, abs);
  } catch (e) {
    return c.json({ error: e instanceof Error ? e.message : "Invalid path" }, 400);
  }
});

app.get("/api/openmotion/live-assets", async (c) => {
  try {
    const data = await listOpenMotionLiveAssets({
      category: c.req.query("category"),
      q: c.req.query("q"),
      limit: Number(c.req.query("limit") || 40),
    });
    return c.json({ ok: true, data });
  } catch (e) {
    return c.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, 502);
  }
});

app.post("/api/openmotion/mcp", async (c) => {
  try {
    const body = (await c.req.json()) as { method?: string; params?: Record<string, unknown> };
    const result = await callOpenMotionLiveMcp(body.method || "tools/list", body.params || {});
    return c.json({ ok: true, result });
  } catch (e) {
    return c.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, 502);
  }
});

// --- Unified Local Asset Store ---
app.get("/api/assets", (c) => {
  const items = listLocalAssets({
    category: c.req.query("category"),
    q: c.req.query("q"),
    tag: c.req.query("tag"),
  });
  return c.json({ total: items.length, items });
});

app.post("/api/assets/scan", async (c) => c.json(await scanLocalAssetsDirectory()));

app.post("/api/assets/upload", async (c) => {
  try {
    const formData = await c.req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return c.json({ error: "Missing multipart file field" }, 400);
    }
    const title = String(formData.get("title") || "").trim() || undefined;
    const tagsRaw = String(formData.get("tags") || "");
    const tags = tagsRaw.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
    const buffer = Buffer.from(await file.arrayBuffer());
    const saved = await saveLocalAssetFromBuffer({ filename: file.name, buffer, title, tags });
    return c.json({ ok: true, asset: saved }, 201);
  } catch (e) {
    return c.json({ error: e instanceof Error ? e.message : String(e) }, 400);
  }
});

app.post("/api/assets/import-openmotion", async (c) => {
  try {
    const body = (await c.req.json()) as { mode?: "local" | "live"; assetId: string; title?: string };
    if (!body.assetId) return c.json({ error: "assetId is required" }, 400);
    const asset =
      body.mode === "live"
        ? await importOpenMotionLiveAssetById(body.assetId, body.title)
        : await importOpenMotionLocalAsset(body.assetId);
    return c.json({ ok: true, asset }, 201);
  } catch (e) {
    return c.json({ error: e instanceof Error ? e.message : String(e) }, 400);
  }
});

app.patch("/api/assets/:id", async (c) => {
  const body = (await c.req.json()) as { title?: string; tags?: string[] };
  const updated = updateLocalAssetMeta(c.req.param("id"), body);
  if (!updated) return c.json({ error: "Asset not found" }, 404);
  return c.json({ ok: true, asset: updated });
});

app.delete("/api/assets/:id", (c) => {
  const ok = deleteLocalAsset(c.req.param("id"));
  if (!ok) return c.json({ error: "Asset not found" }, 404);
  return c.json({ ok: true });
});

// --- Brandkits & Motion.md Guides ---
app.get("/api/brandkits", (c) => {
  const items = listAllBrandkits({
    origin: c.req.query("origin"),
    q: c.req.query("q"),
    appearance: c.req.query("appearance"),
  });
  return c.json({ total: items.length, items });
});

app.post("/api/brandkits", async (c) => {
  const body = await c.req.json();
  const saved = saveLocalBrandkit(body);
  return c.json({ ok: true, brandkit: saved }, 201);
});

app.post("/api/brandkits/import-openmotion/:id", (c) => {
  try {
    const saved = importOpenMotionBrandkit(c.req.param("id"));
    return c.json({ ok: true, brandkit: saved }, 201);
  } catch (e) {
    return c.json({ error: e instanceof Error ? e.message : String(e) }, 404);
  }
});

app.get("/api/motion-guides", (c) => c.json({ items: listMotionGuides() }));
app.post("/api/motion-guides", async (c) => {
  const body = (await c.req.json()) as { slug: string; content: string };
  return c.json({ ok: true, guide: saveMotionGuide(body) }, 201);
});
app.post("/api/motion-guides/import-openmotion/:templateId", (c) => {
  try {
    const guide = importOpenMotionReferenceGuide(c.req.param("templateId"));
    return c.json({ ok: true, guide }, 201);
  } catch (e) {
    return c.json({ error: e instanceof Error ? e.message : String(e) }, 404);
  }
});

// --- Vibe Motion Templates & 5-Tool Render Pipeline ---
app.get("/api/templates", (c) => c.json(listRegisteredTemplatesAndCompositions()));

app.get("/api/renders", (c) => {
  const kind = c.req.query("kind");
  const items = listRenderJobs(kind === "still" || kind === "video" ? kind : undefined);
  return c.json({ total: items.length, items });
});

app.get("/api/renders/:id", (c) => {
  const job = getRenderJob(c.req.param("id"));
  if (!job) return c.json({ error: "Render job not found" }, 404);
  return c.json(job);
});

app.post("/api/renders/still", async (c) => {
  try {
    const body = (await c.req.json()) as {
      compositionId: string;
      frame?: number;
      frames?: number[];
      props?: Record<string, unknown>;
      format?: "png" | "jpeg";
      scale?: number;
    };
    const frameList = Array.isArray(body.frames) && body.frames.length > 0 ? body.frames : [body.frame ?? 30];
    const results = [];
    for (const f of frameList.slice(0, 6)) {
      results.push(
        await renderStill({
          compositionId: body.compositionId,
          frame: f,
          props: body.props,
          format: body.format,
          scale: body.scale,
        })
      );
    }
    return c.json({ ok: true, stills: results }, 201);
  } catch (e) {
    return c.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, 400);
  }
});

app.post("/api/renders/video", async (c) => {
  try {
    const body = (await c.req.json()) as {
      compositionId: string;
      props?: Record<string, unknown>;
      codec?: "h264" | "h265" | "vp8" | "vp9";
      crf?: number;
      scale?: number;
      outName?: string;
      stillReviewIds?: string[];
    };
    const job = await renderVideo(body);
    return c.json({ ok: true, job }, 201);
  } catch (e) {
    return c.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, 400);
  }
});

app.post("/api/probe", async (c) => {
  try {
    const body = (await c.req.json()) as { path: string };
    return c.json({ ok: true, probe: await probeWorkspaceMedia(body.path) });
  } catch (e) {
    return c.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, 400);
  }
});

// --- Media Static Routes (Workspace-confined) ---
app.get("/media/assets/:name", (c) => {
  try {
    const filePath = resolveConfinedPath(ASSETS_DIR, decodeURIComponent(c.req.param("name")));
    return serveStaticFileWithRange(c.req.raw, filePath);
  } catch {
    return c.text("Invalid asset path", 400);
  }
});

app.get("/media/renders/stills/:name", (c) => {
  try {
    const filePath = resolveConfinedPath(RENDERS_STILLS_DIR, decodeURIComponent(c.req.param("name")));
    return serveStaticFileWithRange(c.req.raw, filePath);
  } catch {
    return c.text("Invalid still path", 400);
  }
});

app.get("/media/renders/videos/:name", (c) => {
  try {
    const filePath = resolveConfinedPath(RENDERS_VIDEOS_DIR, decodeURIComponent(c.req.param("name")));
    return serveStaticFileWithRange(c.req.raw, filePath);
  } catch {
    return c.text("Invalid video path", 400);
  }
});

// --- Production Web SPA Fallback (web/dist) ---
app.get("*", (c) => {
  if (!existsSync(WEB_DIST_DIR)) {
    return c.text("Video Workbench API running. Build web UI with `pnpm build:web` or run `pnpm dev:web`.", 200);
  }
  const reqPath = c.req.path === "/" ? "index.html" : c.req.path.replace(/^\/+/, "");
  try {
    const exact = resolveConfinedPath(WEB_DIST_DIR, reqPath);
    if (existsSync(exact) && statSync(exact).isFile()) {
      return serveStaticFileWithRange(c.req.raw, exact);
    }
  } catch {}
  const fallback = path.join(WEB_DIST_DIR, "index.html");
  return serveStaticFileWithRange(c.req.raw, fallback);
});

serve({ fetch: app.fetch, hostname: SERVER_HOST, port: SERVER_PORT }, (info) => {
  console.log(`[video-workbench] Server listening on http://${info.address}:${info.port}`);
  const om = getOpenMotionCheckoutSummary();
  console.log(`[video-workbench] OpenMotion local index: ${om.counts.totalMediaAssets} media, ${om.counts.brandkits} brandkits, ${om.counts.motionReferences} references`);
});
