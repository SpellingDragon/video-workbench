# Contributing to Video Workbench

Thanks for your interest in contributing!

## Local development

1. Fork and clone the repository, then install dependencies with `pnpm install`.
2. (Optional) Fetch the OpenMotion library locally with `pnpm bootstrap:openmotion`.
3. Run the backend and frontend dev servers in two terminals for HMR:
   ```bash
   pnpm dev:server   # Hono API on http://127.0.0.1:4310
   pnpm dev:web      # Vite dev server on http://127.0.0.1:5173 (proxies /api & /media to 4310)
   ```
4. Before submitting a pull request, run:
   ```bash
   pnpm typecheck
   pnpm build:web
   pnpm workbench list
   ```

## Template contribution checklist

- Follow all rules in [AGENTS.md](AGENTS.md) (deterministic frame-driven animation, `resolveMediaSrc`, responsive `16:9` + `9:16` layouts).
- Provide a complete Zod schema with sensible defaults in `remotion/templates/catalog.js` so a brand-new user can render the template immediately with zero external assets.
- Declare meaningful `reviewFrames` for still-first visual review and describe every `assetSlot` clearly.
- Test rendering real stills (`pnpm workbench render-still`) and visually inspect them before opening a PR.

## Issue & PR labels

Maintainers apply one type label (`bug`, `enhancement`, `documentation`, `template`), optional module labels (`openmotion`, `render-pipeline`, `web-ui`, `agent-workflow`), and ecosystem labels (`vibe-motion`, `template-request`) where applicable. Use structured forms under `.github/ISSUE_TEMPLATE/` to auto-apply the right labels.

## Privacy & repository hygiene

Never commit `storage/`, `.env*`, local tokens, or `services/openmotion/` — they are gitignored on purpose.
