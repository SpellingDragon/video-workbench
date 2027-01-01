import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { WORKBENCH_ROOT } from "../config.ts";

const execFileAsync = promisify(execFile);

export type MediaCategory = "image" | "video" | "audio" | "other";

export interface MediaProbeResult {
  path: string;
  relativePath: string;
  sizeBytes: number;
  sha256: string;
  mimeType: string;
  category: MediaCategory;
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

const EXT_INFO: Record<string, { mime: string; category: MediaCategory }> = {
  ".png": { mime: "image/png", category: "image" },
  ".jpg": { mime: "image/jpeg", category: "image" },
  ".jpeg": { mime: "image/jpeg", category: "image" },
  ".webp": { mime: "image/webp", category: "image" },
  ".gif": { mime: "image/gif", category: "image" },
  ".svg": { mime: "image/svg+xml", category: "image" },
  ".avif": { mime: "image/avif", category: "image" },
  ".mp4": { mime: "video/mp4", category: "video" },
  ".mov": { mime: "video/quicktime", category: "video" },
  ".webm": { mime: "video/webm", category: "video" },
  ".mkv": { mime: "video/x-matroska", category: "video" },
  ".mp3": { mime: "audio/mpeg", category: "audio" },
  ".wav": { mime: "audio/wav", category: "audio" },
  ".m4a": { mime: "audio/mp4", category: "audio" },
  ".aac": { mime: "audio/aac", category: "audio" },
  ".ogg": { mime: "audio/ogg", category: "audio" },
  ".flac": { mime: "audio/flac", category: "audio" },
};

export function classifyFileExt(filePath: string): { mimeType: string; category: MediaCategory } {
  const ext = path.extname(filePath).toLowerCase();
  const found = EXT_INFO[ext];
  return found ? { mimeType: found.mime, category: found.category } : { mimeType: "application/octet-stream", category: "other" };
}

export async function computeSha256(filePath: string): Promise<string> {
  return await new Promise((resolve, reject) => {
    const hash = createHash("sha256");
    const stream = createReadStream(filePath);
    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("error", reject);
    stream.on("end", () => resolve(hash.digest("hex")));
  });
}

function parseFraction(rate?: string): number | undefined {
  if (!rate) return undefined;
  const [n, d] = rate.split("/").map(Number);
  if (!Number.isFinite(n)) return undefined;
  if (!Number.isFinite(d) || d === 0) return n > 0 ? Number(n.toFixed(3)) : undefined;
  const val = n / d;
  return val > 0 && val < 240 ? Number(val.toFixed(3)) : undefined;
}

export async function probeMediaFile(filePath: string): Promise<MediaProbeResult> {
  const info = await stat(filePath);
  const sha256 = await computeSha256(filePath);
  const { mimeType, category } = classifyFileExt(filePath);
  const relativePath = path.relative(WORKBENCH_ROOT, filePath);

  const base: MediaProbeResult = {
    path: filePath,
    relativePath,
    sizeBytes: info.size,
    sha256,
    mimeType,
    category,
  };

  if (mimeType === "image/svg+xml") {
    try {
      const svgText = await readFile(filePath, "utf8");
      const vb = svgText.match(/viewBox=["']\s*[\d.-]+\s+[\d.-]+\s+([\d.]+)\s+([\d.]+)\s*["']/i);
      if (vb) {
        base.width = Math.round(Number(vb[1]));
        base.height = Math.round(Number(vb[2]));
      }
    } catch {}
    return base;
  }

  try {
    const { stdout } = await execFileAsync("ffprobe", [
      "-v", "quiet",
      "-print_format", "json",
      "-show_format",
      "-show_streams",
      filePath,
    ]);
    const parsed = JSON.parse(stdout) as {
      format?: { format_name?: string; duration?: string; bit_rate?: string };
      streams?: Array<{
        codec_type?: string;
        codec_name?: string;
        width?: number;
        height?: number;
        avg_frame_rate?: string;
        r_frame_rate?: string;
        pix_fmt?: string;
        sample_rate?: string;
        channels?: number;
      }>;
    };
    if (parsed.format) {
      base.formatName = parsed.format.format_name;
      const dur = Number(parsed.format.duration);
      if (Number.isFinite(dur) && dur > 0) base.durationSec = Number(dur.toFixed(3));
      const br = Number(parsed.format.bit_rate);
      if (Number.isFinite(br) && br > 0) base.bitRate = Math.round(br);
    }
    const vStream = parsed.streams?.find((s) => s.codec_type === "video");
    const aStream = parsed.streams?.find((s) => s.codec_type === "audio");
    if (vStream) {
      base.videoCodec = vStream.codec_name;
      base.width = vStream.width;
      base.height = vStream.height;
      base.pixelFormat = vStream.pix_fmt;
      base.fps = parseFraction(vStream.avg_frame_rate) ?? parseFraction(vStream.r_frame_rate);
    }
    if (aStream) {
      base.audioCodec = aStream.codec_name;
      const sr = Number(aStream.sample_rate);
      if (Number.isFinite(sr) && sr > 0) base.sampleRate = sr;
      base.channels = aStream.channels;
    }
  } catch {
    // Keep basic stat + sha256 if ffprobe cannot decode a given format
  }
  return base;
}
