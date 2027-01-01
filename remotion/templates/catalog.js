import { z } from "zod";

export const BrandkitSchema = z.object({
  id: z.string().default("sunlit-atelier"),
  name: z.string().default("日光胶片 · Sunlit Atelier"),
  background: z.string().default("#F6F2EA"),
  surface: z.string().default("#FFFDF8"),
  foreground: z.string().default("#1E1E1E"),
  primary: z.string().default("#FF5A36"),
  onPrimary: z.string().default("#FFFFFF"),
  accent: z.string().default("#2B4EFF"),
  headingFont: z.string().default("'Songti SC', 'STSong', Georgia, serif"),
  bodyFont: z.string().default("-apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif"),
  radius: z.string().default("20px"),
});

export const DEFAULT_BRANDKIT = BrandkitSchema.parse({});

export const BrandLaunchPropsSchema = z.object({
  brandName: z.string().default("日光视频工作室"),
  eyebrow: z.string().default("SUNLIT ATELIER · 胶片与代码"),
  headline: z.string().default("把灵感素材，剪成一首流动的诗"),
  subheadline: z.string().default("OpenMotion 素材库 × Vibe Motion 帧级可编程模板"),
  featureTitle: z.string().default("好审美，也应该能写成代码"),
  featureBullets: z.array(z.string()).default([
    "OpenMotion 1,473+ 素材与 152 套品牌色卡随取随用",
    "Vibe Motion Zod 模板，横竖屏 16:9 / 9:16 一键切换",
    "先抽关键帧审片，确认构图再导出 MP4 并核验",
  ]),
  metricValue: z.string().default("1,473+"),
  metricLabel: z.string().default("随时可调用的 OpenMotion 本地灵感资产"),
  ctaText: z.string().default("让每个灵感，都有一束日光"),
  ctaSubtext: z.string().default("github.com/SpellingDragon/video-workbench"),
  heroImage: z.string().default("static:demo-assets/launch-hero.png"),
  secondaryImage: z.string().default("static:demo-assets/storyboard-board.png"),
  brandLogo: z.string().default("static:demo-assets/brand-mark.png"),
  bgmAudio: z.string().default(""),
  bgmVolume: z.number().min(0).max(1).default(0.35),
  brandkit: BrandkitSchema.default(DEFAULT_BRANDKIT),
});

export const CliTyperPropsSchema = z.object({
  windowTitle: z.string().default("atelier — pnpm workbench"),
  badgeText: z.string().default("FILM × CODE"),
  headline: z.string().default("像打字一样，把分镜变成电影"),
  promptPrefix: z.string().default("~/atelier %"),
  commandText: z.string().default("pnpm workbench render-still --frames 20,95,165"),
  outputLines: z.array(z.string()).default([
    "[01] 读取 OpenMotion 素材抽屉：绑定主视觉与色卡",
    "[02] 抽取 3 帧关键静图 · 画面留白与对比度检查通过",
    "[03] 帧驱动弹簧曲线就绪 · 零 CSS 动画漂移",
    "[✓] 静帧审片 PASSED · 开始导出 1080p MP4 成片",
  ]),
  footerNote: z.string().default("Every frame is a pure function of time."),
  previewImage: z.string().default("static:demo-assets/launch-hero.png"),
  brandLogo: z.string().default("static:demo-assets/brand-mark.png"),
  bgmAudio: z.string().default(""),
  bgmVolume: z.number().min(0).max(1).default(0.28),
  brandkit: BrandkitSchema.default(DEFAULT_BRANDKIT),
});

export const FisheyeCalloutPropsSchema = z.object({
  title: z.string().default("分镜特写 · 锁定节拍锚点"),
  subtitle: z.string().default("光学推镜放大细节，标注卡片在前景稳稳落版"),
  calloutTag: z.string().default("BEAT PEAK · 节拍峰值"),
  calloutTitle: z.string().default("182,400 帧/小时 · 情绪最高点"),
  calloutBody: z.string().default("对准分镜曲线的高潮锚点推进镜头，用高对比色卡解释「为什么这一帧值得被看见」。"),
  focusX: z.number().min(0.15).max(0.85).default(0.5),
  focusY: z.number().min(0.15).max(0.85).default(0.44),
  zoomScale: z.number().min(1.05).max(2.4).default(1.55),
  vignetteStrength: z.number().min(0).max(1).default(0.42),
  showScanlines: z.boolean().default(false),
  targetImage: z.string().default("static:demo-assets/storyboard-board.png"),
  brandLogo: z.string().default("static:demo-assets/brand-mark.png"),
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