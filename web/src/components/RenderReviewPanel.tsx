import { Camera, CheckCircle2, Clapperboard, Download, RefreshCw, ShieldCheck } from "lucide-react";
import React, { useState } from "react";
import type { RenderJob } from "../api";

interface RenderReviewPanelProps {
  renders: RenderJob[];
  onRefresh: () => Promise<void>;
  onTriggerVideoFromStudio: () => Promise<void>;
  busyVideo: boolean;
}

function formatBytes(n?: number): string {
  if (!n) return "—";
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export const RenderReviewPanel: React.FC<RenderReviewPanelProps> = ({
  renders,
  onRefresh,
  onTriggerVideoFromStudio,
  busyVideo,
}) => {
  const [zoomStill, setZoomStill] = useState<RenderJob | null>(null);
  const stills = renders.filter((r) => r.kind === "still");
  const videos = renders.filter((r) => r.kind === "video");

  return (
    <div className="flex flex-col gap-5 h-full overflow-y-auto pr-1">
      {/* Header */}
      <div className="rounded-xl border border-slate-800 bg-[#111724] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-100">「先静帧、后渲染」审片与产物核验中心</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            所有导出均自动通过 ffprobe 提取真实时长、分辨率、编码格式与 SHA-256，防止盲渲染浪费算力。
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void onRefresh()}
            className="px-3 py-1.5 rounded-lg text-xs border border-slate-700 bg-[#0b0f17] text-slate-300 hover:border-slate-500 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>刷新列表</span>
          </button>
          <button
            type="button"
            disabled={busyVideo}
            onClick={() => void onTriggerVideoFromStudio()}
            className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
          >
            <Clapperboard className="w-3.5 h-3.5" />
            <span>{busyVideo ? "导出 MP4 中…" : "确认静帧无误 · 导出 MP4"}</span>
          </button>
        </div>
      </div>

      {/* Video Renders */}
      <section>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400 mb-3">
          <ShieldCheck className="w-4 h-4" />
          <span>已导出视频与 ffprobe 核验报告 ({videos.length})</span>
        </div>
        {videos.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-500">
            暂无正式导出的视频产物。建议先在演播室抽取静帧检查，确认后再点击「导出 MP4」。
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {videos.map((v) => (
              <div key={v.id} className="rounded-xl border border-slate-800 bg-[#111724] overflow-hidden">
                <div className="bg-black aspect-video flex items-center justify-center">
                  {v.status === "completed" && v.previewUrl ? (
                    <video src={v.previewUrl} controls className="w-full h-full object-contain" />
                  ) : (
                    <div className="text-xs text-slate-400 p-4">{v.error || `状态：${v.status}`}</div>
                  )}
                </div>
                <div className="p-3.5 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-slate-100">{v.compositionId}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{v.relativePath}</div>
                    </div>
                    {v.previewUrl ? (
                      <a
                        href={v.previewUrl}
                        download
                        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-slate-200 hover:bg-slate-700 flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>下载</span>
                      </a>
                    ) : null}
                  </div>
                  {v.probe ? (
                    <div className="rounded-lg bg-[#0a0e17] border border-slate-800 p-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono">
                      <div>
                        <div className="text-slate-500">分辨率</div>
                        <div className="text-emerald-300">{v.probe.width}×{v.probe.height}</div>
                      </div>
                      <div>
                        <div className="text-slate-500">时长 / FPS</div>
                        <div className="text-slate-200">{v.probe.durationSec}s · {v.probe.fps}fps</div>
                      </div>
                      <div>
                        <div className="text-slate-500">编码 / 体积</div>
                        <div className="text-slate-200">{v.probe.videoCodec} · {formatBytes(v.probe.sizeBytes)}</div>
                      </div>
                      <div>
                        <div className="text-slate-500">耗时</div>
                        <div className="text-slate-200">{v.durationMs ? `${(v.durationMs / 1000).toFixed(1)}s` : "—"}</div>
                      </div>
                      <div className="col-span-2 sm:col-span-4 text-[10px] text-slate-400 truncate border-t border-slate-800 pt-1.5">
                        SHA-256: {v.probe.sha256}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Still Review Grid */}
      <section>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400 mb-3">
          <Camera className="w-4 h-4" />
          <span>关键帧静图审片记录 ({stills.length})</span>
        </div>
        {stills.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-500">
            暂无关键帧静图。在演播室点击「1. 抽关键帧静图」即可一次抽取多帧检查排版与留白。
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {stills.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setZoomStill(s)}
                className="text-left rounded-xl border border-slate-800 bg-[#111724] overflow-hidden hover:border-sky-400/60 cursor-pointer"
              >
                <div className="h-40 bg-black flex items-center justify-center relative">
                  {s.previewUrl ? (
                    <img src={s.previewUrl} alt={`${s.compositionId} F${s.frame}`} className="w-full h-full object-contain" />
                  ) : (
                    <span className="text-xs text-rose-400 p-2">{s.error || s.status}</span>
                  )}
                  <span className="absolute top-2 left-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/80 text-sky-300">
                    Frame {s.frame}
                  </span>
                </div>
                <div className="p-2.5">
                  <div className="text-xs font-semibold text-slate-200 truncate">{s.compositionId}</div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono mt-1">
                    <span>{s.probe?.width}×{s.probe?.height}</span>
                    <span className="text-emerald-400 flex items-center gap-0.5">
                      <CheckCircle2 className="w-3 h-3" />
                      {s.durationMs ? `${(s.durationMs / 1000).toFixed(1)}s` : "OK"}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {zoomStill && zoomStill.previewUrl ? (
        <div className="fixed inset-0 bg-black/85 z-50 flex items-center justify-center p-6" onClick={() => setZoomStill(null)}>
          <div className="max-w-5xl max-h-[88vh] flex flex-col gap-2" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between text-xs text-slate-200 font-mono">
              <span>{zoomStill.compositionId} · Frame {zoomStill.frame} · {zoomStill.probe?.width}×{zoomStill.probe?.height}</span>
              <button type="button" onClick={() => setZoomStill(null)} className="px-2.5 py-1 rounded bg-slate-800 cursor-pointer">关闭</button>
            </div>
            <img src={zoomStill.previewUrl} alt="Still preview" className="max-h-[80vh] rounded-lg border border-slate-700 object-contain" />
          </div>
        </div>
      ) : null}
    </div>
  );
};
