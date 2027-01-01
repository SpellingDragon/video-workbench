# Vibe Motion 模板库接入规范

本目录基于 `create-vibe-motion` 官方 Remotion 脚手架扩展，所有模板在 `catalog.js` 与 `index.js` 中统一注册，一次注册即可同时在以下三个入口生效：

1. **Remotion CLI & Studio**：`pnpm remotion:compositions` / `pnpm remotion:studio`
2. **本地 Web 工作台**：自动生成参数表单、OpenMotion 素材槽位绑定器、16:9 / 9:16 切换与 `@remotion/player` 实时预览
3. **DSH Agent 工具链**：`pnpm workbench list / render-still / render-video`

## 从 `vibe-motion/skills` 或 `motionface.cc` 导入新模板

1. 在 `remotion/templates/` 新建组件文件（如 `CandlestickChart.jsx`），严格遵循帧驱动约束：
   - 所有动画只通过 `useCurrentFrame()`、`interpolate()`、`spring()`、`<Sequence>` 计算，禁止 CSS `transition` / `@keyframes`。
   - 所有图片/音频路径通过 `resolveMediaSrc(src)` 解析，兼容 Web Player 预览与离线 Remotion CLI 渲染。
   - 通过 `useVideoConfig()` 读取 `width` / `height`，支持 `16:9` 与 `9:16` 响应式布局。
2. 在 `remotion/templates/catalog.js` 添加 Zod Schema、默认值、`reviewFrames`、`assetSlots` 与 `fields` 描述。
3. 在 `remotion/templates/index.js` 导出组件并加入 `TEMPLATE_COMPONENTS`。
4. 运行 `pnpm workbench list` 核验新模板已注册，再执行 `render-still` 抽帧自检。
