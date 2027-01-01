<div align="center">

# 🎬 Video Workbench

**A local-first video workbench pairing the OpenMotion Asset Library with Vibe Motion / Remotion Templates.**

Visual template orchestration for humans in the browser; a verifiable still-first render pipeline for AI agents like DeepSeek Harness, Claude Code, and Codex.

[**⏱️ 3-Minute Quickstart**](#-3-minute-quickstart) · [**✨ Highlights**](#-highlights) · [**🤖 Agent & DSH Integration**](#-agent--dsh-integration) · [简体中文](README.md)

[![CI](https://github.com/SpellingDragon/video-workbench/actions/workflows/ci.yml/badge.svg)](https://github.com/SpellingDragon/video-workbench/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/SpellingDragon/video-workbench?color=10b981)](https://github.com/SpellingDragon/video-workbench/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node >= 22.18](https://img.shields.io/badge/Node-%3E%3D22.18-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Remotion 4](https://img.shields.io/badge/Remotion-4.0.438-0b84f3)](https://www.remotion.dev/)

<img src="docs/assets/hero-pure-code-f95.jpg" width="920" alt="Default pure-code rendered hero frame" /><br/>
<sub>▲ Rendered straight from default template props — zero external image assets required</sub>

</div>

---

## ✨ Highlights

| Feature | What it means |
| --- | --- |
| **1. Decoupled assets & templates** | Templates declare typed asset slots (`heroImage`, `bgmAudio`, `brandLogo`...). Slot references (`asset:<id>`, `om-local-*`, HTTP URLs) are materialized into Remotion `public/` and resolved via `static:` at render time, so `@remotion/player` preview and headless MP4 renders match pixel-for-pixel. |
| **2. Dual-mode OpenMotion bridge (Docker optional)** | **Local-direct mode** indexes a local shallow clone of OpenMotion (`~1,473` usable media files with Git LFS pointer stubs auto-filtered, **152 Brand Kits**, **287 Motion.md guides**). **Live mode** connects to OpenMotion's `/motion-api/assets` and Streamable HTTP `/mcp` endpoints. |
| **3. Zod-driven Vibe Motion registry** | Built on the `create-vibe-motion` scaffold. Define a Zod schema once and get Web form controls, live `@remotion/player` preview, CLI tools, and Remotion Studio compositions — for both `16:9` and `9:16` aspects. |
| **4. Still-first review & verifiable output** | Render keyframe stills first for visual review (human or multimodal `read_image`), then export MP4 and automatically verify with `ffprobe` + SHA-256 into a `.probe.json` report. |
| **5. Workspace-confined Agent tooling** | Five core CLI operations (`doctor`, `list`, `render-still`, `render-video`, `probe`) with strict path confinement (`resolveConfinedPath`), plus a ready-to-install DSH `SKILL.md`. |

---

## ⏱️ 3-Minute Quickstart

> **No Docker and no OpenMotion repository clone required** for these first 3 minutes — the built-in templates draw clean fallback visuals in pure code. Measured on Apple Silicon + local Chrome: install ~40–80s, web build ~3s, 4 review stills ~20–25s, and a full 8-second 1080p MP4 render + ffprobe verification in **~26s**.

**Prerequisites:** Node.js `>= 22.18`, pnpm `>= 10`, `ffmpeg` + `ffprobe` on `PATH`, and Chrome/Chromium.

```bash
# Verify prerequisites
node -v && pnpm -v && ffmpeg -version | head -n 1

# 1. Clone & install (~60s)
git clone https://github.com/SpellingDragon/video-workbench.git
cd video-workbench
pnpm install

# 2. Build & launch the Web workbench (~10s)
pnpm build:web
pnpm start
```

Open **http://127.0.0.1:4310**:

- **In the browser**: Edit titles on the right, click a Brand Kit swatch on the left, then click **「1. 抽关键帧静图」** (render 4 review stills) and **「确认静帧无误 · 导出 MP4」** (export verified MP4).
- **In the terminal** (run in a second terminal):

```bash
# Render 4 keyframe stills for visual review (~25s)
pnpm --silent workbench render-still --composition BrandLaunchHypercut-16x9 --frames 20,95,165,220 --props-file examples/brand-launch-props.json --scale 0.75

# Once reviewed, export the 1080p MP4 + .probe.json report (~26s)
pnpm --silent workbench render-video --composition BrandLaunchHypercut-16x9 --props-file examples/brand-launch-props.json --out my-first-video.mp4
```

**Quick troubleshooting**

| Symptom | Fix |
| --- | --- |
| Port `4310` in use | `WORKBENCH_PORT=4311 pnpm start` |
| Missing `ffmpeg` / `ffprobe` | `brew install ffmpeg` (macOS) or `sudo apt install ffmpeg` (Ubuntu) |
| Chrome not found | Prefix with `REMOTION_BROWSER_EXECUTABLE="/path/to/chrome"` |
| Zod version mismatch | Do not upgrade `zod` independently — keep it pinned to the exact version Remotion expects (`4.3.6` for Remotion `4.0.438`) |

---

## 🧩 Unlock the Full OpenMotion Asset Library (Minute 4+)

```bash
# Shallow-clone OpenMotion locally without Git LFS
pnpm bootstrap:openmotion

# Restart the server or click the refresh button in the UI
pnpm start
```

You can then browse ~1,473 media assets, 152 Brand Kits, and 287 `Motion.md` recreation guides inside the Web UI and bind them to template slots. For live API/MCP mode, run OpenMotion's Docker Compose stack from `services/openmotion/deploy` and configure its URL/Token in **Assets → OpenMotion 实时 API / MCP**.

## 🧩 Built-in Templates

- `BrandLaunchHypercut` — 4-beat launch promo (`BrandLaunchHypercut-16x9` / `-9x16`, 240 frames)
- `CliTyperDemo` — Terminal typing + streaming logs (`CliTyperDemo-16x9` / `-9x16`, 210 frames)
- `FisheyeFocusCallout` — Optical push-in focus + vignette + callout card (`FisheyeFocusCallout-16x9` / `-9x16`, 180 frames)

Run `pnpm remotion:studio` to open the official Remotion Studio for frame-level tweaking.

## 🤖 Agent & DSH Integration

Core CLI commands: `pnpm --silent workbench <doctor|list|render-still|render-video|probe>`. See the [Chinese README](README.md#-接入-ai-agentdeepseek-harness--claude-code--codex) for full flags.

To install the bundled DSH Skill so the agent always reviews stills before rendering videos:

```bash
# User-level installation (all DSH projects for this user)
mkdir -p ~/.dsh/skills
cp -R "$PWD/skills/video-workbench" ~/.dsh/skills/
```

## 🤝 Labels, Releases & Contributing

Issues use structured templates and labels (`template`, `template-request`, `openmotion`, `render-pipeline`, `web-ui`, `agent-workflow`, `vibe-motion`, etc.). See [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md).

## License & Third-Party Terms

- Workbench source code is MIT licensed ([LICENSE](LICENSE)).
- **Remotion** itself is licensed under the [Remotion License](https://www.remotion.dev/license) (free below its commercial threshold; Company License required above it).
- **OpenMotion** (Apache-2.0) is cloned on demand and not vendored into git. Screenshots depicting OpenMotion's HyperFrames `nyc-paris-flight` map carry **© OpenStreetMap contributors © CARTO** attribution — see [NOTICE](NOTICE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
