---
name: video-workbench
description: Drive the local Video Workbench combining OpenMotion (asset library, Brand Kits, Motion.md) with Vibe Motion (Remotion templates) using a strict still-first visual review and ffprobe verification loop.
---

# Local Video Workbench Skill (OpenMotion × Vibe Motion)

本 Skill 定义了在 DeepSeek Harness（DSH）或其他支持 Agent Skill 的编码助手中，操作本地视频工作台 **video-workbench** 的标准三段式流程：**规划与绑定素材 → 抽关键帧视觉审片 → 正式渲染与 ffprobe 核验**。

## 路径约定

- 所有命令都必须在 **video-workbench 仓库根目录** 下执行。下面用 `pnpm --dir <WB_ROOT>` 表示；如果当前会话工作目录本身就是 `video-workbench`，直接运行 `pnpm workbench ...` 即可。
- `<WB_ROOT>` 是本机克隆 `video-workbench` 的绝对路径（例如 `~/video-workbench`）。

## 硬性约束（MUST）

1. **先诊断与发现，不盲猜 ID**：开始任务前先运行 `pnpm --dir <WB_ROOT> workbench doctor` 和 `pnpm --dir <WB_ROOT> workbench list`，核验环境就绪与合法的 `compositionId`。
2. **素材与品牌优先从 OpenMotion 素材库检索**：不要编造图片/音频路径。先用 `assets --source openmotion` 与 `brandkits` 检索本地 OpenMotion 素材，再导入或直接绑定到模板槽位。
3. **严禁跳过静帧审片直接渲染完整视频**：修改参数或模板代码后，**必须**先执行 `render-still` 抽出 2–4 帧关键静图，并用 `read_image` 逐帧检查文字排版、对比度、越界、留白与素材裁切。
4. **静帧确认无误后才允许触发正式导出**：调用 `render-video` 导出，并检查生成的 `.probe.json`（或运行 `probe`）确认时长、分辨率、编码格式与 SHA-256。
5. **帧驱动代码红线**：编辑 `remotion/templates/*.jsx` 时，所有动画必须由 `useCurrentFrame()`、`interpolate()`、`spring()`、`<Sequence>` 帧级确定性计算，**禁止** CSS `transition` 或 `@keyframes`。
6. **严格工作区边界**：所有导出产物落在 `<WB_ROOT>/storage/renders/` 内，禁止路径穿越。

## 5 个核心受限工具命令

| 命令 | 职责 | 示例（将 `<WB_ROOT>` 替换为仓库绝对路径） |
| --- | --- | --- |
| `doctor` | 检查 Node、Chrome、ffmpeg/ffprobe、Remotion CLI、OpenMotion 状态 | `pnpm --dir <WB_ROOT> workbench doctor` |
| `list` | 列出 Vibe Motion 模板、Zod 字段、槽位与 16:9 / 9:16 Composition ID | `pnpm --dir <WB_ROOT> workbench list` |
| `render-still` | 抽取关键帧静图用于视觉自检 | `pnpm --dir <WB_ROOT> workbench render-still --composition BrandLaunchHypercut-16x9 --frames 20,95,165,220 --props-file examples/brand-launch-props.json` |
| `render-video` | 导出正式 MP4 并自动写入 `.probe.json` | `pnpm --dir <WB_ROOT> workbench render-video --composition BrandLaunchHypercut-16x9 --props-file examples/brand-launch-props.json --out launch-demo.mp4` |
| `probe` | 用 `ffprobe` + SHA-256 核验工作区内音视频产物 | `pnpm --dir <WB_ROOT> workbench probe --file storage/renders/videos/launch-demo.mp4` |

## OpenMotion 素材库与 Brand Kit 联动

- 首次使用先运行 `pnpm --dir <WB_ROOT> bootstrap:openmotion` 浅克隆 OpenMotion 仓库到 `<WB_ROOT>/services/openmotion/`（默认关闭 Git LFS）。
- 检索本地 OpenMotion 素材（约 1,400+ 真实媒体文件，自动过滤未拉取的 LFS 指针）与参考分镜：
  `pnpm --dir <WB_ROOT> workbench assets --source openmotion --category image --q "map"`
- 导入 OpenMotion 素材到本地工作区（自动 `ffprobe` 探测并镜像到 Remotion `public/workbench-assets`）：
  `pnpm --dir <WB_ROOT> workbench import-openmotion --id <om-local-...>`
- 检索并导入 OpenMotion Brand Kit：
  `pnpm --dir <WB_ROOT> workbench brandkits --origin openmotion --q "agentic"`
  `pnpm --dir <WB_ROOT> workbench import-brandkit --id agentic`
- 若已通过 Docker 启动 OpenMotion 实时服务，可在 Web UI「素材库 → OpenMotion 实时 API / MCP」配置 API 地址与 Token，并使用 `import-openmotion --mode live` 拉取实时素材。
