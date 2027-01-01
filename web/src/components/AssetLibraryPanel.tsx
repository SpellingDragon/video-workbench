import { BookOpen, Database, Download, FolderSync, Link2, Music, Radio, RefreshCw, Search, Trash2, Upload } from "lucide-react";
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
  if (n < 1024) return n + " B";
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
  return (n / (1024 * 1024)).toFixed(2) + " MB";
}

export const AssetLibraryPanel: React.FC<AssetLibraryPanelProps> = ({
  localAssets, onRefreshLocalAssets, doctor, onRefreshDoctor, pickingSlot, onCancelPickSlot, onBindAssetUrl, onToast,
}) => {
  const [subTab, setSubTab] = useState<"openmotion-local" | "local" | "references" | "live">("openmotion-local");
  const [category, setCategory] = useState<string>("all");
  const [query, setQuery] = useState<string>("");
  const [omAssets, setOmAssets] = useState<OpenMotionLocalAsset[]>([]);
  const [omTotal, setOmTotal] = useState(0);
  const [omRefs, setOmRefs] = useState<OpenMotionReference[]>([]);
  const [omRefsTotal, setOmRefsTotal] = useState(0);
  const [activeRefMd, setActiveRefMd] = useState<{ title: string; markdown: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [liveUrl, setLiveUrl] = useState(doctor?.openMotion.liveApi.apiUrl || "http://127.0.0.1:4173");
  const [liveToken, setLiveToken] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (pickingSlot && pickingSlot.accepts.length === 1) setCategory(pickingSlot.accepts[0]);
  }, [pickingSlot]);

  useEffect(() => {
    const apiUrl = doctor?.openMotion.liveApi.apiUrl;
    if (apiUrl) setLiveUrl((cur) => (cur === "http://127.0.0.1:4173" || cur === "http://127.0.0.1:3000" ? apiUrl : cur));
  }, [doctor?.openMotion.liveApi.apiUrl]);

  const loadOpenMotionData = async () => {
    setLoading(true);
    try {
      if (subTab === "openmotion-local") {
        const res = await api.openMotionLocalAssets({ category, q: query, limit: 60 });
        setOmAssets(res.items); setOmTotal(res.total);
      } else if (subTab === "references") {
        const res = await api.openMotionReferences(query, 36);
        setOmRefs(res.items); setOmRefsTotal(res.total);
      }
    } catch (e) {
      onToast(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (subTab === "openmotion-local" || subTab === "references") void loadOpenMotionData();
  }, [subTab, category, query]);

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    for (const file of Array.from(files)) {
      try {
        const res = await api.uploadAsset(file);
        onToast("已入库并完成 ffprobe 探测：" + res.asset.filename);
      } catch (e) { onToast(e instanceof Error ? e.message : String(e)); }
    }
    await onRefreshLocalAssets();
    setSubTab("local");
  };

  const handleImportOmAsset = async (item: OpenMotionLocalAsset, bindAfter = false) => {
    setImportingId(item.id);
    try {
      const res = await api.importOpenMotionAsset(item.id, "local");
      await onRefreshLocalAssets();
      if (bindAfter) onBindAssetUrl(res.asset.mediaUrl, res.asset.title);
      else onToast("已导入到本地素材抽屉：" + res.asset.title);
    } catch (e) { onToast(e instanceof Error ? e.message : String(e)); }
    finally { setImportingId(null); }
  };

  const filteredLocal = localAssets.filter((a) => {
    if (category !== "all" && a.category !== category) return false;
    if (query.trim()) {
      const hay = (a.title + " " + a.filename + " " + a.tags.join(" ")).toLowerCase();
      if (!hay.includes(query.trim().toLowerCase())) return false;
    }
    return true;
  });

  const subTabs = [
    { id: "openmotion-local", label: "OpenMotion 素材库 (" + (doctor?.openMotion.localCheckout.counts.totalMediaAssets ?? 0) + ")", icon: Database },
    { id: "local", label: "本地已导入 (" + localAssets.length + ")", icon: FolderSync },
    { id: "references", label: "Motion.md 分镜 (" + (doctor?.openMotion.localCheckout.counts.motionReferences ?? 0) + ")", icon: BookOpen },
    { id: "live", label: "实时服务 (API / MCP)", icon: Radio },
  ];

  return (
    <div className="flex flex-col gap-4 h-full min-h-0">
      {pickingSlot ? (
        <div className="rounded-2xl border-2 border-[#1E1E1E] bg-[#FFC83D] px-4 py-3 shadow-[4px_4px_0_#1E1E1E] flex items-center justify-between gap-3">
          <div className="text-sm font-extrabold text-[#1E1E1E]">正在为槽位 <code className="mono-num bg-[#FFFDF8] px-2 py-0.5 rounded border border-[#1E1E1E]">{pickingSlot.slotKey}</code> 挑素材（{pickingSlot.accepts.join(", ")}）——点击素材卡片上的按钮即可自动绑定</div>
          <button type="button" onClick={onCancelPickSlot} className="btn-paper px-3 py-1.5 text-xs shrink-0">取消</button>
        </div>
      ) : null}

      <div className="paper-card px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {subTabs.map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button key={t.id} type="button" onClick={() => setSubTab(t.id as typeof subTab)} className={"px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border-2 cursor-pointer transition-all " + (active ? "bg-[#1E1E1E] text-[#FFC83D] border-[#1E1E1E]" : "bg-[#FFFDF8] text-[#1E1E1E] border-[#1E1E1E]/25 hover:border-[#1E1E1E]")}>
                <Icon className="w-3.5 h-3.5" /><span>{t.label}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2.5">
          <input ref={fileInputRef} type="file" multiple accept="image/*,video/*,audio/*" className="hidden" onChange={(e) => void handleUpload(e.target.files)} />
          <button type="button" onClick={() => fileInputRef.current?.click()} className="btn-blue px-3.5 py-2 text-xs"><Upload className="w-3.5 h-3.5" /><span>上传本地素材</span></button>
          <button type="button" onClick={async () => { const r = await api.scanAssets(); await onRefreshLocalAssets(); onToast("扫描完成：新增 " + r.added + " 项"); }} className="btn-paper px-3 py-2 text-xs"><RefreshCw className="w-3.5 h-3.5" /><span>扫描目录</span></button>
        </div>
      </div>

      {subTab !== "live" ? (
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-[#6B665E] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索素材名称、标签、灵感片名…" className="input-at py-2.5 bg-[#FFFDF8] border-[#1E1E1E]/40" style={{ paddingLeft: 40 }} />
          </div>
          {subTab !== "references" ? (
            <div className="flex items-center gap-2">
              {[["all", "全部"], ["image", "图片"], ["audio", "音频"], ["video", "视频"]].map(([cat, label]) => (
                <button key={cat} type="button" onClick={() => setCategory(cat)} className={"px-3.5 py-2 rounded-xl text-xs font-extrabold border-2 cursor-pointer " + (category === cat ? "bg-[#FFC83D] text-[#1E1E1E] border-[#1E1E1E] shadow-[2px_2px_0_#1E1E1E]" : "bg-[#FFFDF8] text-[#6B665E] border-[#1E1E1E]/25")}>{label}</button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="flex-1 overflow-y-auto pr-1">
        {subTab === "openmotion-local" ? (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs font-bold"><span className="text-[#0E7C56]">● 已连接本地 OpenMotion 素材目录（{omTotal} 项匹配）</span><span className="text-[#6B665E]">当前展示前 {omAssets.length} 项</span></div>
            {loading ? <div className="text-sm text-[#6B665E] py-12 text-center">正在翻找 OpenMotion 素材抽屉…</div> : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {omAssets.map((item) => (
                  <div key={item.id} className="paper-card overflow-hidden flex flex-col hover:-translate-y-0.5 transition-transform">
                    <div className="h-40 bg-[#F4EFE6] flex items-center justify-center overflow-hidden relative border-b-1.5 border-[#1E1E1E]/15">
                      {item.category === "image" ? <img src={item.previewUrl} alt={item.title} loading="lazy" className="w-full h-full object-cover" /> : item.category === "audio" ? <div className="p-4 flex flex-col items-center gap-2 w-full"><Music className="w-8 h-8 text-[#2B4EFF]" /><audio controls src={item.previewUrl} className="w-full h-8" /></div> : <video src={item.previewUrl} muted controls className="w-full h-full object-cover" />}
                      <span className="absolute top-2 right-2 chip-tag bg-[#FFFDF8] mono-num uppercase text-[#1E1E1E]">{item.category}</span>
                    </div>
                    <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                      <div>
                        <div className="text-xs font-extrabold text-[#1E1E1E] line-clamp-2">{item.title}</div>
                        <div className="mono-num text-[10px] text-[#6B665E] mt-1 truncate">{item.collection} · {formatBytes(item.sizeBytes)}</div>
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        {pickingSlot ? (
                          <button type="button" disabled={importingId === item.id} onClick={() => void handleImportOmAsset(item, true)} className="btn-primary flex-1 px-2.5 py-2 text-xs">{importingId === item.id ? "导入中…" : "绑定到 " + pickingSlot.slotKey}</button>
                        ) : (
                          <>
                            <button type="button" disabled={importingId === item.id} onClick={() => void handleImportOmAsset(item, false)} className="btn-paper flex-1 px-2.5 py-1.5 text-xs"><Download className="w-3.5 h-3.5" /><span>{importingId === item.id ? "导入中…" : "导入本地"}</span></button>
                            <button type="button" onClick={() => void handleImportOmAsset(item, true)} className="btn-primary px-2.5 py-1.5 text-xs" title="导入并直接绑定到模板"><Link2 className="w-3.5 h-3.5" /></button>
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
          filteredLocal.length === 0 ? <div className="paper-card p-12 text-center text-sm text-[#6B665E]">本地抽屉空空如也——点右上角上传素材，或去 OpenMotion 素材库挑一张。</div> : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {filteredLocal.map((item) => (
                <div key={item.id} className="paper-card overflow-hidden flex flex-col">
                  <div className="h-40 bg-[#F4EFE6] flex items-center justify-center overflow-hidden relative border-b-1.5 border-[#1E1E1E]/15">
                    {item.category === "image" ? <img src={item.mediaUrl} alt={item.title} className="w-full h-full object-cover" /> : item.category === "audio" ? <div className="p-4 flex flex-col items-center gap-2 w-full"><Music className="w-8 h-8 text-[#2B4EFF]" /><audio controls src={item.mediaUrl} className="w-full h-8" /></div> : <video src={item.mediaUrl} muted controls className="w-full h-full object-cover" />}
                    <span className="absolute top-2 left-2 chip-tag bg-[#FFC83D] text-[#1E1E1E]">{item.source}</span>
                  </div>
                  <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                    <div>
                      <div className="text-xs font-extrabold text-[#1E1E1E] line-clamp-2">{item.title}</div>
                      <div className="mono-num text-[10px] text-[#6B665E] mt-1">{item.probe.width ? item.probe.width + "×" + item.probe.height + " · " : ""}{formatBytes(item.probe.sizeBytes)}</div>
                      <div className="mono-num text-[10px] text-[#6B665E] truncate">sha256 {item.probe.sha256.slice(0, 12)}…</div>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button type="button" onClick={() => onBindAssetUrl(item.mediaUrl, item.title)} className="btn-primary flex-1 px-2.5 py-1.5 text-xs">{pickingSlot ? "绑定到 " + pickingSlot.slotKey : "绑定到模板"}</button>
                      <button type="button" onClick={async () => { await api.deleteAsset(item.id); await onRefreshLocalAssets(); onToast("已移除"); }} className="btn-paper p-2 text-[#FF5A36]" title="删除"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : subTab === "references" ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {omRefs.map((ref) => (
              <div key={ref.templateId} className="paper-card p-3.5 flex gap-3.5">
                <div className="w-36 h-24 rounded-xl bg-[#F4EFE6] border-1.5 border-[#1E1E1E]/25 overflow-hidden shrink-0 flex items-center justify-center">
                  {ref.localCoverPreviewUrl ? <img src={ref.localCoverPreviewUrl} alt={ref.title} loading="lazy" className="w-full h-full object-cover" /> : <span className="mono-num text-[11px] text-[#6B665E]">Motion.md</span>}
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2"><h3 className="serif-title text-[15px] font-black text-[#1E1E1E] truncate">{ref.title}</h3><span className="chip-tag bg-[#EEF1FF] text-[#2B4EFF] shrink-0">{ref.useCases || "灵感"}</span></div>
                    <p className="text-xs text-[#6B665E] mt-1 line-clamp-2">{ref.summary || ref.styleDescription}</p>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <button type="button" onClick={async () => setActiveRefMd(await api.openMotionRefMarkdown(ref.templateId))} className="btn-paper px-2.5 py-1 text-xs">查看分镜文档</button>
                    <button type="button" onClick={async () => { await api.importOpenMotionGuide(ref.templateId); onToast("已导入 Motion.md 到 storage/motion-guides/"); }} className="btn-primary px-2.5 py-1 text-[11px]">导入脚本</button>
                  </div>
                </div>
              </div>
            ))}
            {omRefsTotal > omRefs.length ? <div className="lg:col-span-2 text-center text-xs text-[#6B665E] py-2 font-bold">共索引 {omRefsTotal} 份分镜文档，可输入关键词筛选</div> : null}
          </div>
        ) : (
          <div className="max-w-2xl paper-card-solid p-6 flex flex-col gap-4">
            <div>
              <div className="flex items-center justify-between gap-3">
                <h3 className="serif-title text-xl font-black">OpenMotion 实时后端服务</h3>
                <span className={"chip-tag px-2.5 py-1 " + (doctor?.openMotion.liveApi.reachable ? "bg-[#E9F7F0] text-[#0E7C56]" : "bg-[#F4EFE6] text-[#6B665E]")}>
                  {doctor?.openMotion.liveApi.reachable ? "● 在线" : "○ 未启动"}
                </span>
              </div>
              <p className="text-xs text-[#6B665E] mt-2 leading-relaxed">
                连接 OpenMotion 官方 API（<code className="mono-num">/motion-api/assets</code>）与 MCP（<code className="mono-num">/mcp</code>）。它的后端依赖 Docker 运行（Postgres + Redis + 对象存储，默认端口 <code className="mono-num">4173</code>）；未启动时上方「本地已连」素材库照常可用。
              </p>
            </div>
            <div>
              <div className="text-xs font-bold mb-1.5">本地启动命令（本机 5432 已被占用时需改端口）</div>
              <div className="rounded-xl bg-[#1E1E1E] text-[#FFC83D] p-3.5 mono-num text-xs font-bold leading-relaxed">
                cd services/openmotion/deploy<br/>
                echo "POSTGRES_PORT=55432" &gt; .env<br/>
                docker compose up -d
              </div>
            </div>
            <label className="flex flex-col gap-1.5 text-xs font-bold"><span>API Base URL</span><input type="text" value={liveUrl} onChange={(e) => setLiveUrl(e.target.value)} className="input-at mono-num" /></label>
            <label className="flex flex-col gap-1.5 text-xs font-bold"><span>Bearer Token（可选）</span><input type="password" value={liveToken} onChange={(e) => setLiveToken(e.target.value)} className="input-at mono-num" placeholder="本地 dev 模式通常留空" /></label>
            <div className="flex items-center justify-end pt-1">
              <button type="button" onClick={async () => { const r = await api.saveOpenMotionConfig(liveUrl, liveToken); await onRefreshDoctor(); onToast(r.live.reachable ? "已连上 OpenMotion 实时服务" : "配置已保存，实时服务当前未响应"); }} className="btn-primary px-4 py-2 text-xs">保存并检测连通性</button>
            </div>
          </div>
        )}
      </div>

      {activeRefMd ? (
        <div className="fixed inset-0 bg-black/35 z-50 flex items-center justify-center p-6">
          <div className="w-full max-w-3xl max-h-[82vh] paper-card-solid flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b-2 border-[#1E1E1E] bg-[#FFC83D] flex items-center justify-between">
              <div className="serif-title font-black text-[16px]">{activeRefMd.title} · Motion.md</div>
              <button type="button" onClick={() => setActiveRefMd(null)} className="btn-paper px-3 py-1 text-xs">关闭</button>
            </div>
            <pre className="p-5 overflow-y-auto text-xs text-[#1E1E1E] whitespace-pre-wrap mono-num leading-relaxed bg-[#FFFDF8]">{activeRefMd.markdown}</pre>
          </div>
        </div>
      ) : null}
    </div>
  );
};