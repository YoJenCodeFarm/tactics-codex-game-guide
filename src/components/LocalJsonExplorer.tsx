import { useEffect, useMemo, useRef, useState } from 'react';
import type { FribbelsImportPreview, ImportMergeMode } from '../engines/fribbelsImporter';
import {
  classifyLocalJson,
  formatByteSize,
  queryJsonPaths,
  type LocalJsonClassification,
} from '../engines/localJsonQuery';
import { MAX_FRIBBELS_IMPORT_BYTES } from '../security/sanitize';
import type { KnownLocalFolder, ScannedJsonFileMeta } from '../types/desktop';
import { FolderSearchIcon, SearchIcon, UploadIcon } from './Icons';

interface LoadedJsonRecord {
  meta: ScannedJsonFileMeta;
  rawText: string;
  classification: LocalJsonClassification;
}

interface Props {
  onApplyFribbelsImport: (
    preview: FribbelsImportPreview,
    mode: ImportMergeMode
  ) => { updated: number; added: number; gearImported: number };
  onImportFullBackup: (raw: string) => { ok: true } | { ok: false; error: string };
  onNotify: (msg: string) => void;
}

export function LocalJsonExplorer({
  onApplyFribbelsImport,
  onImportFullBackup,
  onNotify,
}: Props) {
  const folderInputRef = useRef<HTMLInputElement>(null);
  const isDesktop = typeof window !== 'undefined' && Boolean(window.tacticsDesktop);
  const [knownFolders, setKnownFolders] = useState<KnownLocalFolder[]>([]);
  const [rootLabel, setRootLabel] = useState<string>('');
  const [scannedMetas, setScannedMetas] = useState<ScannedJsonFileMeta[]>([]);
  const [truncated, setTruncated] = useState(false);
  const [loadedMap, setLoadedMap] = useState<Record<string, LoadedJsonRecord>>({});
  const [selectedId, setSelectedId] = useState<string>('');
  const [fileFilter, setFileFilter] = useState('');
  const [jsonQuery, setJsonQuery] = useState('');
  const [mergeMode, setMergeMode] = useState<ImportMergeMode>('merge');
  const [showRawPreview, setShowRawPreview] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [batchSearching, setBatchSearching] = useState(false);
  const [batchHits, setBatchHits] = useState<
    { fileId: string; fileName: string; relativePath: string; hitCount: number; sample: string }[]
  >([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const bridge = window.tacticsDesktop;
    if (!bridge) return;
    void bridge
      .detectKnownFolders()
      .then((res) => {
        if (res.ok) setKnownFolders(res.folders);
      })
      .catch(() => {
        // Ignore probe errors
      });
  }, []);

  const loadDesktopFile = async (meta: ScannedJsonFileMeta) => {
    const bridge = window.tacticsDesktop;
    if (!bridge) return null;
    if (loadedMap[meta.id]) return loadedMap[meta.id];
    const res = await bridge.readScannedJson(meta.id);
    if (!res.ok || typeof res.content !== 'string') {
      setErrorMsg(res.error || `無法讀取 ${meta.name}`);
      return null;
    }
    const classification = classifyLocalJson(res.content);
    const rec: LoadedJsonRecord = { meta, rawText: res.content, classification };
    setLoadedMap((prev) => ({ ...prev, [meta.id]: rec }));
    return rec;
  };

  const handleDesktopScan = async (presetFolderId?: string) => {
    const bridge = window.tacticsDesktop;
    if (!bridge) return;
    setErrorMsg(null);
    setScanning(true);
    setBatchHits([]);
    try {
      const res = await bridge.scanJsonFolder(presetFolderId);
      if (res.canceled) return;
      if (!res.ok || !res.files) {
        setErrorMsg(res.error || '掃描本機資料夾失敗');
        return;
      }
      setRootLabel(res.rootDir || '');
      setScannedMetas(res.files);
      setTruncated(Boolean(res.truncated));
      setLoadedMap({});
      if (res.files.length > 0) {
        const first = res.files[0];
        setSelectedId(first.id);
        const readRes = await bridge.readScannedJson(first.id);
        if (readRes.ok && typeof readRes.content === 'string') {
          setLoadedMap({
            [first.id]: {
              meta: first,
              rawText: readRes.content,
              classification: classifyLocalJson(readRes.content),
            },
          });
        }
        onNotify(`已唯讀掃描本機資料夾：找到 ${res.files.length} 個 .json 檔案`);
      } else {
        setSelectedId('');
        onNotify('該資料夾（4 層子目錄內）未找到任何 .json 檔案');
      }
    } finally {
      setScanning(false);
    }
  };

  // Browser / Single-File HTML fallback using webkitdirectory
  const handleBrowserFolderChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    setBatchHits([]);
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    setScanning(true);
    try {
      const jsonFiles: File[] = [];
      for (let i = 0; i < fileList.length; i += 1) {
        const f = fileList[i];
        if (f.name.toLowerCase().endsWith('.json') && f.size <= MAX_FRIBBELS_IMPORT_BYTES) {
          jsonFiles.push(f);
        }
        if (jsonFiles.length >= 200) break;
      }

      if (jsonFiles.length === 0) {
        setScannedMetas([]);
        setLoadedMap({});
        setSelectedId('');
        setErrorMsg('所選資料夾內沒有找到 5 MB 以內的 .json 檔案。');
        return;
      }

      const firstRel = (jsonFiles[0] as File & { webkitRelativePath?: string }).webkitRelativePath || '';
      setRootLabel(firstRel ? `${firstRel.split('/')[0]}/（瀏覽器唯讀選取）` : '本機選取資料夾');
      setTruncated(jsonFiles.length >= 200);

      const metas: ScannedJsonFileMeta[] = [];
      const loaded: Record<string, LoadedJsonRecord> = {};

      for (let idx = 0; idx < jsonFiles.length; idx += 1) {
        const f = jsonFiles[idx];
        const rel =
          (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
        const id = `web-${idx}-${f.name}`;
        const meta: ScannedJsonFileMeta = {
          id,
          name: f.name,
          relativePath: rel,
          sizeBytes: f.size,
          modifiedAt: new Date(f.lastModified).toISOString(),
        };
        metas.push(meta);
        try {
          const text = await f.text();
          loaded[id] = { meta, rawText: text, classification: classifyLocalJson(text) };
        } catch {
          loaded[id] = {
            meta,
            rawText: '',
            classification: classifyLocalJson(''),
          };
        }
      }

      metas.sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt));
      setScannedMetas(metas);
      setLoadedMap(loaded);
      setSelectedId(metas[0]?.id ?? '');
      onNotify(`已於本機離線讀取資料夾內 ${metas.length} 個 .json 檔案`);
    } finally {
      setScanning(false);
      e.target.value = '';
    }
  };

  const handleSelectFile = async (meta: ScannedJsonFileMeta) => {
    setSelectedId(meta.id);
    setErrorMsg(null);
    if (isDesktop && !loadedMap[meta.id]) {
      await loadDesktopFile(meta);
    }
  };

  const handleBatchSearchAcrossFolder = async () => {
    const q = jsonQuery.trim();
    if (!q || scannedMetas.length === 0) return;
    setBatchSearching(true);
    setErrorMsg(null);
    const hits: {
      fileId: string;
      fileName: string;
      relativePath: string;
      hitCount: number;
      sample: string;
    }[] = [];

    try {
      const cap = Math.min(scannedMetas.length, 60);
      for (let i = 0; i < cap; i += 1) {
        const meta = scannedMetas[i];
        const rec = loadedMap[meta.id] ?? (isDesktop ? await loadDesktopFile(meta) : null);
        if (!rec || rec.classification.format === 'invalid') continue;
        const matches = queryJsonPaths(rec.classification.parsedData, q, 20);
        if (matches.length > 0) {
          hits.push({
            fileId: meta.id,
            fileName: meta.name,
            relativePath: meta.relativePath,
            hitCount: matches.length,
            sample: `${matches[0].path} = ${matches[0].valuePreview}`,
          });
        }
      }
      setBatchHits(hits);
      onNotify(`跨檔搜尋「${q}」完成：在 ${hits.length} 個 JSON 檔找到相符欄位`);
    } finally {
      setBatchSearching(false);
    }
  };

  const filteredFiles = useMemo(() => {
    const q = fileFilter.trim().toLowerCase();
    if (!q) return scannedMetas;
    return scannedMetas.filter(
      (f) => f.name.toLowerCase().includes(q) || f.relativePath.toLowerCase().includes(q)
    );
  }, [scannedMetas, fileFilter]);

  const activeRecord = selectedId ? loadedMap[selectedId] : undefined;

  const queryMatches = useMemo(() => {
    if (!activeRecord || activeRecord.classification.format === 'invalid') return [];
    return queryJsonPaths(activeRecord.classification.parsedData, jsonQuery, 150);
  }, [activeRecord, jsonQuery]);

  const handleImportActive = () => {
    if (!activeRecord) return;
    const cls = activeRecord.classification;
    if (cls.importKind === 'fribbels' && cls.fribbelsPreview) {
      const res = onApplyFribbelsImport(cls.fribbelsPreview, mergeMode);
      onNotify(
        `已由「${activeRecord.meta.name}」安全匯入！更新 ${res.updated}、新增 ${res.added} 名角色，裝備 ${res.gearImported} 件。`
      );
    } else if (cls.importKind === 'full-backup') {
      const res = onImportFullBackup(activeRecord.rawText);
      if (res.ok) {
        onNotify(`已由「${activeRecord.meta.name}」完整還原三款遊戲帳號資料！`);
      } else {
        setErrorMsg(res.error);
      }
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <section className="card" aria-label="本機遊戲資料夾 JSON 掃描與查詢">
        <div className="card-header">
          <div>
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FolderSearchIcon size={18} />
              本機遊戲資料夾 JSON 直接查詢與匯入中心
            </h2>
            <p className="card-desc">
              直接唯讀掃描你電腦上的遊戲資料夾、Fribbels 匯出資料夾或攻略備份資料夾內的全部 <code>.json</code>，支援跨檔搜尋鍵名／角色名／數值，偵測到相容格式可一鍵匯入帳號。
            </p>
          </div>
          <span className="badge badge-ok">
            {isDesktop ? '桌面原生唯讀掃描' : '瀏覽器本機離線掃描'} · 零改檔防封號
          </span>
        </div>

        <div className="callout callout-info">
          <strong>遊戲本機檔案透明說明（絕不修改遊戲原檔）：</strong>
          多數連線手遊／PC 端（《第七史詩》、《星之拯救者》、《雷索納斯》）會把角色倉庫與裝備數值存於官方伺服器或加密資源包，本機遊戲資料夾中的明文 <code>.json</code> 多為設定檔、版本清單或第三方工具匯出檔（例如 <code>Documents\FribbelsOptimizerSaves\autosave.json</code>）。本工具僅執行<strong>安全唯讀掃描</strong>，不注入記憶體、不竄改任何遊戲原檔。
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          {isDesktop ? (
            <button
              type="button"
              className="btn btn-primary"
              disabled={scanning}
              onClick={() => void handleDesktopScan()}
            >
              <FolderSearchIcon size={16} />
              {scanning ? '正在掃描資料夾…' : '選擇本機遊戲／匯出資料夾掃描 .json'}
            </button>
          ) : (
            <>
              <input
                ref={folderInputRef}
                type="file"
                webkitdirectory=""
                multiple
                style={{ display: 'none' }}
                onChange={(e) => void handleBrowserFolderChange(e)}
              />
              <button
                type="button"
                className="btn btn-primary"
                disabled={scanning}
                onClick={() => folderInputRef.current?.click()}
              >
                <UploadIcon size={16} />
                {scanning ? '正在讀取資料夾…' : '選擇本機資料夾（掃描全部 .json）'}
              </button>
            </>
          )}

          {rootLabel && (
            <span className="badge badge-neutral mono">
              目前資料夾：{rootLabel}（{scannedMetas.length} 個 JSON{truncated ? '，已達安全上限 200 筆' : ''}）
            </span>
          )}
        </div>

        {isDesktop && knownFolders.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>
              本機常見遊戲與匯出路徑自動偵測（點選存在之路徑即可一鍵唯讀掃描）：
            </div>
            <div className="grid-3">
              {knownFolders.map((folder) => (
                <div key={folder.id} className="stat-box" style={{ gap: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <strong style={{ fontSize: '13px' }}>{folder.label}</strong>
                    <span className={`badge ${folder.exists ? 'badge-success' : 'badge-neutral'}`}>
                      {folder.exists ? '已偵測到' : '無此資料夾'}
                    </span>
                  </div>
                  <div className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)', wordBreak: 'break-all' }}>
                    {folder.folderPath}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{folder.hint}</div>
                  {folder.exists && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={scanning}
                      onClick={() => void handleDesktopScan(folder.id)}
                    >
                      一鍵掃描此資料夾 →
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="callout callout-danger">
            <strong>讀取提示：</strong> {errorMsg}
          </div>
        )}
      </section>

      {scannedMetas.length > 0 && (
        <section className="card" aria-label="掃描結果與 JSON 欄位查詢工作台">
          <div className="card-header">
            <div>
              <h2 className="card-title">JSON 鍵值與內容即時查詢器</h2>
              <p className="card-desc">
                輸入角色名、屬性名或鍵名（例：<code>Harsetti</code>、<code>speed</code>、<code>items</code>、<code>阿莫拉</code>、<code>小紅帽</code>），可即時篩選當前檔案或跨全資料夾搜尋。
              </p>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <input
                type="search"
                className="input"
                style={{ minWidth: '250px' }}
                value={jsonQuery}
                onChange={(e) => setJsonQuery(e.target.value)}
                placeholder="查詢 JSON 鍵名／數值（例：Harsetti、speed、items）"
                aria-label="查詢 JSON 內容關鍵字"
              />
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={!jsonQuery.trim() || batchSearching}
                onClick={() => void handleBatchSearchAcrossFolder()}
              >
                {batchSearching ? '跨檔搜尋中…' : '跨全資料夾搜尋'}
              </button>
            </div>
          </div>

          {batchHits.length > 0 && (
            <div className="callout callout-ok">
              <strong>跨資料夾搜尋命中（共 {batchHits.length} 個檔案包含「{jsonQuery}」）：</strong>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '6px' }}>
                {batchHits.map((hit) => (
                  <button
                    key={hit.fileId}
                    type="button"
                    className="btn btn-sm"
                    style={{ justifyContent: 'space-between', textAlign: 'left' }}
                    onClick={() => {
                      const target = scannedMetas.find((m) => m.id === hit.fileId);
                      if (target) void handleSelectFile(target);
                    }}
                  >
                    <span>
                      <strong>{hit.relativePath}</strong>（命中 {hit.hitCount} 處）
                    </span>
                    <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      {hit.sample.slice(0, 72)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="codex-layout">
            <aside className="codex-list-panel" aria-label="掃描到的 JSON 檔案清單">
              <div className="codex-search-wrap">
                <span className="codex-search-icon">
                  <SearchIcon size={15} />
                </span>
                <input
                  type="search"
                  className="codex-search-input"
                  value={fileFilter}
                  onChange={(e) => setFileFilter(e.target.value)}
                  placeholder="篩選檔名或路徑（例：autosave）"
                  aria-label="篩選 JSON 檔名"
                />
              </div>
              <div className="codex-list-scroll" role="listbox" aria-label="JSON 檔案列表">
                {filteredFiles.map((meta) => {
                  const rec = loadedMap[meta.id];
                  const cls = rec?.classification;
                  return (
                    <button
                      key={meta.id}
                      type="button"
                      role="option"
                      aria-selected={selectedId === meta.id}
                      className="codex-item-btn"
                      onClick={() => void handleSelectFile(meta)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <strong style={{ fontSize: 'var(--text-sm)', wordBreak: 'break-all' }}>
                          {meta.name}
                        </strong>
                        <span className="badge badge-neutral mono">{formatByteSize(meta.sizeBytes)}</span>
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', wordBreak: 'break-all' }}>
                        {meta.relativePath}
                      </div>
                      {cls && (
                        <div>
                          <span className={`badge ${cls.canImport ? 'badge-success' : 'badge-info'}`}>
                            {cls.formatLabel}
                          </span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </aside>

            <article className="codex-detail-panel" aria-live="polite">
              {activeRecord ? (
                <>
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: 'var(--text-lg)' }}>
                        {activeRecord.meta.name}
                      </h3>
                      <p className="mono" style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>
                        路徑：{activeRecord.meta.relativePath} ｜ 大小：{formatByteSize(activeRecord.meta.sizeBytes)}
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                      <span className={`badge ${activeRecord.classification.canImport ? 'badge-success' : 'badge-info'}`}>
                        {activeRecord.classification.formatLabel}
                      </span>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => setShowRawPreview((v) => !v)}
                      >
                        {showRawPreview ? '隱藏原始 JSON' : '檢視原始 JSON'}
                      </button>
                    </div>
                  </div>

                  <div className="callout" style={{ margin: 0 }}>
                    <strong>檔案結構摘要：</strong> {activeRecord.classification.summary}
                  </div>

                  {activeRecord.classification.canImport && (
                    <div
                      className="callout callout-ok"
                      style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}
                    >
                      <div>
                        <strong>偵測到可直接匯入的帳號／角色資料！</strong>
                        <div style={{ fontSize: '12px', marginTop: 2 }}>
                          選擇合併模式後點右側按鈕即可直接寫入星軌攻略中樞（自動通過 OWASP 結構校驗）。
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        {activeRecord.classification.importKind === 'fribbels' && (
                          <select
                            aria-label="匯入合併模式"
                            className="select"
                            value={mergeMode}
                            onChange={(e) => setMergeMode(e.target.value as ImportMergeMode)}
                          >
                            <option value="merge">增量合併（保留既有資料）</option>
                            <option value="replace">完整覆蓋該遊戲資料</option>
                          </select>
                        )}
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={handleImportActive}
                        >
                          一鍵匯入此 JSON →
                        </button>
                      </div>
                    </div>
                  )}

                  {showRawPreview && (
                    <pre
                      className="formula-box mono"
                      style={{
                        maxHeight: '280px',
                        overflow: 'auto',
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-all',
                        fontSize: '12px',
                        margin: 0,
                      }}
                    >
                      {activeRecord.rawText.slice(0, 20000)}
                      {activeRecord.rawText.length > 20000 ? '\n...（僅預覽前 20,000 字元）' : ''}
                    </pre>
                  )}

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <strong style={{ fontSize: '13px' }}>
                        {jsonQuery.trim()
                          ? `欄位查詢結果（關鍵字「${jsonQuery}」，顯示前 ${queryMatches.length} 筆）`
                          : `JSON 頂層結構瀏覽（顯示前 ${queryMatches.length} 筆，輸入關鍵字可深度檢索全部子節點）`}
                      </strong>
                    </div>

                    <div className="table-wrap" style={{ maxHeight: '420px', overflowY: 'auto' }}>
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>JSON 路徑</th>
                            <th>鍵名</th>
                            <th>型別</th>
                            <th>數值預覽</th>
                          </tr>
                        </thead>
                        <tbody>
                          {queryMatches.map((m, i) => (
                            <tr key={`${m.path}-${i}`}>
                              <td className="mono" style={{ fontSize: '12px', color: 'var(--accent-active)' }}>
                                {m.path}
                              </td>
                              <td className="mono" style={{ fontSize: '12px', fontWeight: 600 }}>
                                {m.key}
                              </td>
                              <td>
                                <span className="badge badge-neutral mono">{m.valueType}</span>
                              </td>
                              <td className="mono" style={{ fontSize: '12px', wordBreak: 'break-all' }}>
                                {m.valuePreview}
                              </td>
                            </tr>
                          ))}
                          {queryMatches.length === 0 && (
                            <tr>
                              <td colSpan={4} className="muted-note">
                                找不到符合「{jsonQuery}」的鍵名或數值，請嘗試其他關鍵字或點「跨全資料夾搜尋」。
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              ) : (
                <p className="muted-note">請從左側選擇一個 `.json` 檔案進行檢視與查詢。</p>
              )}
            </article>
          </div>
        </section>
      )}
    </div>
  );
}
