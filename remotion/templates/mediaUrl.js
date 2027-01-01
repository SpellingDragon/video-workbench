import { staticFile } from "remotion";

// Resolve static: / http(s): media refs for both Player and headless renders
export function resolveMediaSrc(value) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("static:")) {
    return staticFile(trimmed.slice("static:".length).replace(/^\/+/, ""));
  }
  return trimmed;
}
