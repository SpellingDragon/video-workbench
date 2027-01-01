// Convert Remotion 'static:' refs into browser URLs served by Vite / Hono static server
export function toBrowserUrl(value: string | undefined | null): string {
  if (!value || typeof value !== "string") return "";
  const v = value.trim();
  if (v.startsWith("static:")) {
    return "/" + v.slice("static:".length).replace(/^\/+/, "");
  }
  if (v.startsWith("asset:") || v.startsWith("om-local-")) return "";
  return v;
}

export function dedupeBrandkits<T extends { id: string; name: string; origin: string }>(kits: T[]): T[] {
  const seen = new Map<string, T>();
  for (const k of kits) {
    const prev = seen.get(k.id);
    if (!prev || (prev.origin !== "local" && k.origin === "local")) {
      seen.set(k.id, k);
    }
  }
  return Array.from(seen.values());
}
