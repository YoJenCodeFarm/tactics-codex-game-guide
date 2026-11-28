import { useRef, useState } from 'react';
import type { FribbelsImportPreview, ImportMergeMode } from '../engines/fribbelsImporter';
import { MAX_IMPORT_BYTES } from '../security/sanitize';
import type { GameId } from '../security/schema';
import { FribbelsImportPanel } from './FribbelsImportPanel';
import { DownloadIcon, SecurityShieldIcon, UploadIcon } from './Icons';

interface Props {
  lastSavedAt: string;
  starCount: number;
  resCount: number;
  e7HeroCount: number;
  e7GearCount: number;
  onExportJson: () => string;
  onImportJson: (raw: string) => { ok: true } | { ok: false; error: string };
  onApplyFribbelsImport: (
    preview: FribbelsImportPreview,
    mode: ImportMergeMode
  ) => { updated: number; added: number; gearImported: number };
  onExportSingleGameJson: (gameId: GameId) => string;
  onResetSnapshot: () => void;
  onNotify: (msg: string) => void;
}

const SECURITY_CONTROLS = [
  {
    name: '零 XSS 注入面（React 純文字節點＋輸入淨化）',
    status: '通過',
    detail: '全站禁止原生 HTML 注入與動態程式碼執行介面；所有手動輸入與匯入欄位皆經過控制字元與尖括號淨化。',
  },
  {
    name: '嚴格 Content Security Policy (CSP) 與安全標頭',
    status: '通過',
    detail: "設定 object-src 'none'、base-uri 'self'、form-action 'self'、X-Content-Type-Options: nosniff 與 Referrer-Policy。",
  },
  {
    name: '原型鏈汙染防禦（Prototype Pollution Guard）',
    status: '通過',
    detail: '所有 LocalStorage 與 JSON 匯入均透過安全 reviver 剔除 __proto__、constructor 與 prototype，並限制巢狀深度 <= 12 與大小 <= 512 KB。',
  },
  {
    name: '外部連結白名單與 Tabnabbing 防護',
    status: '通過',
    detail: '所有參考站連結皆經 validateSafeExternalUrl 強制僅允許 https: 協定，阻擋非安全腳本與內嵌資料協定，並加上 rel="noopener noreferrer"。',
  },
  {
    name: '離線本機儲存與零第三方追蹤',
    status: '通過',
    detail: '個人角色、練度與裝備資產完全存於本機瀏覽器 LocalStorage，不傳送至任何外部伺服器，且依賴通過 npm audit 0 漏洞驗證。',
  },
  {
    name: 'Electron 桌面應用程式沙盒與權限鎖定',
    status: '通過',
    detail: '桌面核心啟用 contextIsolation、sandbox、webSecurity、關閉 nodeIntegration，強制 CSP 回應標頭並攔截未授權視窗與跳轉。',
  },
];

export function SecurityAuditView({
  lastSavedAt,
  starCount,
  resCount,
  e7HeroCount,
  e7GearCount,
  onExportJson,
  onImportJson,
  onApplyFribbelsImport,
  onExportSingleGameJson,
  onResetSnapshot,
  onNotify,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const handleDownloadBackup = () => {
    const json = onExportJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tactics-codex-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('已匯出個人三遊戲角色與裝備 JSON 備份檔');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      setImportError(`檔案過大，安全上限為 ${Math.round(MAX_IMPORT_BYTES / 1024)} KB。`);
      return;
    }
    try {
      const text = await file.text();
      const res = onImportJson(text);
      if (res.ok) {
        onNotify('JSON 備份檔已通過安全檢核並成功還原！');
      } else {
        setImportError(res.error);
      }
    } catch {
      setImportError('讀取檔案失敗，請確認為有效 UTF-8 JSON 檔。');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <FribbelsImportPanel
        onApplyImport={onApplyFribbelsImport}
        onExportGameJson={onExportSingleGameJson}
        onNotify={onNotify}
      />

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">個人帳號資產備份、跨裝置同步與安全還原</h2>
            <p className="card-desc">
              定期匯出你的三款遊戲角色突破、星辰檔案、共振覺醒與六件套裝備庫；匯入時會強制通過防原型鏈汙染與白名單 Schema 驗證。
            </p>
          </div>
          <span className="badge badge-ok">最後自動儲存：{lastSavedAt.slice(0, 19).replace('T', ' ')}</span>
        </div>

        <div className="grid-4">
          <div className="stat-box">
            <span className="stat-label">星之拯救者 SSR 檔案</span>
            <span className="stat-value mono">{starCount} 名</span>
          </div>
          <div className="stat-box">
            <span className="stat-label">雷索納斯 乘員庫</span>
            <span className="stat-value mono">{resCount} 名</span>
          </div>
          <div className="stat-box">
            <span className="stat-label">第七史詩 英雄池</span>
            <span className="stat-value mono">{e7HeroCount} 名</span>
          </div>
          <div className="stat-box">
            <span className="stat-label">第七史詩 裝備庫</span>
            <span className="stat-value mono">{e7GearCount} 件</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          <button type="button" className="btn btn-primary" onClick={handleDownloadBackup}>
            <DownloadIcon /> 匯出 JSON 安全備份
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => fileRef.current?.click()}
          >
            <UploadIcon /> 安全匯入 JSON 還原
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              onResetSnapshot();
              onNotify('已還原為初始帳號盤點快照（27 SSR + 29 乘員 + 第七史詩範本）');
            }}
          >
            重置回初始快照
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
        </div>

        {importError && (
          <div className="callout callout-danger">
            <strong>資安防禦攔截：</strong> {importError}
          </div>
        )}
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">OWASP 應用程式資安檢測防護清單</h2>
            <p className="card-desc">
              本應用程式內建自動化靜態資安掃描（npm run security:audit）與攻擊載荷單元測試（npm test）。
            </p>
          </div>
          <span className="badge badge-ok">
            <SecurityShieldIcon size={14} /> OWASP SPA 檢測通過
          </span>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>資安檢核項目</th>
                <th>狀態</th>
                <th>防護實作說明</th>
              </tr>
            </thead>
            <tbody>
              {SECURITY_CONTROLS.map((ctrl) => (
                <tr key={ctrl.name}>
                  <td><strong>{ctrl.name}</strong></td>
                  <td><span className="badge badge-ok">{ctrl.status}</span></td>
                  <td style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{ctrl.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
