import { Player, type PlayerRef } from "@remotion/player";
import { ASPECT_PRESETS, TEMPLATE_COMPONENTS } from "@remotion-templates/index.js";
import {
  Camera,
  CheckCircle2,
  Clapperboard,
  Copy,
  Film,
  Image as ImageIcon,
  Layers,
  Music,
  Palette,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import React, { useMemo, useRef, useState } from "react";
import type { Brandkit, LocalAsset, RenderJob, TemplateMeta } from "../api";

interface TemplateStudioProps {
  templates: TemplateMeta[];
  selectedTemplateId: string;
  onSelectTemplate: (id: string) => void;
  aspectKey: string;
  onChangeAspect: (aspect: string) => void;
  propsValue: Record<string, unknown>;
  onChangeProps: (next: Record<string, unknown>) => void;
  onResetProps: () => void;
  brandkits: Brandkit[];
  localAssets: LocalAsset[];
  onPickSlotFromLibrary: (slotKey: string, accepts: string[]) => void;
  onExtractStills: () => Promise<void>;
  onRenderVideo: () => Promise<void>;
  busyStill: boolean;
  busyVideo: boolean;
  recentStills: RenderJob[];
  onJumpToReview: () => void;
  onToast: (msg: string) => void;
}

export const TemplateStudio: React.FC<TemplateStudioProps> = ({
  templates,
  selectedTemplateId,
  onSelectTemplate,
  aspectKey,
  onChangeAspect,
  propsValue,
  onChangeProps,
  onResetProps,
  brandkits,
  localAssets,
  onPickSlotFromLibrary,
  onExtractStills,
  onRenderVideo,
  busyStill,
  busyVideo,
  recentStills,
  onJumpToReview,
  onToast,
}) => {
  const playerRef = useRef<PlayerRef>(null);
  const [showCliSnippet, setShowCliSnippet] = useState(false);

  const activeTemplate = useMemo(
    () => templates.find((t) => t.id === selectedTemplateId) || templates[0] || null,
    [templates, selectedTemplateId]
  );

  if (!activeTemplate) {
    return <div className="p-8 text-slate-400">正在加载 Vibe Motion 模板目录…</div>;
  }

  const Component = TEMPLATE_COMPONENTS[activeTemplate.id];
  const aspect = ASPECT_PRESETS[aspectKey] || ASPECT_PRESETS["16x9"];
  const compositionId = `${activeTemplate.id}-${aspect.key}`;
  const currentBrandkit = (propsValue.brandkit as Brandkit["style"] & { id?: string; name?: string }) || {};
  const matchingStills = recentStills.filter((s) => s.compositionId === compositionId && s.status === "completed");

  const setField = (key: string, val: unknown) => {
    onChangeProps({ ...propsValue, [key]: val });
  };

  const applyBrandkit = (kit: Brandkit) => {
    onChangeProps({
      ...propsValue,
      brandkit: {
        id: kit.id,
        name: kit.name,
        ...kit.style,
      },
    });
    onToast(`已套用品牌规范：${kit.name}`);
  };

  const cliCommand = `pnpm workbench render-still --composition ${compositionId} --frames ${activeTemplate.reviewFrames.join(",")} && pnpm workbench render-video --composition ${compositionId}`;

  const copyCli = async () => {
    try {
      await navigator.clipboard.writeText(cliCommand);
      onToast("已复制 Agent / CLI 渲染命令");
    } catch {
      onToast("复制失败，请手动复制");
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[290px_minmax(0,1fr)_370px] gap-4 h-full min-h-0">
      {/* Left: Vibe Motion Templates + Quick Brandkits */}
      <aside className="flex flex-col gap-4 overflow-y-auto pr-1">
        <div className="rounded-xl border border-slate-800 bg-[#111724] p-3.5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400">
              <Layers className="w-4 h-4" />
              <span>Vibe Motion 模板库</span>
            </div>
            <span className="text-[11px] text-slate-400">{templates.length} 套</span>
          </div>
          <div className="flex flex-col gap-2">
            {templates.map((tpl) => {
              const active = tpl.id === activeTemplate.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onSelectTemplate(tpl.id)}
                  className={`text-left rounded-lg p-3 border transition-colors cursor-pointer ${
                    active
                      ? "bg-amber-500/12 border-amber-500/60 text-slate-100"
                      : "bg-[#0d121d] border-slate-800/80 text-slate-300 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm">{tpl.name}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                      {(tpl.durationInFrames / tpl.fps).toFixed(0)}s
                    </span>
                  </div>
                  <div className="text-[11px] text-amber-300/80 mt-0.5 font-mono truncate">{tpl.vibeSource}</div>
                  <p className="text-xs text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">{tpl.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111724] p-3.5">
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400">
              <Palette className="w-4 h-4" />
              <span>快速切换 Brand Kit</span>
            </div>
            <span className="text-[11px] text-slate-400">OpenMotion {brandkits.length}</span>
          </div>
          <div className="grid grid-cols-1 gap-1.5 max-h-64 overflow-y-auto pr-1">
            {brandkits.slice(0, 14).map((kit) => {
              const selected = currentBrandkit.id === kit.id;
              return (
                <button
                  key={`${kit.origin}-${kit.id}`}
                  type="button"
                  onClick={() => applyBrandkit(kit)}
                  className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-left cursor-pointer ${
                    selected
                      ? "border-sky-400/70 bg-sky-500/10"
                      : "border-slate-800 bg-[#0d121d] hover:border-slate-700"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-200 truncate">{kit.name}</div>
                    <div className="text-[10px] text-slate-500">{kit.origin === "local" ? "本地自定义" : `OpenMotion · ${kit.appearance}`}</div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="w-3.5 h-3.5 rounded-full border border-slate-700" style={{ background: kit.style.background }} />
                    <span className="w-3.5 h-3.5 rounded-full border border-slate-700" style={{ background: kit.style.primary }} />
                    <span className="w-3.5 h-3.5 rounded-full border border-slate-700" style={{ background: kit.style.foreground }} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Center: Live @remotion/player Preview + Still-First Controls */}
      <section className="flex flex-col gap-3 min-w-0">
        <div className="rounded-xl border border-slate-800 bg-[#111724] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-100">{activeTemplate.name}</h2>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-amber-300">{compositionId}</span>
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              {aspect.width}×{aspect.height} · {activeTemplate.fps} fps · {activeTemplate.durationInFrames} 帧 ({(activeTemplate.durationInFrames / activeTemplate.fps).toFixed(1)}s)
            </div>
          </div>
          <div className="flex items-center gap-2">
            {activeTemplate.aspects.map((ak) => (
              <button
                key={ak}
                type="button"
                onClick={() => onChangeAspect(ak)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  ak === aspect.key
                    ? "bg-amber-500 text-slate-950 border-amber-400"
                    : "bg-[#0d121d] text-slate-300 border-slate-700 hover:border-slate-500"
                }`}
              >
                {ak === "16x9" ? "16:9 横屏" : "9:16 竖屏"}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowCliSnippet((v) => !v)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-700 bg-[#0d121d] text-slate-300 hover:border-slate-500 flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Agent CLI</span>
            </button>
          </div>
        </div>

        {showCliSnippet ? (
          <div className="rounded-xl border border-slate-800 bg-[#0d121d] px-4 py-2.5 flex items-center justify-between gap-3">
            <code className="text-xs text-sky-300 font-mono truncate">{cliCommand}</code>
            <button
              type="button"
              onClick={copyCli}
              className="shrink-0 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
            >
              复制
            </button>
          </div>
        ) : null}

        {/* Player Stage */}
        <div className="flex-1 rounded-xl border border-slate-800 bg-[#070a10] p-4 flex flex-col items-center justify-center min-h-[380px]">
          <div
            className="w-full flex items-center justify-center"
            style={{
              maxWidth: aspect.height > aspect.width ? "340px" : "920px",
            }}
          >
            {Component ? (
              <Player
                ref={playerRef}
                component={Component}
                inputProps={propsValue}
                durationInFrames={activeTemplate.durationInFrames}
                fps={activeTemplate.fps}
                compositionWidth={aspect.width}
                compositionHeight={aspect.height}
                controls
                loop
                style={{
                  width: "100%",
                  aspectRatio: `${aspect.width} / ${aspect.height}`,
                  borderRadius: "12px",
                  overflow: "hidden",
                  border: "1px solid #1e293b",
                }}
              />
            ) : null}
          </div>

          {/* Review Frame Quick Jump Strip */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs text-slate-400">建议审片关键帧：</span>
            {activeTemplate.reviewFrames.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => playerRef.current?.seekTo(f)}
                className="px-2.5 py-1 rounded-md text-xs font-mono bg-[#131a29] border border-slate-700 text-slate-200 hover:border-amber-400 cursor-pointer"
              >
                F{f} ({(f / activeTemplate.fps).toFixed(1)}s)
              </button>
            ))}
          </div>
        </div>

        {/* Bottom Action Bar: Still-First Review Gate -> Render MP4 */}
        <div className="rounded-xl border border-slate-800 bg-[#111724] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs">
            {matchingStills.length > 0 ? (
              <button type="button" onClick={onJumpToReview} className="flex items-center gap-1.5 text-emerald-400 hover:underline cursor-pointer">
                <CheckCircle2 className="w-4 h-4" />
                <span>已为当前 Composition 抽取 {matchingStills.length} 张关键帧静图（点击审片）</span>
              </button>
            ) : (
              <span className="text-slate-400">
                推荐流程：先点击「抽关键帧静图」检查排版与留白，再执行「导出 MP4」
              </span>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={busyStill}
              onClick={onExtractStills}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-sky-500/15 border border-sky-400/50 text-sky-300 hover:bg-sky-500/25 disabled:opacity-50 flex items-center gap-2 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>{busyStill ? "抽帧渲染中…" : "1. 抽关键帧静图"}</span>
            </button>
            <button
              type="button"
              disabled={busyVideo}
              onClick={onRenderVideo}
              className="px-4 py-2 rounded-lg text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-50 flex items-center gap-2 cursor-pointer"
            >
              <Clapperboard className="w-4 h-4" />
              <span>{busyVideo ? "MP4 导出中…" : "2. 导出 MP4 + ffprobe 校验"}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Right: Asset Slot Bindings + Dynamic Zod Parameter Inspector */}
      <aside className="rounded-xl border border-slate-800 bg-[#111724] p-4 overflow-y-auto flex flex-col gap-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400">
            <Sparkles className="w-4 h-4" />
            <span>素材槽位与参数编排</span>
          </div>
          <button
            type="button"
            onClick={onResetProps}
            className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>重置</span>
          </button>
        </div>

        {/* Asset Slots */}
        <div className="flex flex-col gap-2.5">
          <div className="text-xs font-semibold text-slate-300">OpenMotion / 本地素材槽位</div>
          {activeTemplate.assetSlots.map((slot) => {
            const currentVal = String(propsValue[slot.key] || "");
            const isAudio = slot.accepts.includes("audio");
            return (
              <div key={slot.key} className="rounded-lg border border-slate-800 bg-[#0c111b] p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                    {isAudio ? <Music className="w-3.5 h-3.5 text-sky-400" /> : <ImageIcon className="w-3.5 h-3.5 text-amber-400" />}
                    <span>{slot.label}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onPickSlotFromLibrary(slot.key, slot.accepts)}
                      className="px-2 py-1 rounded text-[11px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/40 hover:bg-amber-500/25 cursor-pointer"
                    >
                      从素材库选择
                    </button>
                    {currentVal ? (
                      <button
                        type="button"
                        onClick={() => setField(slot.key, "")}
                        className="p-1 rounded text-slate-400 hover:text-rose-400 cursor-pointer"
                        title="清空槽位"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    ) : null}
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">{slot.description}</p>
                {currentVal ? (
                  <div className="mt-2 flex items-center gap-2 rounded bg-[#131a29] p-1.5 border border-slate-800">
                    {!isAudio ? (
                      <img src={currentVal} alt={slot.label} className="w-12 h-9 object-cover rounded border border-slate-700 shrink-0" />
                    ) : (
                      <div className="w-9 h-9 rounded bg-sky-500/15 flex items-center justify-center shrink-0">
                        <Film className="w-4 h-4 text-sky-400" />
                      </div>
                    )}
                    <span className="text-[11px] font-mono text-slate-300 truncate">{currentVal}</span>
                  </div>
                ) : localAssets.filter((a) => slot.accepts.includes(a.category)).length > 0 ? (
                  <select
                    className="mt-2 w-full rounded bg-[#131a29] border border-slate-700 px-2 py-1 text-xs text-slate-300"
                    value=""
                    onChange={(e) => {
                      if (e.target.value) setField(slot.key, e.target.value);
                    }}
                  >
                    <option value="">快速绑定本地已导入素材…</option>
                    {localAssets
                      .filter((a) => slot.accepts.includes(a.category))
                      .map((a) => (
                        <option key={a.id} value={a.mediaUrl}>
                          {a.title} ({a.filename})
                        </option>
                      ))}
                  </select>
                ) : null}
              </div>
            );
          })}
        </div>

        {/* Dynamic Fields */}
        <div className="flex flex-col gap-3 border-t border-slate-800 pt-4">
          <div className="text-xs font-semibold text-slate-300">文案与动效参数</div>
          {activeTemplate.fields.map((field) => {
            const val = propsValue[field.key];
            if (field.type === "stringList") {
              const textVal = Array.isArray(val) ? val.join("\n") : "";
              return (
                <label key={field.key} className="flex flex-col gap-1">
                  <span className="text-xs text-slate-400">{field.label}</span>
                  <textarea
                    rows={4}
                    value={textVal}
                    onChange={(e) =>
                      setField(
                        field.key,
                        e.target.value.split("\n").map((s) => s.trim()).filter(Boolean)
                      )
                    }
                    className="rounded-lg border border-slate-700 bg-[#0b0f17] px-2.5 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
                  />
                </label>
              );
            }
            if (field.type === "textarea") {
              return (
                <label key={field.key} className="flex flex-col gap-1">
                  <span className="text-xs text-slate-400">{field.label}</span>
                  <textarea
                    rows={3}
                    value={String(val ?? "")}
                    onChange={(e) => setField(field.key, e.target.value)}
                    className="rounded-lg border border-slate-700 bg-[#0b0f17] px-2.5 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
                  />
                </label>
              );
            }
            if (field.type === "range") {
              const num = Number(val ?? field.min ?? 0);
              return (
                <label key={field.key} className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">{field.label}</span>
                    <span className="font-mono text-amber-300">{num.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={field.min ?? 0}
                    max={field.max ?? 1}
                    step={field.step ?? 0.05}
                    value={num}
                    onChange={(e) => setField(field.key, Number(e.target.value))}
                    className="accent-amber-500"
                  />
                </label>
              );
            }
            if (field.type === "boolean") {
              return (
                <label key={field.key} className="flex items-center justify-between py-1 cursor-pointer">
                  <span className="text-xs text-slate-300">{field.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(val)}
                    onChange={(e) => setField(field.key, e.target.checked)}
                    className="w-4 h-4 accent-amber-500"
                  />
                </label>
              );
            }
            return (
              <label key={field.key} className="flex flex-col gap-1">
                <span className="text-xs text-slate-400">{field.label}</span>
                <input
                  type="text"
                  value={String(val ?? "")}
                  onChange={(e) => setField(field.key, e.target.value)}
                  className="rounded-lg border border-slate-700 bg-[#0b0f17] px-2.5 py-1.5 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
                />
              </label>
            );
          })}
        </div>
      </aside>
    </div>
  );
};
