import { useMemo, useState } from 'react';
import { EPIC_SEVEN_SKILL_CODEX } from '../data/epicSevenSkills';
import { RESONANCE_SKILL_CODEX } from '../data/resonanceSkills';
import { STAR_SAVIOR_SKILL_CODEX } from '../data/starSaviorSkills';
import {
  buildRecommendedTeam,
  evaluateDynamicTeam,
  TEAM_SCENARIOS,
  type BattleMode,
} from '../engines/teamRecommender';
import type {
  EpicSevenHero,
  GameId,
  ResonanceCrew,
  StarSaviorUnit,
} from '../security/schema';
import { StatRadarChart } from './DataCharts';

interface Props {
  gameId: GameId;
  mode: BattleMode;
  ssRoster?: StarSaviorUnit[];
  resRoster?: ResonanceCrew[];
  e7Heroes?: EpicSevenHero[];
  onOpenCodex?: (name: string) => void;
  onSendToSequencer?: (names: string[]) => void;
}

export function DynamicTeamBuilder({
  gameId,
  mode,
  ssRoster,
  resRoster,
  e7Heroes,
  onOpenCodex,
  onSendToSequencer,
}: Props) {
  const scenarios = useMemo(
    () => TEAM_SCENARIOS.filter((s) => s.gameId === gameId && s.mode === mode),
    [gameId, mode]
  );

  const ownedNames = useMemo(() => {
    if (gameId === 'star-savior') return (ssRoster ?? []).map((u) => u.name);
    if (gameId === 'resonance') return (resRoster ?? []).map((c) => c.name);
    return (e7Heroes ?? []).map((h) => h.name.replace('（範本）', '').trim());
  }, [gameId, ssRoster, resRoster, e7Heroes]);

  const ownedSet = useMemo(() => new Set(ownedNames), [ownedNames]);

  const allPoolNames = useMemo(() => {
    if (gameId === 'star-savior') return STAR_SAVIOR_SKILL_CODEX.map((u) => u.name);
    if (gameId === 'resonance') return RESONANCE_SKILL_CODEX.map((c) => c.name);
    return EPIC_SEVEN_SKILL_CODEX.map((h) => h.name);
  }, [gameId]);

  const [scenarioId, setScenarioId] = useState<string>(() => scenarios[0]?.id ?? '');
  const [allowUnowned, setAllowUnowned] = useState(false);

  const activeScenario = useMemo(
    () => scenarios.find((s) => s.id === scenarioId) ?? scenarios[0],
    [scenarios, scenarioId]
  );

  const [customSlots, setCustomSlots] = useState<Record<string, string[]>>({});

  const currentTeam = useMemo(() => {
    if (!activeScenario) return [];
    return customSlots[activeScenario.id] ?? buildRecommendedTeam(activeScenario, ownedNames);
  }, [activeScenario, customSlots, ownedNames]);

  const evaluation = useMemo(
    () =>
      evaluateDynamicTeam(
        gameId,
        mode,
        currentTeam,
        ownedSet,
        ssRoster,
        resRoster,
        e7Heroes
      ),
    [gameId, mode, currentTeam, ownedSet, ssRoster, resRoster, e7Heroes]
  );

  if (!activeScenario) return null;

  const selectableNames = allowUnowned
    ? allPoolNames
    : ownedNames.length > 0
      ? ownedNames
      : allPoolNames;

  const handleSwapSlot = (slotIdx: number, nextName: string) => {
    const next = [...currentTeam];
    next[slotIdx] = nextName;
    setCustomSlots((prev) => ({ ...prev, [activeScenario.id]: next }));
  };

  const handleAutoRecommend = () => {
    const fresh = buildRecommendedTeam(activeScenario, ownedNames);
    setCustomSlots((prev) => ({ ...prev, [activeScenario.id]: fresh }));
  };

  return (
    <section className="card" aria-label={`${mode.toUpperCase()} 個人角色庫靈活配隊推薦器`}>
      <div className="card-header">
        <div>
          <h2 className="card-title">
            我的角色庫｜{mode === 'pve' ? 'PvE' : 'PvP'} 靈活推薦與自由換角工作台
          </h2>
          <p className="card-desc">
            優先依據你目前「已持有 {ownedNames.length} 名角色」自動推薦最優解；每個位置皆可自由替換測試，即時評估職能覆蓋、雷達能力圖與防坑警示。
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <span className={`badge ${evaluation.synergyScore >= 75 ? 'badge-ok' : evaluation.synergyScore >= 55 ? 'badge-warn' : 'badge-danger'}`}>
            陣容協同評分 {evaluation.synergyScore} / 100
          </span>
          <button type="button" className="btn btn-sm" onClick={handleAutoRecommend}>
            依持有庫重新推薦
          </button>
          {onSendToSequencer && (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => onSendToSequencer(currentTeam)}
            >
              送入排軸器模擬 →
            </button>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '10px', alignItems: 'center' }}>
        <div className="chip-row" role="group" aria-label="實戰場景切換">
          {scenarios.map((sc) => (
            <button
              key={sc.id}
              type="button"
              className={`chip ${activeScenario.id === sc.id ? 'active' : ''}`}
              onClick={() => setScenarioId(sc.id)}
            >
              {sc.title}
            </button>
          ))}
        </div>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={allowUnowned}
            onChange={(e) => setAllowUnowned(e.target.checked)}
          />
          允許試排未持有角色（抽卡規劃）
        </label>
      </div>

      <p className="muted-note" style={{ fontSize: '13px' }}>{activeScenario.subtitle}</p>

      <div className="team-slot-grid">
        {currentTeam.map((memberName, idx) => {
          const isOwned = ownedSet.has(memberName);
          const options = selectableNames.includes(memberName)
            ? selectableNames
            : [memberName, ...selectableNames];
          return (
            <div key={`${activeScenario.id}-slot-${idx}`} className="team-slot-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                <span className="badge badge-accent">位置 {idx + 1}｜{activeScenario.slotLabels[idx]}</span>
                <span className={`badge ${isOwned ? 'badge-ok' : 'badge-warn'}`}>
                  {isOwned ? '已持有' : '未持有'}
                </span>
              </div>

              <select
                aria-label={`替換位置 ${idx + 1} 角色`}
                className="select"
                value={memberName}
                onChange={(e) => handleSwapSlot(idx, e.target.value)}
              >
                {options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                    {ownedSet.has(opt) ? ' ★已持有' : ' (未持有)'}
                  </option>
                ))}
              </select>

              <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                {evaluation.slotReasons[idx] || '已配置入隊'}
              </p>

              {onOpenCodex && (
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ alignSelf: 'flex-start', marginTop: 'auto' }}
                  onClick={() => onOpenCodex(memberName)}
                >
                  查看完整技能與反制
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <StatRadarChart
          title="當前陣容五維戰術覆蓋雷達圖"
          axes={evaluation.coverageAxes}
          size={240}
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="callout callout-info" style={{ margin: 0 }}>
            <strong>實戰執行軸線與操作細則：</strong>
            <ol style={{ margin: '6px 0 0', paddingLeft: '18px', fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {activeScenario.tacticalPlan.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>

          {evaluation.warnings.length > 0 && (
            <div className="callout callout-danger" style={{ margin: 0 }}>
              <strong>反協同／職能缺口警示（自動偵測）：</strong>
              <ul style={{ margin: '4px 0 0', paddingLeft: '18px', fontSize: '13px' }}>
                {evaluation.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {evaluation.tips.length > 0 && (
            <div className="callout callout-ok" style={{ margin: 0 }}>
              <strong>陣容聯動與進階提示：</strong>
              <ul style={{ margin: '4px 0 0', paddingLeft: '18px', fontSize: '13px' }}>
                {evaluation.tips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
