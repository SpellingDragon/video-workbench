<div align="center">

# 🎬 Video Workbench

**A local-first video workbench combining the OpenMotion Asset Library with Vibe Motion / Remotion Templates.**

Decoupling assets, brand kits, and code-driven motion templates — serving both human visual orchestration and verifiable Agent rendering loops.

[简体中文](README.md) · English

[![CI](https://github.com/SpellingDragon/video-workbench/actions/workflows/ci.yml/badge.svg)](https://github.com/SpellingDragon/video-workbench/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE) [![Node >= 22.18](https://img.shields.io/badge/Node-%3E%3D22.18-339933?logo=node.js&logoColor=white)](https://nodejs.org/) [![Remotion](https://img.shields.io/badge/Remotion-4.0.438-0b84f3)](https://www.remotion.dev/)

</div>

---

## Why Video Workbench?

- **[OpenMotion](https://github.com/nexu-io/openmotion)** brings a rich asset library, **152 Brand Kits**, and **287 `Motion.md` recreation guides**, but its native rendering engine is HTML / HyperFrames.
- **[Vibe Motion](https://github.com/vibe-motion/skills)** (`create-vibe-motion` + community skills) excels at **Remotion**-based procedural templates and motion recreation, but lacks an integrated local asset library and management UI.
- **Video Workbench** bridges them: OpenMotion for assets and brand systems, Vibe Motion / Remotion for parameterized templates and rendering, and a local Web workbench plus a workspace-confined CLI + Skill loop for AI agents (such as DeepSeek Harness, Claude Code, and Codex).

## Rendered Previews

| BrandLaunchHypercut (Frame 95, OpenMotion asset + Agentic Brand Kit) | CliTyperDemo (Frame 150) |
| --- | --- |
| ![BrandLaunchHypercut](docs/assets/brand-launch-f95.jpg) | ![CliTyperDemo](docs/assets/cli-typer-f150.jpg) |

## Quick Start

**Prerequisites:** Node.js `>= 22.18`, pnpm `>= 10`, `ffmpeg` + `ffprobe` on `PATH`, and Chrome/Chromium (local Chrome or Remotion-managed headless shell).

```bash
git clone https://github.com/SpellingDragon/video-workbench.git
cd video-workbench
pnpm install
pnpm build:web
pnpm start
```

Open **http://127.0.0.1:4310**.

To unlock the full OpenMotion local asset index (~1,473 media files, 152 Brand Kits, and 287 reference guides) without needing Docker:

```bash
pnpm bootstrap:openmotion
# Restart `pnpm start` (or click refresh in the UI top-right bar).
```

For OpenMotion's live HTTP API & MCP mode, start its Docker stack via `cd services/openmotion/deploy && docker compose up -d`, then configure its URL/Token in **Assets → OpenMotion Live API / MCP**.

## Agent & CLI Pipeline (Still-First)

```bash
pnpm workbench doctor
pnpm workbench list
pnpm workbench render-still --composition BrandLaunchHypercut-16x9 --frames 20,95,165,220 --props-file examples/brand-launch-props.json
pnpm workbench render-video --composition BrandLaunchHypercut-16x9 --props-file examples/brand-launch-props.json --out demo.mp4
pnpm workbench probe --file storage/renders/videos/demo.mp4
```

Every render path is confined to the repository directory. Exported MP4s are automatically verified with `ffprobe` and SHA-256 (`.probe.json`).

### Installing the Skill into DeepSeek Harness (DSH)

Copy `skills/video-workbench` into either your project's `.dsh/skills/` directory or the user-level `~/.dsh/skills/` directory (both are scanned by DSH's official `skill-filesystem` provider). The Skill enforces inspecting keyframe stills with an image-reading tool before exporting full videos.

## Built-in Vibe Motion Templates

- `BrandLaunchHypercut` — 4-beat launch promo (inspired by `brand-launch-video-star`), hero/secondary images, logo, BGM, and Brand Kit theming.
- `CliTyperDemo` — Terminal prompt typing + streaming logs + optional output preview image (inspired by `claude-typer`).
- `FisheyeFocusCallout` — Configurable optical push-in focus, vignette, scanlines, and callout card (inspired by `fisheye-motion`).

Each template is registered for both `16x9` and `9x16` via a Zod schema in `remotion/templates/catalog.js`. See [AGENTS.md](AGENTS.md) for authoring rules and [README.md](README.md) for the full Chinese guide.

## License & Third-Party Terms

- Workbench source code is released under the **[MIT License](LICENSE)**.
- **Remotion** itself is governed by the [Remotion License](https://www.remotion.dev/license) (free for individuals and small companies; Company License required above its threshold).
- **OpenMotion** is Apache-2.0 and cloned locally on demand (not vendored into git history); bundled media and brand kits may carry their own upstream licenses.
- Full details: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
