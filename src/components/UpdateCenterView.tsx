import { useEffect, useState } from 'react';
import { EPIC_SEVEN_SKILL_CODEX } from '../data/epicSevenSkills';
import { GAME_SCHEDULES } from '../data/patchSchedules';
import { RESONANCE_SKILL_CODEX } from '../data/resonanceSkills';
import { STAR_SAVIOR_SKILL_CODEX } from '../data/starSaviorSkills';
import { computeScheduleStatus } from '../engines/scheduleEngine';
import { validateSafeExternalUrl } from '../security/sanitize';
import type { CustomCodexCharacter, GameId, PatchOverride } from '../security/schema';
import type { TacticsDesktopRuntimeInfo } from '../types/desktop';
import { CalendarSyncIcon, ExternalLinkIcon, SecurityShieldIcon } from './Icons';

interface Props {
  patchOverrides: Partial<Record<GameId, PatchOverride>>;
  customCodex: CustomCodexCharacter[];
  ownedCounts: {
    starSavior: number;
    resonance: number;
    epicSeven: number;
  };
  onApplyPatchOverride: (override: PatchOverride) => boolean;
  onAddCustomCharacter: (draft: Partial<CustomCodexCharacter>) => boolean;
  onRemoveCustomCharacter: (id: string) => void;
  onImportCustomPatchJson: (raw: string) => { ok: true; addedCount: number } | { ok: false; error: string };
  onNotify: (msg: string) => void;
}

const SAMPLE_PATCH_JSON = JSON.stringify(
  {
    characters: [
      {
        gameId: 'star-savior',
        name: '範例新角·星穹使者',
        subLabel: 'v2.5 限時 UP',
        elementOrPos: '秩序',
        roleOrClass: '法師',
        tierPvE: 'SS',
        tierPvP: 'S',
        releasePatch: '2026-12 維護實裝',
        passiveOrCore: '全隊攻擊力 +15%，隊友破韌時追擊並恢復自身能量。',
        s1: '單體攻擊並附加 1 層印記。',
        s2: '全體減防 2 回合，並賦予我方護盾。',
        s3: '消耗全部印記造成無視 20% 防禦的範圍爆發。',
        notes: '待週四維護實裝後以 T1 拆包倍率覆核。',
      },
    ],
  },
  null,
  2
);

const GAME_NAME_MAP: Record<GameId, string> = {
  'star-savior': '星之拯救者',
  resonance: '雷索納斯',
  'epic-seven': '第七史詩',
};

export function UpdateCenterView({
  patchOverrides,
  customCodex,
  ownedCounts,
  onApplyPatchOverride,
  onAddCustomCharacter,
  onRemoveCustomCharacter,
  onImportCustomPatchJson,
  onNotify,
}: Props) {
  const [gameId, setGameId] = useState<GameId>('star-savior');
  const [versionLabel, setVersionLabel] = useState('');
  const [updatedAt, setUpdatedAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [sourceTier, setSourceTier] = useState<'T1' | 'T2' | 'L1' | 'L2'>('T1');
  const [summary, setSummary] = useState('');

  // New Character Ingest Form
  const [charGameId, setCharGameId] = useState<GameId>('star-savior');
  const [charName, setCharName] = useState('');
  const [charPatch, setCharPatch] = useState('2026-12 新版本實裝');
  const [charElementOrPos, setCharElementOrPos] = useState('秩序');
  const [charRoleOrClass, setCharRoleOrClass] = useState('突擊');
  const [charTierPvE, setCharTierPvE] = useState('SS');
  const [charTierPvP, setCharTierPvP] = useState('S');
  const [charPassive, setCharPassive] = useState('');
  const [charS1, setCharS1] = useState('');
  const [charS2, setCharS2] = useState('');
  const [charS3, setCharS3] = useState('');
  const [charNotes, setCharNotes] = useState('');

  // JSON Batch Patch Ingest
  const [patchJsonText, setPatchJsonText] = useState('');
  const [patchJsonError, setPatchJsonError] = useState<string | null>(null);

  // Desktop runtime detection
  const [desktopInfo, setDesktopInfo] = useState<TacticsDesktopRuntimeInfo | null>(null);

  useEffect(() => {
    let active = true;
    if (window.tacticsDesktop) {
      window.tacticsDesktop
        .getRuntimeInfo()
        .then((info) => {
          if (active) setDesktopInfo(info);
        })
        .catch(() => {
          // Ignore runtime probe error gracefully
        });
    }
    return () => {
      active = false;
    };
  }, []);

  const ssCustom = customCodex.filter((c) => c.gameId === 'star-savior').length;
  const resCustom = customCodex.filter((c) => c.gameId === 'resonance').length;
  const e7Custom = customCodex.filter((c) => c.gameId === 'epic-seven').length;

  const ssTotal = STAR_SAVIOR_SKILL_CODEX.length + ssCustom;
  const resTotal = RESONANCE_SKILL_CODEX.length + resCustom;
  const e7Total = EPIC_SEVEN_SKILL_CODEX.length + e7Custom;

  const handleSubmitPatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!versionLabel.trim()) {
      onNotify('請輸入版本標籤（例如：v2.5 維護後）');
      return;
    }
    const ok = onApplyPatchOverride({
      gameId,
      versionLabel,
      updatedAt,
      sourceTier,
      summary: summary || '已依官方維護公告校準攻略內容',
    });
    if (ok) {
      setVersionLabel('');
      setSummary('');
      onNotify('已登錄並通過驗證！攻略版本基準已同步更新。');
    } else {
      onNotify('版本日期格式須為 YYYY-MM-DD，請檢查後重試。');
    }
  };

  const handleSubmitNewCharacter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!charName.trim()) {
      onNotify('請輸入新角色名稱');
      return;
    }
    const ok = onAddCustomCharacter({
      gameId: charGameId,
      name: charName,
      subLabel: charPatch,
      elementOrPos: charElementOrPos,
      roleOrClass: charRoleOrClass,
      tierPvE: charTierPvE,
      tierPvP: charTierPvP,
      releasePatch: charPatch,
      passiveOrCore: charPassive || '待官方實裝數據補齊',
      s1: charS1 || '待官方實裝數據補齊',
      s2: charS2 || '待官方實裝數據補齊',
      s3: charS3 || '待官方實裝數據補齊',
      notes: charNotes,
    });
    if (ok) {
      onNotify(`已將新角色「${charName}」收錄至 ${GAME_NAME_MAP[charGameId]} 技能圖鑑（未持有）！`);
      setCharName('');
      setCharPassive('');
      setCharS1('');
      setCharS2('');
      setCharS3('');
      setCharNotes('');
    } else {
      onNotify('新角色欄位未通過安全檢核，請檢查輸入內容。');
    }
  };

  const handleImportPatchBatch = () => {
    setPatchJsonError(null);
    if (!patchJsonText.trim()) {
      setPatchJsonError('請先貼上新角色補丁 JSON 內容，或點擊「載入範例格式」。');
      return;
    }
    const res = onImportCustomPatchJson(patchJsonText);
    if (res.ok) {
      setPatchJsonText('');
      onNotify(`補丁通過 OWASP 安全檢核！已批次收錄 ${res.addedCount} 名新角色至技能圖鑑。`);
    } else {
      setPatchJsonError(res.error);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">全三款遊戲圖鑑覆蓋率（已收錄 {ssTotal + resTotal + e7Total} 名角色｜含未持有與新實裝）</h2>
            <p className="card-desc">
              技能圖鑑與個人角色庫即時連動；即使目前尚未抽到的角色也會完整收錄機制與反制解方，定期更新時自動追蹤新增角色。
            </p>
          </div>
          <span className="badge badge-ok">
            總收錄 {ssTotal + resTotal + e7Total} 名
          </span>
        </div>

        <div className="grid-3">
          <div className="stat-box">
            <span className="stat-label">星之拯救者（Star Savior）</span>
            <span className="stat-value mono">{ssTotal} 名 SSR</span>
            <span className="stat-sub">
              已持有 {ownedCounts.starSavior} ｜ 未持有 {Math.max(0, ssTotal - ownedCounts.starSavior)} ｜ 動態新增 {ssCustom}
            </span>
          </div>
          <div className="stat-box">
            <span className="stat-label">雷索納斯（台服）</span>
            <span className="stat-value mono">{resTotal} 名乘員</span>
            <span className="stat-sub">
              已持有 {ownedCounts.resonance} ｜ 未持有 {Math.max(0, resTotal - ownedCounts.resonance)} ｜ 動態新增 {resCustom}
            </span>
          </div>
          <div className="stat-box">
            <span className="stat-label">第七史詩（Epic Seven）</span>
            <span className="stat-value mono">{e7Total} 位核心英雄</span>
            <span className="stat-sub">
              已納編 {ownedCounts.epicSeven} ｜ 圖鑑反制＆未持有 {Math.max(0, e7Total - ownedCounts.epicSeven)} ｜ 動態新增 {e7Custom}
            </span>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">各遊戲版本更新時間與維護排程監控</h2>
            <p className="card-desc">
              依各遊戲官方例行維護週期自動計算下次維護倒數與攻略時效狀態；搭配排程腳本（npm run check:updates -- --sync-new）與 GitHub Actions 每週二／四自動偵測新實裝角色。
            </p>
          </div>
          <span className="badge badge-accent">
            <CalendarSyncIcon size={14} /> 自動維護排程＋新角色偵測
          </span>
        </div>

        <div className="grid-3">
          {GAME_SCHEDULES.map((cfg) => {
            const override = patchOverrides[cfg.gameId];
            const status = computeScheduleStatus(cfg, override);
            const badgeClass =
              status.freshness === 'fresh'
                ? 'badge-ok'
                : status.freshness === 'due-soon'
                  ? 'badge-warn'
                  : 'badge-danger';

            return (
              <article key={cfg.gameId} className="stat-box" style={{ gap: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <strong>{cfg.gameName}</strong>
                  <span className={`badge ${badgeClass}`}>{status.freshnessLabel}</span>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  伺服器：{cfg.serverLabel}
                </div>
                <div className="formula-box" style={{ padding: '10px', fontSize: '12px' }}>
                  <div>目前攻略基準：{status.effectiveVersion}</div>
                  <div>最後驗證日期：{status.effectiveUpdatedAt}（距今 {status.daysSinceVerified} 天）</div>
                  <div>
                    下次維護預測：<strong>{status.nextMaintenanceIso}</strong>（剩餘 {status.daysUntilMaintenance} 天）
                  </div>
                </div>
                <div style={{ fontSize: '13px' }}>
                  <strong>更新週期：</strong> {cfg.cadenceLabel}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  {override?.summary ? `最新手動校準：${override.summary}` : cfg.balancePatchNote}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '4px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>
                    T1 / L1 官方驗證來源（僅允許 HTTPS）
                  </span>
                  {cfg.officialLinks.map((lnk) => {
                    const safeHref = validateSafeExternalUrl(lnk.url);
                    if (!safeHref) return null;
                    return (
                      <a
                        key={lnk.url}
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '13px',
                          color: 'var(--accent-active)',
                          textDecoration: 'none',
                        }}
                      >
                        <span className="badge">{lnk.tier}</span>
                        {lnk.label}
                        <ExternalLinkIcon size={13} />
                      </a>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">新版本角色收錄工作台（定期更新即時入庫）</h2>
            <p className="card-desc">
              遊戲改版推出新 UP 角色時，可單筆快速建檔或貼上版本補丁 JSON 批次收錄；收錄後立即出現在該遊戲「技能圖鑑（未持有）」中，日後抽到可一鍵納編至個人角色庫。
            </p>
          </div>
          <span className="badge badge-info">動態圖鑑擴充</span>
        </div>

        <form onSubmit={handleSubmitNewCharacter} className="grid-4">
          <div className="field">
            <label htmlFor="nc-game">所屬遊戲</label>
            <select
              id="nc-game"
              className="select"
              value={charGameId}
              onChange={(e) => setCharGameId(e.target.value as GameId)}
            >
              <option value="star-savior">星之拯救者（Star Savior）</option>
              <option value="resonance">雷索納斯（台服）</option>
              <option value="epic-seven">第七史詩（Epic Seven）</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="nc-name">新角色名稱</label>
            <input
              id="nc-name"
              className="input"
              placeholder="例：新版本限定 SSR / 月光 5★"
              value={charName}
              onChange={(e) => setCharName(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="nc-patch">實裝版本／卡池標籤</label>
            <input
              id="nc-patch"
              className="input"
              value={charPatch}
              onChange={(e) => setCharPatch(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="nc-elem">屬性／站位（前排、秩序、黑暗…）</label>
            <input
              id="nc-elem"
              className="input"
              value={charElementOrPos}
              onChange={(e) => setCharElementOrPos(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="nc-role">職業／流派標籤</label>
            <input
              id="nc-role"
              className="input"
              value={charRoleOrClass}
              onChange={(e) => setCharRoleOrClass(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="nc-pve">PvE 評級／稀有度（SSS/SS/SSR）</label>
            <input
              id="nc-pve"
              className="input"
              value={charTierPvE}
              onChange={(e) => setCharTierPvE(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="nc-pvp">PvP 評級（SS/S/A）</label>
            <input
              id="nc-pvp"
              className="input"
              value={charTierPvP}
              onChange={(e) => setCharTierPvP(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="nc-notes">配裝／反制備註</label>
            <input
              id="nc-notes"
              className="input"
              placeholder="裝備套裝、專武神器或抽卡建議"
              value={charNotes}
              onChange={(e) => setCharNotes(e.target.value)}
            />
          </div>
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="nc-passive">固有被動／隊長技觸發條件／燃燒靈魂</label>
            <input
              id="nc-passive"
              className="input"
              placeholder="記錄核心被動乘區、破韌／回費機制或隊長技冷卻條件"
              value={charPassive}
              onChange={(e) => setCharPassive(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="nc-s1">S1 普攻／技能一</label>
            <input
              id="nc-s1"
              className="input"
              placeholder="倍率、效果、卡色費用"
              value={charS1}
              onChange={(e) => setCharS1(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="nc-s2">S2 特殊技／技能二</label>
            <input
              id="nc-s2"
              className="input"
              placeholder="冷卻、破防／回費／衍生牌"
              value={charS2}
              onChange={(e) => setCharS2(e.target.value)}
            />
          </div>
          <div className="field" style={{ gridColumn: 'span 2' }}>
            <label htmlFor="nc-s3">S3 終結技／得意技大招</label>
            <input
              id="nc-s3"
              className="input"
              placeholder="核心爆發條件、穿防或群體效果"
              value={charS3}
              onChange={(e) => setCharS3(e.target.value)}
            />
          </div>
          <div>
            <button type="submit" className="btn btn-primary">
              收錄新角色至圖鑑
            </button>
          </div>
        </form>

        <div style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
            <strong style={{ fontSize: '14px' }}>批次匯入「版本新角色補丁 JSON」（防原型鏈汙染檢核）</strong>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setPatchJsonText(SAMPLE_PATCH_JSON);
                setPatchJsonError(null);
              }}
            >
              載入範例補丁格式
            </button>
          </div>
          <textarea
            className="input mono"
            rows={5}
            style={{ width: '100%', resize: 'vertical', fontSize: '12px' }}
            placeholder='貼上 {"characters": [{ "gameId": "star-savior", "name": "...", ... }]} 進行安全批次匯入'
            value={patchJsonText}
            onChange={(e) => setPatchJsonText(e.target.value)}
            aria-label="新角色補丁 JSON 輸入區"
          />
          {patchJsonError && (
            <div className="callout callout-danger" style={{ marginTop: '8px' }}>
              <strong>安全驗證攔截：</strong> {patchJsonError}
            </div>
          )}
          <div style={{ marginTop: '8px' }}>
            <button type="button" className="btn btn-sm btn-primary" onClick={handleImportPatchBatch}>
              通過檢核並匯入新角色補丁
            </button>
          </div>
        </div>

        {customCodex.length > 0 && (
          <div style={{ marginTop: '14px' }}>
            <strong style={{ fontSize: '14px' }}>已動態收錄之新版本角色（{customCodex.length} 名）</strong>
            <div className="table-wrap" style={{ marginTop: '8px' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>遊戲</th>
                    <th>角色名稱</th>
                    <th>版本標籤</th>
                    <th>收錄日期</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {customCodex.map((c) => (
                    <tr key={c.id}>
                      <td>{GAME_NAME_MAP[c.gameId]}</td>
                      <td><strong>{c.name}</strong></td>
                      <td>{c.releasePatch}</td>
                      <td className="mono">{c.addedAt}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() => {
                            onRemoveCustomCharacter(c.id);
                            onNotify(`已移除動態收錄角色「${c.name}」`);
                          }}
                        >
                          移除
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">桌面應用程式（Electron Desktop App）運行狀態與打包指令</h2>
            <p className="card-desc">
              本專案同時支援「獨立桌面程式（Windows / macOS / Linux）」與「離線 PWA 網頁版」，桌面核心全面啟用 OWASP Electron 安全強化。
            </p>
          </div>
          <span className={`badge ${desktopInfo?.isDesktop ? 'badge-ok' : 'badge-info'}`}>
            <SecurityShieldIcon size={14} />{' '}
            {desktopInfo?.isDesktop
              ? `桌面程式模式（Electron ${desktopInfo.electronVersion}）`
              : '瀏覽器／預覽模式（支援打包桌面程式）'}
          </span>
        </div>

        <div className="grid-2">
          <div className="stat-box" style={{ gap: '6px' }}>
            <strong>OWASP Electron 桌面安全強化</strong>
            <span className="stat-sub">
              • contextIsolation: true ＋ sandbox: true ＋ nodeIntegration: false
            </span>
            <span className="stat-sub">
              • 強制 HTTP CSP 回應標頭阻擋外部腳本與非授權網路連線
            </span>
            <span className="stat-sub">
              • 攔截未授權視窗跳轉（僅允許白名單 HTTPS 官方維基以系統瀏覽器開啟）
            </span>
            <span className="stat-sub">
              • 原生繁中選單支援一鍵本機 JSON 檔案備份與安全還原
            </span>
          </div>
          <div className="formula-box" style={{ fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div><strong>本機啟動／打包桌面程式指令：</strong></div>
            <div>1. 直接以桌面程式開啟：npm run desktop:dev</div>
            <div>2. 檢查排程與新角色清單：npm run check:updates -- --sync-new</div>
            <div>3. 打包成 Windows(.exe) / macOS(.dmg) / Linux(.AppImage)：npm run desktop:dist</div>
            <div>4. 執行 Web＋Desktop 全量資安掃描：npm run security:audit</div>
          </div>
        </div>
      </section>

      <section className="card">
        <h2 className="card-title">版本維護後快速登錄校準紀錄</h2>
        <p className="card-desc">
          每逢週二／週四例行維護或平衡改動後，查核官方 T1/L1 公告並在此登錄新版號，即可更新全站版本基準與時效狀態。
        </p>

        <form onSubmit={handleSubmitPatch} className="grid-4">
          <div className="field">
            <label htmlFor="patch-game">目標遊戲</label>
            <select
              id="patch-game"
              className="select"
              value={gameId}
              onChange={(e) => setGameId(e.target.value as GameId)}
            >
              <option value="star-savior">星之拯救者（Star Savior）</option>
              <option value="resonance">雷索納斯（台服）</option>
              <option value="epic-seven">第七史詩（Epic Seven）</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="patch-ver">新版本／賽季標籤</label>
            <input
              id="patch-ver"
              className="input"
              placeholder="例：v2.5 星穹稜鏡 S9"
              value={versionLabel}
              onChange={(e) => setVersionLabel(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="patch-date">驗證日期（YYYY-MM-DD）</label>
            <input
              id="patch-date"
              className="input mono"
              type="date"
              value={updatedAt}
              onChange={(e) => setUpdatedAt(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="patch-tier">信源層級</label>
            <select
              id="patch-tier"
              className="select"
              value={sourceTier}
              onChange={(e) => setSourceTier(e.target.value as 'T1' | 'T2' | 'L1' | 'L2')}
            >
              <option value="T1">T1 官方公告／拆包</option>
              <option value="T2">T2 日韓整合站交叉</option>
              <option value="L1">L1 實機截圖覆寫</option>
              <option value="L2">L2 結構化維基表</option>
            </select>
          </div>
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="patch-sum">改動摘要（技能上修／新卡池／環境變化）</label>
            <input
              id="patch-sum"
              className="input"
              placeholder="記錄關鍵平衡變動或新角實裝對 PvE / PvP 的影響"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
            />
          </div>
          <div>
            <button type="submit" className="btn btn-primary">
              登錄版本校準
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <h2 className="card-title">近期已校準改版履歷</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>遊戲</th>
                <th>日期</th>
                <th>版本節點</th>
                <th>攻略實質影響</th>
              </tr>
            </thead>
            <tbody>
              {GAME_SCHEDULES.flatMap((g) =>
                g.recentChangelog.map((log) => (
                  <tr key={`${g.gameId}-${log.date}-${log.title}`}>
                    <td><strong>{g.gameName.split('（')[0]}</strong></td>
                    <td className="mono">{log.date}</td>
                    <td>{log.title}</td>
                    <td style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{log.impact}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
