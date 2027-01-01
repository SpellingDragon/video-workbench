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
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
  return (n / (1024 * 1024)).toFixed(2) + " MB";
}

export const RenderReviewPanel: React.FC<RenderReviewPanelProps> = ({ renders, onRefresh, onTriggerVideoFromStudio, busyVideo }) => {
  const [zoomStill, setZoomStill] = useState<RenderJob | null>(null);
  const stills = renders.filter((r) => r.kind === "still" && r.status === "completed");
  const videos = renders.filter((r) => r.kind === "video");

  return (
    <div className="flex flex-col gap-5 h-full overflow-y-auto pr-1">
      <div className="paper-card-solid px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="serif-title text-[21px] font-black">审片台与成片交付室</h2>
          <p className="text-xs text-[#6B665E] mt-1 font-medium">坚持「先抽静帧看构图，再导出 MP4 做 ffprobe 与 SHA-256 核验」的出片纪律</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button type="button" onClick={() => void onRefresh()} className="btn-paper px-3.5 py-2 text-xs"><RefreshCw className="w-3.5 h-3.5" /><span>刷新记录</span></button>
          <button type="button" disabled={busyVideo} onClick={() => void onTriggerVideoFromStudio()} className="btn-primary px-4 py-2 text-xs"><Clapperboard className="w-4 h-4" /><span>{busyVideo ? "导出 MP4 中…" : "导出当前模板 MP4"}</span></button>
        </div>
      </div>

      <section>
        <div className="flex items-center gap-2 mb-3 px-1">
          <ShieldCheck className="w-4 h-4 text-[#FF5A36]" />
          <span className="serif-title text-[18px] font-black">正式成片与元数据核验</span>
          <span className="chip-tag bg-[#FFC83D] mono-num">{videos.length}</span>
        </div>
        {videos.length === 0 ? <div className="paper-card p-8 text-center text-xs text-[#6B665E] font-bold">暂无导出的 MP4。点击上方「导出当前模板 MP4」试试。</div> : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {videos.slice(0, 6).map((v) => (
              <div key={v.id} className="paper-card overflow-hidden">
                <div className="bg-[#F4EFE6] aspect-video flex items-center justify-center border-b-1.5 border-[#1E1E1E]/20">
                  {v.status === "completed" && v.previewUrl ? <video src={v.previewUrl + "#t=1.5"} preload="metadata" controls className="w-full h-full object-contain bg-[#FFFDF8]" /> : <div className="text-xs font-bold text-[#FF5A36] p-4">{v.error || v.status}</div>}
                </div>
                <div className="p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div><div className="serif-title text-[16px] font-black">{v.compositionId}</div><div className="mono-num text-[11px] text-[#6B665E] mt-0.5">{v.relativePath}</div></div>
                    {v.previewUrl ? <a href={v.previewUrl} download className="btn-paper px-3 py-1.5 text-xs"><Download className="w-3.5 h-3.5" /><span>下载</span></a> : null}
                  </div>
                  {v.probe ? (
                    <div className="rounded-xl bg-[#FAF7F0] border-1.5 border-[#1E1E1E]/20 p-3 grid grid-cols-4 gap-2 text-xs">
                      <div><div className="text-[10px] text-[#6B665E] font-bold">分辨率</div><div className="mono-num font-extrabold text-[#0E7C56] mt-0.5">{v.probe.width}×{v.probe.height}</div></div>
                      <div><div className="text-[10px] text-[#6B665E] font-bold">时长 / 帧率</div><div className="mono-num font-extrabold mt-0.5">{v.probe.durationSec}s · {v.probe.fps}fps</div></div>
                      <div><div className="text-[10px] text-[#6B665E] font-bold">编码 / 体积</div><div className="mono-num font-extrabold mt-0.5">{v.probe.videoCodec} · {formatBytes(v.probe.sizeBytes)}</div></div>
                      <div><div className="text-[10px] text-[#6B665E] font-bold">渲染耗时</div><div className="mono-num font-extrabold mt-0.5">{v.durationMs ? (v.durationMs / 1000).toFixed(1) + "s" : "—"}</div></div>
                      <div className="col-span-4 mono-num text-[10px] text-[#6B665E] truncate border-t border-[#1E1E1E]/10 pt-2">SHA-256: {v.probe.sha256}</div>
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center gap-2 mb-3 px-1">
          <Camera className="w-4 h-4 text-[#2B4EFF]" />
          <span className="serif-title text-[18px] font-black">关键帧胶片联系表</span>
          <span className="chip-tag bg-[#EEF1FF] text-[#2B4EFF] mono-num">{stills.length}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {stills.slice(0, 16).map((s) => (
            <button key={s.id} type="button" onClick={() => setZoomStill(s)} className="paper-card overflow-hidden text-left cursor-pointer hover:-translate-y-0.5 transition-transform">
              <div className="sprocket-band !h-3" />
              <div className="aspect-video bg-[#F4EFE6] flex items-center justify-center overflow-hidden">
                {s.previewUrl ? <img src={s.previewUrl} alt={"F" + s.frame} className="w-full h-full object-contain" /> : null}
              </div>
              <div className="sprocket-band !h-3" />
              <div className="p-2.5 border-t border-[#1E1E1E]/15">
                <div className="flex items-center justify-between text-xs font-extrabold"><span>Frame {s.frame}</span><span className="text-[#0E7C56] mono-num text-[11px] flex items-center gap-1"><CheckCircle2 className="w-3 h-3" />{s.durationMs ? (s.durationMs / 1000).toFixed(1) + "s" : "OK"}</span></div>
                <div className="mono-num text-[10px] text-[#6B665E] truncate mt-1">{s.compositionId} · {s.probe?.width}×{s.probe?.height}</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {zoomStill && zoomStill.previewUrl ? (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-6" onClick={() => setZoomStill(null)}>
          <div className="paper-card-solid p-3 max-w-5xl flex flex-col gap-2" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-1 text-xs font-bold mono-num"><span>{zoomStill.compositionId} · Frame {zoomStill.frame} · {zoomStill.probe?.width}×{zoomStill.probe?.height}</span><button type="button" onClick={() => setZoomStill(null)} className="btn-paper px-2.5 py-1">关闭</button></div>
            <img src={zoomStill.previewUrl} alt="Still preview" className="max-h-[80vh] rounded-xl object-contain border border-[#1E1E1E]/20" />
          </div>
        </div>
      ) : null}
    </div>
  );
};
