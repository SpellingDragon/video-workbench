import { z } from "zod";

export const BrandkitSchema = z.object({
  id: z.string().default("vibe-obsidian"),
  name: z.string().default("Vibe Obsidian"),
  background: z.string().default("#090d16"),
  surface: z.string().default("#131a2a"),
  foreground: z.string().default("#f8fafc"),
  primary: z.string().default("#f59e0b"),
  onPrimary: z.string().default("#090d16"),
  accent: z.string().default("#38bdf8"),
  headingFont: z.string().default("Inter, -apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif"),
  bodyFont: z.string().default("Inter, -apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif"),
  radius: z.string().default("16px"),
});

export const DEFAULT_BRANDKIT = BrandkitSchema.parse({});

export const BrandLaunchPropsSchema = z.object({
  brandName: z.string().default("OpenVibe Studio"),
  eyebrow: z.string().default("LOCAL VIDEO WORKBENCH · 2027"),
  headline: z.string().default("把灵感素材，秒变可编程大片"),
  subheadline: z.string().default("OpenMotion 素材库 × Vibe Motion Remotion 模板引擎"),
  featureTitle: z.string().default("素材与模板解耦，帧级可控"),
  featureBullets: z.array(z.string()).default([
    "OpenMotion 统一素材池与 152 套 Brand Kit",
    "Vibe Motion 参数化动效模板，一键切换 16:9 / 9:16",
    "先抽关键帧审片，再渲染 MP4 并做 ffprobe 核验",
  ]),
  metricValue: z.string().default("1,492+"),
  metricLabel: z.string().default("可复用 OpenMotion 媒体与灵感资产"),
  ctaText: z.string().default("立即启动本地视频工作台"),
  ctaSubtext: z.string().default("video-workbench · Remotion 4 + OpenMotion"),
  heroImage: z.string().default(""),
  secondaryImage: z.string().default(""),
  brandLogo: z.string().default(""),
  bgmAudio: z.string().default(""),
  bgmVolume: z.number().min(0).max(1).default(0.35),
  brandkit: BrandkitSchema.default(DEFAULT_BRANDKIT),
});

export const CliTyperPropsSchema = z.object({
  windowTitle: z.string().default("dsh — video-workbench"),
  badgeText: z.string().default("AGENT WORKFLOW"),
  headline: z.string().default("一条指令完成拆解、抽帧审片与导出"),
  promptPrefix: z.string().default("lead@workbench ~/video-workbench %"),
  commandText: z.string().default("pnpm workbench render-still --composition BrandLaunchHypercut-16x9 --frame 90"),
  outputLines: z.array(z.string()).default([
    "[doctor] Node v26 · Chrome OK · ffprobe 9.1 OK · OpenMotion 1,492 assets",
    "[assets] Bound heroImage <- openmotion/reference-1.webp (1920x1080)",
    "[still]  Rendered frame 90 -> storage/renders/stills/frame-090.png (1.2s)",
    "[verify] Visual check PASSED · Starting H.264 MP4 export + SHA-256 probe",
  ]),
  footerNote: z.string().default("Deterministic Remotion Frames · Zero CSS Transition Drift"),
  previewImage: z.string().default(""),
  brandLogo: z.string().default(""),
  bgmAudio: z.string().default(""),
  bgmVolume: z.number().min(0).max(1).default(0.28),
  brandkit: BrandkitSchema.default(DEFAULT_BRANDKIT),
});

export const FisheyeCalloutPropsSchema = z.object({
  title: z.string().default("关键细节 · 光学聚焦标注"),
  subtitle: z.string().default("借鉴 fisheye-motion：推镜放大 + 暗角扫描纹 + 高对比标注滑入"),
  calloutTag: z.string().default("HIGHLIGHT 01"),
  calloutTitle: z.string().default("OpenMotion 素材实时绑定"),
  calloutBody: z.string().default("任意截图或参考帧均可推镜聚焦，自动叠加光学畸变质感与品牌色标注条。"),
  focusX: z.number().min(0.15).max(0.85).default(0.55),
  focusY: z.number().min(0.15).max(0.85).default(0.46),
  zoomScale: z.number().min(1.05).max(2.4).default(1.55),
  vignetteStrength: z.number().min(0).max(1).default(0.68),
  showScanlines: z.boolean().default(true),
  targetImage: z.string().default(""),
  brandLogo: z.string().default(""),
  sfxAudio: z.string().default(""),
  sfxVolume: z.number().min(0).max(1).default(0.4),
  brandkit: BrandkitSchema.default(DEFAULT_BRANDKIT),
});

export const ASPECT_PRESETS = {
  "16x9": { key: "16x9", label: "16:9 横屏 (1920×1080)", width: 1920, height: 1080 },
  "9x16": { key: "9x16", label: "9:16 竖屏 (1080×1920)", width: 1080, height: 1920 },
};

export const TEMPLATE_CATALOG = [
  {
    id: "BrandLaunchHypercut",
    name: "品牌产品发布快剪",
    enName: "Brand Launch Hypercut",
    vibeSource: "vibe-motion/skills · brand-launch-video-star",
    category: "产品发布",
    description: "4 段式快节奏品牌发布片（动能开场 → 素材功能展示 → 数据背书卡 → 品牌收尾），自动适配 16:9 / 9:16 与 OpenMotion Brand Kit。",
    fps: 30,
    durationInFrames: 240,
    reviewFrames: [20, 95, 165, 220],
    aspects: ["16x9", "9x16"],
    schema: BrandLaunchPropsSchema,
    defaultProps: BrandLaunchPropsSchema.parse({}),
    assetSlots: [
      { key: "heroImage", label: "主视觉画面", accepts: ["image"], description: "第二幕产品/灵感主图，可直接绑定 OpenMotion 资产" },
      { key: "secondaryImage", label: "辅助配图", accepts: ["image"], description: "背景氛围或画中画辅助图" },
      { key: "brandLogo", label: "品牌 Logo", accepts: ["image"], description: "开场与收尾角标/Logo（PNG/SVG）" },
      { key: "bgmAudio", label: "背景配乐 BGM", accepts: ["audio"], description: "可选 WAV/MP3 背景音乐或节奏音效" },
    ],
    fields: [
      { key: "brandName", label: "品牌名称", type: "text" },
      { key: "eyebrow", label: "顶部眉标", type: "text" },
      { key: "headline", label: "核心大标题", type: "text" },
      { key: "subheadline", label: "副标题", type: "text" },
      { key: "featureTitle", label: "功能幕标题", type: "text" },
      { key: "featureBullets", label: "核心卖点（每行一条）", type: "stringList" },
      { key: "metricValue", label: "亮点数据值", type: "text" },
      { key: "metricLabel", label: "亮点数据说明", type: "text" },
      { key: "ctaText", label: "结尾行动号召 CTA", type: "text" },
      { key: "ctaSubtext", label: "结尾辅助文案", type: "text" },
      { key: "bgmVolume", label: "BGM 音量", type: "range", min: 0, max: 1, step: 0.05 },
    ],
  },
  {
    id: "CliTyperDemo",
    name: "CLI 终端打字演示",
    enName: "CLI Typer Demo",
    vibeSource: "vibe-motion/skills · claude-typer",
    category: "工具与代码演示",
    description: "模拟 AI Coding Agent / CLI 命令逐字键入与日志流式输出，适合技术教程、工作流发布与开发工具宣发。",
    fps: 30,
    durationInFrames: 210,
    reviewFrames: [24, 85, 145, 195],
    aspects: ["16x9", "9x16"],
    schema: CliTyperPropsSchema,
    defaultProps: CliTyperPropsSchema.parse({}),
    assetSlots: [
      { key: "previewImage", label: "右侧成果预览图", accepts: ["image"], description: "终端执行完成后展示的产物预览图" },
      { key: "brandLogo", label: "品牌 Logo", accepts: ["image"], description: "顶部标题栏 Logo" },
      { key: "bgmAudio", label: "背景音频/按键音", accepts: ["audio"], description: "可选背景音乐或音效" },
    ],
    fields: [
      { key: "windowTitle", label: "终端窗口标题", type: "text" },
      { key: "badgeText", label: "右上角标签", type: "text" },
      { key: "headline", label: "顶部主标题", type: "text" },
      { key: "promptPrefix", label: "命令行前缀", type: "text" },
      { key: "commandText", label: "键入的命令内容", type: "textarea" },
      { key: "outputLines", label: "终端输出日志（每行一条）", type: "stringList" },
      { key: "footerNote", label: "底部说明文字", type: "text" },
      { key: "bgmVolume", label: "音频音量", type: "range", min: 0, max: 1, step: 0.05 },
    ],
  },
  {
    id: "FisheyeFocusCallout",
    name: "屏摄鱼眼推镜标注",
    enName: "Fisheye Focus Callout",
    vibeSource: "vibe-motion/skills · fisheye-motion",
    category: "界面聚焦与拆解",
    description: "对任意产品截图或 OpenMotion 参考帧进行平滑推镜聚焦，叠加光学扫描纹、暗角与高对比标注滑入卡片。",
    fps: 30,
    durationInFrames: 180,
    reviewFrames: [18, 70, 125, 165],
    aspects: ["16x9", "9x16"],
    schema: FisheyeCalloutPropsSchema,
    defaultProps: FisheyeCalloutPropsSchema.parse({}),
    assetSlots: [
      { key: "targetImage", label: "推镜目标画面", accepts: ["image"], description: "需要聚焦高亮的截图或素材图" },
      { key: "brandLogo", label: "品牌角标", accepts: ["image"], description: "可选品牌 Logo" },
      { key: "sfxAudio", label: "转场/环境音效", accepts: ["audio"], description: "可选 WAV/MP3 音效" },
    ],
    fields: [
      { key: "title", label: "画面主标题", type: "text" },
      { key: "subtitle", label: "副标题说明", type: "text" },
      { key: "calloutTag", label: "标注角标", type: "text" },
      { key: "calloutTitle", label: "标注卡标题", type: "text" },
      { key: "calloutBody", label: "标注卡正文", type: "textarea" },
      { key: "focusX", label: "焦点水平位置 (X)", type: "range", min: 0.15, max: 0.85, step: 0.01 },
      { key: "focusY", label: "焦点垂直位置 (Y)", type: "range", min: 0.15, max: 0.85, step: 0.01 },
      { key: "zoomScale", label: "推镜放大倍率", type: "range", min: 1.05, max: 2.4, step: 0.05 },
      { key: "vignetteStrength", label: "暗角强度", type: "range", min: 0, max: 1, step: 0.05 },
      { key: "showScanlines", label: "启用屏摄扫描纹", type: "boolean" },
      { key: "sfxVolume", label: "音效音量", type: "range", min: 0, max: 1, step: 0.05 },
    ],
  },
];

export function getTemplateById(id) {
  return TEMPLATE_CATALOG.find((t) => t.id === id) || null;
}

export function parseCompositionId(compositionId) {
  for (const tpl of TEMPLATE_CATALOG) {
    for (const aspectKey of tpl.aspects) {
      if (`${tpl.id}-${aspectKey}` === compositionId) {
        return { template: tpl, aspect: ASPECT_PRESETS[aspectKey] };
      }
    }
  }
  return null;
}

export function getAllCompositions() {
  const list = [];
  for (const tpl of TEMPLATE_CATALOG) {
    for (const aspectKey of tpl.aspects) {
      const aspect = ASPECT_PRESETS[aspectKey];
      list.push({
        compositionId: `${tpl.id}-${aspectKey}`,
        templateId: tpl.id,
        name: `${tpl.name} (${aspectKey.replace('x', ':')})`,
        aspectKey,
        aspectLabel: aspect.label,
        width: aspect.width,
        height: aspect.height,
        fps: tpl.fps,
        durationInFrames: tpl.durationInFrames,
        durationSec: Number((tpl.durationInFrames / tpl.fps).toFixed(2)),
        reviewFrames: tpl.reviewFrames,
      });
    }
  }
  return list;
}

export function getSerializableCatalog() {
  return TEMPLATE_CATALOG.map(({ schema: _schema, ...rest }) => ({
    ...rest,
    compositions: rest.aspects.map((aspectKey) => ({
      compositionId: `${rest.id}-${aspectKey}`,
      ...ASPECT_PRESETS[aspectKey],
      fps: rest.fps,
      durationInFrames: rest.durationInFrames,
    })),
  }));
}
