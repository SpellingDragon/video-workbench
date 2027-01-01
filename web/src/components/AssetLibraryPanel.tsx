import {
  BookOpen,
  Database,
  Download,
  FolderSync,
  Link2,
  Music,
  Radio,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { api, type DoctorReport, type LocalAsset, type OpenMotionLocalAsset, type OpenMotionReference } from "../api";

interface AssetLibraryPanelProps {
  localAssets: LocalAsset[];
  onRefreshLocalAssets: () => Promise<void>;
  doctor: DoctorReport | null;
  onRefreshDoctor: () => Promise<void>;
  pickingSlot: { slotKey: string; accepts: string[] } | null;
  onCancelPickSlot: () => void;
  onBindAssetUrl: (url: string, label: string) => void;
  onToast: (msg: string) => void;
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export const AssetLibraryPanel: React.FC<AssetLibraryPanelProps> = ({
  localAssets,
  onRefreshLocalAssets,
  doctor,
  onRefreshDoctor,
  pickingSlot,
  onCancelPickSlot,
  onBindAssetUrl,
  onToast,
}) => {
  const [subTab, setSubTab] = useState<"openmotion-local" | "local" | "references" | "live">("openmotion-local");
  const [category, setCategory] = useState<string>("all");
  const [query, setQuery] = useState<string>("");
  const [omAssets, setOmAssets] = useState<OpenMotionLocalAsset[]>([]);
  const [omTotal, setOmTotal] = useState(0);
  const [omRefs, setOmRefs] = useState<OpenMotionReference[]>([]);
  const [omRefsTotal, setOmRefsTotal] = useState(0);
  const [activeRefMd, setActiveRefMd] = useState<{ title: string; markdown: string; templateId: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [liveUrl, setLiveUrl] = useState(doctor?.openMotion.liveApi.apiUrl || "http://127.0.0.1:3000");
  const [liveToken, setLiveToken] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (pickingSlot && pickingSlot.accepts.length === 1) {
      setCategory(pickingSlot.accepts[0]);
    }
  }, [pickingSlot]);

  const loadOpenMotionData = async () => {
    setLoading(true);
    try {
      if (subTab === "openmotion-local") {
        const res = await api.openMotionLocalAssets({ category, q: query, limit: 60 });
        setOmAssets(res.items);
        setOmTotal(res.total);
      } else if (subTab === "references") {
        const res = await api.openMotionReferences(query, 36);
        setOmRefs(res.items);
        setOmRefsTotal(res.total);
      }
    } catch (e) {
      onToast(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (subTab === "openmotion-local" || subTab === "references") {
      void loadOpenMotionData();
    }
  }, [subTab, category, query]);

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    for (const file of Array.from(files)) {
      try {
        const res = await api.uploadAsset(file);
        onToast(`已入库并完成 ffprobe 探测：${res.asset.filename}`);
      } catch (e) {
        onToast(e instanceof Error ? e.message : String(e));
      }
    }
    await onRefreshLocalAssets();
    setSubTab("local");
  };

  const handleImportOmAsset = async (item: OpenMotionLocalAsset, bindAfter = false) => {
    setImportingId(item.id);
    try {
      const res = await api.importOpenMotionAsset(item.id, "local");
      await onRefreshLocalAssets();
      if (bindAfter) {
        onBindAssetUrl(res.asset.mediaUrl, res.asset.title);
      } else {
        onToast(`已导入到本地素材库：${res.asset.title}`);
      }
    } catch (e) {
      onToast(e instanceof Error ? e.message : String(e));
    } finally {
      setImportingId(null);
    }
  };

  const handleSaveLiveConfig = async () => {
    try {
      const res = await api.saveOpenMotionConfig(liveUrl, liveToken);
      await onRefreshDoctor();
      onToast(res.live.reachable ? `已连通 OpenMotion 服务：${res.apiUrl}` : `配置已保存，但服务暂不可达（${res.live.error || "离线"}）`);
    } catch (e) {
      onToast(e instanceof Error ? e.message : String(e));
    }
  };

  const filteredLocal = localAssets.filter((a) => {
    if (category !== "all" && a.category !== category) return false;
    if (query.trim()) {
      const hay = `${a.title} ${a.filename} ${a.tags.join(" ")}`.toLowerCase();
      if (!hay.includes(query.trim().toLowerCase())) return false;
    }
    return true;
  });

  return (
    <div className="flex flex-col gap-4 h-full min-h-0">
      {pickingSlot ? (
        <div className="rounded-xl border border-amber-500/60 bg-amber-500/10 px-4 py-3 flex items-center justify-between gap-3">
          <div className="text-sm text-amber-200">
            正在为模板槽位 <code className="font-mono font-bold text-amber-400">{pickingSlot.slotKey}</code> 选择素材（类型：{pickingSlot.accepts.join(", ")}）。点击任意素材的「绑定到槽位」即可自动入库并返回演播室。
          </div>
          <button
            type="button"
            onClick={onCancelPickSlot}
            className="px-3 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-300 cursor-pointer"
          >
            取消选择
          </button>
        </div>
      ) : null}

      {/* Toolbar */}
      <div className="rounded-xl border border-slate-800 bg-[#111724] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "openmotion-local", label: `OpenMotion 素材库 (${doctor?.openMotion.localCheckout.counts.totalMediaAssets ?? 0})`, icon: Database },
            { id: "local", label: `工作区本地库 (${localAssets.length})`, icon: FolderSync },
            { id: "references", label: `Motion.md 灵感拆解 (${doctor?.openMotion.localCheckout.counts.motionReferences ?? 0})`, icon: BookOpen },
            { id: "live", label: "OpenMotion 实时 API / MCP", icon: Radio },
          ].map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id as typeof subTab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border cursor-pointer ${
                  active
                    ? "bg-amber-500 text-slate-950 border-amber-400"
                    : "bg-[#0c111b] text-slate-300 border-slate-800 hover:border-slate-600"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,video/*,audio/*"
            className="hidden"
            onChange={(e) => void handleUpload(e.target.files)}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-500/15 border border-sky-400/50 text-sky-300 hover:bg-sky-500/25 flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>上传本地素材</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              const r = await api.scanAssets();
              await onRefreshLocalAssets();
              onToast(`目录扫描完成：新增 ${r.added} 项，共 ${r.total} 项`);
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#0c111b] border border-slate-700 text-slate-300 hover:border-slate-500 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>扫描目录</span>
          </button>
        </div>
      </div>

      {/* Search & Category Filter */}
      {subTab !== "live" ? (
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索素材名称、标签、OpenMotion 灵感标题…"
              className="w-full rounded-lg border border-slate-800 bg-[#111724] pl-9 pr-3 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
            />
          </div>
          {subTab !== "references" ? (
            <div className="flex items-center gap-1.5">
              {["all", "image", "audio", "video"].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                    category === cat
                      ? "bg-slate-200 text-slate-950 border-slate-200"
                      : "bg-[#111724] text-slate-400 border-slate-800 hover:border-slate-600"
                  }`}
                >
                  {cat === "all" ? "全部" : cat === "image" ? "图片" : cat === "audio" ? "音频" : "视频"}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Content Grid */}
      <div className="flex-1 overflow-y-auto pr-1">
        {subTab === "openmotion-local" ? (
          <div>
            <div className="text-xs text-slate-400 mb-3">
              直连本地克隆仓库 <code className="font-mono text-slate-300">services/openmotion/library/</code>，共匹配 {omTotal} 项（当前展示前 {omAssets.length} 项）
            </div>
            {loading ? (
              <div className="text-sm text-slate-400 py-10 text-center">正在检索 OpenMotion 本地素材库…</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {omAssets.map((item) => (
                  <div key={item.id} className="rounded-xl border border-slate-800 bg-[#111724] overflow-hidden flex flex-col">
                    <div className="h-36 bg-[#070a10] flex items-center justify-center overflow-hidden relative">
                      {item.category === "image" ? (
                        <img src={item.previewUrl} alt={item.title} loading="lazy" className="w-full h-full object-cover" />
                      ) : item.category === "audio" ? (
                        <div className="p-4 flex flex-col items-center gap-2 w-full">
                          <Music className="w-8 h-8 text-sky-400" />
                          <audio controls src={item.previewUrl} className="w-full h-8" />
                        </div>
                      ) : (
                        <video src={item.previewUrl} muted controls className="w-full h-full object-cover" />
                      )}
                      <span className="absolute top-2 right-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/80 text-slate-200 uppercase">
                        {item.category}
                      </span>
                    </div>
                    <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-slate-100 line-clamp-2">{item.title}</div>
                        <div className="text-[11px] text-slate-500 mt-1 font-mono truncate">
                          {item.collection} · {formatBytes(item.sizeBytes)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 pt-1">
                        {pickingSlot ? (
                          <button
                            type="button"
                            disabled={importingId === item.id}
                            onClick={() => void handleImportOmAsset(item, true)}
                            className="flex-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer"
                          >
                            {importingId === item.id ? "导入中…" : `绑定到 ${pickingSlot.slotKey}`}
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={importingId === item.id}
                              onClick={() => void handleImportOmAsset(item, false)}
                              className="flex-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-sky-500/15 border border-sky-400/40 text-sky-300 hover:bg-sky-500/25 flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>{importingId === item.id ? "导入中…" : "导入本地库"}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleImportOmAsset(item, true)}
                              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/25 cursor-pointer"
                              title="导入并直接绑定到当前模板主视觉槽位"
                            >
                              <Link2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : subTab === "local" ? (
          filteredLocal.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-700 p-12 text-center text-sm text-slate-400">
              本地工作区素材库暂无匹配资产。你可以点击右上角「上传本地素材」，或从「OpenMotion 素材库」一键导入。
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {filteredLocal.map((item) => (
                <div key={item.id} className="rounded-xl border border-slate-800 bg-[#111724] overflow-hidden flex flex-col">
                  <div className="h-36 bg-[#070a10] flex items-center justify-center overflow-hidden relative">
                    {item.category === "image" ? (
                      <img src={item.mediaUrl} alt={item.title} className="w-full h-full object-cover" />
                    ) : item.category === "audio" ? (
                      <div className="p-4 flex flex-col items-center gap-2 w-full">
                        <Music className="w-8 h-8 text-sky-400" />
                        <audio controls src={item.mediaUrl} className="w-full h-8" />
                      </div>
                    ) : (
                      <video src={item.mediaUrl} muted controls className="w-full h-full object-cover" />
                    )}
                    <span className="absolute top-2 left-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/80 text-amber-300">
                      {item.source}
                    </span>
                  </div>
                  <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-slate-100 line-clamp-2">{item.title}</div>
                      <div className="text-[11px] text-slate-400 mt-1 font-mono">
                        {item.probe.width && item.probe.height ? `${item.probe.width}×${item.probe.height}` : item.category}
                        {item.probe.durationSec ? ` · ${item.probe.durationSec}s` : ""} · {formatBytes(item.probe.sizeBytes)}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono truncate mt-0.5">
                        sha256: {item.probe.sha256.slice(0, 14)}…
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => onBindAssetUrl(item.mediaUrl, item.title)}
                        className="flex-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer"
                      >
                        {pickingSlot ? `绑定到 ${pickingSlot.slotKey}` : "绑定到模板"}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.deleteAsset(item.id);
                          await onRefreshLocalAssets();
                          onToast("已从本地素材库移除");
                        }}
                        className="p-1.5 rounded-lg border border-slate-700 text-slate-400 hover:text-rose-400 hover:border-rose-500/50 cursor-pointer"
                        title="删除资产"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : subTab === "references" ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {omRefs.map((ref) => (
              <div key={ref.templateId} className="rounded-xl border border-slate-800 bg-[#111724] p-3.5 flex gap-3.5">
                <div className="w-36 h-24 rounded-lg bg-[#070a10] border border-slate-800 overflow-hidden shrink-0 flex items-center justify-center">
                  {ref.localCoverPreviewUrl ? (
                    <img src={ref.localCoverPreviewUrl} alt={ref.title} loading="lazy" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-[11px] text-slate-600 font-mono">Motion Ref</span>
                  )}
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-100 truncate">{ref.title}</h3>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 shrink-0">
                        {ref.useCases || "动效灵感"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2">{ref.summary || ref.styleDescription}</p>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const md = await api.openMotionRefMarkdown(ref.templateId);
                        setActiveRefMd(md);
                      }}
                      className="px-2.5 py-1 rounded-md text-xs bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
                    >
                      查看 Motion.md
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.importOpenMotionGuide(ref.templateId);
                        onToast(`已导入分镜文档到 storage/motion-guides/${ref.templateId}.md`);
                      }}
                      className="px-2.5 py-1 rounded-md text-xs bg-amber-500/15 text-amber-300 border border-amber-500/40 hover:bg-amber-500/25 cursor-pointer"
                    >
                      导入分镜脚本
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {omRefsTotal > omRefs.length ? (
              <div className="lg:col-span-2 text-center text-xs text-slate-500 py-2">
                共索引 {omRefsTotal} 份 OpenMotion 动效灵感与分镜文档，请输入关键词筛选。
              </div>
            ) : null}
          </div>
        ) : (
          <div className="max-w-2xl rounded-xl border border-slate-800 bg-[#111724] p-5 flex flex-col gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-100">OpenMotion 实时服务联动（HTTP `/motion-api/assets` + `/mcp`）</h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                本地仓库已克隆至 <code className="font-mono text-slate-200">video-workbench/services/openmotion</code>。启动 Docker 后运行下方命令即可开启 OpenMotion 完整服务端与 Model Gateway，工作台将自动同步其实时素材库与 MCP 工具。
              </p>
            </div>
            <div className="rounded-lg bg-[#080b12] border border-slate-800 p-3 font-mono text-xs text-sky-300">
              cd video-workbench/services/openmotion/deploy && docker compose up -d
            </div>
            <div className="grid grid-cols-1 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs text-slate-400">OpenMotion API Base URL</span>
                <input
                  type="text"
                  value={liveUrl}
                  onChange={(e) => setLiveUrl(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-[#0b0f17] px-3 py-2 text-xs text-slate-100 font-mono"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs text-slate-400">PAT / Bearer Token（可选，云端或鉴权环境填写）</span>
                <input
                  type="password"
                  value={liveToken}
                  onChange={(e) => setLiveToken(e.target.value)}
                  placeholder="保持空值则不覆盖现有 Token"
                  className="rounded-lg border border-slate-700 bg-[#0b0f17] px-3 py-2 text-xs text-slate-100 font-mono"
                />
              </label>
            </div>
            <div className="flex items-center justify-between pt-1">
              <div className="text-xs">
                {doctor?.openMotion.liveApi.reachable ? (
                  <span className="text-emerald-400 font-semibold">● 实时服务在线（MCP 工具：{doctor.openMotion.liveApi.mcpToolCount ?? 0}）</span>
                ) : (
                  <span className="text-amber-400">○ 实时服务未启动（当前已自动启用本地仓库直连模式）</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => void handleSaveLiveConfig()}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                保存并检测连通性
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Markdown Preview Modal */}
      {activeRefMd ? (
        <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-6">
          <div className="w-full max-w-3xl max-h-[82vh] rounded-xl border border-slate-700 bg-[#111724] flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <div className="font-bold text-sm text-slate-100">{activeRefMd.title} · Motion.md</div>
              <button
                type="button"
                onClick={() => setActiveRefMd(null)}
                className="px-2.5 py-1 rounded bg-slate-800 text-xs text-slate-300 cursor-pointer"
              >
                关闭
              </button>
            </div>
            <pre className="p-4 overflow-y-auto text-xs text-slate-300 whitespace-pre-wrap font-mono leading-relaxed">
              {activeRefMd.markdown}
            </pre>
          </div>
        </div>
      ) : null}
    </div>
  );
};
