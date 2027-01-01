<div align="center">
<img src="docs/assets/readme-banner.jpg" width="100%" alt="Video Workbench — Sunlit Atelier" />

[![CI](https://github.com/SpellingDragon/video-workbench/actions/workflows/ci.yml/badge.svg)](https://github.com/SpellingDragon/video-workbench/actions/workflows/ci.yml) [![Release](https://img.shields.io/github/v/release/SpellingDragon/video-workbench?color=FF5A36)](https://github.com/SpellingDragon/video-workbench/releases) [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE) [![Node >= 22.18](https://img.shields.io/badge/Node-%3E%3D22.18-339933?logo=node.js&logoColor=white)](https://nodejs.org/)

**A local-first video workbench pairing the OpenMotion Asset Library with Vibe Motion (Remotion) templates.** Bright "Sunlit Atelier" aesthetic, powered by one deterministic frame-driven render engine for both humans and agents.

[Quickstart](#-3-minute-quickstart) · [Promo](#-promo) · [Screenshots](#-screenshots) · [Templates](#-templates) · [Agent Integration](#-agent-integration) · [简体中文](README.md)
</div>

---

## ⏱️ 3-Minute Quickstart

Requires Node.js ≥ 22.18, pnpm ≥ 10, `ffmpeg`/`ffprobe`, and Chrome/Chromium. Demo artwork is bundled, so templates render out of the box.

```bash
git clone https://github.com/SpellingDragon/video-workbench.git
cd video-workbench
pnpm install
pnpm build:web
pnpm start
```

Open <http://127.0.0.1:4310>, or run in another terminal:

```bash
pnpm --silent workbench render-still --composition BrandLaunchHypercut-16x9 --frames 20,95,165,220 --props-file examples/brand-launch-props.json --scale 0.75
pnpm --silent workbench render-video --composition BrandLaunchHypercut-16x9 --props-file examples/brand-launch-props.json --out demo.mp4
```

Tip: use `WORKBENCH_PORT=4311 pnpm start` if port 4310 is busy.

## 🎬 Promo

<div align="center">
<img src="docs/assets/promo-preview.gif" width="860" alt="Promo preview" />
<br/><br/>
<a href="docs/assets/promo.mp4"><b>▶ Watch the full 22.8s 1080p Promo (with soundtrack)</b></a>
</div>

Both the GIF and the full promo are rendered by this repository's own templates and `scripts/render-promo.mjs` (`pnpm render:promo`).

## 🖥️ Screenshots

| Template Studio | Asset Drawer |
| --- | --- |
| ![Studio](docs/assets/ui-studio.jpg) | ![Assets](docs/assets/ui-assets.jpg) |
| **Brand Kit Book** | **Review & Delivery** |
| ![Brand Kits](docs/assets/ui-brandkits.jpg) | ![Review](docs/assets/ui-review.jpg) |

## 🧩 Templates

All three templates support both `16:9` and `9:16` with Zod parameter schemas and typed asset slots.

| BrandLaunchHypercut | CliTyperDemo | FisheyeFocusCallout |
| --- | --- | --- |
| ![BrandLaunchHypercut](docs/assets/template-brand-launch.jpg) | ![CliTyperDemo](docs/assets/template-cli-typer.jpg) | ![FisheyeFocusCallout](docs/assets/template-fisheye.jpg) |

## ✨ Features

- **Decoupled assets & templates**: bind images, audio, and Brand Kits to typed slots without editing animation code.
- **Dual-mode OpenMotion bridge**: local `library/` indexing by default (~1,473 media assets, 152 Brand Kits, 287 Motion.md guides), plus live HTTP API and MCP support.
- **Still-first workflow**: review keyframe stills, then export MP4s verified with `ffprobe` and SHA-256.
- **Agent-ready**: workspace-confined CLI tools and an installable DeepSeek Harness `SKILL.md`.

## 🤖 Agent Integration

Run `pnpm --silent workbench <command>` inside `video-workbench`: `doctor`, `list`, `render-still`, `render-video`, `probe`, `assets`, `brandkits`.

Install the Skill into DeepSeek Harness:

```bash
mkdir -p ~/.dsh/skills
cp -R skills/video-workbench ~/.dsh/skills/
```

## 📦 OpenMotion Library

```bash
pnpm bootstrap:openmotion
pnpm start
```

---

MIT License · Third-party notices in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
