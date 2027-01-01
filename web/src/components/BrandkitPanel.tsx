import { Check, Download, Search } from "lucide-react";
import React, { useMemo, useState } from "react";
import { api, type Brandkit } from "../api";

interface BrandkitPanelProps {
  brandkits: Brandkit[];
  activeBrandkitId?: string;
  onApplyBrandkit: (kit: Brandkit) => void;
  onRefreshBrandkits: () => Promise<void>;
  onToast: (msg: string) => void;
}

export const BrandkitPanel: React.FC<BrandkitPanelProps> = ({
  brandkits,
  activeBrandkitId,
  onApplyBrandkit,
  onRefreshBrandkits,
  onToast,
}) => {
  const [q, setQ] = useState("");
  const [appearance, setAppearance] = useState("all");
  const [origin, setOrigin] = useState("all");

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return brandkits.filter((k) => {
      if (origin !== "all" && k.origin !== origin) return false;
      if (appearance !== "all" && k.appearance.toLowerCase() !== appearance) return false;
      if (needle) {
        const hay = `${k.name} ${k.category} ${k.description} ${k.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [brandkits, q, appearance, origin]);

  return (
    <div className="flex flex-col gap-4 h-full min-h-0">
      <div className="rounded-xl border border-slate-800 bg-[#111724] p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="搜索 152+ 套 OpenMotion Brand Kits（如 Agentic、Linear、Stripe、Dark…）"
            className="w-full rounded-lg border border-slate-800 bg-[#0b0f17] pl-9 pr-3 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1.5">
          {["all", "local", "openmotion"].map((o) => (
            <button
              key={o}
              type="button"
              onClick={() => setOrigin(o)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                origin === o
                  ? "bg-amber-500 text-slate-950 border-amber-400"
                  : "bg-[#0c111b] text-slate-400 border-slate-800"
              }`}
            >
              {o === "all" ? "全部来源" : o === "local" ? "本地保存" : "OpenMotion 库"}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          {["all", "dark", "light"].map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setAppearance(a)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                appearance === a
                  ? "bg-slate-200 text-slate-950 border-slate-200"
                  : "bg-[#0c111b] text-slate-400 border-slate-800"
              }`}
            >
              {a === "all" ? "明暗全部" : a === "dark" ? "深色 Dark" : "浅色 Light"}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 pr-1">
        {filtered.slice(0, 80).map((kit) => {
          const active = activeBrandkitId === kit.id;
          return (
            <div
              key={`${kit.origin}-${kit.id}`}
              className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 ${
                active ? "border-amber-400 bg-[#151d2e]" : "border-slate-800 bg-[#111724]"
              }`}
            >
              <div>
                <div
                  className="h-24 rounded-lg p-3 flex flex-col justify-between border border-slate-700/50"
                  style={{ background: kit.style.background, color: kit.style.foreground }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold truncate" style={{ fontFamily: kit.style.headingFont }}>
                      {kit.name}
                    </span>
                    <span
                      className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                      style={{ background: kit.style.primary, color: kit.style.onPrimary }}
                    >
                      CTA
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] px-2 py-0.5 rounded" style={{ background: kit.style.surface }}>
                      Surface
                    </span>
                    <span className="text-[10px] font-mono opacity-75">{kit.style.primary}</span>
                  </div>
                </div>
                <div className="mt-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-100 truncate">{kit.name}</span>
                    <span className="text-[10px] text-slate-400">{kit.appearance}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{kit.category} · {kit.description}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onApplyBrandkit(kit)}
                  className="flex-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 flex items-center justify-center gap-1 cursor-pointer"
                >
                  {active ? <Check className="w-3.5 h-3.5" /> : null}
                  <span>{active ? "当前使用中" : "套用到模板"}</span>
                </button>
                {kit.origin === "openmotion" ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await api.importOpenMotionBrandkit(kit.id);
                      await onRefreshBrandkits();
                      onToast(`已将 ${kit.name} 收藏到本地 storage/brandkits/`);
                    }}
                    className="p-1.5 rounded-lg border border-slate-700 text-slate-300 hover:border-sky-400 hover:text-sky-300 cursor-pointer"
                    title="保存到本地 Brandkits"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
