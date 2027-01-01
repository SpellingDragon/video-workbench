import { Clapperboard, Database, Palette, RefreshCw, ShieldCheck } from "lucide-react";
import React, { useEffect, useState } from "react";
import { api, type Brandkit, type DoctorReport, type LocalAsset, type RenderJob, type TemplateMeta } from "./api";
import { AssetLibraryPanel } from "./components/AssetLibraryPanel";
import { BrandkitPanel } from "./components/BrandkitPanel";
import { RenderReviewPanel } from "./components/RenderReviewPanel";
import { TemplateStudio } from "./components/TemplateStudio";
import { toBrowserUrl } from "./displayUrl";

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
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3800);
  };

  const refreshAll = async () => {
    const [doc, tplRes, astRes, bkRes, renRes] = await Promise.all([
      api.doctor(), api.templates(), api.localAssets(), api.brandkits(), api.renders(),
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
  const compositionId = activeTemplate ? activeTemplate.id + "-" + aspectKey : "BrandLaunchHypercut-16x9";

  const updateCurrentProps = (next: Record<string, unknown>) => {
    if (!activeTemplate) return;
    setPropsByTemplate((prev) => ({ ...prev, [activeTemplate.id]: next }));
  };

  const handleExtractStills = async () => {
    if (!activeTemplate) return;
    setBusyStill(true);
    try {
      const res = await api.renderStill({ compositionId, frames: activeTemplate.reviewFrames, props: currentProps, scale: 0.75 });
      setRenders((await api.renders()).items);
      showToast("已抽取 " + res.stills.length + " 张实时审片静图");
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
      const matchingStillIds = renders.filter((r) => r.kind === "still" && r.compositionId === compositionId && r.status === "completed").slice(0, 4).map((r) => r.id);
      const res = await api.renderVideo({ compositionId, props: currentProps, stillReviewIds: matchingStillIds });
      setRenders((await api.renders()).items);
      showToast("MP4 导出与 ffprobe 校验完成");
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
    showToast("已将「" + label + "」绑定到 " + slotKey);
  };

  const handleApplyBrandkit = (kit: Brandkit) => {
    updateCurrentProps({ ...currentProps, brandkit: { id: kit.id, name: kit.name, ...kit.style } });
    setTab("studio");
    showToast("已套用品牌色卡：" + kit.name);
  };

  const tabs = [
    { id: "studio", label: "模板演播室", icon: Clapperboard },
    { id: "assets", label: "素材抽屉", icon: Database },
    { id: "brandkits", label: "品牌色卡", icon: Palette },
    { id: "renders", label: "审片与成片", icon: ShieldCheck },
  ];

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden" style={{ background: "#F4EFE6", color: "#1E1E1E" }}>
      <header className="h-[74px] shrink-0 border-b-2 border-[#1E1E1E] bg-[#FAF7F0] px-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img src="/demo-assets/brand-mark.png" alt="logo" className="w-11 h-11 object-contain" />
          <div>
            <div className="flex items-center gap-2.5">
              <span className="serif-title text-[21px] font-black tracking-tight">日光胶片工作室</span>
              <span className="chip-tag bg-[#FFC83D] text-[#1E1E1E] mono-num">v0.1.1</span>
            </div>
            <div className="mono-num text-[10px] font-bold tracking-[1.5px] text-[#6B665E] mt-0.5">OPENMOTION × VIBE MOTION · LOCAL VIDEO WORKBENCH</div>
          </div>
        </div>

        <nav className="flex items-center gap-1 bg-[#FFFDF8] border-2 border-[#1E1E1E] rounded-full p-1 shadow-[3px_3px_0_#1E1E1E]">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button key={item.id} type="button" onClick={() => setTab(item.id as ActiveTab)} className={"px-4 py-2 rounded-full text-[13px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors " + (active ? "bg-[#1E1E1E] text-[#FFC83D]" : "text-[#1E1E1E] hover:bg-[#F4EFE6]")}>
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden xl:flex items-center gap-2 text-[12px]">
          <span className={"chip-tag px-2.5 py-1 bg-[#E9F7F0] text-[#0E7C56]"}>
            {doctor?.ready ? "● 渲染环境就绪" : "○ 环境检测中"}
          </span>
          <span
            className="chip-tag px-2.5 py-1 bg-[#EEF1FF] text-[#2B4EFF] cursor-default"
            title="正在直接读取本地 services/openmotion/library/ 中的媒体与 Brand Kit"
          >
            素材库 · 本地已连 {doctor?.openMotion.localCheckout.counts.totalMediaAssets ?? 0}
          </span>
          <button
            type="button"
            onClick={() => setTab("assets")}
            className="chip-tag px-2.5 py-1 bg-[#FFFDF8] text-[#6B665E] cursor-pointer hover:bg-[#F4EFE6]"
            title="OpenMotion 官方后端 API / MCP 未运行（需启动其 Docker 服务后在素材抽屉里配置）。本地素材库不受影响。"
          >
            {doctor?.openMotion.liveApi.reachable ? "● 实时服务在线" : "○ 实时服务未启动"}
          </button>
          <button type="button" onClick={async () => { await api.refreshOpenMotion(); await refreshAll(); showToast("已刷新 OpenMotion 素材索引"); }} className="btn-paper p-2" title="刷新状态">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="flex-1 min-h-0 p-4">
        {tab === "studio" ? (
          <TemplateStudio
            templates={templates} selectedTemplateId={selectedTemplateId} onSelectTemplate={setSelectedTemplateId}
            aspectKey={aspectKey} onChangeAspect={setAspectKey}
            propsValue={currentProps} onChangeProps={updateCurrentProps}
            onResetProps={() => { if (activeTemplate) updateCurrentProps({ ...activeTemplate.defaultProps }); }}
            brandkits={brandkits} localAssets={localAssets}
            onPickSlotFromLibrary={(slotKey, accepts) => { setPickingSlot({ slotKey, accepts }); setTab("assets"); }}
            onExtractStills={handleExtractStills} onRenderVideo={handleRenderVideo}
            busyStill={busyStill} busyVideo={busyVideo} recentStills={renders}
            onJumpToReview={() => setTab("renders")} onToast={showToast}
          />
        ) : tab === "assets" ? (
          <AssetLibraryPanel
            localAssets={localAssets} onRefreshLocalAssets={async () => setLocalAssets((await api.localAssets()).items)}
            doctor={doctor} onRefreshDoctor={async () => setDoctor(await api.doctor())}
            pickingSlot={pickingSlot} onCancelPickSlot={() => setPickingSlot(null)}
            onBindAssetUrl={handleBindAssetUrl} onToast={showToast}
          />
        ) : tab === "brandkits" ? (
          <BrandkitPanel
            brandkits={brandkits} activeBrandkitId={(currentProps.brandkit as { id?: string } | undefined)?.id}
            onApplyBrandkit={handleApplyBrandkit} onRefreshBrandkits={async () => setBrandkits((await api.brandkits()).items)}
            onToast={showToast}
          />
        ) : (
          <RenderReviewPanel renders={renders} onRefresh={async () => setRenders((await api.renders()).items)} onTriggerVideoFromStudio={handleRenderVideo} busyVideo={busyVideo} />
        )}
      </main>

      {toast ? (
        <div className="fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-2xl bg-[#FFFDF8] border-2 border-[#1E1E1E] shadow-[5px_5px_0_#FF5A36] text-[13px] font-bold text-[#1E1E1E] flex items-center gap-2">
          <span className="text-[#FF5A36]">✦</span>
          <span>{toast}</span>
        </div>
      ) : null}
    </div>
  );
}