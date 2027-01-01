<div align="center">

# 🎬 Video Workbench

**OpenMotion 素材库 × Vibe Motion（Remotion）模板库的本地优先视频工作台**

让人通过 Web 可视化编排素材与动效，让 AI Agent 通过「先静帧审片、后渲染核验」的受限工具链稳定出片。

[**⏱️ 3 分钟快速上手**](#-3-分钟快速上手) · [**✨ 核心特点**](#-核心特点) · [**🧩 模板库**](#-内置-vibe-motion-模板与画幅矩阵) · [**🤖 Agent 接入**](#-接入-ai-agentdeepseek-harness--claude-code--codex) · [English](README.en.md)

[![CI](https://github.com/SpellingDragon/video-workbench/actions/workflows/ci.yml/badge.svg)](https://github.com/SpellingDragon/video-workbench/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/SpellingDragon/video-workbench?color=10b981)](https://github.com/SpellingDragon/video-workbench/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node >= 22.18](https://img.shields.io/badge/Node-%3E%3D22.18-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Remotion 4](https://img.shields.io/badge/Remotion-4.0.438-0b84f3)](https://www.remotion.dev/)
[![DSH Skill](https://img.shields.io/badge/DeepSeek%20Harness-Skill%20Ready-60a5fa)](skills/video-workbench/SKILL.md)

<img src="docs/assets/hero-pure-code-f95.jpg" width="920" alt="Video Workbench 默认参数纯代码渲染画面" /><br/>
<sub>▲ 默认参数纯代码直出（`BrandLaunchHypercut-16x9` 第 95 帧）：无需任何外部图片素材即可开箱出片</sub>

</div>

---

## ✨ 核心特点

如果你已经接触过 OpenMotion、Vibe Motion 或 DSH 视频插件，可能会发现它们各自只管一段：OpenMotion 素材丰富但原生走 HTML/HyperFrames；Vibe Motion 的 Remotion 模板出色但缺统一素材库；DSH 社区插件各有侧重。本项目把这三者缝合成一条完整闭环：

| 特点 | 具体表现 |
| --- | --- |
| **1. 素材与模板彻底解耦** | 模板只声明「素材槽位」（如 `heroImage`、`bgmAudio`），图片/音频可来自 OpenMotion 库、本地上传或本地目录扫描。槽位引用（`asset:<id>`、`om-local-*` 等）在渲染前自动物化到 Remotion `public/` 并改写为 `static:`，保证浏览器预览与无头导出画面完全一致。 |
| **2. 双模 OpenMotion 桥接（默认零 Docker）** | **本地直连模式**直接索引克隆仓库的 `library/`：约 **1,473 项真实可用媒体**（自动过滤未拉取的 Git LFS 指针桩）、**152 套 Brand Kit**、**287 份 `Motion.md` 灵感拆解**；**实时模式**对接 `/motion-api/assets` 与 Streamable HTTP `/mcp`，连接 Docker 版 OpenMotion 服务。 |
| **3. Vibe Motion Zod 参数化模板库** | 基于官方 `create-vibe-motion` 脚手架扩展。模板用 Zod Schema 声明参数与默认值——**一次注册，四处同时生效**：Web 参数表单、`@remotion/player` 实时预览、受限 CLI、Remotion Studio。内置 3 套帧驱动模板，全部支持 `16:9` 与 `9:16` 响应式切换。 |
| **4. 「先静帧、后渲染」可验证闭环** | 规范与界面强引导：先在转场前/中/后抽 2–4 帧静图做视觉审片（人眼检查或 Agent `read_image` 检查越界、留白、对比度），通过后再导出 MP4；每次导出自动运行 `ffprobe` 与 SHA-256 生成 `.probe.json` 元数据报告。 |
| **5. 严格工作区隔离的 Agent 工具** | 内置 5 个核心受限 CLI（`doctor` / `list` / `render-still` / `render-video` / `probe`）+ 开箱即用的 DSH `SKILL.md`；所有文件读写和导出路径都通过 `resolveConfinedPath` 锁死在仓库目录内，拒绝路径穿越。 |

---

## ⏱️ 3 分钟快速上手

> **承诺边界**：下面这条 3 分钟路径**不需要安装 Docker，也不需要克隆 OpenMotion 仓库**。模板自带纯代码绘制的兜底画面，装好依赖即可出片。解锁完整 OpenMotion 素材库是第 4 分钟的进阶动作（见下文）。
>
> **实测耗时参考**（macOS Apple Silicon + 本地 Chrome + Node 26 实测，非估算）：安装依赖约 40–80s、前端构建约 3s、抽取 4 张审片静帧约 20–25s、渲染完整 8 秒 MP4 并生成 `ffprobe` 报告约 **26s**。**全程合计约 90–120 秒**，预留 1 分钟网络余量。

### 开始前：确认基础环境（30 秒自检）

需要 **Node.js ≥ 22.18**、**pnpm ≥ 10**、**ffmpeg + ffprobe** 以及 **Chrome / Chromium**：

```bash
node -v && pnpm -v && ffmpeg -version | head -n 1 && ffprobe -version | head -n 1
```

- macOS 缺 FFmpeg 时：`brew install ffmpeg`（已安装 Chrome 浏览器即可被自动识别）。
- Ubuntu/Debian 缺环境时：`sudo apt update && sudo apt install -y ffmpeg chromium-browser`。

### Step 1 · 克隆与安装（约 60 秒）

```bash
git clone https://github.com/SpellingDragon/video-workbench.git
cd video-workbench
pnpm install
```

> 国内网络若 npm 较慢，可使用镜像加速：`pnpm install --registry=https://registry.npmmirror.com`。

### Step 2 · 构建并启动工作台（约 10 秒）

```bash
pnpm build:web
pnpm start
```

终端出现 `Server listening on http://127.0.0.1:4310` 后，在浏览器打开 **<http://127.0.0.1:4310>**。

### Step 3 · 导出你的第一条成片（约 50 秒，两种方式任选）

#### 方式 A · 浏览器点点鼠标（零命令）

1. 默认已进入 **「模板演播室」**：修改右侧「核心大标题」等文案，或点击左侧任一 Brand Kit 色卡（如琥珀金 `Vibe Obsidian`、深海蓝 `Agentic`），中间播放器立即实时重绘；顶部可切换 `16:9 横屏` / `9:16 竖屏`。
2. 点击底部蓝色按钮 **「1. 抽关键帧静图」**（约 25s）：自动抽取 F20 / F95 / F165 / F220 四张关键帧，并跳转到 **「审片与导出」** 页面。
3. 肉眼确认文字没有越界、留白舒服后，点击右上角琥珀色按钮 **「确认静帧无误 · 导出 MP4」**（约 26s）。
4. 播放或下载成片，并查看下方的分辨率、帧率、编码（`h264`）、时长和 SHA-256 核验卡。

#### 方式 B · 终端命令行（适合无头环境与 Agent）

另开一个终端窗口（保持服务可不开，CLI 独立工作）：

```bash
# 1. 先抽 4 张关键帧静图审片（输出到 storage/renders/stills/）
pnpm --silent workbench render-still \
  --composition BrandLaunchHypercut-16x9 \
  --frames 20,95,165,220 \
  --props-file examples/brand-launch-props.json \
  --scale 0.75

# 2. 看完静图没问题，再导出 1080p MP4（自动生成同名 .probe.json 校验报告）
pnpm --silent workbench render-video \
  --composition BrandLaunchHypercut-16x9 \
  --props-file examples/brand-launch-props.json \
  --out my-first-video.mp4
```

跑完后用 `probe` 复核任意产物的元数据与哈希：

```bash
pnpm --silent workbench probe --file storage/renders/videos/my-first-video.mp4
```

预期看到 `width: 1920`、`height: 1080`、`videoCodec: "h264"`、`durationSec: 8.043`、`fps: 30` 与完整的 `sha256` 字段。

### 🩹 3 分钟踩坑急救表

| 现象 | 解决办法 |
| --- | --- |
| `EADDRINUSE` 端口 4310 被占用 | 换端口启动：`WORKBENCH_PORT=4311 pnpm start` |
| `doctor` 提示 `ffmpeg` 或 `ffprobe` 为 `ok: false` | 用 `brew install ffmpeg`（macOS）或 `apt install ffmpeg`（Linux）安装并确保在 `PATH` 中 |
| 渲染时报找不到浏览器 / Chrome | 指定浏览器路径：`REMOTION_BROWSER_EXECUTABLE="/path/to/chrome" pnpm start`（CLI 同理加在命令前） |
| 渲染时报 Zod 版本不匹配警告 | 不要单独升级子包 `zod`——`zod` 必须与 Remotion 要求的精确版本一致（当前固定为 `4.3.6`） |
| 想要开发模式热更新改代码 | 开两个终端分别跑 `pnpm dev:server`（API :4310）和 `pnpm dev:web`（Vite HMR :5173） |

---

## 🧩 第 4 分钟（进阶）：解锁完整 OpenMotion 素材库

当你想从「纯代码模板」升级为「套用真实素材库 + 品牌规范出片」时：

```bash
# 1. 浅克隆 OpenMotion 到 services/openmotion/（已自动关闭 Git LFS，避免下载超大视频文件）
pnpm bootstrap:openmotion

# 2. 重启工作台（或在 Web UI 右上角点击 🔄 刷新按钮）
pnpm start
```

之后在 Web UI 里你可以：

- **素材库页签**：浏览全部本地索引媒体，按 `图片 / 音频 / 视频` 筛选或搜索关键词 → 点「导入本地库」（自动做 `ffprobe` 探测与哈希登记）或直接「绑定到模板」；
- **Motion.md 灵感拆解**：查看 287 份真实品牌片的镜头顺序、节奏与转场拆解文档，一键导入为 `storage/motion-guides/*.md` 供 Agent 当分镜脚本；
- **品牌规范页签**：把 152 套 OpenMotion Brand Kit（Agentic、Airbnb、Stripe 风格等）一键套用到当前模板，自动替换背景色、主色、强调色、字体与圆角。

若你希望联动 OpenMotion **官方完整实时服务**（含 Model Gateway、在线生成与 Studio 编辑），可在启动 Docker 后通过 `cd services/openmotion/deploy && docker compose up -d` 启动服务，然后在工作台 **「素材库 → OpenMotion 实时 API / MCP」** 中填入地址与 Token 保存即可。

## 🖼️ 实机渲染画廊

| 绑定 OpenMotion 地图资产（F95 · `Agentic` Brand Kit） | CLI 终端打字模板（F150 · 默认参数） |
| --- | --- |
| ![BrandLaunchHypercut with OpenMotion map asset](docs/assets/brand-launch-f95.jpg) | ![CliTyperDemo Frame 150](docs/assets/cli-typer-f150.jpg) |

<div align="center">
<img src="docs/assets/fisheye-9x16-f110.jpg" width="300" alt="FisheyeFocusCallout 9:16 Frame 110" /><br/>
<sub>▲ FisheyeFocusCallout（9:16 竖屏 F110）：绑定 OpenMotion 地图素材后做光学推镜与标注卡滑入</sub>
</div>

> 配图版权说明：以上地图素材来自 OpenMotion 内置的 HyperFrames showcase 组件（Apache-2.0，地图原始版权 **© OpenStreetMap contributors © CARTO**），完整署名链见根目录 [NOTICE](NOTICE) 与 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

---

## 🏗️ 工作原理与架构

```text
┌─────────────────────────────────────┐   ┌─────────────────────────────────────┐
│   OpenMotion 素材库 (双模桥接)        │   │   Vibe Motion 模板库 (Remotion)      │
│   • 本地直连 library/ (零 Docker)     │   │   • Zod Schema 参数注册表            │
│   • 实时 /motion-api/assets + /mcp   │   │   • 16:9 / 9:16 响应式 Composition   │
│   • 152 Brand Kits / Motion.md 拆解   │   │   • 素材槽位 + Brand Kit 动态注入    │
└──────────────────┬──────────────────┘   └──────────────────┬──────────────────┘
                   │                                         │
                   └────────────────────┬────────────────────┘
                                        ▼
                     ┌───────────────────────────────────┐
                     │   server/ · Hono 本地后端服务       │
                     │   • asset-store / ffprobe 探测     │
                     │   • render-engine (工作区受限)     │
                     │   • 媒体流 Range 支持 / 槽位物化   │
                     └─────────┬─────────────────┬───────┘
                               │                 │
              ┌────────────────▼──────┐   ┌──────▼──────────────────────────┐
              │  web/ 本地 Web 工作台  │   │  Agent / DSH 工具闭环            │
              │  React + @remotion/   │   │  scripts/workbench-cli.ts       │
              │  player 实时预览       │   │  skills/video-workbench/SKILL.md│
              │  4 大工作区面板        │   │  doctor / list / still / video  │
              └───────────────────────┘   └─────────────────────────────────┘
```

三个关键技术点：

1. **同一组件，两种渲染环境**：在 Web 中由 `@remotion/player` 播放时，媒体地址走本地 HTTP `/media/assets/...`；在无头导出时，服务端 `materializeAssetRefForRemotion()` 会把素材复制到 `remotion/public/workbench-assets/` 并改写为 `static:`，由模板里的 `resolveMediaSrc()` 统一解析。
2. **确定性帧驱动**：所有动画值都是当前帧 `frame` 的纯函数（`useCurrentFrame()`、`interpolate()`、`spring()`、`<Sequence>`），不使用 CSS `transition` / `@keyframes`、系统时钟或未播种随机数，因此 Chrome 并行乱序截帧依然帧级准确。
3. **导出即核验**：`renderVideo` 结束后立即调用本机 `ffprobe -show_format -show_streams` 与流式 SHA-256 计算，把编码格式、像素格式、分辨率、帧率、时长、音轨信息和哈希一并写入 `.probe.json`，绝不把「进程退出码为 0」当成「视频质量合格」。

## 🧩 内置 Vibe Motion 模板与画幅矩阵

| 模板 ID | 灵感来源 | 故事节拍与槽位 | Composition ID（16:9 / 9:16） | 时长 |
| --- | --- | --- | --- | --- |
| `BrandLaunchHypercut` | `brand-launch-video-star` | 4 幕快剪：动能标题 → 主视觉+3 卖点卡 → 数据背书 → CTA Lockup；槽位：`heroImage` / `secondaryImage` / `brandLogo` / `bgmAudio` | `BrandLaunchHypercut-16x9`<br>`BrandLaunchHypercut-9x16` | 8s (240f) |
| `CliTyperDemo` | `claude-typer` | 终端窗口逐字键入命令 + 状态日志流式弹出 + 右侧可选成果预览；槽位：`previewImage` / `brandLogo` / `bgmAudio` | `CliTyperDemo-16x9`<br>`CliTyperDemo-9x16` | 7s (210f) |
| `FisheyeFocusCallout` | `fisheye-motion` | 可调焦点 `(focusX, focusY)` 与倍率 `zoomScale` 的光学推镜 + 扫描纹暗角 + 品牌色标注卡；槽位：`targetImage` / `brandLogo` / `sfxAudio` | `FisheyeFocusCallout-16x9`<br>`FisheyeFocusCallout-9x16` | 6s (180f) |

想直接在官方 Remotion Studio 里精调关键帧曲线？运行 `pnpm remotion:studio`。

---

## 🤖 接入 AI Agent（DeepSeek Harness / Claude Code / Codex）

### 受限 CLI 工具清单

所有命令都从仓库根目录执行；JSON 输出推荐给脚本消费（避免 pnpm 横幅污染 stdout，可加 `--silent` 或直接调 `node scripts/workbench-cli.ts`）：

| 命令 | 作用 |
| --- | --- |
| `pnpm --silent workbench doctor` | 诊断 Node、pnpm、Chrome、ffmpeg/ffprobe、Remotion CLI 及 OpenMotion 本地/实时状态 |
| `pnpm --silent workbench list` | 返回全部模板元数据（Zod 默认值、字段控件类型、素材槽位说明）与全部 Composition |
| `pnpm --silent workbench assets` | 检索本地或 OpenMotion 素材：`--source local\|openmotion\|references --category image --q 关键词` |
| `pnpm --silent workbench brandkits` | 检索 Brand Kit：`--origin openmotion --q dark`，配合 `import-brandkit --id <id>` 导入 |
| `pnpm --silent workbench render-still` | 抽取单帧（`--frame`）或多帧（`--frames 20,95,220`）静图，支持 `--props-file` |
| `pnpm --silent workbench render-video` | 导出 H.264 MP4（支持 `--codec` / `--crf` / `--scale`）并写入 `.probe.json` |
| `pnpm --silent workbench probe` | 用 `ffprobe` + SHA-256 校验工作区内任意音视频产物 |

### 挂载 Skill 到 DeepSeek Harness

仓库自带符合 DSH 规范的 [SKILL.md](skills/video-workbench/SKILL.md)，明确规定「先 `render-still` 并用 `read_image` 看图审片，通过后才能 `render-video`」的纪律。

按 DSH 官方 `skill-filesystem` 搜索规则（项目根为包含 `.git` 的最近祖先目录，用户目录为 `$DSH_HOME` 或 `~/.dsh`）：

```bash
# 方式 A：仅对某个 DSH 项目生效（在该项目根目录执行）
mkdir -p .dsh/skills
cp -R /你的路径/video-workbench/skills/video-workbench .dsh/skills/

# 方式 B：对当前用户的所有 DSH 项目生效（推荐）
mkdir -p ~/.dsh/skills
cp -R /你的路径/video-workbench/skills/video-workbench ~/.dsh/skills/
```

`SKILL.md` 内已使用 `pnpm --dir <WB_ROOT> workbench ...` 形式书写，因此即使你在其他项目的会话里触发它，也能准确找到工作台仓库执行命令。

> 补充：如果你更习惯原生 Cordis 工具名，也可以在 DSH 中安装社区插件 [`@chenjie1129/dsh-remotion-video-plugin`](https://github.com/chenjie1129/remotion-video-plugin)，让其 `remotion_*` 工具指向 `<WB_ROOT>/remotion` 工程目录配合使用。

---

## 🛠️ 添加你自己的模板（3 步）

1. 在 `remotion/templates/` 新建帧驱动 React 组件（例如 `MyKineticType.jsx`），用 `useVideoConfig()` 做横竖屏自适应，用 `resolveMediaSrc()` 解析媒体。
2. 在 [remotion/templates/catalog.js](remotion/templates/catalog.js) 的 `TEMPLATE_CATALOG` 中注册 Zod Schema、默认值、`reviewFrames`、`assetSlots` 和表单 `fields`。
3. 在 [remotion/templates/index.js](remotion/templates/index.js) 的 `TEMPLATE_COMPONENTS` 中挂上组件映射。

无需改动任何后端或前端代码——Web 表单、预览器、槽位绑定器、CLI 和 Remotion Studio 会自动识别新模板。详细规范见 [remotion/templates/README.md](remotion/templates/README.md)。

## 🤝 参与贡献与 Issue Labels

欢迎通过 Issue 和 PR 一起完善！仓库已配置结构化 Issue 模板（Bug 反馈、功能建议、动效模板请求）与清晰的标签体系：

| 标签类型 | 标签示例 |
| --- | --- |
| 流程与优先级 | `bug` · `enhancement` · `documentation` · `good first issue` · `help wanted` · `question` · `priority: high` |
| 模板与动效生态 | `template` · `template-request` · `vibe-motion` |
| 子系统模块 | `openmotion` · `render-pipeline` · `web-ui` · `agent-workflow` |

开发指南、本地 HMR 调试方式和模板提交自检清单见 [CONTRIBUTING.md](CONTRIBUTING.md) 与 [AGENTS.md](AGENTS.md)。

## 🗺️ Roadmap 与当前边界

我们坚持如实标注已实现与尚未强制的部分：

- [x] OpenMotion 双模桥接（本地直连 + 实时 `/motion-api/assets` 与 `/mcp`）
- [x] Vibe Motion Zod 模板注册表与首批 3 套双画幅模板
- [x] Web 实时预览 + 先静帧后导出流程 + `ffprobe` / SHA-256 报告
- [x] 独立 CLI 与可全局挂载的 `SKILL.md`（GitHub CI 全链路通过）
- [ ] **代码级硬门禁**：目前 `SKILL.md` 与 UI 强约束「先静帧后渲染」，但 CLI `render-video` 的 `--still-ids` 仍为可选参数，尚未在代码层强制拒绝未审片导出
- [ ] **原生 DSH Bundle 插件**：通过 Cordis `ctx.tools` / `ctx.skills` 和侧边栏面板直接内嵌进 DSH GUI
- [ ] 更多 `vibe-motion/skills` 模板移植（K 线图、黑胶唱片、3D 地球、微信对话等）与自动字幕模块

## 📄 许可证与第三方声明

- 本项目自有源码基于 **[MIT License](LICENSE)** 开源。
- **请注意 Remotion 自身的商业许可政策**：Remotion 引擎采用 [Remotion License](https://www.remotion.dev/license)（个人与符合门槛的小团队免费，超过规模的企业需购买商业许可），MIT 许可不覆盖 Remotion 本体。
- **OpenMotion**（Apache-2.0）由引导脚本在你本地单独克隆，不纳入本仓库 git 历史；其内置素材、字体与 Brand Kit 可能附带各自上游许可。再分发包含展示截图的副本时请连同根目录 [NOTICE](NOTICE) 一起保留。
- 完整第三方许可与署名说明见 [NOTICE](NOTICE) 和 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
