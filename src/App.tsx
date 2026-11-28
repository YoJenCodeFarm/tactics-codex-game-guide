import { useEffect, useMemo, useState } from 'react';
import { AskAdvisorView } from './components/AskAdvisorView';
import { EpicSevenView } from './components/EpicSevenView';
import {
  CalendarSyncIcon,
  FolderSearchIcon,
  MessageAskIcon,
  SecurityShieldIcon,
  StarEmblemIcon,
  SunMoonIcon,
  SwordShieldIcon,
  TrainCardIcon,
} from './components/Icons';
import { LocalJsonExplorer } from './components/LocalJsonExplorer';
import { ResonanceView } from './components/ResonanceView';
import { SecurityAuditView } from './components/SecurityAuditView';
import { StarSaviorView } from './components/StarSaviorView';
import { UpdateCenterView } from './components/UpdateCenterView';
import { GAME_SCHEDULES } from './data/patchSchedules';
import { computeScheduleStatus } from './engines/scheduleEngine';
import type { GameId } from './security/schema';
import { useAccountStore } from './state/useAccountStore';

type ActiveRoute = GameId | 'advisor' | 'local-json' | 'updates' | 'security';

export default function App() {
  const [route, setRoute] = useState<ActiveRoute>('star-savior');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [toast, setToast] = useState<string | null>(null);

  const {
    account,
    updateStarSaviorUnit,
    addStarSaviorUnit,
    updateResonanceCrew,
    addResonanceCrew,
    updateEpicSevenHero,
    addEpicSevenHero,
    removeEpicSevenHero,
    addEpicSevenGear,
    removeEpicSevenGear,
    applyPatchOverride,
    addCustomCodexCharacter,
    removeCustomCodexCharacter,
    importCustomCodexPatchJson,
    applyFribbelsImport,
    exportSingleGameJson,
    importAccountJson,
    exportAccountJson,
    resetToSnapshot,
  } = useAccountStore();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const gameAttr =
      route === 'star-savior' || route === 'resonance' || route === 'epic-seven'
        ? route
        : 'star-savior';
    document.documentElement.setAttribute('data-game', gameAttr);
  }, [route]);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  useEffect(() => {
    const bridge = window.tacticsDesktop;
    if (!bridge) return;
    return bridge.onMenuAction((action) => {
      if (action === 'open-updates') {
        setRoute('updates');
        return;
      }
      if (action === 'open-local-json') {
        setRoute('local-json');
        return;
      }
      if (action === 'export-backup') {
        void bridge.saveBackupFile(exportAccountJson()).then((res) => {
          if (res.ok && res.filePath) {
            notify(`桌面程式已匯出安全備份至本機檔案`);
          } else if (res.error) {
            notify(`匯出失敗：${res.error}`);
          }
        });
        return;
      }
      if (action === 'import-backup') {
        void bridge.openBackupFile().then((res) => {
          if (res.ok && res.content) {
            const parsed = importAccountJson(res.content);
            if (parsed.ok) {
              notify('已從本機檔案安全還原帳號與新角色圖鑑資料！');
            } else {
              notify(`資安驗證攔截：${parsed.error}`);
            }
          } else if (res.error) {
            notify(`匯入失敗：${res.error}`);
          }
        });
      }
    });
  }, [exportAccountJson, importAccountJson]);

  const scheduleMap = useMemo(() => {
    const map: Record<string, ReturnType<typeof computeScheduleStatus>> = {};
    for (const cfg of GAME_SCHEDULES) {
      map[cfg.gameId] = computeScheduleStatus(cfg, account.patchOverrides[cfg.gameId]);
    }
    return map;
  }, [account.patchOverrides]);

  const activeTitle = useMemo(() => {
    switch (route) {
      case 'star-savior':
        return {
          title: '星之拯救者（Star Savior）',
          sub: scheduleMap['star-savior']?.effectiveVersion || 'v2.4 一週年',
        };
      case 'resonance':
        return {
          title: '雷索納斯（台服）',
          sub: scheduleMap['resonance']?.effectiveVersion || 'v8 聯動定案',
        };
      case 'epic-seven':
        return {
          title: '第七史詩（Epic Seven）',
          sub: scheduleMap['epic-seven']?.effectiveVersion || '2026 秋季 RTA',
        };
      case 'advisor':
        return {
          title: '互動戰術詢問室',
          sub: '持有角動態配隊 × 556 圖鑑問答 × Antigravity 提問包',
        };
      case 'local-json':
        return {
          title: '本機遊戲資料夾 JSON 查詢',
          sub: '唯讀掃描本機 .json × 跨檔關鍵字查詢 × 一鍵安全匯入',
        };
      case 'updates':
        return {
          title: '版本更新排程中心',
          sub: '依各遊戲例行維護週期自動檢核時效',
        };
      case 'security':
        return {
          title: '帳號備份與資安防護狀態',
          sub: 'OWASP SPA 靜態防護＋本機加密級結構校驗',
        };
    }
  }, [route, scheduleMap]);

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="主導覽選單">
        <div className="brand-header">
          <div className="brand-mark">
            <StarEmblemIcon size={20} />
          </div>
          <div>
            <div className="brand-title">星軌攻略中樞</div>
            <div className="brand-subtitle">Tactics Codex v1.3 · 繁中</div>
          </div>
        </div>

        <div>
          <div className="nav-section-label">遊戲攻略專區（各自獨立架構）</div>
          <nav className="nav-list">
            <button
              type="button"
              className="nav-item"
              aria-current={route === 'star-savior' ? 'page' : undefined}
              onClick={() => setRoute('star-savior')}
            >
              <span className="nav-item-dot" style={{ background: 'var(--accent-star)' }} />
              <div className="nav-item-meta">
                <span className="nav-item-name">星之拯救者</span>
                <span className="nav-item-ver">
                  {scheduleMap['star-savior']?.effectiveUpdatedAt} · 下次維護 {scheduleMap['star-savior']?.daysUntilMaintenance} 天
                </span>
              </div>
            </button>

            <button
              type="button"
              className="nav-item"
              aria-current={route === 'resonance' ? 'page' : undefined}
              onClick={() => setRoute('resonance')}
            >
              <span className="nav-item-dot" style={{ background: 'var(--accent-res)' }} />
              <div className="nav-item-meta">
                <span className="nav-item-name">雷索納斯</span>
                <span className="nav-item-ver">
                  {scheduleMap['resonance']?.effectiveUpdatedAt} · 下次維護 {scheduleMap['resonance']?.daysUntilMaintenance} 天
                </span>
              </div>
            </button>

            <button
              type="button"
              className="nav-item"
              aria-current={route === 'epic-seven' ? 'page' : undefined}
              onClick={() => setRoute('epic-seven')}
            >
              <span className="nav-item-dot" style={{ background: 'var(--accent-e7)' }} />
              <div className="nav-item-meta">
                <span className="nav-item-name">第七史詩</span>
                <span className="nav-item-ver">
                  {scheduleMap['epic-seven']?.effectiveUpdatedAt} · 下次維護 {scheduleMap['epic-seven']?.daysUntilMaintenance} 天
                </span>
              </div>
            </button>
          </nav>
        </div>

        <div>
          <div className="nav-section-label">本機查詢、詢問與維護</div>
          <nav className="nav-list">
            <button
              type="button"
              className="nav-item"
              aria-current={route === 'local-json' ? 'page' : undefined}
              onClick={() => setRoute('local-json')}
            >
              <FolderSearchIcon size={17} />
              <div className="nav-item-meta">
                <span className="nav-item-name">本機 JSON 查詢</span>
                <span className="nav-item-ver">掃描遊戲／匯出資料夾 .json</span>
              </div>
            </button>

            <button
              type="button"
              className="nav-item"
              aria-current={route === 'advisor' ? 'page' : undefined}
              onClick={() => setRoute('advisor')}
            >
              <MessageAskIcon size={17} />
              <div className="nav-item-meta">
                <span className="nav-item-name">戰術詢問室</span>
                <span className="nav-item-ver">即時問答＋打包問 Antigravity</span>
              </div>
            </button>

            <button
              type="button"
              className="nav-item"
              aria-current={route === 'updates' ? 'page' : undefined}
              onClick={() => setRoute('updates')}
            >
              <CalendarSyncIcon size={17} />
              <div className="nav-item-meta">
                <span className="nav-item-name">版本更新排程</span>
                <span className="nav-item-ver">覆蓋率圖表與新角偵測</span>
              </div>
            </button>

            <button
              type="button"
              className="nav-item"
              aria-current={route === 'security' ? 'page' : undefined}
              onClick={() => setRoute('security')}
            >
              <SecurityShieldIcon size={17} />
              <div className="nav-item-meta">
                <span className="nav-item-name">資產備份與資安</span>
                <span className="nav-item-ver">OWASP 防護與 JSON 同步</span>
              </div>
            </button>
          </nav>
        </div>

        <div className="sidebar-footer">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          >
            <SunMoonIcon size={15} />
            切換{theme === 'dark' ? '明亮' : '深色'}介面
          </button>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-title-group">
            <h1 className="page-h1">{activeTitle.title}</h1>
            <span className="badge badge-accent">{activeTitle.sub}</span>
          </div>
          <div className="topbar-actions">
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setRoute('local-json')}
            >
              <FolderSearchIcon size={15} />
              <span>查本機 JSON</span>
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setRoute('advisor')}
            >
              <MessageAskIcon size={15} />
              <span>戰術詢問</span>
            </button>
            <button
              type="button"
              className="btn btn-sm"
              aria-label="切換深色或明亮主題"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            >
              <SunMoonIcon size={15} />
              <span>{theme === 'dark' ? '深色' : '明亮'}</span>
            </button>
          </div>
        </header>

        <main className="main-content">
          {route === 'star-savior' && (
            <StarSaviorView
              roster={account.starSaviorRoster}
              customCodex={account.customCodex}
              onUpdateUnit={updateStarSaviorUnit}
              onAddUnit={addStarSaviorUnit}
              onApplyFribbelsImport={applyFribbelsImport}
              onExportSingleGameJson={exportSingleGameJson}
              onNotify={notify}
            />
          )}

          {route === 'resonance' && (
            <ResonanceView
              roster={account.resonanceRoster}
              customCodex={account.customCodex}
              onUpdateCrew={updateResonanceCrew}
              onAddCrew={addResonanceCrew}
              onApplyFribbelsImport={applyFribbelsImport}
              onExportSingleGameJson={exportSingleGameJson}
              onNotify={notify}
            />
          )}

          {route === 'epic-seven' && (
            <EpicSevenView
              heroes={account.epicSevenHeroes}
              gear={account.epicSevenGear}
              customCodex={account.customCodex}
              onAddHero={addEpicSevenHero}
              onUpdateHero={updateEpicSevenHero}
              onRemoveHero={removeEpicSevenHero}
              onAddGear={addEpicSevenGear}
              onRemoveGear={removeEpicSevenGear}
              onApplyFribbelsImport={applyFribbelsImport}
              onExportSingleGameJson={exportSingleGameJson}
              onNotify={notify}
            />
          )}

          {route === 'local-json' && (
            <LocalJsonExplorer
              onApplyFribbelsImport={applyFribbelsImport}
              onImportFullBackup={importAccountJson}
              onNotify={notify}
            />
          )}

          {route === 'advisor' && (
            <AskAdvisorView account={account} onNotify={notify} />
          )}

          {route === 'updates' && (
            <UpdateCenterView
              patchOverrides={account.patchOverrides}
              customCodex={account.customCodex}
              ownedCounts={{
                starSavior: account.starSaviorRoster.length,
                resonance: account.resonanceRoster.length,
                epicSeven: account.epicSevenHeroes.length,
              }}
              onApplyPatchOverride={applyPatchOverride}
              onAddCustomCharacter={addCustomCodexCharacter}
              onRemoveCustomCharacter={removeCustomCodexCharacter}
              onImportCustomPatchJson={importCustomCodexPatchJson}
              onNotify={notify}
            />
          )}

          {route === 'security' && (
            <SecurityAuditView
              lastSavedAt={account.lastSavedAt}
              starCount={account.starSaviorRoster.length}
              resCount={account.resonanceRoster.length}
              e7HeroCount={account.epicSevenHeroes.length}
              e7GearCount={account.epicSevenGear.length}
              onExportJson={exportAccountJson}
              onImportJson={importAccountJson}
              onApplyFribbelsImport={applyFribbelsImport}
              onExportSingleGameJson={exportSingleGameJson}
              onResetSnapshot={resetToSnapshot}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      <nav className="mobile-nav" aria-label="行動裝置底部導覽">
        <button
          type="button"
          className="mobile-nav-btn"
          aria-current={route === 'star-savior' ? 'page' : undefined}
          onClick={() => setRoute('star-savior')}
        >
          <StarEmblemIcon size={18} />
          <span>星救</span>
        </button>
        <button
          type="button"
          className="mobile-nav-btn"
          aria-current={route === 'resonance' ? 'page' : undefined}
          onClick={() => setRoute('resonance')}
        >
          <TrainCardIcon size={18} />
          <span>雷索</span>
        </button>
        <button
          type="button"
          className="mobile-nav-btn"
          aria-current={route === 'epic-seven' ? 'page' : undefined}
          onClick={() => setRoute('epic-seven')}
        >
          <SwordShieldIcon size={18} />
          <span>七史</span>
        </button>
        <button
          type="button"
          className="mobile-nav-btn"
          aria-current={route === 'local-json' ? 'page' : undefined}
          onClick={() => setRoute('local-json')}
        >
          <FolderSearchIcon size={18} />
          <span>查檔</span>
        </button>
        <button
          type="button"
          className="mobile-nav-btn"
          aria-current={route === 'advisor' ? 'page' : undefined}
          onClick={() => setRoute('advisor')}
        >
          <MessageAskIcon size={18} />
          <span>詢問</span>
        </button>
        <button
          type="button"
          className="mobile-nav-btn"
          aria-current={route === 'updates' ? 'page' : undefined}
          onClick={() => setRoute('updates')}
        >
          <CalendarSyncIcon size={18} />
          <span>更新</span>
        </button>
      </nav>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
