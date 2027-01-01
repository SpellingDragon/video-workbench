## 变更说明

<!-- 简述这个 PR 解决了什么问题，关联 Issue（如 Closes #123） -->

## 变更类型（勾选对应标签）

- [ ] `bug` 修复
- [ ] `enhancement` 新功能
- [ ] `template` 新增或改进动效模板
- [ ] `documentation` 文档更新
- [ ] `render-pipeline` / `web-ui` / `agent-workflow` 核心链路调整

## 自检清单

- [ ] 已运行 `pnpm typecheck` 与 `pnpm build:web` 通过
- [ ] 模板动画严格由 `useCurrentFrame()` / `interpolate()` / `spring()` 帧驱动，无 CSS transition
- [ ] 图片/音频路径均通过 `resolveMediaSrc()` 解析，并同时支持 `16:9` 与 `9:16`（如新增模板）
- [ ] 若新增/修改了模板，已用 `render-still` 抽取关键帧静图并人工确认排版与留白
- [ ] 未提交 `storage/`、`services/openmotion/` 或任何包含本机绝对路径的文件
