import { useRef, useState } from 'react';
import {
  buildFribbelsSampleJson,
  parseFribbelsStyleJson,
  type FribbelsImportPreview,
  type ImportMergeMode,
} from '../engines/fribbelsImporter';
import { MAX_FRIBBELS_IMPORT_BYTES } from '../security/sanitize';
import type { GameId } from '../security/schema';
import { DownloadIcon, UploadIcon } from './Icons';

interface Props {
  fixedGameId?: GameId;
  onApplyImport: (
    preview: FribbelsImportPreview,
    mode: ImportMergeMode
  ) => { updated: number; added: number; gearImported: number };
  onExportGameJson: (gameId: GameId) => string;
  onNotify: (msg: string) => void;
}

const GAME_LABELS: Record<GameId, string> = {
  'star-savior': '星之拯救者（Star Savior）',
  resonance: '雷索納斯（台服）',
  'epic-seven': '第七史詩（Epic Seven）',
};

export function FribbelsImportPanel({
  fixedGameId,
  onApplyImport,
  onExportGameJson,
  onNotify,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [selectedGame, setSelectedGame] = useState<GameId>(fixedGameId ?? 'epic-seven');
  const [rawText, setRawText] = useState('');
  const [mergeMode, setMergeMode] = useState<ImportMergeMode>('merge');
  const [preview, setPreview] = useState<FribbelsImportPreview | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeGame = fixedGameId ?? selectedGame;

  const runParse = (text: string) => {
    setErrorMsg(null);
    setPreview(null);
    if (!text.trim()) {
      setErrorMsg('請先上傳 JSON 檔案、貼上內容，或點擊「載入範例格式」。');
      return;
    }
    const res = parseFribbelsStyleJson(text, fixedGameId);
    if (res.ok) {
      setPreview(res.preview);
    } else {
      setErrorMsg(res.error);
    }
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_FRIBBELS_IMPORT_BYTES) {
      setErrorMsg(
        `檔案超過安全上限（${Math.round(MAX_FRIBBELS_IMPORT_BYTES / (1024 * 1024))} MB），已攔截讀取。`
      );
      e.target.value = '';
      return;
    }
    try {
      const content = await file.text();
      setRawText(content);
      runParse(content);
    } catch {
      setErrorMsg('無法讀取該檔案，請確認為有效 UTF-8 JSON 檔。');
    } finally {
      e.target.value = '';
    }
  };

  const handleDownloadGameJson = (target: GameId) => {
    const json = onExportGameJson(target);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${target}-fribbels-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`已匯出「${GAME_LABELS[target]}」Fribbels 風格交換 JSON`);
  };

  const handleCommit = () => {
    if (!preview) return;
    onApplyImport(preview, mergeMode);
    const gameName = GAME_LABELS[preview.gameId];
    onNotify(
      `已套用「${gameName}」匯入（${mergeMode === 'merge' ? '增量合併' : '完整覆蓋'}：角色 ${preview.summary.characterCount} 名、裝備 ${preview.summary.gearCount} 件）`
    );
    setPreview(null);
    setRawText('');
  };

  return (
    <section className="card" aria-label="Fribbels 風格角色與裝備 JSON 匯入器">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            {fixedGameId
              ? `${GAME_LABELS[fixedGameId]}｜Fribbels 風格角色與裝備 JSON 批量匯入`
              : '三款遊戲通用｜Fribbels 風格角色與裝備 JSON 批量匯入／匯出'}
          </h2>
          <p className="card-desc">
            {activeGame === 'epic-seven'
              ? '原生相容 Fribbels Epic 7 Optimizer 匯出檔（{ items, heroes }），自動英翻中英雄名、套裝與 8 項副詞條並即時計算 ES；全程本機離線解析，零封號風險。'
              : '仿照 Fribbels 標準 JSON 結構，支援一次批量匯入／匯出角色練度與裝備詞條，並自動對齊內建 556 名全遊戲圖鑑補齊屬性與梯隊。'}
          </p>
        </div>
        <span className="badge badge-ok">OWASP 安全驗證 · 離線解析</span>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
        {!fixedGameId && (
          <select
            aria-label="選擇範例或匯出目標遊戲"
            className="select"
            style={{ width: 'auto', minWidth: '190px' }}
            value={selectedGame}
            onChange={(e) => setSelectedGame(e.target.value as GameId)}
          >
            <option value="epic-seven">第七史詩（原生 Fribbels JSON）</option>
            <option value="star-savior">星之拯救者（units JSON）</option>
            <option value="resonance">雷索納斯（crew JSON）</option>
          </select>
        )}

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => fileRef.current?.click()}
        >
          <UploadIcon size={14} /> 選擇 Fribbels / 交換 JSON 檔
        </button>

        <button
          type="button"
          className="btn btn-sm"
          onClick={() => {
            const sample = buildFribbelsSampleJson(activeGame);
            setRawText(sample);
            runParse(sample);
          }}
        >
          載入「{GAME_LABELS[activeGame].split('（')[0]}」範例並預覽
        </button>

        <button
          type="button"
          className="btn btn-sm"
          onClick={() => handleDownloadGameJson(activeGame)}
        >
          <DownloadIcon size={14} /> 匯出目前「{GAME_LABELS[activeGame].split('（')[0]}」JSON
        </button>

        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          style={{ display: 'none' }}
          onChange={handleFilePick}
        />
      </div>

      <div className="field">
        <label htmlFor={`fribbels-textarea-${fixedGameId ?? 'all'}`}>
          或直接貼上 JSON 內容（支援自動偵測三款遊戲格式，最高 2 MB）
        </label>
        <textarea
          id={`fribbels-textarea-${fixedGameId ?? 'all'}`}
          className="input mono"
          rows={5}
          style={{ width: '100%', resize: 'vertical', fontSize: '12px' }}
          placeholder={
            activeGame === 'epic-seven'
              ? '貼上 Fribbels autosave.json（含 heroes / items）後點擊「解析並預覽」'
              : '貼上本遊戲 Fribbels 風格 JSON（units 或 crew）後點擊「解析並預覽」'
          }
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
        />
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
        <button type="button" className="btn btn-sm" onClick={() => runParse(rawText)}>
          解析並預覽差異（Dry-Run）
        </button>

        <div style={{ display: 'flex', gap: '6px', alignItems: 'center', fontSize: '13px' }}>
          <span style={{ color: 'var(--text-muted)' }}>匯入模式：</span>
          <button
            type="button"
            className={`chip ${mergeMode === 'merge' ? 'active' : ''}`}
            onClick={() => setMergeMode('merge')}
          >
            增量合併（更新既有＋新增，推薦）
          </button>
          <button
            type="button"
            className={`chip ${mergeMode === 'replace' ? 'active' : ''}`}
            onClick={() => setMergeMode('replace')}
          >
            完整覆蓋該遊戲
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="callout callout-danger" style={{ margin: 0 }}>
          <strong>匯入驗證失敗：</strong> {errorMsg}
        </div>
      )}

      {preview && (
        <div className="callout callout-info" style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
            <strong>預覽通過：{preview.detectedFormatLabel}</strong>
            <span className="badge badge-ok">
              目標：{GAME_LABELS[preview.gameId]}
            </span>
          </div>

          <div className="grid-4">
            <div className="stat-box">
              <span className="stat-label">解析角色數</span>
              <span className="stat-value mono">{preview.summary.characterCount} 名</span>
            </div>
            <div className="stat-box">
              <span className="stat-label">解析裝備／詞條數</span>
              <span className="stat-value mono">{preview.summary.gearCount} 件</span>
            </div>
            <div className="stat-box">
              <span className="stat-label">自動對齊全圖鑑</span>
              <span className="stat-value mono">{preview.summary.matchedCodexCount} 名</span>
            </div>
            <div className="stat-box">
              <span className="stat-label">
                {preview.summary.avgEquipmentScore !== undefined ? '裝備平均預估 ES' : '安全檢核'}
              </span>
              <span className="stat-value mono">
                {preview.summary.avgEquipmentScore !== undefined
                  ? `ES ${preview.summary.avgEquipmentScore}`
                  : 'XSS/原型鏈 通過'}
              </span>
            </div>
          </div>

          {preview.summary.warnings.length > 0 && (
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              提示：{preview.summary.warnings.join('；')}
            </div>
          )}

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleCommit}>
              確認套用匯入（{mergeMode === 'merge' ? '增量合併' : '完整覆蓋該遊戲'}）
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setPreview(null)}
            >
              取消預覽
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
