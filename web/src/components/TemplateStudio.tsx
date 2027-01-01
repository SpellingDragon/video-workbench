import { Player, type PlayerRef } from "@remotion/player";
import { ASPECT_PRESETS, TEMPLATE_COMPONENTS } from "@remotion-templates/index.js";
import { Camera, Clapperboard, Copy, Music, Palette, RotateCcw, Sparkles, X } from "lucide-react";
import React, { useEffect, useMemo, useRef, useState } from "react";
import type { Brandkit, LocalAsset, RenderJob, TemplateMeta } from "../api";
import { dedupeBrandkits, toBrowserUrl } from "../displayUrl";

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
  templates, selectedTemplateId, onSelectTemplate, aspectKey, onChangeAspect,
  propsValue, onChangeProps, onResetProps, brandkits, localAssets,
  onPickSlotFromLibrary, onExtractStills, onRenderVideo, busyStill, busyVideo,
  recentStills, onJumpToReview, onToast,
}) => {
  const playerRef = useRef<PlayerRef>(null);
  const [sliderFrame, setSliderFrame] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showCli, setShowCli] = useState(false);

  const activeTemplate = useMemo(() => templates.find((t) => t.id === selectedTemplateId) || templates[0] || null, [templates, selectedTemplateId]);
  const compositionId = activeTemplate ? activeTemplate.id + "-" + aspectKey : "";

  useEffect(() => {
    const p = playerRef.current;
    if (!p) return;
    const sync = () => {
      setSliderFrame(p.getCurrentFrame());
      setIsPlaying(p.isPlaying());
    };
    p.addEventListener("frameupdate", sync);
    return () => p.removeEventListener("frameupdate", sync);
  }, [compositionId]);

  const initialFrame = activeTemplate ? Math.min(activeTemplate.durationInFrames - 1, activeTemplate.reviewFrames[0] || 20) : 0;

  useEffect(() => {
    setSliderFrame(initialFrame);
    setIsPlaying(false);
  }, [compositionId, initialFrame]);

  if (!activeTemplate) {
    return <div className="p-8 text-[#6B665E]">正在加载 Vibe Motion 模板片库…</div>;
  }

  const Component = TEMPLATE_COMPONENTS[activeTemplate.id];
  const aspect = ASPECT_PRESETS[aspectKey] || ASPECT_PRESETS["16x9"];

  const uniqueBrandkits = dedupeBrandkits(brandkits);
  const currentBrandkit = (propsValue.brandkit as Brandkit["style"] & { id?: string; name?: string }) || {};
  const matchingStills = recentStills.filter((s) => s.compositionId === compositionId && s.status === "completed");

  const setField = (key: string, val: unknown) => onChangeProps({ ...propsValue, [key]: val });

  const applyBrandkit = (kit: Brandkit) => {
    onChangeProps({ ...propsValue, brandkit: { id: kit.id, name: kit.name, ...kit.style } });
    onToast("已换色卡：" + kit.name);
  };

  const seekTo = (f: number) => {
    playerRef.current?.pause();
    playerRef.current?.seekTo(f);
    setSliderFrame(f);
    setIsPlaying(false);
  };

  const togglePlay = () => {
    const p = playerRef.current;
    if (!p) return;
    p.toggle();
    setIsPlaying(p.isPlaying());
  };

  const cliCmd = "pnpm --silent workbench render-still --composition " + compositionId + " --frames " + activeTemplate.reviewFrames.join(",");

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[290px_minmax(0,1fr)_370px] gap-4 h-full min-h-0">
      {/* LEFT: Visual Template Library + Brand Kit Quick Swatches */}
      <aside className="flex flex-col gap-4 overflow-y-auto pr-1">
        <div className="paper-card p-3.5">
          <div className="flex items-center justify-between mb-3 px-1">
            <span className="serif-title text-[18px] font-black">模板片库</span>
            <span className="chip-tag bg-[#FFC83D] mono-num">VIBE · {templates.length}</span>
          </div>
          <div className="flex flex-col gap-3">
            {templates.map((tpl, idx) => {
              const active = tpl.id === activeTemplate.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => { onSelectTemplate(tpl.id); setSliderFrame(0); }}
                  className={"text-left rounded-2xl overflow-hidden border-2 transition-all cursor-pointer " + (active ? "border-[#1E1E1E] shadow-[5px_5px_0_#FF5A36] bg-[#FFFDF8] -translate-x-0.5" : "border-[#1E1E1E]/25 bg-[#FFFDF8] hover:border-[#1E1E1E]")}
                >
                  <div className="relative h-[132px] bg-[#F6F2EA] border-b-2 overflow-hidden" style={{ borderColor: active ? "#1E1E1E" : "rgba(30,30,30,0.12)" }}>
                    <img src={"/template-posters/" + tpl.id + ".jpg"} alt={tpl.name} className="w-full h-full object-cover" />
                    <span className="absolute bottom-2 left-2 chip-tag bg-[#FFFDF8] mono-num text-[#1E1E1E]">{"0" + (idx + 1)}</span>
                    <span className="absolute bottom-2 right-2 chip-tag bg-[#FFC83D] text-[#1E1E1E] mono-num">{(tpl.durationInFrames / tpl.fps).toFixed(0)}s</span>
                  </div>
                  <div className="p-3">
                    <div className="serif-title text-[16px] font-black text-[#1E1E1E]">{tpl.name}</div>
                    <div className="text-[11px] text-[#6B665E] mt-1 line-clamp-2 leading-relaxed">{tpl.description}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="paper-card p-3.5">
          <div className="flex items-center justify-between mb-3 px-1">
            <div className="flex items-center gap-2"><Palette className="w-4 h-4 text-[#FF5A36]" /><span className="serif-title text-[17px] font-black">色卡速配</span></div>
            <span className="text-[11px] font-bold text-[#6B665E] mono-num">{uniqueBrandkits.length} 套</span>
          </div>
          <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto pr-1">
            {uniqueBrandkits.slice(0, 16).map((kit) => {
              const selected = currentBrandkit.id === kit.id;
              return (
                <button
                  key={kit.origin + "-" + kit.id}
                  type="button"
                  onClick={() => applyBrandkit(kit)}
                  className={"flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border-1.5 cursor-pointer transition-colors " + (selected ? "border-[#1E1E1E] bg-[#FFF3D6]" : "border-transparent hover:bg-[#F4EFE6]")}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: selected ? "#FF5A36" : "#C9C0AE" }} />
                    <span className="text-xs font-bold text-[#1E1E1E] truncate">{kit.name}</span>
                  </div>
                  <div className="flex rounded-md overflow-hidden border border-[#1E1E1E]/30 shrink-0" style={{ width: 64, height: 16 }}>
                    <span className="flex-1" style={{ background: kit.style.background }} />
                    <span className="flex-1" style={{ background: kit.style.primary }} />
                    <span className="flex-1" style={{ background: kit.style.surface }} />
                    <span className="flex-1" style={{ background: kit.style.foreground }} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* CENTER: Atelier Monitor + Film Strip Keyframe Review */}
      <section className="flex flex-col gap-3 min-w-0 overflow-y-auto pr-0.5">
        <div className="paper-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="serif-title text-[20px] font-black">{activeTemplate.name}</h2>
            <span className="chip-tag bg-[#EEF1FF] text-[#2B4EFF] mono-num">{compositionId}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex bg-[#F4EFE6] rounded-xl p-1 border-1.5 border-[#1E1E1E]">
              {activeTemplate.aspects.map((ak) => (
                <button
                  key={ak}
                  type="button"
                  onClick={() => onChangeAspect(ak)}
                  className={"px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer " + (ak === aspect.key ? "bg-[#2B4EFF] text-white shadow-sm" : "text-[#1E1E1E] hover:bg-[#FFFDF8]")}
                >
                  {ak === "16x9" ? "16:9 横屏" : "9:16 竖屏"}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setShowCli((v) => !v)} className="btn-paper px-3 py-2 text-xs"><Copy className="w-3.5 h-3.5" /><span>CLI</span></button>
          </div>
        </div>

        {showCli ? (
          <div className="paper-card px-4 py-2.5 flex items-center justify-between gap-3 bg-[#FFF8E7]">
            <code className="mono-num text-xs text-[#2B4EFF] truncate font-bold">{cliCmd}</code>
            <button type="button" onClick={async () => { await navigator.clipboard.writeText(cliCmd); onToast("已复制 CLI 命令"); }} className="btn-paper px-2.5 py-1 text-xs shrink-0">复制</button>
          </div>
        ) : null}

        {/* Monitor with film sprocket leader accent */}
        <div className="rounded-2xl border-2 border-[#1E1E1E] bg-[#FFFDF8] shadow-[6px_6px_0_#1E1E1E] overflow-hidden">
          <div className="sprocket-band" />
          <div className="paper-stage p-3.5 md:p-4 flex flex-col items-center justify-center">
            <div className="w-full flex items-center justify-center" style={{ maxWidth: aspect.height > aspect.width ? "235px" : "min(100%, 700px)" }}>
              {Component ? (
                <Player
                  key={compositionId}
                  ref={playerRef}
                  component={Component}
                  inputProps={propsValue}
                  durationInFrames={activeTemplate.durationInFrames}
                  initialFrame={initialFrame}
                  fps={activeTemplate.fps}
                  compositionWidth={aspect.width}
                  compositionHeight={aspect.height}
                  controls={false}
                  loop
                  style={{ width: "100%", aspectRatio: aspect.width + " / " + aspect.height, borderRadius: "12px", overflow: "hidden", border: "2px solid #1E1E1E" }}
                />
              ) : null}
            </div>

            {/* Single custom atelier transport bar */}
            <div className="mt-3.5 w-full max-w-[700px] flex items-center gap-3 bg-[#FFFDF8] border-1.5 border-[#1E1E1E] rounded-xl px-3 py-2">
              <button type="button" onClick={togglePlay} className="w-8 h-8 rounded-full bg-[#1E1E1E] text-[#FFC83D] flex items-center justify-center font-black text-xs cursor-pointer hover:bg-[#FF5A36] hover:text-white transition-colors shrink-0" title={isPlaying ? "暂停" : "播放"}>
                {isPlaying ? "❚❚" : "▶"}
              </button>
              <span className="mono-num text-xs font-extrabold text-[#1E1E1E] shrink-0">F{String(sliderFrame).padStart(3, "0")}</span>
              <input type="range" min={0} max={activeTemplate.durationInFrames - 1} value={sliderFrame} onChange={(e) => seekTo(Number(e.target.value))} className="atelier-range flex-1" />
              <span className="mono-num text-[11px] font-bold text-[#6B665E] shrink-0">{aspect.width}×{aspect.height}</span>
            </div>
          </div>
        </div>

        {/* Film Strip Keyframe Thumbnails (visual storyboard) */}
        <div className="paper-card p-3">
          <div className="flex items-center justify-between mb-2.5 px-1">
            <span className="text-xs font-extrabold text-[#1E1E1E]">分镜关键帧速览 <span className="font-normal text-[#6B665E]">· 点击缩略图跳转播放头</span></span>
            <span className="mono-num text-[10px] text-[#6B665E]">DURATION {(activeTemplate.durationInFrames / activeTemplate.fps).toFixed(1)}s</span>
          </div>
          <div className="grid grid-cols-4 gap-2.5">
            {activeTemplate.reviewFrames.map((f, i) => (
              <button key={f} type="button" onClick={() => seekTo(f)} className="group rounded-xl overflow-hidden border-1.5 border-[#1E1E1E]/30 hover:border-[#FF5A36] bg-[#FAF7F0] text-left cursor-pointer transition-all">
                <div className="aspect-video bg-[#EFE9DC] overflow-hidden border-b border-[#1E1E1E]/15">
                  <img src={"/review-frames/" + activeTemplate.id + "-" + f + ".jpg"} alt={"Frame " + f} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                </div>
                <div className="px-2 py-1.5 flex items-center justify-between">
                  <span className="mono-num text-[11px] font-bold">{"0" + (i + 1)}A · F{f}</span>
                  <span className="mono-num text-[10px] text-[#6B665E]">{(f / activeTemplate.fps).toFixed(1)}s</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Still-First Action Bar */}
        <div className="paper-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-semibold">
            {matchingStills.length > 0 ? (
              <button type="button" onClick={onJumpToReview} className="text-[#0E7C56] hover:underline cursor-pointer font-bold">✓ 已有 {matchingStills.length} 张实时抽帧静图 · 点击查看审片</button>
            ) : (
              <span className="text-[#6B665E]">推荐：先抽实时关键帧审片，确认排版后再导出 MP4</span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button type="button" disabled={busyStill} onClick={onExtractStills} className="btn-blue px-4 py-2.5 text-xs"><Camera className="w-4 h-4" /><span>{busyStill ? "抽帧渲染中…" : "1. 抽关键帧静图"}</span></button>
            <button type="button" disabled={busyVideo} onClick={onRenderVideo} className="btn-primary px-4 py-2.5 text-xs"><Clapperboard className="w-4 h-4" /><span>{busyVideo ? "MP4 导出中…" : "2. 导出 MP4 + 校验"}</span></button>
          </div>
        </div>
      </section>

      {/* RIGHT: Inspector (Asset Slots + Parameters) */}
      <aside className="paper-card p-4 overflow-y-auto flex flex-col gap-5">
        <div className="flex items-center justify-between border-b-2 border-[#1E1E1E] pb-3">
          <div className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-[#FF5A36]" /><span className="serif-title text-[18px] font-black">导演台</span></div>
          <button type="button" onClick={onResetProps} className="btn-paper px-2.5 py-1 text-[11px]"><RotateCcw className="w-3 h-3" /><span>重置</span></button>
        </div>

        <div className="flex flex-col gap-2.5">
          <div className="text-xs font-extrabold text-[#6B665E] tracking-wider uppercase">素材抽屉槽位</div>
          {activeTemplate.assetSlots.map((slot) => {
            const currentVal = String(propsValue[slot.key] || "");
            const thumbSrc = toBrowserUrl(currentVal);
            const isAudio = slot.accepts.includes("audio");
            return (
              <div key={slot.key} className="rounded-xl border-1.5 border-[#1E1E1E]/25 bg-[#FAF7F0] p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#1E1E1E] flex items-center gap-1.5">
                    {isAudio ? <Music className="w-3.5 h-3.5 text-[#2B4EFF]" /> : <span className="w-2 h-2 rounded-full bg-[#FF5A36]" />}
                    {slot.label}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={() => onPickSlotFromLibrary(slot.key, slot.accepts)} className="btn-paper px-2 py-1 text-[11px] text-[#2B4EFF]">选素材</button>
                    {currentVal ? (
                      <button type="button" onClick={() => setField(slot.key, "")} className="p-1 text-[#6B665E] hover:text-[#FF5A36] cursor-pointer" title="清空"><X className="w-3.5 h-3.5" /></button>
                    ) : null}
                  </div>
                </div>
                {currentVal ? (
                  <div className="mt-2 flex items-center gap-2 rounded-lg bg-[#FFFDF8] p-1.5 border border-[#1E1E1E]/20">
                    {thumbSrc && !isAudio ? (
                      <img src={thumbSrc} alt={slot.label} className="w-14 h-10 object-cover rounded border border-[#1E1E1E]/20 shrink-0" />
                    ) : (
                      <div className="w-10 h-10 rounded bg-[#FFF3D6] border border-[#1E1E1E]/20 flex items-center justify-center shrink-0"><Music className="w-4 h-4 text-[#FF5A36]" /></div>
                    )}
                    <span className="mono-num text-[10px] text-[#6B665E] truncate">{currentVal.replace("static:", "")}</span>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 border-t border-[#1E1E1E]/15 pt-4">
          <div className="serif-title text-[16px] font-black">文案与画面参数</div>
          {activeTemplate.fields.map((field) => {
            const val = propsValue[field.key];
            if (field.type === "stringList") {
              return (
                <label key={field.key} className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-[#1E1E1E]">{field.label}</span>
                  <textarea rows={4} value={Array.isArray(val) ? val.join("\n") : ""} onChange={(e) => setField(field.key, e.target.value.split("\n").map((s) => s.trim()).filter(Boolean))} className="input-at leading-relaxed" />
                </label>
              );
            }
            if (field.type === "textarea") {
              return (
                <label key={field.key} className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-[#1E1E1E]">{field.label}</span>
                  <textarea rows={3} value={String(val ?? "")} onChange={(e) => setField(field.key, e.target.value)} className="input-at leading-relaxed" />
                </label>
              );
            }
            if (field.type === "range") {
              const num = Number(val ?? field.min ?? 0);
              return (
                <label key={field.key} className="flex flex-col gap-1.5 py-0.5">
                  <div className="flex justify-between text-xs font-bold"><span>{field.label}</span><span className="mono-num text-[#FF5A36]">{num.toFixed(2)}</span></div>
                  <input type="range" min={field.min ?? 0} max={field.max ?? 1} step={field.step ?? 0.05} value={num} onChange={(e) => setField(field.key, Number(e.target.value))} className="atelier-range" />
                </label>
              );
            }
            if (field.type === "boolean") {
              return (
                <label key={field.key} className="flex items-center justify-between py-1.5 cursor-pointer">
                  <span className="text-xs font-bold text-[#1E1E1E]">{field.label}</span>
                  <button type="button" onClick={() => setField(field.key, !val)} className={"w-11 h-6 rounded-full border-2 border-[#1E1E1E] p-0.5 transition-colors cursor-pointer " + (val ? "bg-[#FF5A36]" : "bg-[#E7E0D0]")}>
                    <div className={"w-4 h-4 rounded-full bg-[#FFFDF8] border border-[#1E1E1E] transition-transform " + (val ? "translate-x-4.5" : "translate-x-0")} />
                  </button>
                </label>
              );
            }
            return (
              <label key={field.key} className="flex flex-col gap-1.5">
                <span className="text-xs font-bold text-[#1E1E1E]">{field.label}</span>
                <input type="text" value={String(val ?? "")} onChange={(e) => setField(field.key, e.target.value)} className="input-at" />
              </label>
            );
          })}
        </div>
      </aside>
    </div>
  );
};