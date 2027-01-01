<div align="center">

<img src="docs/assets/readme-banner.jpg" width="100%" alt="Video Workbench — Sunlit Atelier" />

# 🎬 Video Workbench

**A local-first video workbench pairing the OpenMotion Asset Library with Vibe Motion / Remotion Templates.**

Bright, editorial "Sunlit Film Atelier" aesthetic · Shared deterministic frame-driven engine for humans and AI agents.

[简体中文](README.md) · [**⏱️ 3-Minute Quickstart**](#-3-minute-quickstart) · [**🎬 Self-Rendered Promo**](#-self-rendered-promo-dogfooding) · [**🤖 Agent & DSH**](#-agent--dsh-integration)

[![CI](https://github.com/SpellingDragon/video-workbench/actions/workflows/ci.yml/badge.svg)](https://github.com/SpellingDragon/video-workbench/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/SpellingDragon/video-workbench?color=FF5A36)](https://github.com/SpellingDragon/video-workbench/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node >= 22.18](https://img.shields.io/badge/Node-%3E%3D22.18-339933?logo=node.js&logoColor=white)](https://nodejs.org/)

</div>

---

## 🎬 Self-Rendered Promo (Dogfooding)

Eat our own dog food: the GIF below, the full promotional MP4, all posters, and every UI screenshot in this README were produced **by Video Workbench itself** — using our own Remotion templates, CLI render pipeline, and CDP screenshot script. Zero third-party stock footage, images, or copyrighted music (the soundtrack is synthesized mathematically in `scripts/render-promo.mjs`).

<div align="center">
<img src="docs/assets/promo-preview.gif" width="880" alt="BrandLaunchHypercut 8s preview rendered by this repository" />
<br/><br/>
<a href="docs/assets/promo.mp4"><b>▶ Watch the full 22.8s 1080p Promo MP4 (with original soundtrack)</b></a>
</div>

The full promo combines three template renders (`BrandLaunchHypercut`, `CliTyperDemo`, `FisheyeFocusCallout`) with a camera push-in over a real UI screenshot, crossfaded via FFmpeg and scored with procedurally synthesized Rhodes-style chords. Reproduce it anytime:

```bash
pnpm start            # in one terminal (or with a running server on :4310)
pnpm render:promo     # renders clips -> captures UI -> assembles MP4 + GIF + posters
```

---

## ⏱️ 3-Minute Quickstart

> **No Docker and no OpenMotion repository clone required.** All templates ship with original vector demo artwork so they render beautifully right after `pnpm install`.

**Prerequisites:** Node.js `>= 22.18`, pnpm `>= 10`, `ffmpeg` + `ffprobe` on `PATH`, Chrome/Chromium.

```bash
git clone https://github.com/SpellingDragon/video-workbench.git
cd video-workbench
pnpm install
pnpm build:web
pnpm start
```

Open **http://127.0.0.1:4310**, or run in a second terminal:

```bash
pnpm --silent workbench render-still --composition BrandLaunchHypercut-16x9 --frames 20,95,165,220 --props-file examples/brand-launch-props.json --scale 0.75
pnpm --silent workbench render-video --composition BrandLaunchHypercut-16x9 --props-file examples/brand-launch-props.json --out my-first-video.mp4
```

---

## 🖥️ Real Interface Previews

| Template Studio | Asset Drawer (OpenMotion Bridge) |
| --- | --- |
| ![Studio](docs/assets/ui-studio.jpg) | ![Assets](docs/assets/ui-assets.jpg) |
| **Brand Kit Book (152+ OpenMotion Brand Kits)** | **Review & Delivery (ffprobe + SHA-256)** |
| ![Brand Kits](docs/assets/ui-brandkits.jpg) | ![Review](docs/assets/ui-review.jpg) |

## ✨ Highlights

- **Decoupled assets & templates**: typed asset slots materialized into Remotion `static:` files at render time so preview and headless MP4 renders match.
- **Dual-mode OpenMotion bridge**: zero-Docker local indexing of ~1,473 usable media files (LFS pointers auto-skipped), 152 Brand Kits and 287 Motion.md guides; optional live `/motion-api/assets` + `/mcp` mode.
- **Zod-driven Vibe Motion templates**: register one schema and get Web controls, `@remotion/player` preview, CLI options, and Remotion Studio entries in both `16:9` and `9:16`.
- **Still-first review loop**: inspect keyframe stills first, then export MP4 with an automatic `ffprobe` + SHA-256 `.probe.json` report, all confined inside the workspace.

Unlock the full OpenMotion library with `pnpm bootstrap:openmotion` and restart `pnpm start`.

## 🤖 Agent & DSH Integration

CLI commands: `pnpm --silent workbench <doctor|list|render-still|render-video|probe>`.

Install the bundled DeepSeek Harness Skill (enforces visual still review via `read_image` before video export):

```bash
mkdir -p ~/.dsh/skills
cp -R "$PWD/skills/video-workbench" ~/.dsh/skills/
```

See [README.md](README.md) (中文详细文档), [CONTRIBUTING.md](CONTRIBUTING.md), and [AGENTS.md](AGENTS.md) for full CLI flags and template authoring rules.

## License & Third-Party Terms

- Source code and original SVG artwork: **[MIT License](LICENSE)**.
- **Remotion** is governed by the [Remotion License](https://www.remotion.dev/license).
- OpenMotion (Apache-2.0) is cloned on demand and not vendored. See [NOTICE](NOTICE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
