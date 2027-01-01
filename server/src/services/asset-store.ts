import { randomUUID } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  ASSETS_DIR,
  BRANDKITS_DIR,
  MANIFESTS_DIR,
  MOTION_GUIDES_DIR,
  REMOTION_PUBLIC_ASSETS_DIR,
  ensureWorkbenchDirs,
  resolveConfinedPath,
} from "../config.ts";
import { classifyFileExt, probeMediaFile, type MediaCategory, type MediaProbeResult } from "./media-probe.ts";
import {
  downloadOpenMotionLiveAsset,
  getOpenMotionBrandkitById,
  getOpenMotionLocalAssetById,
  getOpenMotionLocalIndex,
  readOpenMotionReferenceMarkdown,
  resolveOpenMotionLocalFile,
} from "./openmotion-bridge.ts";

export type AssetSource = "local-upload" | "local-scan" | "openmotion-local" | "openmotion-api";

export interface LocalAssetRecord {
  id: string;
  title: string;
  filename: string;
  storedPath: string;
  publicAssetName: string;
  mediaUrl: string;
  remotionStaticRef: string;
  category: MediaCategory;
  mimeType: string;
  tags: string[];
  source: AssetSource;
  provenance?: {
    originId?: string;
    originRelPath?: string;
    parentMotionId?: string;
    parentMotionName?: string;
  };
  probe: MediaProbeResult;
  createdAt: string;
  updatedAt: string;
}

export interface BrandkitRecord {
  id: string;
  name: string;
  category: string;
  description: string;
  appearance: string;
  tags: string[];
  origin: "local" | "openmotion";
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

export interface MotionGuideRecord {
  slug: string;
  title: string;
  originTemplateId?: string;
  filePath: string;
  updatedAt: string;
  content: string;
}

const ASSETS_MANIFEST_PATH = path.join(MANIFESTS_DIR, "assets.json");

function sanitizeFilename(name: string): string {
  const base = path.basename(name || "asset.bin");
  const ext = path.extname(base).toLowerCase().replace(/[^a-z0-9.]/g, "");
  const stem = path.basename(base, path.extname(base)).replace(/[^a-zA-Z0-9\u4e00-\u9fa5_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64) || "asset";
  return `${stem}${ext}`;
}

function readAssetsManifest(): LocalAssetRecord[] {
  ensureWorkbenchDirs();
  if (!existsSync(ASSETS_MANIFEST_PATH)) return [];
  try {
    const parsed = JSON.parse(readFileSync(ASSETS_MANIFEST_PATH, "utf8")) as { assets?: LocalAssetRecord[] };
    return Array.isArray(parsed.assets) ? parsed.assets : [];
  } catch {
    return [];
  }
}

function writeAssetsManifest(assets: LocalAssetRecord[]): void {
  ensureWorkbenchDirs();
  writeFileSync(
    ASSETS_MANIFEST_PATH,
    JSON.stringify({ schemaVersion: 1, updatedAt: new Date().toISOString(), assets }, null, 2) + "\n",
    "utf8"
  );
}

export function seedDefaultsIfNeeded(): void {
  ensureWorkbenchDirs();
  const defaultBrandPath = path.join(BRANDKITS_DIR, "vibe-obsidian.json");
  if (!existsSync(defaultBrandPath)) {
    const starter: BrandkitRecord = {
      id: "vibe-obsidian",
      name: "Vibe Obsidian (默认)",
      category: "Studio Default",
      description: "高对比深色演播室主题：琥珀金主色 + 青蓝强调色，专为产品发布与 CLI 演示优化。",
      appearance: "Dark",
      tags: ["studio", "default", "dark", "amber"],
      origin: "local",
      style: {
        background: "#090d16",
        surface: "#131a2a",
        foreground: "#f8fafc",
        primary: "#f59e0b",
        onPrimary: "#090d16",
        accent: "#38bdf8",
        headingFont: "Inter, -apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif",
        bodyFont: "Inter, -apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif",
        radius: "16px",
      },
    };
    writeFileSync(defaultBrandPath, JSON.stringify(starter, null, 2) + "\n", "utf8");
  }
  const starterGuide = path.join(MOTION_GUIDES_DIR, "workbench-quickstart.md");
  if (!existsSync(starterGuide)) {
    writeFileSync(
      starterGuide,
      [
        "# 本地视频工作台分镜拆解示例 (Motion.md)",
        "",
        "- 目标画幅：16:9 (1920×1080) / 9:16 (1080×1920)，30fps，8 秒（240 帧）",
        "- 模板选型：`BrandLaunchHypercut`（源自 `vibe-motion/skills`）",
        "- 素材来源：从 OpenMotion 素材库导入主视觉画面 + 品牌 Brand Kit",
        "",
        "## 分镜节奏",
        "1. `0–60f`：动能标题开场（检查第 20 帧静图排版）",
        "2. `56–136f`：主视觉画面 + 三大核心卖点卡片（检查第 95 帧静图留白）",
        "3. `132–187f`：核心数据背书卡（检查第 165 帧静图对比度）",
        "4. `184–240f`：品牌收尾 CTA Lockup（检查第 220 帧静图安全区）",
        ""
      ].join("\n"),
      "utf8"
    );
  }
}

function mirrorToRemotionPublic(storedPath: string, publicAssetName: string): void {
  mkdirSync(REMOTION_PUBLIC_ASSETS_DIR, { recursive: true });
  const dest = resolveConfinedPath(REMOTION_PUBLIC_ASSETS_DIR, publicAssetName);
  copyFileSync(storedPath, dest);
}

export function listLocalAssets(params: { category?: string; q?: string; tag?: string } = {}): LocalAssetRecord[] {
  seedDefaultsIfNeeded();
  const all = readAssetsManifest().filter((a) => existsSync(a.storedPath));
  const q = (params.q || "").trim().toLowerCase();
  const category = (params.category || "all").toLowerCase();
  const tag = (params.tag || "").trim().toLowerCase();
  return all.filter((item) => {
    if (category !== "all" && item.category !== category) return false;
    if (tag && !item.tags.some((t) => t.toLowerCase() === tag)) return false;
    if (q) {
      const hay = `${item.title} ${item.filename} ${item.tags.join(" ")} ${item.provenance?.parentMotionName || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function getLocalAssetById(id: string): LocalAssetRecord | null {
  return readAssetsManifest().find((a) => a.id === id) ?? null;
}

export async function saveLocalAssetFromBuffer(opts: {
  filename: string;
  buffer: Buffer;
  title?: string;
  tags?: string[];
  source?: AssetSource;
  provenance?: LocalAssetRecord["provenance"];
}): Promise<LocalAssetRecord> {
  ensureWorkbenchDirs();
  const id = `ast-${randomUUID().slice(0, 10)}`;
  const cleanName = sanitizeFilename(opts.filename);
  const ext = path.extname(cleanName) || ".bin";
  const publicAssetName = `${id}${ext}`;
  const storedPath = resolveConfinedPath(ASSETS_DIR, publicAssetName);
  writeFileSync(storedPath, opts.buffer);
  mirrorToRemotionPublic(storedPath, publicAssetName);
  const probe = await probeMediaFile(storedPath);
  const now = new Date().toISOString();
  const record: LocalAssetRecord = {
    id,
    title: (opts.title || path.basename(cleanName, ext)).trim(),
    filename: cleanName,
    storedPath,
    publicAssetName,
    mediaUrl: `/media/assets/${encodeURIComponent(publicAssetName)}`,
    remotionStaticRef: `static:workbench-assets/${publicAssetName}`,
    category: probe.category,
    mimeType: probe.mimeType,
    tags: Array.from(new Set([...(opts.tags || []), probe.category])),
    source: opts.source || "local-upload",
    provenance: opts.provenance,
    probe,
    createdAt: now,
    updatedAt: now,
  };
  const existing = readAssetsManifest();
  existing.unshift(record);
  writeAssetsManifest(existing);
  return record;
}

export async function importOpenMotionLocalAsset(openMotionAssetId: string): Promise<LocalAssetRecord> {
  const omAsset = getOpenMotionLocalAssetById(openMotionAssetId);
  if (!omAsset) {
    throw new Error(`OpenMotion local asset not found: ${openMotionAssetId}`);
  }
  const existing = readAssetsManifest();
  const dup = existing.find((a) => a.provenance?.originId === omAsset.id && existsSync(a.storedPath));
  if (dup) {
    mirrorToRemotionPublic(dup.storedPath, dup.publicAssetName);
    return dup;
  }
  const buf = readFileSync(omAsset.absPath);
  return await saveLocalAssetFromBuffer({
    filename: omAsset.filename,
    buffer: buf,
    title: omAsset.title,
    tags: ["openmotion", ...omAsset.tags],
    source: "openmotion-local",
    provenance: {
      originId: omAsset.id,
      originRelPath: omAsset.relPath,
      parentMotionId: omAsset.parentMotionId,
      parentMotionName: omAsset.parentMotionName,
    },
  });
}

export async function importOpenMotionLiveAssetById(liveAssetId: string, title?: string): Promise<LocalAssetRecord> {
  const { buffer, filename } = await downloadOpenMotionLiveAsset(liveAssetId);
  return await saveLocalAssetFromBuffer({
    filename,
    buffer,
    title: title || `OpenMotion Live · ${liveAssetId}`,
    tags: ["openmotion-live"],
    source: "openmotion-api",
    provenance: { originId: liveAssetId },
  });
}

export async function scanLocalAssetsDirectory(): Promise<{ added: number; total: number }> {
  ensureWorkbenchDirs();
  const existing = readAssetsManifest();
  const knownPaths = new Set(existing.map((a) => path.resolve(a.storedPath)));
  let added = 0;
  for (const ent of readdirSync(ASSETS_DIR, { withFileTypes: true })) {
    if (!ent.isFile() || ent.name.startsWith(".")) continue;
    const full = path.join(ASSETS_DIR, ent.name);
    if (knownPaths.has(path.resolve(full))) continue;
    const { category } = classifyFileExt(full);
    if (category === "other") continue;
    const id = `ast-${randomUUID().slice(0, 10)}`;
    const ext = path.extname(ent.name).toLowerCase();
    const publicAssetName = `${id}${ext}`;
    mirrorToRemotionPublic(full, publicAssetName);
    const probe = await probeMediaFile(full);
    const now = new Date().toISOString();
    existing.unshift({
      id,
      title: path.basename(ent.name, ext),
      filename: ent.name,
      storedPath: full,
      publicAssetName,
      mediaUrl: `/media/assets/${encodeURIComponent(publicAssetName)}`,
      remotionStaticRef: `static:workbench-assets/${publicAssetName}`,
      category: probe.category,
      mimeType: probe.mimeType,
      tags: ["local-scan", probe.category],
      source: "local-scan",
      probe,
      createdAt: now,
      updatedAt: now,
    });
    added += 1;
  }
  if (added > 0) writeAssetsManifest(existing);
  return { added, total: existing.length };
}

export function updateLocalAssetMeta(id: string, patch: { title?: string; tags?: string[] }): LocalAssetRecord | null {
  const list = readAssetsManifest();
  const idx = list.findIndex((a) => a.id === id);
  if (idx < 0) return null;
  const current = list[idx];
  const updated: LocalAssetRecord = {
    ...current,
    title: typeof patch.title === "string" && patch.title.trim() ? patch.title.trim() : current.title,
    tags: Array.isArray(patch.tags) ? Array.from(new Set(patch.tags.map((t) => t.trim()).filter(Boolean))) : current.tags,
    updatedAt: new Date().toISOString(),
  };
  list[idx] = updated;
  writeAssetsManifest(list);
  return updated;
}

export function deleteLocalAsset(id: string): boolean {
  const list = readAssetsManifest();
  const found = list.find((a) => a.id === id);
  if (!found) return false;
  const next = list.filter((a) => a.id !== id);
  writeAssetsManifest(next);
  try {
    if (existsSync(found.storedPath)) rmSync(found.storedPath, { force: true });
    const pub = resolveConfinedPath(REMOTION_PUBLIC_ASSETS_DIR, found.publicAssetName);
    if (existsSync(pub)) rmSync(pub, { force: true });
  } catch {}
  return true;
}

/**
 * Materialize any asset reference passed inside template props into remotion/public/workbench-assets/*
 * so Remotion headless CLI renders cleanly without needing an external HTTP server.
 */
export async function materializeAssetRefForRemotion(rawValue: unknown): Promise<string> {
  if (typeof rawValue !== "string") return "";
  const val = rawValue.trim();
  if (!val) return "";
  if (val.startsWith("static:") || val.startsWith("http://") || val.startsWith("https://") || val.startsWith("data:")) {
    return val;
  }
  if (val.startsWith("asset:")) {
    const asset = getLocalAssetById(val.slice("asset:".length));
    if (!asset) return "";
    mirrorToRemotionPublic(asset.storedPath, asset.publicAssetName);
    return asset.remotionStaticRef;
  }
  if (val.startsWith("om-local-")) {
    const imported = await importOpenMotionLocalAsset(val);
    return imported.remotionStaticRef;
  }
  if (val.startsWith("/media/assets/")) {
    const publicName = decodeURIComponent(val.slice("/media/assets/".length));
    const stored = resolveConfinedPath(ASSETS_DIR, publicName);
    if (existsSync(stored)) {
      mirrorToRemotionPublic(stored, publicName);
      return `static:workbench-assets/${publicName}`;
    }
    return "";
  }
  if (val.startsWith("/api/openmotion/local-file?")) {
    const u = new URL(`http://local${val}`);
    const rel = u.searchParams.get("rel");
    if (rel) {
      const abs = resolveOpenMotionLocalFile(rel);
      if (existsSync(abs)) {
        const hash = Buffer.from(rel).toString("base64url").slice(0, 18);
        const ext = path.extname(abs).toLowerCase() || ".bin";
        const pubName = `om-${hash}${ext}`;
        mirrorToRemotionPublic(abs, pubName);
        return `static:workbench-assets/${pubName}`;
      }
    }
    return "";
  }
  return val;
}

// --- Brandkits (Local + 152 OpenMotion Brand Kits) ---

export function listAllBrandkits(params: { origin?: string; q?: string; appearance?: string } = {}): BrandkitRecord[] {
  seedDefaultsIfNeeded();
  const localKits: BrandkitRecord[] = [];
  for (const ent of readdirSync(BRANDKITS_DIR, { withFileTypes: true })) {
    if (!ent.isFile() || !ent.name.endsWith(".json")) continue;
    try {
      const parsed = JSON.parse(readFileSync(path.join(BRANDKITS_DIR, ent.name), "utf8")) as BrandkitRecord;
      localKits.push({ ...parsed, origin: "local" });
    } catch {}
  }
  const omKits: BrandkitRecord[] = getOpenMotionLocalIndex().brandkits;
  const merged = [...localKits, ...omKits];
  const q = (params.q || "").trim().toLowerCase();
  const origin = (params.origin || "all").toLowerCase();
  const appearance = (params.appearance || "all").toLowerCase();
  return merged.filter((k) => {
    if (origin !== "all" && k.origin !== origin) return false;
    if (appearance !== "all" && k.appearance.toLowerCase() !== appearance) return false;
    if (q) {
      const hay = `${k.name} ${k.category} ${k.description} ${k.tags.join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function saveLocalBrandkit(kit: BrandkitRecord): BrandkitRecord {
  ensureWorkbenchDirs();
  const safeId = kit.id.replace(/[^a-zA-Z0-9_-]+/g, "-").toLowerCase() || `brand-${Date.now()}`;
  const record: BrandkitRecord = { ...kit, id: safeId, origin: "local" };
  const dest = resolveConfinedPath(BRANDKITS_DIR, `${safeId}.json`);
  writeFileSync(dest, JSON.stringify(record, null, 2) + "\n", "utf8");
  return record;
}

export function importOpenMotionBrandkit(id: string): BrandkitRecord {
  const om = getOpenMotionBrandkitById(id);
  if (!om) throw new Error(`OpenMotion brandkit not found: ${id}`);
  return saveLocalBrandkit({ ...om, origin: "local" });
}

// --- Motion.md Guides ---

export function listMotionGuides(): MotionGuideRecord[] {
  seedDefaultsIfNeeded();
  const out: MotionGuideRecord[] = [];
  for (const ent of readdirSync(MOTION_GUIDES_DIR, { withFileTypes: true })) {
    if (!ent.isFile() || !ent.name.endsWith(".md")) continue;
    const full = path.join(MOTION_GUIDES_DIR, ent.name);
    const content = readFileSync(full, "utf8");
    const titleLine = content.split("\n").find((l) => l.startsWith("# "));
    out.push({
      slug: ent.name.replace(/\.md$/i, ""),
      title: titleLine ? titleLine.slice(2).trim() : ent.name,
      filePath: full,
      updatedAt: new Date().toISOString(),
      content,
    });
  }
  return out;
}

export function saveMotionGuide(opts: { slug: string; content: string }): MotionGuideRecord {
  ensureWorkbenchDirs();
  const slug = opts.slug.replace(/[^a-zA-Z0-9_-]+/g, "-").toLowerCase() || `guide-${Date.now()}`;
  const dest = resolveConfinedPath(MOTION_GUIDES_DIR, `${slug}.md`);
  writeFileSync(dest, opts.content, "utf8");
  const titleLine = opts.content.split("\n").find((l) => l.startsWith("# "));
  return {
    slug,
    title: titleLine ? titleLine.slice(2).trim() : slug,
    filePath: dest,
    updatedAt: new Date().toISOString(),
    content: opts.content,
  };
}

export function importOpenMotionReferenceGuide(templateId: string): MotionGuideRecord {
  const ref = readOpenMotionReferenceMarkdown(templateId);
  if (!ref) throw new Error(`OpenMotion reference not found: ${templateId}`);
  return saveMotionGuide({ slug: templateId, content: ref.markdown });
}
