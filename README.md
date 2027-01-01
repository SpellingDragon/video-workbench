<div align="center">

# 🎬 Video Workbench

**OpenMotion 素材库 × Vibe Motion / Remotion 模板库的本地优先视频工作台**

把灵感素材、品牌规范与参数化动效模板解耦，同时服务「人」的可视化编排和「AI Agent」的可验证渲染闭环。

简体中文 · [English](README.en.md)

[![CI](https://github.com/SpellingDragon/video-workbench/actions/workflows/ci.yml/badge.svg)](https://github.com/SpellingDragon/video-workbench/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE) [![Node >= 22.18](https://img.shields.io/badge/Node-%3E%3D22.18-339933?logo=node.js&logoColor=white)](https://nodejs.org/) [![Remotion](https://img.shields.io/badge/Remotion-4.0.438-0b84f3)](https://www.remotion.dev/) [![OpenMotion](https://img.shields.io/badge/OpenMotion-Asset%20Bridge-60a5fa)](https://github.com/nexu-io/openmotion)

</div>

---

## ✨ 为什么做这个工作台？

社区里已经有不少视频与动效方案，但它们通常只覆盖链路的一段：

- **OpenMotion**（[nexu-io/openmotion](https://github.com/nexu-io/openmotion)）拥有海量媒体素材、**152 套 Brand Kit**、**287 份 `Motion.md` 灵感拆解**和强大的参考片复刻工作流，但它的原生画面引擎是 HTML / HyperFrames；
- **Vibe Motion**（[`create-vibe-motion`](https://github.com/vibe-motion/create-vibe-motion) 脚手架 + [`vibe-motion/skills`](https://github.com/vibe-motion/skills) + [MotionFace](https://motionface.cc)）擅长基于 **Remotion** 的程序化动效模板复刻与帧级控制，但缺少一个开箱即用的统一素材库与本地管理界面；
- **DSH 社区插件**（如 `dsh-remotion`、`dsh-motion`、`dsh-video-editor`）各自面向官方技能模板、纯代码动画或多轨剪辑。

**Video Workbench 把这三者串成一条完整闭环**：用 OpenMotion 做素材库与品牌库，用 Vibe Motion / Remotion 做参数化模板与渲染引擎，再用一个本地 Web 工作台 + Agent 受限工具链同时驱动人与 Agent。

## 🖼️ 实机渲染效果

以下静帧均由本工作台通过 Remotion 真实渲染生成（非设计稿）：

| BrandLaunchHypercut (F95 · 绑定 OpenMotion 素材 + Agentic Brand Kit) | CliTyperDemo (F150 · CLI 打字与日志流) |
| --- | --- |
| ![BrandLaunchHypercut Frame 95](docs/assets/brand-launch-f95.jpg) | ![CliTyperDemo Frame 150](docs/assets/cli-typer-f150.jpg) |

<div align="center"><img src="docs/assets/fisheye-9x16-f110.jpg" width="320" alt="FisheyeFocusCallout 9:16 Frame 110" /><br/><sub>FisheyeFocusCallout · 9:16 竖屏推镜聚焦标注</sub></div>

## 🏗️ 架构设计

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

## 🚀 快速开始

### 环境要求

- **Node.js** `>= 22.18`（推荐 22 LTS / 24 / 26）
- **pnpm** `>= 10`
- **FFmpeg / ffprobe**（在 `PATH` 中）
- **Chrome / Chromium**（本机浏览器或允许 Remotion 自动拉取 Chrome Headless Shell）
- （可选）**Docker**：仅在需要启动 OpenMotion 完整实时服务端（Postgres + Redis + S3）时需要

### 3 分钟跑通首个成片（无需 OpenMotion 仓库也能先跑）

```bash
git clone https://github.com/SpellingDragon/video-workbench.git
cd video-workbench
pnpm install

# 构建前端并启动一体化工作台（默认 http://127.0.0.1:4310）
pnpm build:web
pnpm start
```

打开 `http://127.0.0.1:4310` 即可看到模板演播室。你也可以直接在终端体验「先静帧、后渲染」：

```bash
# 1. 环境自检
pnpm workbench doctor

# 2. 抽取 4 张关键帧静图
pnpm workbench render-still --composition BrandLaunchHypercut-16x9 --frames 20,95,165,220 --props-file examples/brand-launch-props.json

# 3. 确认静图无误后导出 H.264 MP4（自动生成 .probe.json 校验报告）
pnpm workbench render-video --composition BrandLaunchHypercut-16x9 --props-file examples/brand-launch-props.json --out my-first-video.mp4
```

### 解锁完整 OpenMotion 素材库（1,400+ 媒体 + 152 套 Brand Kit + 287 份拆解）

工作台内置了**双模 OpenMotion 桥接**，默认零配置即可使用：

```bash
# 浅克隆 nexu-io/openmotion 到 services/openmotion/（关闭 Git LFS，避免拉取超大视频）
pnpm bootstrap:openmotion

# 更新到最新版 OpenMotion
pnpm bootstrap:openmotion -- --update
```

- **模式 A：本地直连（默认，零 Docker）**——工作台直接扫描 `services/openmotion/library/`，自动索引全部可用媒体、Brand Kit 与 `TEMPLATE.md` 灵感文档（自动过滤未拉取的 Git LFS 指针桩）。重启 `pnpm start` 或在 UI 右上角点击刷新即可看到。
- **模式 B：OpenMotion 实时 API / MCP**——如果你已启动 Docker，运行 `cd services/openmotion/deploy && docker compose up -d` 启动 OpenMotion 官方服务，然后到 Web UI「素材库 → OpenMotion 实时 API / MCP」填入服务地址（默认 `http://127.0.0.1:3000`）和 Token，即可联动实时素材库与 `/mcp` 工具。

## 🧩 内置 Vibe Motion 模板

| 模板 ID | 灵感来源 | 特性 | 画幅 |
| --- | --- | --- | --- |
| `BrandLaunchHypercut` | `brand-launch-video-star` | 4 幕快节奏发布片（动能标题 → 主视觉+卖点卡 → 数据背书 → CTA），支持主/副图、Logo、BGM 槽位 | `16:9` / `9:16` |
| `CliTyperDemo` | `claude-typer` | 终端逐字键入 + 流式日志卡片 + 可选右侧产物预览图 | `16:9` / `9:16` |
| `FisheyeFocusCallout` | `fisheye-motion` | 可调焦点 `(focusX, focusY)` 的光学推镜 + 扫描纹暗角 + 品牌色标注卡滑入 | `16:9` / `9:16` |

所有模板共 6 个 Composition，可在 `pnpm remotion:studio` 中直接用官方 Remotion Studio 调试。

## 🤖 接入 AI Agent（DeepSeek Harness / Claude Code / Codex）

### 1. 受限 CLI 工具

所有子进程调用与输出路径都严格限制在仓库目录内（`resolveConfinedPath`）。若要把命令输出通过管道传给 `jq` 解析，推荐用 `pnpm --silent workbench ...` 或 `node scripts/workbench-cli.ts ...`，避免部分 pnpm 版本把脚本横幅输出到 stdout：

| 工具命令 | 说明 |
| --- | --- |
| `pnpm workbench doctor` | 检查 Node、Chrome、FFmpeg/ffprobe、Remotion CLI 与 OpenMotion 索引状态 |
| `pnpm workbench list` | 返回全部模板元数据（含 Zod 默认值、槽位说明）与 Composition 列表 |
| `pnpm workbench render-still` | 抽取指定帧 PNG/JPEG 静图并附带 `ffprobe` 尺寸探测 |
| `pnpm workbench render-video` | 渲染 MP4（H.264/AAC）并写入 `.probe.json`（含 SHA-256） |
| `pnpm workbench probe` | 独立校验工作区内任意音视频文件元数据与哈希 |
| `pnpm workbench assets` / `brandkits` | 检索与导入 OpenMotion 素材、参考文档与 Brand Kit |

### 2. 挂载 Skill 到 DeepSeek Harness

仓库自带符合 DSH 规范的 [SKILL.md](skills/video-workbench/SKILL.md)，它强制执行「先抽帧用 `read_image` 审片，再导出 MP4 并看 `probe` 报告」的工作纪律。

根据 DSH 官方文件系统 Skill 发现规则（项目根目录为包含 `.git` 的最近祖先目录），你有三种挂载方式：

```bash
# 方式 A：安装到当前项目的 Skill 目录（推荐在作为工作区的项目中使用）
mkdir -p .dsh/skills
cp -R /path/to/video-workbench/skills/video-workbench .dsh/skills/

# 方式 B：安装到用户级全局 Skill 目录（所有 DSH 项目可用）
mkdir -p ~/.dsh/skills
cp -R /path/to/video-workbench/skills/video-workbench ~/.dsh/skills/

# 方式 C：不改任何目录，直接在 DSH 会话里说：
# 「读取 /path/to/video-workbench/skills/video-workbench/SKILL.md 并按它的规范帮我做一条 10 秒产品片」
```

> 提示：也可以在 DSH 中安装社区插件 [`@chenjie1129/dsh-remotion-video-plugin`](https://github.com/chenjie1129/remotion-video-plugin) 获得原生 Cordis 工具名的 `remotion_*` 工具集（指向 `video-workbench/remotion` 目录即可配合使用）。

## 🛠️ 自定义新模板

新增一套模板只需要 **3 个文件动作**，前端表单、槽位选择器、实时预览、CLI 和 Studio 会全部自动生效：

1. 在 `remotion/templates/` 新建组件（如 `MyKineticType.jsx`），使用帧驱动 API 与 `resolveMediaSrc()` 解析媒体。
2. 在 [remotion/templates/catalog.js](remotion/templates/catalog.js) 注册 Zod Schema、`defaultProps`、`reviewFrames`、`assetSlots` 与 `fields` 描述。
3. 在 [remotion/templates/index.js](remotion/templates/index.js) 的 `TEMPLATE_COMPONENTS` 中导出组件。

运行 `pnpm workbench list` 与 `pnpm workbench render-still` 自检即可。详细规范见 [remotion/templates/README.md](remotion/templates/README.md) 与 [AGENTS.md](AGENTS.md)。

## 🗺️ Roadmap 与当前边界

已知边界（欢迎社区一起完善）：

- [x] OpenMotion 本地直连索引 + 实时 API/MCP 桥接
- [x] Vibe Motion Zod 模板注册表与首批 3 套双画幅模板
- [x] Web 实时预览 + 先静帧后导出工作流 + ffprobe / SHA-256 核验
- [ ] **代码级硬门禁**：将 `render-video` 的 `stillReviewIds` 改为强制参数（目前 `SKILL.md` 与 UI 强约束流程，CLI 层尚未硬性拦截）
- [ ] **封装为标准 DSH Bundle**：通过 `ctx.tools` / `ctx.skills` 与侧边栏面板直接内嵌进 DSH GUI
- [ ] 更多 `vibe-motion/skills` 原生移植模板（K 线、黑胶、3D 地球、微信气泡等）与字幕转写模块

## 📄 许可证与第三方声明

- 本项目自有源码基于 **[MIT License](LICENSE)** 开源。
- **请注意 Remotion 自身的商业许可政策**：Remotion 引擎采用 [Remotion License](https://www.remotion.dev/license)（个人与小团队免费，超过一定规模的公司需购买商业许可），MIT 许可不覆盖 Remotion 本体。
- OpenMotion（Apache-2.0）默认通过引导脚本在本地单独克隆，不纳入本仓库历史；其内置素材与 Brand Kit 可能附带各自上游许可。
- 完整第三方声明请阅读 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
