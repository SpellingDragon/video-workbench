<div align="center">

<img src="docs/assets/readme-banner.jpg" width="100%" alt="日光胶片 · 视频工作台" />

# 🎬 Video Workbench

**OpenMotion 素材库 × Vibe Motion（Remotion）模板库的本地优先视频工作台**

明亮通透的「日光胶片 · Sunlit Atelier」编辑部风格 · 人与 AI Agent 共用同一套帧驱动渲染引擎

[**⏱️ 3 分钟快速上手**](#-3-分钟快速上手) · [**🎬 自产宣传片**](#-自产宣传片dogfooding-门面) · [**🖥️ 实机界面**](#-实机界面预览) · [**🤖 Agent 接入**](#-接入-ai-agentdeepseek-harness--claude-code--codex) · [English](README.en.md)

[![CI](https://github.com/SpellingDragon/video-workbench/actions/workflows/ci.yml/badge.svg)](https://github.com/SpellingDragon/video-workbench/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/SpellingDragon/video-workbench?color=FF5A36)](https://github.com/SpellingDragon/video-workbench/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node >= 22.18](https://img.shields.io/badge/Node-%3E%3D22.18-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Remotion 4](https://img.shields.io/badge/Remotion-4.0.438-2B4EFF)](https://www.remotion.dev/)
[![DSH Skill](https://img.shields.io/badge/DeepSeek%20Harness-Skill%20Ready-FF5A36)](skills/video-workbench/SKILL.md)

</div>

---

## 🎨 设计语言：日光胶片 · Sunlit Atelier

我们不喜欢千篇一律的深色后台模板。Video Workbench 采用一套有独立审美主张的暖色编辑部视觉：

- **纸张与油墨**：暖燕麦纸色（`#F6F2EA`）为底、米白纸卡（`#FFFDF8`）承载内容、清晰的油墨黑描边（`#1E1E1E`）勾勒轮廓；
- **三原色点睛**：朱红珊瑚（`#FF5A36`）做主动作、群青蓝（`#2B4EFF`）做信息强调、向日葵黄（`#FFC83D`）做贴纸与标签，配硬边偏移投影（offset shadow）带出胶片与版画质感；
- **字体与符号**：中文宋体 / 西文衬线大标题（`Songti SC` / `Georgia`）搭配等宽帧号字体，融入胶片齿孔带、套准十字线和杂志封面式非对称构图。

这套色卡（`sunlit-atelier`）就是**所有模板的默认色卡**——装好不换任何配置，出来的第一帧就是这个风格。

---

## ⏱️ 3 分钟快速上手

> **零 Docker、零 OpenMotion 仓库克隆也能出片**：模板内置了本项目原创的矢量演示画稿（随包分发在 `demo-assets/` 中），装好依赖立刻能渲染出漂亮成片。解锁完整 OpenMotion 素材库是第 4 分钟的进阶动作。
>
> **实测耗时**（macOS Apple Silicon + 本地 Chrome 实测）：安装依赖约 40–80s、前端构建约 2s、抽 4 张关键帧静图约 20–25s、导出完整 8 秒 1080p MP4 并做 `ffprobe` 校验约 **26s**。全程约 **2 分钟**。

**环境要求**：Node.js `>= 22.18`、pnpm `>= 10`、`ffmpeg` + `ffprobe` 在 `PATH` 中、本机 Chrome/Chromium（macOS 缺 FFmpeg 可 `brew install ffmpeg`）。

```bash
# 1. 克隆并安装（约 60s）
git clone https://github.com/SpellingDragon/video-workbench.git
cd video-workbench
pnpm install

# 2. 构建并启动本地工作台（约 10s）
pnpm build:web
pnpm start
```

浏览器打开 **<http://127.0.0.1:4310>**，任选一种方式在 1 分钟内拿到成片：

- **方式 A · 浏览器点点点**：默认打开「模板演播室」，播放器会直接停在构图完整的 `F20` 海报帧 → 在右侧改文案或点击左下角色卡换配色 → 点击底部蓝色 **「1. 抽关键帧静图」** 抽 4 帧实时静图 → 在「审片与成片」页确认无误后点 **「导出当前模板 MP4」**，并查看自动生成的 `ffprobe` 与 SHA-256 核验卡。
- **方式 B · 终端命令行**：另开一个终端直接运行：

```bash
# 先抽 4 帧关键静图审片（输出在 storage/renders/stills/）
pnpm --silent workbench render-still --composition BrandLaunchHypercut-16x9 --frames 20,95,165,220 --props-file examples/brand-launch-props.json --scale 0.75

# 审片满意后导出 1080p MP4（自动写入同名 .probe.json 核验报告）
pnpm --silent workbench render-video --composition BrandLaunchHypercut-16x9 --props-file examples/brand-launch-props.json --out my-first-video.mp4
```

<details>
<summary>🩹 踩坑急救小卡片（点击展开）</summary>

| 问题 | 解决办法 |
| --- | --- |
| 端口 `4310` 被占用 | `WORKBENCH_PORT=4311 pnpm start` |
| 找不到 `ffmpeg` / `ffprobe` | `brew install ffmpeg`（macOS）或 `sudo apt install ffmpeg`（Linux） |
| Chrome 路径非默认 | 在命令前加 `REMOTION_BROWSER_EXECUTABLE="/path/to/chrome"` |
| Zod 版本警告 | 不要单独升级 `zod`，必须保持与 Remotion 匹配的精确版本（当前 `4.3.6`） |
| 前端开发热更新 | 开两个终端分别运行 `pnpm dev:server` 与 `pnpm dev:web`（Vite 端口 `:5173`） |

</details>

---

## 🎬 自产宣传片（Dogfooding 门面）

> **Eat your own dog food.** 下面这段动图、完整宣传片 MP4、三张模板海报和界面截图，**全部是用 video-workbench 自己的模板、CLI 和渲染流水线做出来的**——没有套用外部模板，没有用第三方版权音乐或素材。

<div align="center">
<img src="docs/assets/promo-preview.gif" width="880" alt="BrandLaunchHypercut 模板 8 秒宣传片动图（由本项目 Remotion 模板直接渲染）" />
<br/>
<sub>▲ 内嵌动图直接取自 `BrandLaunchHypercut` 模板的 8 秒渲染成片（下方可观看带配乐的 22.8 秒完整版宣传片）</sub>
</div>

### 🎞️ 观看完整 22.8 秒高清宣传片（带原创配乐）

<div align="center">
<a href="docs/assets/promo.mp4"><img src="docs/assets/template-brand-launch.jpg" width="640" alt="点击播放完整宣传片" /><br/><b>▶ 点击在 GitHub 内置播放器观看完整宣传片 MP4（22.8s · 1920×1080 · H.264 + AAC）</b></a>
<br/>
或直接下载 Release 附件：[📦 video-workbench-promo.mp4（含配乐高清版）](https://github.com/SpellingDragon/video-workbench/releases/latest)
</div>

这条 22.8 秒的宣传片是如何由本项目「自产」出来的：

| 时间段 | 画面内容 | 制作方式（全部用本项目工具） |
| --- | --- | --- |
| `0–8.0s` | 四幕品牌发布片（杂志封面 → 素材拆解 → `1,473+` 数据 → CTA） | `BrandLaunchHypercut-16x9` Remotion 模板直出（`pnpm workbench render-video`） |
| `7.4–11.0s` | 真实 Web 工作台界面镜头缓慢推近 | Chrome CDP 截取本地 `:4310` 真实界面 + FFmpeg `zoompan` 推镜 |
| `10.4–17.4s` | Agent CLI 打字与流水线状态演示 | `CliTyperDemo-16x9` Remotion 模板直出 |
| `16.8–22.8s` | 分镜节拍看板峰值光学聚焦特写 | `FisheyeFocusCallout-16x9` Remotion 模板直出 |
| 转场与声音 | 0.6s 交叉淡入淡出 + 温暖电钢琴和弦伴奏 | FFmpeg `xfade` 串联 + `scripts/render-promo.mjs` 内纯数学正弦谐波合成原创配乐 |

### 🔁 一行命令复刻 README 里的宣传片与截图

脚本 [scripts/render-promo.mjs](scripts/render-promo.mjs) 只用 Node 内置模块（原生 `WebSocket` 走 CDP、`fetch`、`child_process`）+ 本机 Chrome 与 FFmpeg，零第三方 npm 依赖：

```bash
# 先确保工作台服务已启动（另一个终端运行 pnpm start）
pnpm render:promo

# 只想重新截当前 Web 界面的 4 张 Retina 图：
pnpm render:promo -- --only-screenshots

# 模板片段已经渲染过，只想换界面截图后重新混剪（约 25s）：
node scripts/render-promo.mjs --reuse-clips
```

演示画稿源文件也都是原创矢量 SVG（输出在 `remotion/public/demo-assets/`：`launch-hero.png` 素材抽屉海报、`storyboard-board.png` 分镜节拍看板、`brand-mark.png` 棱镜太阳标），因此版权归本项目所有、可自由二次修改使用。

---

## 🖥️ 实机界面预览

以下 4 张图均来自本地运行的工作台界面真实截图（非设计稿）。

| 模板演播室 · 海报缩略片库 + 胶片齿孔预览框 + 分镜缩略图 | 素材抽屉 · 直连 OpenMotion 1,473 项素材一键导入 |
| --- | --- |
| ![模板演播室](docs/assets/ui-studio.jpg) | ![素材抽屉](docs/assets/ui-assets.jpg) |
| **品牌色卡册 · 153 套 Brand Kit 字体与配色实样预览** | **审片与成片室 · 带齿孔联系表 + ffprobe / SHA-256 核验卡** |
| ![品牌色卡册](docs/assets/ui-brandkits.jpg) | ![审片与成片室](docs/assets/ui-review.jpg) |

## 🧩 内置 Vibe Motion 模板画廊

| 品牌产品发布快剪 `BrandLaunchHypercut` | CLI 终端打字 `CliTyperDemo` | 分镜推镜聚焦 `FisheyeFocusCallout` |
| --- | --- | --- |
| ![BrandLaunchHypercut](docs/assets/template-brand-launch.jpg) | ![CliTyperDemo](docs/assets/template-cli-typer.jpg) | ![FisheyeFocusCallout](docs/assets/template-fisheye.jpg) |
| 杂志封面式非对称开场、微倾斜胶片海报卡、色卡编号卖点与数据大字，4 幕快剪（`16:9` / `9:16`，240 帧） | 明亮打字机纸卡、逐字命令键入、四步流水线进度条与成片预览卡（`16:9` / `9:16`，210 帧） | 取景器准星推镜锁定任意焦点 `(focusX, focusY)` + 白底朱红投影标注卡（`16:9` / `9:16`，180 帧） |

运行 `pnpm remotion:studio` 可直接在官方 Remotion Studio 里对帧曲线做精细调整。

---

## ✨ 核心能力一览

| 特点 | 说明 |
| --- | --- |
| **素材与模板彻底解耦** | 模板只声明槽位（如 `heroImage`、`bgmAudio`）。槽位引用支持 `static:`（内置静态素材）、`asset:<id>`（本地已导入素材）、`om-local-*`（OpenMotion 素材）与 HTTP 链接，渲染前自动物化到 Remotion `public/`，保证预览与导出一致。 |
| **双模 OpenMotion 桥接** | **本地直连模式（零 Docker）**索引克隆仓库的 `library/`（约 **1,473 项可用媒体**并自动过滤 Git LFS 指针桩、**152 套 Brand Kit**、**287 份 Motion.md 拆解**）；**实时模式**对接 `/motion-api/assets` 与 Streamable HTTP `/mcp`。 |
| **Zod 参数化模板注册表** | 一次注册 Zod Schema，自动生成 Web 表单控件、`@remotion/player` 实时预览、CLI 渲染参数与 Remotion Studio 配置。 |
| **「先静帧、后渲染」闭环** | 先抽关键帧静图做视觉检查（人眼或 Agent `read_image`），再导出 MP4；每次导出自动写入 `ffprobe` + SHA-256 `.probe.json` 报告。 |
| **严格工作区路径隔离** | 所有渲染与探测文件路径经 `resolveConfinedPath` 限制在仓库目录内，拒绝路径穿越。 |

### 解锁完整 OpenMotion 素材库（第 4 分钟）

```bash
# 浅克隆 OpenMotion 到 services/openmotion/（自动关闭 Git LFS）
pnpm bootstrap:openmotion
# 更新上游：pnpm bootstrap:openmotion -- --update

pnpm start   # 重启或点界面右上角刷新，即可在「素材抽屉」浏览全部 OpenMotion 素材与色卡
```

如需连接 OpenMotion 官方 Docker 实时服务（Postgres + Redis + S3 + Model Gateway），运行 `cd services/openmotion/deploy && docker compose up -d`，然后在「素材抽屉 → 实时 API / MCP」填入地址与 Token。

---

## 🤖 接入 AI Agent（DeepSeek Harness / Claude Code / Codex）

5 个核心受限工具与辅助命令（建议管道处理 JSON 时加 `--silent` 抑制 pnpm 横幅）：

| 命令 | 职责 |
| --- | --- |
| `pnpm --silent workbench doctor` | 检查 Node、Chrome、ffmpeg/ffprobe、Remotion CLI 与 OpenMotion 状态 |
| `pnpm --silent workbench list` | 列出全部模板 Zod 默认值、字段、素材槽位与 Composition ID |
| `pnpm --silent workbench render-still` | 抽取单帧或多帧静图并做尺寸探测 |
| `pnpm --silent workbench render-video` | 渲染 MP4 并自动输出 `ffprobe` + SHA-256 `.probe.json` |
| `pnpm --silent workbench probe` | 校验工作区内任意音视频产物元数据与哈希 |
| `pnpm --silent workbench assets` / `brandkits` | 检索并导入 OpenMotion 素材、参考分镜与 Brand Kit |

挂载 DSH Skill（强制 Agent 先用 `read_image` 看静帧再导出）：

```bash
# 全局用户级（所有 DSH 项目可用）
mkdir -p ~/.dsh/skills
cp -R /你的路径/video-workbench/skills/video-workbench ~/.dsh/skills/

# 或项目级（在项目根目录执行，写入 .dsh/skills/）
mkdir -p .dsh/skills
cp -R /你的路径/video-workbench/skills/video-workbench .dsh/skills/
```

`SKILL.md` 内使用 `pnpm --dir <WB_ROOT> workbench ...` 调用，在任意项目目录的会话中都能正确找到工作台执行。

## 🏗️ 架构速览

```text
OpenMotion 素材库 (本地 library/ + 实时 API/MCP)    Vibe Motion 模板库 (Remotion + Zod)
                    │                                    │
                    └────────────────┬───────────────────┘
                                     ▼
                  server/ · Hono 本地服务（工作区受限）
                  • 槽位物化  • ffprobe/SHA-256  • Range 媒体流
                     │                        │
         web/ 日光胶片 Web 工作台      scripts/workbench-cli.ts + SKILL.md
         (@remotion/player 实时预览)     (Agent 5 工具三段式审片闭环)
```

添加新模板只需 3 步：在 `remotion/templates/` 写帧驱动组件 → 在 [catalog.js](remotion/templates/catalog.js) 注册 Zod Schema 与字段/槽位元数据 → 在 [index.js](remotion/templates/index.js) 映射组件。前端、预览和 CLI 自动识别。

## 🤝 参与贡献、Roadmap 与许可证

- **Issue 标签体系**：已配置 `template` / `template-request` / `vibe-motion` / `openmotion` / `render-pipeline` / `web-ui` / `agent-workflow` 等彩色标签与结构化 Issue/PR 模板，欢迎参与！详见 [CONTRIBUTING.md](CONTRIBUTING.md) 与 [AGENTS.md](AGENTS.md)。
- **下一步 Roadmap**：
  - [ ] 将 `render-video` 的 `--still-ids` 升级为代码级硬门禁（目前由 `SKILL.md` 与 UI 流程强约束）
  - [ ] 封装为原生 DSH Bundle 插件（Cordis `ctx.tools` + 侧边栏面板）
  - [ ] 继续移植更多明亮风格的 Vibe Motion 模板与字幕能力
- **许可证**：
  - 本项目源码与原创 SVG 画稿基于 **[MIT License](LICENSE)**。
  - **Remotion** 引擎受 [Remotion License](https://www.remotion.dev/license) 约束（超过免费规模门槛的企业需购买商业许可），不受 MIT 覆盖。
  - OpenMotion（Apache-2.0）由用户本地按需克隆；若你在自己作品中使用了 OpenMotion 库内媒体素材，请自行确认其上游许可。详见 [NOTICE](NOTICE) 与 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
