import { staticFile } from "remotion";

/**
 * Resolve an asset URL consistently across @remotion/player (Web Workbench)
 * and headless Remotion CLI (still / render).
 */
export function resolveMediaSrc(value) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("static:")) {
    return staticFile(trimmed.slice("static:".length).replace(/^\/+/, ""));
  }
  return trimmed;
}
