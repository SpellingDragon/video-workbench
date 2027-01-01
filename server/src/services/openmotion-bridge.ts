import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import {
  OPENMOTION_DIR,
  OPENMOTION_LIBRARY_DIR,
  loadOpenMotionConfig,
  resolveConfinedPath,
} from "../config.ts";
import { classifyFileExt, type MediaCategory } from "./media-probe.ts";

export interface OpenMotionBrandkit {
  id: string;
  name: string;
  category: string;
  description: string;
  appearance: string;
  colors: string[];
  tags: string[];
  sourceUrl?: string;
  origin: "openmotion";
  style: {
    background: string;
    foreground: string;
    primary: string;
    onPrimary: string;
    surface: string;
    accent: string;
    headingFont: string;
    bodyFont: string;
    radius: string;
    gradient?: string;
  };
}

export interface OpenMotionLocalAsset {
  id: string;
  title: string;
  filename: string;
  relPath: string;
  absPath: string;
  category: MediaCategory;
  mimeType: string;
  sizeBytes: number;
  collection: string;
  parentMotionId?: string;
  parentMotionName?: string;
  tags: string[];
  previewUrl: string;
  source: "openmotion-local";
}

export interface OpenMotionReferenceEntry {
  templateId: string;
  title: string;
  summary: string;
  styleDescription: string;
  useCases: string;
  visualPresentation: string;
  coverUrl?: string;
  previewUrl?: string;
  localMediaCount: number;
  localCoverPreviewUrl?: string;
  hasTemplateMd: boolean;
  relDir: string;
}

export interface OpenMotionLiveStatus {
  apiUrl: string;
  hasToken: boolean;
  reachable: boolean;
  httpStatus?: number;
  mcpReachable: boolean;
  mcpToolCount?: number;
  error?: string;
  checkedAt: string;
}

interface LocalIndexCache {
  indexedAt: string;
  skippedLfsPointers: number;
  brandkits: OpenMotionBrandkit[];
  assets: OpenMotionLocalAsset[];
  references: OpenMotionReferenceEntry[];
  assetById: Map<string, OpenMotionLocalAsset>;
  brandkitById: Map<string, OpenMotionBrandkit>;
}

function isGitLfsPointerFile(filePath: string, sizeBytes: number): boolean {
  if (sizeBytes <= 0 || sizeBytes > 512) return false;
  try {
    const head = readFileSync(filePath, "utf8");
    return head.startsWith("version https://git-lfs.github.com/spec/v1");
  } catch {
    return false;
  }
}

let localCache: LocalIndexCache | null = null;

function stableId(prefix: string, input: string): string {
  return `${prefix}-${createHash("sha1").update(input).digest("hex").slice(0, 12)}`;
}

function indexBrandkits(): OpenMotionBrandkit[] {
  const catalogPath = path.join(OPENMOTION_LIBRARY_DIR, "brand-kits", "catalog.json");
  if (!existsSync(catalogPath)) return [];
  try {
    const raw = JSON.parse(readFileSync(catalogPath, "utf8")) as { entries?: Array<Record<string, unknown>> };
    const entries = Array.isArray(raw.entries) ? raw.entries : [];
    return entries.map((entry) => {
      const sample = (entry.sample as Record<string, unknown> | undefined) ?? {};
      const style = (sample.style as Record<string, string> | undefined) ?? {};
      return {
        id: String(entry.id || ""),
        name: String(entry.name || entry.id || "Unnamed"),
        category: String(entry.category || "General"),
        description: String(entry.description || ""),
        appearance: String(entry.appearance || "Dark"),
        colors: Array.isArray(entry.colors) ? entry.colors.map(String) : [],
        tags: Array.isArray(entry.tags) ? entry.tags.map(String) : [],
        sourceUrl: typeof entry.sourceUrl === "string" ? entry.sourceUrl : undefined,
        origin: "openmotion" as const,
        style: {
          background: style.background || "#0b1020",
          foreground: style.foreground || "#f8fafc",
          primary: style.primary || "#60a5fa",
          onPrimary: style.onPrimary || "#090d16",
          surface: style.surface || "#131b2f",
          accent: style.accent || style.primary || "#38bdf8",
          headingFont: style.headingFont || "Inter, system-ui, sans-serif",
          bodyFont: style.bodyFont || "Inter, system-ui, sans-serif",
          radius: style.radius || "12px",
          gradient: style.gradient,
        },
      };
    });
  } catch {
    return [];
  }
}

function walkMediaFiles(rootDir: string, maxFiles = 3000): string[] {
  if (!existsSync(rootDir)) return [];
  const out: string[] = [];
  const stack = [rootDir];
  while (stack.length > 0 && out.length < maxFiles) {
    const cur = stack.pop()!;
    let entries;
    try {
      entries = readdirSync(cur, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const ent of entries) {
      if (ent.name.startsWith(".")) continue;
      const full = path.join(cur, ent.name);
      if (ent.isDirectory()) {
        stack.push(full);
      } else if (ent.isFile()) {
        const { category } = classifyFileExt(full);
        if (category !== "other") {
          out.push(full);
          if (out.length >= maxFiles) break;
        }
      }
    }
  }
  return out;
}

function buildLocalIndex(): LocalIndexCache {
  const brandkits = indexBrandkits();
  const references: OpenMotionReferenceEntry[] = [];
  const motionNameById = new Map<string, { title: string; useCases: string; style: string }>();

  const catalogDir = path.join(OPENMOTION_LIBRARY_DIR, "templates", "catalog");
  if (existsSync(catalogDir)) {
    for (const ent of readdirSync(catalogDir, { withFileTypes: true })) {
      if (!ent.isDirectory() || !ent.name.startsWith("motion-")) continue;
      const dirPath = path.join(catalogDir, ent.name);
      const tplJsonPath = path.join(dirPath, "template.json");
      if (!existsSync(tplJsonPath)) continue;
      try {
        const parsed = JSON.parse(readFileSync(tplJsonPath, "utf8")) as {
          templateId?: string;
          entry?: {
            coverUrl?: string;
            previewUrl?: string;
            original?: {
              templateName?: string;
              summary?: string;
              styleDescription?: string;
              promotionalUseCases?: string;
              visualPresentation?: string;
            };
          };
        };
        const orig = parsed.entry?.original ?? {};
        const templateId = parsed.templateId || ent.name;
        const title = orig.templateName || templateId;
        motionNameById.set(templateId, {
          title,
          useCases: orig.promotionalUseCases || "",
          style: orig.styleDescription || "",
        });
        const mediaInDir = walkMediaFiles(path.join(dirPath, "source"), 50);
        const firstImg = mediaInDir.find((f) => classifyFileExt(f).category === "image");
        const localCoverPreviewUrl = firstImg
          ? `/api/openmotion/local-file?rel=${encodeURIComponent(path.relative(OPENMOTION_LIBRARY_DIR, firstImg))}`
          : undefined;
        references.push({
          templateId,
          title,
          summary: orig.summary || "",
          styleDescription: orig.styleDescription || "",
          useCases: orig.promotionalUseCases || "",
          visualPresentation: orig.visualPresentation || "",
          coverUrl: parsed.entry?.coverUrl || undefined,
          previewUrl: parsed.entry?.previewUrl || undefined,
          localMediaCount: mediaInDir.length,
          localCoverPreviewUrl,
          hasTemplateMd: existsSync(path.join(dirPath, "TEMPLATE.md")),
          relDir: path.relative(OPENMOTION_LIBRARY_DIR, dirPath),
        });
      } catch {}
    }
  }

  const allMediaPaths = walkMediaFiles(OPENMOTION_LIBRARY_DIR, 4000);
  let skippedLfsPointers = 0;
  const assets: OpenMotionLocalAsset[] = [];
  for (const absPath of allMediaPaths) {
    let sizeBytes = 0;
    try {
      sizeBytes = statSync(absPath).size;
    } catch {
      continue;
    }
    if (isGitLfsPointerFile(absPath, sizeBytes)) {
      skippedLfsPointers += 1;
      continue;
    }
    const relPath = path.relative(OPENMOTION_LIBRARY_DIR, absPath);
    const parts = relPath.split(path.sep);
    const filename = path.basename(absPath);
    const { category, mimeType } = classifyFileExt(absPath);
    const collection = parts[0] || "library";
    const motionDir = parts.find((p) => p.startsWith("motion-"));
    const motionInfo = motionDir ? motionNameById.get(motionDir) : undefined;
    const showcaseDir = collection === "components" && parts[1] === "showcase" ? parts[2] : undefined;
    const title = motionInfo
      ? `${motionInfo.title} · ${filename}`
      : showcaseDir
      ? `${showcaseDir} · ${filename}`
      : `${parts.slice(0, -1).slice(-2).join("/") || collection} · ${filename}`;
    const tags = [collection, category];
    if (showcaseDir) tags.push(showcaseDir);
    if (motionInfo?.useCases) {
      for (const t of motionInfo.useCases.split(/[,，、/]/).map((s) => s.trim()).filter(Boolean).slice(0, 3)) {
        tags.push(t);
      }
    }
    assets.push({
      id: stableId("om-local", relPath),
      title,
      filename,
      relPath,
      absPath,
      category,
      mimeType,
      sizeBytes,
      collection,
      parentMotionId: motionDir,
      parentMotionName: motionInfo?.title,
      tags: Array.from(new Set(tags)),
      previewUrl: `/api/openmotion/local-file?rel=${encodeURIComponent(relPath)}`,
      source: "openmotion-local" as const,
    });
  }

  // Prioritize showcase audio/images and non-reference visual assets near top, then catalog media
  assets.sort((a, b) => {
    const score = (x: OpenMotionLocalAsset) => (x.collection === "components" ? 0 : x.collection === "design" ? 1 : 2);
    const diff = score(a) - score(b);
    return diff !== 0 ? diff : a.relPath.localeCompare(b.relPath);
  });

  return {
    indexedAt: new Date().toISOString(),
    skippedLfsPointers,
    brandkits,
    assets,
    references,
    assetById: new Map(assets.map((a) => [a.id, a])),
    brandkitById: new Map(brandkits.map((b) => [b.id, b])),
  };
}

export function getOpenMotionLocalIndex(forceRefresh = false): LocalIndexCache {
  if (!localCache || forceRefresh) {
    localCache = buildLocalIndex();
  }
  return localCache;
}

export function getOpenMotionCheckoutSummary() {
  const exists = existsSync(OPENMOTION_DIR);
  const idx = getOpenMotionLocalIndex();
  const countsByCategory = { image: 0, video: 0, audio: 0, other: 0 };
  for (const a of idx.assets) countsByCategory[a.category] += 1;
  return {
    cloned: exists,
    checkoutPath: OPENMOTION_DIR,
    libraryPath: OPENMOTION_LIBRARY_DIR,
    indexedAt: idx.indexedAt,
    counts: {
      totalMediaAssets: idx.assets.length,
      skippedLfsPointers: idx.skippedLfsPointers,
      brandkits: idx.brandkits.length,
      motionReferences: idx.references.length,
      byCategory: countsByCategory,
    },
  };
}

export function listOpenMotionLocalAssets(params: {
  category?: string;
  q?: string;
  collection?: string;
  limit?: number;
  offset?: number;
} = {}) {
  const idx = getOpenMotionLocalIndex();
  const q = (params.q || "").trim().toLowerCase();
  const category = (params.category || "all").toLowerCase();
  const collection = (params.collection || "all").toLowerCase();
  const filtered = idx.assets.filter((item) => {
    if (category !== "all" && item.category !== category) return false;
    if (collection !== "all" && item.collection.toLowerCase() !== collection) return false;
    if (q) {
      const hay = `${item.title} ${item.relPath} ${item.tags.join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const offset = Math.max(0, Number(params.offset || 0));
  const limit = Math.min(200, Math.max(1, Number(params.limit || 48)));
  return {
    total: filtered.length,
    offset,
    limit,
    items: filtered.slice(offset, offset + limit),
  };
}

export function listOpenMotionReferences(params: { q?: string; limit?: number; offset?: number } = {}) {
  const idx = getOpenMotionLocalIndex();
  const q = (params.q || "").trim().toLowerCase();
  const filtered = idx.references.filter((item) => {
    if (!q) return true;
    const hay = `${item.title} ${item.summary} ${item.styleDescription} ${item.useCases} ${item.visualPresentation}`.toLowerCase();
    return hay.includes(q);
  });
  const offset = Math.max(0, Number(params.offset || 0));
  const limit = Math.min(100, Math.max(1, Number(params.limit || 30)));
  return { total: filtered.length, offset, limit, items: filtered.slice(offset, offset + limit) };
}

export function readOpenMotionReferenceMarkdown(templateId: string): { templateId: string; title: string; markdown: string } | null {
  const idx = getOpenMotionLocalIndex();
  const ref = idx.references.find((r) => r.templateId === templateId);
  if (!ref) return null;
  const mdPath = resolveConfinedPath(OPENMOTION_LIBRARY_DIR, path.join(ref.relDir, "TEMPLATE.md"));
  const markdown = existsSync(mdPath) ? readFileSync(mdPath, "utf8") : `# ${ref.title}\n\n${ref.summary}\n\n${ref.styleDescription}`;
  return { templateId: ref.templateId, title: ref.title, markdown };
}

export function resolveOpenMotionLocalFile(relPath: string): string {
  return resolveConfinedPath(OPENMOTION_LIBRARY_DIR, relPath);
}

export function getOpenMotionLocalAssetById(id: string): OpenMotionLocalAsset | null {
  return getOpenMotionLocalIndex().assetById.get(id) ?? null;
}

export function getOpenMotionBrandkitById(id: string): OpenMotionBrandkit | null {
  return getOpenMotionLocalIndex().brandkitById.get(id) ?? null;
}

// --- Live OpenMotion HTTP API (/motion-api/assets) & Streamable HTTP MCP (/mcp) ---

function buildAuthHeaders(token: string): Record<string, string> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export async function checkOpenMotionLiveStatus(): Promise<OpenMotionLiveStatus> {
  const cfg = loadOpenMotionConfig();
  const checkedAt = new Date().toISOString();
  let reachable = false;
  let httpStatus: number | undefined;
  let error: string | undefined;
  let mcpReachable = false;
  let mcpToolCount: number | undefined;

  try {
    const res = await fetch(`${cfg.apiUrl}/motion-api/assets?limit=1`, {
      headers: buildAuthHeaders(cfg.apiToken),
      signal: AbortSignal.timeout(1800),
    });
    httpStatus = res.status;
    reachable = res.status < 500;
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }

  if (reachable) {
    try {
      const mcpRes = await callOpenMotionLiveMcp("tools/list", {});
      const toolsList = (mcpRes?.result as { tools?: unknown[] } | undefined)?.tools;
      if (Array.isArray(toolsList)) {
        mcpReachable = true;
        mcpToolCount = toolsList.length;
      }
    } catch {
      mcpReachable = false;
    }
  }

  return {
    apiUrl: cfg.apiUrl,
    hasToken: Boolean(cfg.apiToken),
    reachable,
    httpStatus,
    mcpReachable,
    mcpToolCount,
    error,
    checkedAt,
  };
}

export async function listOpenMotionLiveAssets(params: { category?: string; q?: string; limit?: number } = {}) {
  const cfg = loadOpenMotionConfig();
  const url = new URL(`${cfg.apiUrl}/motion-api/assets`);
  if (params.category && params.category !== "all") url.searchParams.set("category", params.category);
  if (params.q) url.searchParams.set("q", params.q);
  url.searchParams.set("limit", String(params.limit || 40));

  const res = await fetch(url, {
    headers: buildAuthHeaders(cfg.apiToken),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`OpenMotion /motion-api/assets returned HTTP ${res.status}: ${body.slice(0, 200)}`);
  }
  return (await res.json()) as Record<string, unknown>;
}

export async function downloadOpenMotionLiveAsset(assetId: string): Promise<{ buffer: Buffer; filename: string; contentType: string }> {
  const cfg = loadOpenMotionConfig();
  const res = await fetch(`${cfg.apiUrl}/motion-api/assets/${encodeURIComponent(assetId)}/file`, {
    headers: buildAuthHeaders(cfg.apiToken),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) {
    throw new Error(`Failed to download OpenMotion asset ${assetId}: HTTP ${res.status}`);
  }
  const arrayBuffer = await res.arrayBuffer();
  const contentType = res.headers.get("content-type") || "application/octet-stream";
  const disp = res.headers.get("content-disposition") || "";
  const nameMatch = disp.match(/filename="?([^";]+)"?/i);
  const ext = contentType.includes("png") ? ".png" : contentType.includes("webp") ? ".webp" : contentType.includes("jpeg") ? ".jpg" : contentType.includes("mp4") ? ".mp4" : contentType.includes("wav") ? ".wav" : contentType.includes("mpeg") ? ".mp3" : ".bin";
  const filename = nameMatch ? nameMatch[1] : `openmotion-${assetId}${ext}`;
  return { buffer: Buffer.from(arrayBuffer), filename, contentType };
}

export async function callOpenMotionLiveMcp(method: string, params: Record<string, unknown> = {}): Promise<Record<string, unknown>> {
  const cfg = loadOpenMotionConfig();
  const res = await fetch(`${cfg.apiUrl}/mcp`, {
    method: "POST",
    headers: {
      ...buildAuthHeaders(cfg.apiToken),
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method, params }),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) {
    throw new Error(`OpenMotion /mcp returned HTTP ${res.status}`);
  }
  const ct = res.headers.get("content-type") || "";
  const text = await res.text();
  if (ct.includes("text/event-stream")) {
    const dataLine = text.split("\n").find((l) => l.startsWith("data:"));
    if (dataLine) return JSON.parse(dataLine.slice(5).trim()) as Record<string, unknown>;
  }
  return JSON.parse(text) as Record<string, unknown>;
}
