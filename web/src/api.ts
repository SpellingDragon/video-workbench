export interface MediaProbe {
  path: string;
  relativePath: string;
  sizeBytes: number;
  sha256: string;
  mimeType: string;
  category: "image" | "video" | "audio" | "other";
  formatName?: string;
  durationSec?: number;
  bitRate?: number;
  width?: number;
  height?: number;
  fps?: number;
  videoCodec?: string;
  pixelFormat?: string;
  audioCodec?: string;
  sampleRate?: number;
  channels?: number;
}

export interface LocalAsset {
  id: string;
  title: string;
  filename: string;
  mediaUrl: string;
  remotionStaticRef: string;
  category: "image" | "video" | "audio" | "other";
  mimeType: string;
  tags: string[];
  source: string;
  provenance?: { originId?: string; originRelPath?: string; parentMotionName?: string };
  probe: MediaProbe;
  createdAt: string;
}

export interface OpenMotionLocalAsset {
  id: string;
  title: string;
  filename: string;
  relPath: string;
  category: "image" | "video" | "audio" | "other";
  mimeType: string;
  sizeBytes: number;
  collection: string;
  parentMotionName?: string;
  tags: string[];
  previewUrl: string;
  source: "openmotion-local";
}

export interface OpenMotionReference {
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
}

export interface Brandkit {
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

export interface TemplateField {
  key: string;
  label: string;
  type: "text" | "textarea" | "stringList" | "range" | "boolean";
  min?: number;
  max?: number;
  step?: number;
}

export interface TemplateSlot {
  key: string;
  label: string;
  accepts: string[];
  description: string;
}

export interface TemplateMeta {
  id: string;
  name: string;
  enName: string;
  vibeSource: string;
  category: string;
  description: string;
  fps: number;
  durationInFrames: number;
  reviewFrames: number[];
  aspects: string[];
  defaultProps: Record<string, unknown>;
  assetSlots: TemplateSlot[];
  fields: TemplateField[];
}

export interface RenderJob {
  id: string;
  kind: "still" | "video";
  compositionId: string;
  templateId: string;
  aspectKey: string;
  frame?: number;
  status: "running" | "completed" | "failed";
  relativePath?: string;
  previewUrl?: string;
  probe?: MediaProbe;
  stillReviewIds?: string[];
  durationMs?: number;
  error?: string;
  createdAt: string;
  finishedAt?: string;
}

export interface DoctorReport {
  ready: boolean;
  checkedAt: string;
  workbenchRoot: string;
  runtime: {
    nodeVersion: string;
    pnpm: { ok: boolean; version?: string };
    ffmpeg: { ok: boolean; version?: string };
    ffprobe: { ok: boolean; version?: string };
    browserExecutable: string | null;
    remotionCliReady: boolean;
  };
  vibeMotion: { templateCount: number; compositionCount: number };
  openMotion: {
    localCheckout: {
      cloned: boolean;
      counts: {
        totalMediaAssets: number;
        brandkits: number;
        motionReferences: number;
        byCategory: Record<string, number>;
      };
    };
    liveApi: {
      apiUrl: string;
      hasToken: boolean;
      reachable: boolean;
      mcpReachable: boolean;
      mcpToolCount?: number;
      error?: string;
    };
  };
}

async function reqJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  doctor: () => reqJson<DoctorReport>("/api/doctor"),
  templates: () => reqJson<{ templates: TemplateMeta[]; compositions: unknown[] }>("/api/templates"),
  localAssets: (params: { category?: string; q?: string } = {}) => {
    const sp = new URLSearchParams();
    if (params.category && params.category !== "all") sp.set("category", params.category);
    if (params.q) sp.set("q", params.q);
    return reqJson<{ total: number; items: LocalAsset[] }>(`/api/assets?${sp}`);
  },
  uploadAsset: async (file: File, title?: string, tags?: string) => {
    const fd = new FormData();
    fd.append("file", file);
    if (title) fd.append("title", title);
    if (tags) fd.append("tags", tags);
    return reqJson<{ ok: boolean; asset: LocalAsset }>("/api/assets/upload", { method: "POST", body: fd });
  },
  scanAssets: () => reqJson<{ added: number; total: number }>("/api/assets/scan", { method: "POST" }),
  deleteAsset: (id: string) => reqJson<{ ok: boolean }>(`/api/assets/${encodeURIComponent(id)}`, { method: "DELETE" }),
  openMotionLocalAssets: (params: { category?: string; q?: string; limit?: number; offset?: number } = {}) => {
    const sp = new URLSearchParams();
    if (params.category && params.category !== "all") sp.set("category", params.category);
    if (params.q) sp.set("q", params.q);
    sp.set("limit", String(params.limit ?? 48));
    sp.set("offset", String(params.offset ?? 0));
    return reqJson<{ total: number; items: OpenMotionLocalAsset[] }>(`/api/openmotion/local-assets?${sp}`);
  },
  openMotionReferences: (q = "", limit = 30) => {
    const sp = new URLSearchParams({ limit: String(limit) });
    if (q) sp.set("q", q);
    return reqJson<{ total: number; items: OpenMotionReference[] }>(`/api/openmotion/references?${sp}`);
  },
  openMotionRefMarkdown: (templateId: string) =>
    reqJson<{ templateId: string; title: string; markdown: string }>(`/api/openmotion/references/${encodeURIComponent(templateId)}/markdown`),
  importOpenMotionAsset: (assetId: string, mode: "local" | "live" = "local") =>
    reqJson<{ ok: boolean; asset: LocalAsset }>("/api/assets/import-openmotion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assetId, mode }),
    }),
  importOpenMotionGuide: (templateId: string) =>
    reqJson<{ ok: boolean }>(`/api/motion-guides/import-openmotion/${encodeURIComponent(templateId)}`, { method: "POST" }),
  saveOpenMotionConfig: (apiUrl: string, apiToken: string) =>
    reqJson<{ apiUrl: string; hasToken: boolean; live: DoctorReport["openMotion"]["liveApi"] }>("/api/openmotion/config", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiUrl, apiToken }),
    }),
  refreshOpenMotion: () => reqJson<{ ok: boolean }>("/api/openmotion/refresh", { method: "POST" }),
  brandkits: (params: { origin?: string; q?: string; appearance?: string } = {}) => {
    const sp = new URLSearchParams();
    if (params.origin && params.origin !== "all") sp.set("origin", params.origin);
    if (params.appearance && params.appearance !== "all") sp.set("appearance", params.appearance);
    if (params.q) sp.set("q", params.q);
    return reqJson<{ total: number; items: Brandkit[] }>(`/api/brandkits?${sp}`);
  },
  importOpenMotionBrandkit: (id: string) =>
    reqJson<{ ok: boolean; brandkit: Brandkit }>(`/api/brandkits/import-openmotion/${encodeURIComponent(id)}`, { method: "POST" }),
  renders: () => reqJson<{ total: number; items: RenderJob[] }>("/api/renders"),
  renderStill: (payload: { compositionId: string; frames: number[]; props: Record<string, unknown>; scale?: number }) =>
    reqJson<{ ok: boolean; stills: RenderJob[] }>("/api/renders/still", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  renderVideo: (payload: { compositionId: string; props: Record<string, unknown>; stillReviewIds?: string[]; outName?: string }) =>
    reqJson<{ ok: boolean; job: RenderJob }>("/api/renders/video", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
};
