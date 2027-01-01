# video-workbench — Agent & Contributor Guidelines

This repository is a local-first video workbench combining **OpenMotion** (asset library, Brand Kits, Motion.md guides) with **Vibe Motion / Remotion** (parameterized programmatic video templates).

## Key directories

- `server/src/` — Hono API server, OpenMotion dual-mode bridge (`services/openmotion-bridge.ts`), asset & brandkit store (`services/asset-store.ts`), workspace-confined render engine (`services/render-engine.ts`).
- `remotion/templates/` — Vibe Motion template registry (`catalog.js`), Zod schemas, asset slots, and React components.
- `web/src/` — React + Vite + Tailwind v4 + `@remotion/player` local web UI.
- `scripts/workbench-cli.ts` — CLI entry (`pnpm workbench ...`) for DSH and other coding agents.
- `skills/video-workbench/SKILL.md` — Reusable Skill instructions for DeepSeek Harness.

## Remotion authoring rules (MUST follow)

1. **Deterministic frame-driven animation only**: compute every animated value from `useCurrentFrame()`, `interpolate()`, `spring()`, and `<Sequence>`. Never use CSS `transition`, `@keyframes`, wall-clock time (`Date.now()`), or unseeded randomness — Remotion renders frames in parallel and out of order.
2. **Media resolution**: always resolve image/audio/video URLs with `resolveMediaSrc()` from `remotion/templates/mediaUrl.js` so the same component works in both `@remotion/player` and headless Remotion CLI renders.
3. **Responsive layout**: read `width` and `height` from `useVideoConfig()` and support both `16x9` and `9x16` aspect presets registered in `catalog.js`.
4. **Keep Zod versions aligned**: `zod` must remain pinned to the exact version expected by the installed Remotion version (currently `4.3.6` for Remotion `4.0.438`).

## Still-first review loop

When producing a video for a user:

1. Run `pnpm workbench doctor` and `pnpm workbench list`.
2. Search/bind OpenMotion or local assets (`pnpm workbench assets ...`, `import-openmotion`).
3. Render keyframe stills first: `pnpm workbench render-still --composition <id> --frames 20,95,220`.
4. Visually inspect the generated PNGs with an image-reading tool (check text overflow, contrast, cropping, whitespace).
5. Only after review, export MP4 (`pnpm workbench render-video`) and verify the emitted `.probe.json` (duration, resolution, codec, SHA-256).

## Repository boundaries

- Never commit `services/openmotion/`, `storage/`, `.cache/`, or `.env*` — `.gitignore` excludes them by design.
- All render outputs and file paths passed to `probe` must stay inside the workspace root (`resolveConfinedPath`).
