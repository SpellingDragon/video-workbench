import { Clapperboard, Database, Film, Palette, RefreshCw, ShieldCheck } from "lucide-react";
import React, { useEffect, useState } from "react";
import { api, type Brandkit, type DoctorReport, type LocalAsset, type RenderJob, type TemplateMeta } from "./api";
import { AssetLibraryPanel } from "./components/AssetLibraryPanel";
import { BrandkitPanel } from "./components/BrandkitPanel";
import { RenderReviewPanel } from "./components/RenderReviewPanel";
import { TemplateStudio } from "./components/TemplateStudio";

type ActiveTab = "studio" | "assets" | "brandkits" | "renders";

export default function App() {
  const [tab, setTab] = useState<ActiveTab>("studio");
  const [doctor, setDoctor] = useState<DoctorReport | null>(null);
  const [templates, setTemplates] = useState<TemplateMeta[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("BrandLaunchHypercut");
  const [aspectKey, setAspectKey] = useState<string>("16x9");
  const [propsByTemplate, setPropsByTemplate] = useState<Record<string, Record<string, unknown>>>({});
  const [localAssets, setLocalAssets] = useState<LocalAsset[]>([]);
  const [brandkits, setBrandkits] = useState<Brandkit[]>([]);
  const [renders, setRenders] = useState<RenderJob[]>([]);
  const [pickingSlot, setPickingSlot] = useState<{ slotKey: string; accepts: string[] } | null>(null);
  const [busyStill, setBusyStill] = useState(false);
  const [busyVideo, setBusyVideo] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 3600);
  };

  const refreshAll = async () => {
    const [doc, tplRes, astRes, bkRes, renRes] = await Promise.all([
      api.doctor(),
      api.templates(),
      api.localAssets(),
      api.brandkits(),
      api.renders(),
    ]);
    setDoctor(doc);
    setTemplates(tplRes.templates);
    setLocalAssets(astRes.items);
    setBrandkits(bkRes.items);
    setRenders(renRes.items);
    setPropsByTemplate((prev) => {
      const next = { ...prev };
      for (const t of tplRes.templates) {
        if (!next[t.id]) next[t.id] = { ...t.defaultProps };
      }
      return next;
    });
  };

  useEffect(() => {
    void refreshAll().catch((e) => showToast(e instanceof Error ? e.message : String(e)));
  }, []);

  const activeTemplate = templates.find((t) => t.id === selectedTemplateId) || templates[0] || null;
  const currentProps = activeTemplate ? propsByTemplate[activeTemplate.id] || activeTemplate.defaultProps : {};
  const compositionId = activeTemplate ? `${activeTemplate.id}-${aspectKey}` : "BrandLaunchHypercut-16x9";

  const updateCurrentProps = (next: Record<string, unknown>) => {
    if (!activeTemplate) return;
    setPropsByTemplate((prev) => ({ ...prev, [activeTemplate.id]: next }));
  };

  const handleExtractStills = async () => {
    if (!activeTemplate) return;
    setBusyStill(true);
    try {
      const res = await api.renderStill({
        compositionId,
        frames: activeTemplate.reviewFrames,
        props: currentProps,
        scale: 0.75,
      });
      const ren = await api.renders();
      setRenders(ren.items);
      showToast(`已抽取 ${res.stills.length} 张审片静图，切换到审片中心查看`);
      setTab("renders");
    } catch (e) {
      showToast(e instanceof Error ? e.message : String(e));
    } finally {
      setBusyStill(false);
    }
  };

  const handleRenderVideo = async () => {
    if (!activeTemplate) return;
    setBusyVideo(true);
    try {
      const matchingStillIds = renders
        .filter((r) => r.kind === "still" && r.compositionId === compositionId && r.status === "completed")
        .slice(0, 4)
        .map((r) => r.id);
      const res = await api.renderVideo({
        compositionId,
        props: currentProps,
        stillReviewIds: matchingStillIds,
      });
      const ren = await api.renders();
      setRenders(ren.items);
      showToast(`MP4 导出并校验完成：${res.job.relativePath}`);
      setTab("renders");
    } catch (e) {
      showToast(e instanceof Error ? e.message : String(e));
    } finally {
      setBusyVideo(false);
    }
  };

  const handleBindAssetUrl = (url: string, label: string) => {
    if (!activeTemplate) return;
    const slotKey = pickingSlot?.slotKey || activeTemplate.assetSlots[0]?.key;
    if (!slotKey) return;
    updateCurrentProps({ ...currentProps, [slotKey]: url });
    setPickingSlot(null);
    setTab("studio");
    showToast(`已将「${label}」绑定到 ${slotKey}`);
  };

  const handleApplyBrandkit = (kit: Brandkit) => {
    updateCurrentProps({
      ...currentProps,
      brandkit: { id: kit.id, name: kit.name, ...kit.style },
    });
    setTab("studio");
    showToast(`已套用品牌规范：${kit.name}`);
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0b0f17] text-slate-100 overflow-hidden">
      {/* Top Navigation & Telemetry Bar */}
      <header className="h-14 shrink-0 border-b border-slate-800 bg-[#0e1420] px-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center font-black">
            <Film className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-slate-100">本地视频工作台</div>
            <div className="text-[10px] text-slate-400 font-mono">OpenMotion 素材库 × Vibe Motion 模板引擎</div>
          </div>
        </div>

        <nav className="flex items-center gap-1.5">
          {[
            { id: "studio", label: "模板演播室", icon: Clapperboard },
            { id: "assets", label: "素材库", icon: Database },
            { id: "brandkits", label: "品牌规范", icon: Palette },
            { id: "renders", label: "审片与导出", icon: ShieldCheck },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as ActiveTab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-2 text-[11px] font-mono">
          <span className={`px-2 py-1 rounded-md border ${doctor?.ready ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" : "border-amber-500/40 bg-amber-500/10 text-amber-300"}`}>
            {doctor?.ready ? "● Remotion + ffprobe 就绪" : "○ 检测中"}
          </span>
          <span className="px-2 py-1 rounded-md border border-sky-500/40 bg-sky-500/10 text-sky-300">
            OpenMotion: {doctor?.openMotion.localCheckout.counts.totalMediaAssets ?? 0} 资产 / {doctor?.openMotion.liveApi.reachable ? "实时在线" : "本地直连"}
          </span>
          <button
            type="button"
            onClick={async () => {
              await api.refreshOpenMotion();
              await refreshAll();
              showToast("已刷新 OpenMotion 索引与环境诊断");
            }}
            className="p-1.5 rounded-lg border border-slate-800 text-slate-400 hover:text-slate-200 cursor-pointer"
            title="刷新工作台状态"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Main Workspace Surface */}
      <main className="flex-1 min-h-0 p-4">
        {tab === "studio" ? (
          <TemplateStudio
            templates={templates}
            selectedTemplateId={selectedTemplateId}
            onSelectTemplate={setSelectedTemplateId}
            aspectKey={aspectKey}
            onChangeAspect={setAspectKey}
            propsValue={currentProps}
            onChangeProps={updateCurrentProps}
            onResetProps={() => {
              if (activeTemplate) updateCurrentProps({ ...activeTemplate.defaultProps });
            }}
            brandkits={brandkits}
            localAssets={localAssets}
            onPickSlotFromLibrary={(slotKey, accepts) => {
              setPickingSlot({ slotKey, accepts });
              setTab("assets");
            }}
            onExtractStills={handleExtractStills}
            onRenderVideo={handleRenderVideo}
            busyStill={busyStill}
            busyVideo={busyVideo}
            recentStills={renders}
            onJumpToReview={() => setTab("renders")}
            onToast={showToast}
          />
        ) : tab === "assets" ? (
          <AssetLibraryPanel
            localAssets={localAssets}
            onRefreshLocalAssets={async () => setLocalAssets((await api.localAssets()).items)}
            doctor={doctor}
            onRefreshDoctor={async () => setDoctor(await api.doctor())}
            pickingSlot={pickingSlot}
            onCancelPickSlot={() => setPickingSlot(null)}
            onBindAssetUrl={handleBindAssetUrl}
            onToast={showToast}
          />
        ) : tab === "brandkits" ? (
          <BrandkitPanel
            brandkits={brandkits}
            activeBrandkitId={(currentProps.brandkit as { id?: string } | undefined)?.id}
            onApplyBrandkit={handleApplyBrandkit}
            onRefreshBrandkits={async () => setBrandkits((await api.brandkits()).items)}
            onToast={showToast}
          />
        ) : (
          <RenderReviewPanel
            renders={renders}
            onRefresh={async () => setRenders((await api.renders()).items)}
            onTriggerVideoFromStudio={handleRenderVideo}
            busyVideo={busyVideo}
          />
        )}
      </main>

      {toast ? (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl border border-amber-500/50 bg-[#151d2e] px-4 py-2.5 text-xs font-medium text-amber-100 shadow-2xl">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
