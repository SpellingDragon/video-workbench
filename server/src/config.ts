import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const WORKBENCH_ROOT = path.resolve(__dirname, "../..");
export const STORAGE_ROOT = path.join(WORKBENCH_ROOT, "storage");
export const ASSETS_DIR = path.join(STORAGE_ROOT, "assets");
export const BRANDKITS_DIR = path.join(STORAGE_ROOT, "brandkits");
export const MOTION_GUIDES_DIR = path.join(STORAGE_ROOT, "motion-guides");
export const RENDERS_STILLS_DIR = path.join(STORAGE_ROOT, "renders", "stills");
export const RENDERS_VIDEOS_DIR = path.join(STORAGE_ROOT, "renders", "videos");
export const MANIFESTS_DIR = path.join(STORAGE_ROOT, "manifests");
export const REMOTION_DIR = path.join(WORKBENCH_ROOT, "remotion");
export const REMOTION_PUBLIC_ASSETS_DIR = path.join(REMOTION_DIR, "public", "workbench-assets");
export const OPENMOTION_DIR = path.join(WORKBENCH_ROOT, "services", "openmotion");
export const OPENMOTION_LIBRARY_DIR = path.join(OPENMOTION_DIR, "library");
export const WEB_DIST_DIR = path.join(WORKBENCH_ROOT, "web", "dist");

export const SERVER_HOST = process.env.WORKBENCH_HOST || "127.0.0.1";
export const SERVER_PORT = Number(process.env.WORKBENCH_PORT || 4310);

const OPENMOTION_CONFIG_PATH = path.join(MANIFESTS_DIR, "openmotion-config.json");

export interface OpenMotionRuntimeConfig {
  apiUrl: string;
  apiToken: string;
}

export function ensureWorkbenchDirs(): void {
  for (const dir of [
    STORAGE_ROOT,
    ASSETS_DIR,
    BRANDKITS_DIR,
    MOTION_GUIDES_DIR,
    RENDERS_STILLS_DIR,
    RENDERS_VIDEOS_DIR,
    MANIFESTS_DIR,
    REMOTION_PUBLIC_ASSETS_DIR,
  ]) {
    mkdirSync(dir, { recursive: true });
  }
}

export function loadOpenMotionConfig(): OpenMotionRuntimeConfig {
  ensureWorkbenchDirs();
  let saved: Partial<OpenMotionRuntimeConfig> = {};
  if (existsSync(OPENMOTION_CONFIG_PATH)) {
    try {
      saved = JSON.parse(readFileSync(OPENMOTION_CONFIG_PATH, "utf8")) as Partial<OpenMotionRuntimeConfig>;
    } catch {
      saved = {};
    }
  }
  return {
    apiUrl: (process.env.OPENMOTION_API_URL || saved.apiUrl || "http://127.0.0.1:3000").replace(/\/+$/, ""),
    apiToken: process.env.OPENMOTION_API_TOKEN || saved.apiToken || "",
  };
}

export function saveOpenMotionConfig(next: Partial<OpenMotionRuntimeConfig>): OpenMotionRuntimeConfig {
  const current = loadOpenMotionConfig();
  const merged: OpenMotionRuntimeConfig = {
    apiUrl: (next.apiUrl ?? current.apiUrl).trim().replace(/\/+$/, ""),
    apiToken: (next.apiToken ?? current.apiToken).trim(),
  };
  writeFileSync(OPENMOTION_CONFIG_PATH, JSON.stringify(merged, null, 2) + "\n", "utf8");
  return merged;
}

export function resolveConfinedPath(baseDir: string, candidate: string): string {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.isAbsolute(candidate)
    ? path.resolve(candidate)
    : path.resolve(resolvedBase, candidate);
  const rel = path.relative(resolvedBase, resolvedTarget);
  if (rel.startsWith("..") || path.isAbsolute(rel)) {
    throw new Error(`Path escapes workspace boundary (${resolvedBase}): ${candidate}`);
  }
  return resolvedTarget;
}

export function resolveBrowserExecutable(): string | null {
  const candidates = [
    process.env.REMOTION_BROWSER_EXECUTABLE,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/usr/bin/chromium",
    "/usr/bin/google-chrome",
  ].filter((v): v is string => Boolean(v && v.trim()));
  for (const c of candidates) {
    if (existsSync(c)) return c;
  }
  return null;
}
