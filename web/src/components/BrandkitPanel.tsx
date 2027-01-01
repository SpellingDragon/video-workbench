import { Check, Download, Search } from "lucide-react";
import React, { useMemo, useState } from "react";
import { api, type Brandkit } from "../api";
import { dedupeBrandkits } from "../displayUrl";

interface BrandkitPanelProps {
  brandkits: Brandkit[];
  activeBrandkitId?: string;
  onApplyBrandkit: (kit: Brandkit) => void;
  onRefreshBrandkits: () => Promise<void>;
  onToast: (msg: string) => void;
}

export const BrandkitPanel: React.FC<BrandkitPanelProps> = ({ brandkits, activeBrandkitId, onApplyBrandkit, onRefreshBrandkits, onToast }) => {
  const [q, setQ] = useState("");
  const [appearance, setAppearance] = useState("all");
  const [origin, setOrigin] = useState("all");

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return dedupeBrandkits(brandkits).filter((k) => {
      if (origin !== "all" && k.origin !== origin) return false;
      if (appearance !== "all" && k.appearance.toLowerCase() !== appearance) return false;
      if (needle) {
        const hay = (k.name + " " + k.category + " " + k.description + " " + k.tags.join(" ")).toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [brandkits, q, appearance, origin]);

  return (
    <div className="flex flex-col gap-4 h-full min-h-0">
      <div className="paper-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="serif-title text-[20px] font-black">品牌色卡册</span>
          <span className="chip-tag bg-[#FFC83D] mono-num">{filtered.length} 套</span>
          <div className="relative min-w-[280px]">
            <Search className="w-4 h-4 text-[#6B665E] absolute left-3 top-1/2 -translate-y-1/2" />
            <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索 OpenMotion Brand Kits（如 Linear、Airbnb…）" className="input-at py-1.5" style={{ paddingLeft: 38 }} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          {["all", "light", "dark"].map((a) => (
            <button key={a} type="button" onClick={() => setAppearance(a)} className={"px-3 py-1.5 rounded-xl text-xs font-extrabold border-1.5 cursor-pointer " + (appearance === a ? "bg-[#1E1E1E] text-[#FFC83D] border-[#1E1E1E]" : "bg-[#FFFDF8] text-[#1E1E1E] border-[#1E1E1E]/25")}>{a === "all" ? "全部" : a === "light" ? "浅色 Bright" : "深色 Dark"}</button>
          ))}
          {["all", "local", "openmotion"].map((o) => (
            <button key={o} type="button" onClick={() => setOrigin(o)} className={"px-3 py-1.5 rounded-xl text-xs font-extrabold border-1.5 cursor-pointer " + (origin === o ? "bg-[#FFC83D] text-[#1E1E1E] border-[#1E1E1E]" : "bg-[#FFFDF8] text-[#6B665E] border-[#1E1E1E]/20")}>{o === "all" ? "全来源" : o === "local" ? "本地" : "OpenMotion"}</button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pr-1 content-start [grid-auto-rows:max-content] items-start">
        {filtered.slice(0, 80).map((kit) => {
          const active = activeBrandkitId === kit.id;
          return (
            <div key={kit.origin + "-" + kit.id} className={"rounded-2xl border-2 overflow-hidden bg-[#FFFDF8] flex flex-col justify-between transition-all " + (active ? "border-[#1E1E1E] shadow-[6px_6px_0_#FF5A36]" : "border-[#1E1E1E]/25 shadow-[4px_4px_0_rgba(30,30,30,0.06)] hover:border-[#1E1E1E]")}>
              <div>
                <div className="p-5 border-b-2 border-[#1E1E1E]" style={{ background: kit.style.background, color: kit.style.foreground }}>
                  <div className="flex items-start justify-between">
                    <span className="text-[44px] leading-none font-bold" style={{ fontFamily: kit.style.headingFont }}>Aa</span>
                    <span className="px-3 py-1 text-xs font-extrabold" style={{ background: kit.style.primary, color: kit.style.onPrimary, borderRadius: kit.style.radius || "8px" }}>Button</span>
                  </div>
                  <div className="mt-4 p-3 text-xs font-semibold" style={{ background: kit.style.surface, color: kit.style.foreground, borderRadius: kit.style.radius || "8px" }}>
                    日光落在每一帧画面上 · Surface
                  </div>
                </div>
                <div className="px-4 pt-3.5 pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="serif-title text-[17px] font-black truncate">{kit.name}</span>
                    <span className={"chip-tag " + (kit.appearance === "Light" ? "bg-[#FFC83D]/40" : "bg-[#EEF1FF] text-[#2B4EFF]")}>{kit.appearance === "Light" ? "亮色" : "暗色"}</span>
                  </div>
                  <div className="text-[11px] text-[#6B665E] mt-1 font-semibold">{kit.category} · {kit.origin === "local" ? "本地色卡" : "OpenMotion"}</div>
                  <div className="mt-2.5 flex rounded-lg overflow-hidden border border-[#1E1E1E]/25 h-6">
                    {[kit.style.background, kit.style.primary, kit.style.accent || kit.style.primary, kit.style.foreground].map((c, i) => (
                      <span key={i} className="flex-1" style={{ background: c }} title={c} />
                    ))}
                  </div>
                </div>
              </div>
              <div className="p-3.5 pt-1 flex items-center gap-2">
                <button type="button" onClick={() => onApplyBrandkit(kit)} className={(active ? "btn-blue" : "btn-primary") + " flex-1 py-2 text-xs"}>
                  {active ? <Check className="w-3.5 h-3.5" /> : null}
                  <span>{active ? "当前使用中" : "套用到模板"}</span>
                </button>
                {kit.origin === "openmotion" ? (
                  <button type="button" onClick={async () => { await api.importOpenMotionBrandkit(kit.id); await onRefreshBrandkits(); onToast("已收藏色卡到本地 storage/brandkits/"); }} className="btn-paper p-2" title="保存到本地"><Download className="w-3.5 h-3.5" /></button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
