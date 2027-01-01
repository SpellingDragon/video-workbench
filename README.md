<div align="center">
<img src="docs/assets/readme-banner.jpg" width="100%" alt="日光胶片 · 视频工作台" />

[![CI](https://github.com/SpellingDragon/video-workbench/actions/workflows/ci.yml/badge.svg)](https://github.com/SpellingDragon/video-workbench/actions/workflows/ci.yml) [![Release](https://img.shields.io/github/v/release/SpellingDragon/video-workbench?color=FF5A36)](https://github.com/SpellingDragon/video-workbench/releases) [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE) [![Node >= 22.18](https://img.shields.io/badge/Node-%3E%3D22.18-339933?logo=node.js&logoColor=white)](https://nodejs.org/)

**OpenMotion 素材库 × Vibe Motion（Remotion）模板库的本地视频工作台。** 热燕麦纸色「日光胶片」视觉，人与 Agent 共用同一套帧驱动渲染引擎。

[快速开始](#-3-分钟快速上手) · [宣传片](#-宣传片) · [界面预览](#-界面预览) · [模板](#-模板库) · [接入 Agent](#-接入-agent) · [English](README.en.md)
</div>

---

## ⏱️ 3 分钟快速上手

需要 Node.js ≥ 22.18、pnpm ≥ 10、`ffmpeg`/`ffprobe` 和本机 Chrome。模板内置原创画稿，零配置即可出片。

```bash
git clone https://github.com/SpellingDragon/video-workbench.git
cd video-workbench
pnpm install
pnpm build:web
pnpm start
```

打开 <http://127.0.0.1:4310>，在演播室改文案、换色卡，依次点击 **抽关键帧静图 → 导出 MP4**；或在终端运行：

```bash
# 抽 4 帧关键静图
pnpm --silent workbench render-still --composition BrandLaunchHypercut-16x9 --frames 20,95,165,220 --props-file examples/brand-launch-props.json --scale 0.75

# 导出 1080p MP4（自动生成 .probe.json 核验报告）
pnpm --silent workbench render-video --composition BrandLaunchHypercut-16x9 --props-file examples/brand-launch-props.json --out demo.mp4
```

小提示：端口冲突时用 `WORKBENCH_PORT=4311 pnpm start`；未找到 FFmpeg 时 `brew install ffmpeg`（macOS）。

## 🎬 宣传片

<div align="center">
<img src="docs/assets/promo-preview.gif" width="860" alt="品牌快剪模板宣传片预览" />
<br/><br/>
<a href="docs/assets/promo.mp4"><b>▶ 播放 22.8 秒完整高清宣传片（1080p · 配乐）</b></a>
</div>

以上动图与宣传片由本仓库自身的模板和脚本渲染混剪而成，配乐由代码实时合成。启动服务后运行 `pnpm render:promo` 即可重新生成全部宣传素材与界面截图（脚本：[scripts/render-promo.mjs](scripts/render-promo.mjs)）。

## 🖥️ 界面预览

| 模板演播室 | 素材抽屉 |
| --- | --- |
| ![模板演播室](docs/assets/ui-studio.jpg) | ![素材抽屉](docs/assets/ui-assets.jpg) |
| **品牌色卡册** | **审片与成片室** |
| ![品牌色卡册](docs/assets/ui-brandkits.jpg) | ![审片与成片室](docs/assets/ui-review.jpg) |

## 🧩 模板库

三套模板均支持 `16:9` 横屏与 `9:16` 竖屏，使用 Zod Schema 声明参数和素材槽位。

| 品牌快剪 `BrandLaunchHypercut` | 终端打字 `CliTyperDemo` | 推镜聚焦 `FisheyeFocusCallout` |
| --- | --- | --- |
| ![BrandLaunchHypercut](docs/assets/template-brand-launch.jpg) | ![CliTyperDemo](docs/assets/template-cli-typer.jpg) | ![FisheyeFocusCallout](docs/assets/template-fisheye.jpg) |

## ✨ 特点

- **素材与模板解耦**：图片、音频与 Brand Kit 通过槽位绑定，换素材不改动画代码。
- **双模 OpenMotion 桥接**：默认直连本地 `library/`（约 1,473 项媒体、152 套 Brand Kit、287 份 Motion.md 分镜），也可联动 Docker 版的实时 API 与 MCP。
- **先静帧后渲染**：先抽关键帧检查构图与留白，再导出 MP4，并用 `ffprobe` + SHA-256 核验产物。
- **Agent 友好**：提供受限在工作区内的 CLI 工具与可直接安装的 DSH `SKILL.md`。

## 🤖 接入 Agent

在 `video-workbench` 目录下使用 `pnpm --silent workbench <命令>`：

| 命令 | 作用 |
| --- | --- |
| `doctor` / `list` | 环境诊断 / 列出全部模板、槽位与 Composition |
| `render-still` / `render-video` | 抽关键帧静图 / 渲染 MP4 并输出元数据报告 |
| `probe` | `ffprobe` + SHA-256 校验指定文件 |
| `assets` / `brandkits` | 检索 OpenMotion 素材与 Brand Kit |

挂载到 DeepSeek Harness（`SKILL.md` 会引导 Agent 先看静帧再导出）：

```bash
mkdir -p ~/.dsh/skills
cp -R skills/video-workbench ~/.dsh/skills/
```

## 📦 进阶：接入 OpenMotion 素材库

```bash
# 浅克隆 OpenMotion 到本地（关闭 Git LFS）
pnpm bootstrap:openmotion
pnpm start
```

如需使用 OpenMotion 实时服务，启动 Docker 后在「素材抽屉 → 实时 API / MCP」中填写服务地址即可。

---

开发指南见 [CONTRIBUTING.md](CONTRIBUTING.md) 与 [AGENTS.md](AGENTS.md)；Remotion 工程调试可运行 `pnpm remotion:studio`。

MIT License · 第三方许可说明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
