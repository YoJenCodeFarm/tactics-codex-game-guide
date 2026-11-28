import { useMemo, useState } from 'react';
import {
  COSMO_GATE_S8_BOSSES,
  STAR_SAVIOR_DPT_BENCHMARKS,
  STAR_SAVIOR_PVP_META,
  STAR_SAVIOR_SOURCE_RULES,
  STAR_SAVIOR_TEAMS,
} from '../data/starSaviorData';
import { STAR_SAVIOR_SKILL_CODEX } from '../data/starSaviorSkills';
import type { FribbelsImportPreview, ImportMergeMode } from '../engines/fribbelsImporter';
import { calculateStarSaviorDamage, type StarSaviorCalcInput } from '../engines/starSaviorMath';
import type { CustomCodexCharacter, GameId, StarSaviorUnit } from '../security/schema';
import { HorizontalBarChart } from './DataCharts';
import { DynamicTeamBuilder } from './DynamicTeamBuilder';
import { FribbelsImportPanel } from './FribbelsImportPanel';
import { GearBuilderPanel } from './GearBuilderPanel';
import {
  BookCodexIcon,
  CalculatorIcon,
  CrossedSwordsIcon,
  LayersIcon,
  TimelineClockIcon,
  UsersRosterIcon,
  WrenchGearIcon,
} from './Icons';
import { StarSaviorSkillCodexPanel } from './SkillCodexPanel';
import { TimelineSequencer } from './TimelineSequencer';

type StarTab = 'formula' | 'codex' | 'pve' | 'pvp' | 'roster' | 'gear' | 'sequencer';

interface Props {
  roster: StarSaviorUnit[];
  customCodex: CustomCodexCharacter[];
  onUpdateUnit: (id: string, patch: Partial<StarSaviorUnit>) => void;
  onAddUnit: (draft: Partial<StarSaviorUnit>) => void;
  onApplyFribbelsImport: (
    preview: FribbelsImportPreview,
    mode: ImportMergeMode
  ) => { updated: number; added: number; gearImported: number };
  onExportSingleGameJson: (gameId: GameId) => string;
  onNotify: (msg: string) => void;
}

const PRESET_BUILDS: { label: string; input: StarSaviorCalcInput }[] = [
  {
    label: '陽光貓咪·微笑（3火花核爆）',
    input: {
      baseAtk: 3457,
      atkPassivePct: 15,
      atkBuffPct: 30,
      skillCoefPct: 325,
      dmgBonusPct: 45,
      critDmgBonusPct: 170,
      isCrit: true,
      targetDef: 1800,
      defDownPct: 50,
      defPenPct: 0,
      isBroken: true,
      breakBonusPct: 30,
      elemAdvantage: 'neutral',
      offTurnBonusPct: 140,
    },
  },
  {
    label: '阿莫拉（20%穿防＋再動）',
    input: {
      baseAtk: 3487,
      atkPassivePct: 15,
      atkBuffPct: 30,
      skillCoefPct: 240,
      dmgBonusPct: 60,
      critDmgBonusPct: 155,
      isCrit: true,
      targetDef: 1800,
      defDownPct: 50,
      defPenPct: 20,
      isBroken: true,
      breakBonusPct: 30,
      elemAdvantage: 'neutral',
      offTurnBonusPct: 80,
    },
  },
  {
    label: '開花克拉麗莎（150命中基準）',
    input: {
      baseAtk: 2963,
      atkPassivePct: 0,
      atkBuffPct: 30,
      skillCoefPct: 220,
      dmgBonusPct: 35,
      critDmgBonusPct: 115,
      isCrit: true,
      targetDef: 1800,
      defDownPct: 0,
      defPenPct: 0,
      isBroken: false,
      breakBonusPct: 0,
      elemAdvantage: 'neutral',
      offTurnBonusPct: 0,
    },
  },
];

export function StarSaviorView({
  roster,
  customCodex,
  onUpdateUnit,
  onAddUnit,
  onApplyFribbelsImport,
  onExportSingleGameJson,
  onNotify,
}: Props) {
  const [tab, setTab] = useState<StarTab>('formula');
  const [codexFocusName, setCodexFocusName] = useState<string | null>(null);
  const [sequencerNames, setSequencerNames] = useState<string[] | undefined>(undefined);
  const [calcInput, setCalcInput] = useState<StarSaviorCalcInput>(PRESET_BUILDS[0].input);
  const [tierFilter, setTierFilter] = useState<'ALL' | 'SSS' | 'SS' | 'S' | 'A'>('ALL');
  const [elemFilter, setElemFilter] = useState<string>('ALL');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newElement, setNewElement] = useState('秩序');
  const [newRole, setNewRole] = useState('突擊');
  const [newStars, setNewStars] = useState(0);

  const calcResult = useMemo(() => calculateStarSaviorDamage(calcInput), [calcInput]);
  const ownedNames = useMemo(() => new Set(roster.map((u) => u.name)), [roster]);
  const ssCustomCount = useMemo(
    () => customCodex.filter((c) => c.gameId === 'star-savior').length,
    [customCodex]
  );

  const filteredRoster = useMemo(
    () =>
      roster.filter((u) => {
        if (tierFilter !== 'ALL' && u.tierPvE !== tierFilter) return false;
        if (elemFilter !== 'ALL' && u.element !== elemFilter) return false;
        if (roleFilter !== 'ALL' && !u.role.startsWith(roleFilter)) return false;
        return true;
      }),
    [roster, tierFilter, elemFilter, roleFilter]
  );

  const sssOwnedCount = useMemo(
    () => roster.filter((u) => u.tierPvE === 'SSS').length,
    [roster]
  );

  const openCodexFor = (name: string) => {
    setCodexFocusName(name);
    setTab('codex');
  };

  const sendToSequencer = (names: string[]) => {
    setSequencerNames(names);
    setTab('sequencer');
    onNotify(`已將「${names.join('、')}」送入星之拯救者實戰排軸器！`);
  };

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddUnit({
      name: newName,
      element: newElement,
      role: newRole,
      stars: newStars,
      tierPvE: 'S',
      tierPvP: 'S',
      starArchive: '新建待養成',
      gearSet: '攻爆套',
      coreNote: '手動新增角色',
    });
    setNewName('');
    onNotify(`已新增星之拯救者角色：${newName}`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="subtabs" role="tablist" aria-label="星之拯救者攻略分頁">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'formula'}
          className="tab-btn"
          onClick={() => setTab('formula')}
        >
          <CalculatorIcon size={16} />
          公式與 DPT 圖表
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'codex'}
          className="tab-btn"
          onClick={() => setTab('codex')}
        >
          <BookCodexIcon size={16} />
          全 {STAR_SAVIOR_SKILL_CODEX.length + ssCustomCount} 名圖鑑
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'pve'}
          className="tab-btn"
          onClick={() => setTab('pve')}
        >
          <LayersIcon size={16} />
          PvE 動態配隊
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'pvp'}
          className="tab-btn"
          onClick={() => setTab('pvp')}
        >
          <CrossedSwordsIcon size={16} />
          PvP 聖鎧配隊
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'roster'}
          className="tab-btn"
          onClick={() => setTab('roster')}
        >
          <UsersRosterIcon size={16} />
          我的角色庫 ({roster.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'gear'}
          className="tab-btn"
          onClick={() => setTab('gear')}
        >
          <WrenchGearIcon size={16} />
          裝備與配裝器
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'sequencer'}
          className="tab-btn"
          onClick={() => setTab('sequencer')}
        >
          <TimelineClockIcon size={16} />
          實戰排軸器
        </button>
      </div>

      {tab === 'codex' && (
        <StarSaviorSkillCodexPanel
          key={codexFocusName ?? 'default'}
          initialSelectedName={codexFocusName}
          ownedNames={ownedNames}
          customEntries={customCodex}
          onMarkOwned={(entry) => {
            onAddUnit({
              name: entry.name,
              tag: entry.versionTag,
              element: entry.element,
              role: entry.role,
              tierPvE: entry.tierPvE,
              tierPvP: entry.tierPvP,
              stars: 0,
              starArchive: '新抽到待養成',
              gearSet: entry.arcanaOrGear.slice(0, 56),
              coreNote: entry.pveMechanics.slice(0, 120),
            });
            onNotify(`恭喜抽到！已將「${entry.name}」加入星之拯救者個人角色庫`);
          }}
        />
      )}

      {tab === 'formula' && (
        <>
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">官方 NOA 戰鬥傷害公式（2026/11/12 基準）</h2>
                <p className="card-desc">
                  增傷% 與暴擊傷害共享同一加法乘區；星穹高防首領（DEF 1,800）面前，攻擊白值、穿防、破防與回合外追擊具備絕對優勢。
                </p>
              </div>
              <span className="badge badge-accent">T1 官方公式驗證</span>
            </div>

            <div className="formula-box">
              <div>Final Damage = ATK_eff × SkillCoef × (1 + ΣDMG% + CritDMG_bonus) × DEF_Mult(DEF_eff, Break%) × ElemMult</div>
              <div>DEF_eff = DEF_base × (1 - DefDown%) × (1 - DefPen%)</div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {PRESET_BUILDS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setCalcInput(p.input)}
                >
                  套用預設：{p.label}
                </button>
              ))}
            </div>

            <div className="grid-4">
              <div className="field">
                <label htmlFor="ss-atk">Lv.200 基礎攻擊</label>
                <input
                  id="ss-atk"
                  className="input mono"
                  type="number"
                  value={calcInput.baseAtk}
                  onChange={(e) => setCalcInput({ ...calcInput, baseAtk: Number(e.target.value) || 0 })}
                />
              </div>
              <div className="field">
                <label htmlFor="ss-pass">被動攻擊力 %（例：15）</label>
                <input
                  id="ss-pass"
                  className="input mono"
                  type="number"
                  value={calcInput.atkPassivePct}
                  onChange={(e) => setCalcInput({ ...calcInput, atkPassivePct: Number(e.target.value) || 0 })}
                />
              </div>
              <div className="field">
                <label htmlFor="ss-buff">局內加攻 Buff %（30 / 50）</label>
                <input
                  id="ss-buff"
                  className="input mono"
                  type="number"
                  value={calcInput.atkBuffPct}
                  onChange={(e) => setCalcInput({ ...calcInput, atkBuffPct: Number(e.target.value) || 0 })}
                />
              </div>
              <div className="field">
                <label htmlFor="ss-coef">技能係數 %（例：325）</label>
                <input
                  id="ss-coef"
                  className="input mono"
                  type="number"
                  value={calcInput.skillCoefPct}
                  onChange={(e) => setCalcInput({ ...calcInput, skillCoefPct: Number(e.target.value) || 0 })}
                />
              </div>
              <div className="field">
                <label htmlFor="ss-dmg">一般增傷總和 ΣDMG%</label>
                <input
                  id="ss-dmg"
                  className="input mono"
                  type="number"
                  value={calcInput.dmgBonusPct}
                  onChange={(e) => setCalcInput({ ...calcInput, dmgBonusPct: Number(e.target.value) || 0 })}
                />
              </div>
              <div className="field">
                <label htmlFor="ss-cdmg">暴傷額外加成 %（250%填150）</label>
                <input
                  id="ss-cdmg"
                  className="input mono"
                  type="number"
                  value={calcInput.critDmgBonusPct}
                  onChange={(e) => setCalcInput({ ...calcInput, critDmgBonusPct: Number(e.target.value) || 0 })}
                />
              </div>
              <div className="field">
                <label htmlFor="ss-def">目標防禦力（星穹基準 1800）</label>
                <input
                  id="ss-def"
                  className="input mono"
                  type="number"
                  value={calcInput.targetDef}
                  onChange={(e) => setCalcInput({ ...calcInput, targetDef: Number(e.target.value) || 0 })}
                />
              </div>
              <div className="field">
                <label htmlFor="ss-defdown">破防 DefDown % / 穿防 Pen %</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    id="ss-defdown"
                    aria-label="破防百分比"
                    className="input mono"
                    type="number"
                    value={calcInput.defDownPct}
                    onChange={(e) => setCalcInput({ ...calcInput, defDownPct: Number(e.target.value) || 0 })}
                  />
                  <input
                    aria-label="穿防百分比"
                    className="input mono"
                    type="number"
                    value={calcInput.defPenPct}
                    onChange={(e) => setCalcInput({ ...calcInput, defPenPct: Number(e.target.value) || 0 })}
                  />
                </div>
              </div>
              <div className="field">
                <label htmlFor="ss-offturn">回合外追擊／反擊倍率 %</label>
                <input
                  id="ss-offturn"
                  className="input mono"
                  type="number"
                  value={calcInput.offTurnBonusPct}
                  onChange={(e) => setCalcInput({ ...calcInput, offTurnBonusPct: Number(e.target.value) || 0 })}
                />
              </div>
              <div className="field">
                <label htmlFor="ss-elem">屬性克制</label>
                <select
                  id="ss-elem"
                  className="select"
                  value={calcInput.elemAdvantage}
                  onChange={(e) =>
                    setCalcInput({
                      ...calcInput,
                      elemAdvantage: e.target.value as StarSaviorCalcInput['elemAdvantage'],
                    })
                  }
                >
                  <option value="advantage">克制 (1.20×)</option>
                  <option value="neutral">中性 (1.00×)</option>
                  <option value="disadvantage">被克 (0.85×)</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="ss-broken">破韌狀態（+30% 易傷）</label>
                <select
                  id="ss-broken"
                  className="select"
                  value={calcInput.isBroken ? 'yes' : 'no'}
                  onChange={(e) =>
                    setCalcInput({ ...calcInput, isBroken: e.target.value === 'yes' })
                  }
                >
                  <option value="yes">已破韌（觸發增傷）</option>
                  <option value="no">未破韌</option>
                </select>
              </div>
            </div>

            <div className="grid-4">
              <div className="stat-box">
                <span className="stat-label">有效攻擊力 / 有效防禦</span>
                <span className="stat-value mono">
                  {calcResult.effectiveAtk.toLocaleString()} / {calcResult.effectiveDef.toLocaleString()}
                </span>
                <span className="stat-sub">防禦乘區：{calcResult.defMultiplier}×</span>
              </div>
              <div className="stat-box">
                <span className="stat-label">單次主動技能傷害</span>
                <span className="stat-value mono">{calcResult.singleHitDamage.toLocaleString()}</span>
                <span className="stat-sub">加法乘區池：{calcResult.additivePool}×</span>
              </div>
              <div className="stat-box">
                <span className="stat-label">含回合外追擊 DPT</span>
                <span className="stat-value mono" style={{ color: 'var(--accent-active)' }}>
                  {calcResult.totalTurnDamage.toLocaleString()}
                </span>
                <span className="stat-sub">相對開花克拉麗莎基準：{calcResult.dptRatioVsClarissa}×</span>
              </div>
              <div className="stat-box">
                <span className="stat-label">乘區稀釋診斷</span>
                <span className="stat-value mono">
                  +10% 攻 = +{calcResult.marginalAtkGainPct}%
                </span>
                <span className="stat-sub">
                  +10% 增傷/爆傷僅 +{calcResult.marginalDmgGainPct}% 實質提升
                </span>
              </div>
            </div>

            {calcResult.dilutionWarning && (
              <div className="callout callout-warn">
                <strong>加法稀釋警示：</strong>
                目前（1 + 增傷% + 爆傷加成）已達 {calcResult.additivePool}×，繼續堆疊一般增傷邊際效益偏低，優先補齊「破防／穿防／攻擊力被動／回合外追擊」乘區！
              </div>
            )}
          </section>

          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">關鍵爭議角色 DPR／DPT 實戰基準測試（以開花克拉麗莎 1.00× 為基準）</h2>
                <p className="card-desc">同等終局詞條、全隊 +30% 攻、目標防禦 1,800、剔除練度差異之純機制天花板比較</p>
              </div>
            </div>

            <HorizontalBarChart
              title="單回合等效傷害倍數視覺圖（DPT Ratio）"
              subtitle="條形長度直觀呈現同等詞條下的純機制輸出天花板（越高代表星穹高防首領越強勢）"
              maxValue={2.3}
              data={STAR_SAVIOR_DPT_BENCHMARKS.map((row) => ({
                label: row.name,
                subLabel: row.build,
                value: row.dptRatio,
                displayValue: `${row.dptRatio.toFixed(2)}×`,
                accent: row.dptRatio >= 1.8 ? 'ok' : row.dptRatio >= 1.3 ? 'primary' : 'info',
              }))}
            />

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>角色（流派）</th>
                    <th>Lv.200 白值攻</th>
                    <th>單回合均傷 (DPT)</th>
                    <th>核心乘區與回合外機制</th>
                    <th>實戰價值定論</th>
                  </tr>
                </thead>
                <tbody>
                  {STAR_SAVIOR_DPT_BENCHMARKS.map((row) => (
                    <tr key={row.name}>
                      <td>
                        <strong>{row.name}</strong>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{row.build}</div>
                      </td>
                      <td className="mono">{row.baseAtk.toLocaleString()}</td>
                      <td style={{ minWidth: '150px' }}>
                        <div className="mono" style={{ fontWeight: 700, marginBottom: '4px' }}>
                          {row.dptRatio.toFixed(2)}×
                        </div>
                        <div className="bar-track">
                          <div
                            className="bar-fill"
                            style={{ width: `${Math.min(100, (row.dptRatio / 2.2) * 100)}%` }}
                          />
                        </div>
                      </td>
                      <td>{row.advantage}</td>
                      <td>{row.verdict}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {tab === 'pve' && (
        <>
          <DynamicTeamBuilder
            gameId="star-savior"
            mode="pve"
            ssRoster={roster}
            onOpenCodex={openCodexFor}
            onSendToSequencer={sendToSequencer}
          />
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">星穹傳送門（Cosmo Gate）稜鏡賽季 8｜三大首領檢定詞條</h2>
                <p className="card-desc">先鎖定 6 / 15 / 18 階強制懲罰機制，再執行 12 人零重複配隊演算法。</p>
              </div>
              <span className="badge badge-ok">PvE 專屬｜與 PvP 嚴格分離</span>
            </div>

            <div className="grid-3">
              {COSMO_GATE_S8_BOSSES.map((boss) => (
                <article key={boss.name} className="stat-box" style={{ gap: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>{boss.name}</strong>
                    <span className="badge">{boss.krName}</span>
                  </div>
                  <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                    {boss.penalties.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                  <div style={{ fontSize: '13px' }}>
                    <strong>剛需：</strong>
                    {boss.requirements}
                  </div>
                  <div className="callout callout-danger" style={{ padding: '10px', fontSize: '12px' }}>
                    <strong>絕對避坑：</strong> {boss.avoidTrap}
                  </div>
                  <span className="badge badge-accent">指派：{boss.assignedTeam}</span>
                </article>
              ))}
            </div>
          </section>

          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">12 人零重複三隊配速軸線、標準牌序與 Nova Burst 決策鏈</h2>
                <p className="card-desc">
                  通用配速鐵律：先手拐／破防 &gt; 協攻發動機／破韌手 &gt; 核心收割主 C &gt;= 生存盾奶（若須搶在 Boss 前鋪盾則盾奶 &gt; Boss 首速）。
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {STAR_SAVIOR_TEAMS.map((team) => (
                <article key={team.id} className="stat-box" style={{ gap: '12px' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '8px' }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '16px' }}>{team.title}</h3>
                      <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>對象：{team.targetBoss}</div>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {team.members.map((m) => (
                        <span key={m} className="badge badge-accent">
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="formula-box" style={{ padding: '10px 14px', fontSize: '13px' }}>
                    <strong>配速軸線：</strong> {team.speedOrder}
                  </div>

                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                    <strong>面板檢核：</strong> {team.keyCheck}
                  </div>

                  {team.antiTrap && (
                    <div className="callout callout-danger" style={{ padding: '10px 14px' }}>
                      <strong>反直覺防坑警告：</strong> {team.antiTrap}
                    </div>
                  )}

                  <div className="grid-2">
                    <div>
                      <strong style={{ fontSize: '13px' }}>Turn 1 標準牌序</strong>
                      <ol style={{ margin: '6px 0 0', paddingLeft: '18px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                        {team.turn1.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ol>
                    </div>
                    <div>
                      <strong style={{ fontSize: '13px' }}>Turn 2 連鎖收割</strong>
                      <ol style={{ margin: '6px 0 0', paddingLeft: '18px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                        {team.turn2.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  </div>

                  <div className="callout" style={{ padding: '10px 14px', fontSize: '13px' }}>
                    <strong>Nova Burst 投餵優先級：</strong> {team.novaBurstPriority}
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="card">
            <h2 className="card-title">PVE 三大場景最優解（已完全移除希爾德）與養成投資路線</h2>
            <div className="grid-3">
              <div className="stat-box">
                <span className="badge badge-ok">極限越戰推主線／高難關底</span>
                <strong style={{ marginTop: '6px' }}>M 教授＋阿莫拉＋婚紗卡蜜＋星光華爾滋</strong>
                <span className="stat-sub">雙頂配生存拐死保雙 SSS 協攻核心；高韌性單體王直切星穹一隊破韌斬殺。</span>
              </div>
              <div className="stat-box">
                <span className="badge badge-accent">多波次速刷／日常清雜</span>
                <strong style={{ marginTop: '6px' }}>羅莎莉亞＋兔女郎夏爾＋星光華爾滋＋艾蜜莉</strong>
                <span className="stat-sub">夏爾全隊加攻 → 羅莎莉亞全體破防清屏 → 艾蜜莉再動收尾，回合壓縮率最高。</span>
              </div>
              <div className="stat-box">
                <span className="badge badge-info">困難「旅程」刷星辰檔案</span>
                <strong style={{ marginTop: '6px' }}>萊希（核心單刷／主力）</strong>
                <span className="stat-sub">混沌無屬性弱點＋115 頂速＋受擊依攻擊力吸血自拉條，養成容錯率全遊戲最高。</span>
              </div>
            </div>
          </section>
        </>
      )}

      {tab === 'pvp' && (
        <>
          <DynamicTeamBuilder
            gameId="star-savior"
            mode="pvp"
            ssRoster={roster}
            onOpenCodex={openCodexFor}
            onSendToSequencer={sendToSequencer}
          />
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">PvP｜聖鎧策略戰與即時競技場（獨立評價體系）</h2>
                <p className="card-desc">
                  嚴格與 PvE 拆開評估！韓／日／亞伺服器合併後，先手控條、抗暴反擊與單體秒殺價值遠高於長線破韌。
                </p>
              </div>
              <span className="badge badge-danger">PvP 獨立體系</span>
            </div>

            <div className="callout callout-warn">
              <strong>為何 PvE 與 PvP 不可混用榜單？</strong>
              例如<strong>希爾德</strong>因 S2 僅自體免疫在 PvE 降為 A 級停練，但在聖鎧策略戰能穩站前排吸收控制與爆發（PvP SS）；<strong>卡奈莉亞</strong>與<strong>賽拉</strong>亦在 PvP 具備遠高於星穹單體王的壓制力。
            </div>

            <div className="grid-3">
              {STAR_SAVIOR_PVP_META.map((item) => (
                <article key={item.archetype} className="stat-box" style={{ gap: '10px' }}>
                  <strong>{item.archetype}</strong>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {item.coreUnits.map((u) => (
                      <span key={u} className="badge badge-accent">
                        {u}
                      </span>
                    ))}
                  </div>
                  <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>
                    <strong>致勝軸：</strong> {item.winCondition}
                  </p>
                  <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>
                    <strong>反制要點：</strong> {item.counterTip}
                  </p>
                </article>
              ))}
            </div>

            <div className="callout">
              <strong>每日聖鎧策略戰票券與防守建議：</strong>
              每 4 小時恢復 1 張入場券，解每日順手消耗避免溢出；進攻隊可依對手陣容動態切換賽拉先手核爆或水著露娜反擊隊，防守隊優先配置「白珍珠·露娜＋婚紗卡蜜＋星光華爾滋＋希爾德」防對手一波清場。
            </div>
          </section>
        </>
      )}

      {tab === 'roster' && (
        <>
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">我的 SSR 角色庫與突破管理（與裝備配裝分頁獨立）</h2>
                <p className="card-desc">
                  已匯入現有 {roster.length} 名 SSR（全版本 {sssOwnedCount} 位 SSS 人權全齊）；裝備試裝與 JSON 批次匯入已移至專屬【裝備與配裝器】分頁。
                </p>
              </div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => setTab('gear')}
                >
                  前往獨立裝備與配裝器 →
                </button>
              </div>
            </div>

            <div className="codex-filter-bar">
              <div className="codex-filter-group">
                <span className="codex-filter-label">PvE 梯隊</span>
                {(['ALL', 'SSS', 'SS', 'S', 'A'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`chip ${tierFilter === t ? 'active' : ''}`}
                    onClick={() => setTierFilter(t)}
                  >
                    {t === 'ALL' ? `全部 (${roster.length})` : `PvE ${t}`}
                  </button>
                ))}
              </div>
              <div className="codex-filter-group">
                <span className="codex-filter-label">屬性／職業</span>
                {(['ALL', '秩序', '混沌', '星', '月', '太陽'] as const).map((el) => (
                  <button
                    key={el}
                    type="button"
                    className={`chip ${elemFilter === el ? 'active' : ''}`}
                    onClick={() => setElemFilter(el)}
                  >
                    {el === 'ALL' ? '全屬性' : el}
                  </button>
                ))}
                {(['ALL', '突擊', '刺客', '遊俠', '法師', '支援', '防禦'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={`chip ${roleFilter === r ? 'active' : ''}`}
                    onClick={() => setRoleFilter(r)}
                  >
                    {r === 'ALL' ? '全職業' : r}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={handleQuickAdd}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: '10px',
                padding: '12px',
                background: 'var(--bg-elevated)',
                borderRadius: '10px',
              }}
            >
              <div className="field">
                <label htmlFor="ss-new-name">新增抽到的角色</label>
                <input
                  id="ss-new-name"
                  className="input"
                  placeholder="輸入角色名稱"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="ss-new-elem">屬性</label>
                <select
                  id="ss-new-elem"
                  className="select"
                  value={newElement}
                  onChange={(e) => setNewElement(e.target.value)}
                >
                  <option value="秩序">秩序</option>
                  <option value="混沌">混沌</option>
                  <option value="星">星</option>
                  <option value="月">月</option>
                  <option value="太陽">太陽</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="ss-new-role">職業</label>
                <select
                  id="ss-new-role"
                  className="select"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                >
                  <option value="突擊">突擊</option>
                  <option value="刺客">刺客</option>
                  <option value="遊俠">遊俠</option>
                  <option value="法師">法師</option>
                  <option value="支援">支援</option>
                  <option value="防禦">防禦</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="ss-new-stars">突破星數</label>
                <input
                  id="ss-new-stars"
                  className="input mono"
                  type="number"
                  min={0}
                  max={5}
                  value={newStars}
                  onChange={(e) => setNewStars(Number(e.target.value) || 0)}
                />
              </div>
              <div className="field" style={{ justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary">
                  新增至角色庫
                </button>
              </div>
            </form>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>角色／屬性</th>
                    <th>PvE / PvP</th>
                    <th>突破星數</th>
                    <th>星辰檔案與裝備套裝</th>
                    <th>投資梯隊與核心定位</th>
                    <th>編輯</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRoster.map((unit) => {
                    const isEditing = editingId === unit.id;
                    return (
                      <tr key={unit.id}>
                        <td>
                          <strong>{unit.name}</strong>
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                            {unit.element} · {unit.role} {unit.tag ? `· ${unit.tag}` : ''}
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                            <span className="badge badge-ok">PvE {unit.tierPvE}</span>
                            <span className="badge badge-info">PvP {unit.tierPvP}</span>
                          </div>
                        </td>
                        <td className="mono">
                          {isEditing ? (
                            <input
                              aria-label={`${unit.name} 突破星數`}
                              className="input mono"
                              style={{ width: '72px' }}
                              type="number"
                              min={0}
                              max={5}
                              value={unit.stars}
                              onChange={(e) =>
                                onUpdateUnit(unit.id, { stars: Number(e.target.value) || 0 })
                              }
                            />
                          ) : (
                            `${unit.stars}★${unit.maxed ? ' MAX' : ''}`
                          )}
                        </td>
                        <td>
                          {isEditing ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                              <input
                                aria-label={`${unit.name} 星辰檔案`}
                                className="input"
                                value={unit.starArchive}
                                onChange={(e) =>
                                  onUpdateUnit(unit.id, { starArchive: e.target.value })
                                }
                              />
                              <input
                                aria-label={`${unit.name} 裝備套裝`}
                                className="input"
                                value={unit.gearSet}
                                onChange={(e) => onUpdateUnit(unit.id, { gearSet: e.target.value })}
                              />
                            </div>
                          ) : (
                            <>
                              <div style={{ fontSize: '13px' }}>{unit.starArchive}</div>
                              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                                裝備：{unit.gearSet}
                              </div>
                            </>
                          )}
                        </td>
                        <td>
                          <span className="badge" style={{ marginBottom: '4px' }}>
                            {unit.investTier}
                          </span>
                          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                            {unit.coreNote}
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() => {
                                setCodexFocusName(unit.name);
                                setTab('codex');
                              }}
                            >
                              技能
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() => {
                                if (isEditing) {
                                  setEditingId(null);
                                  onNotify(`已儲存「${unit.name}」練度與裝備`);
                                } else {
                                  setEditingId(unit.id);
                                }
                              }}
                            >
                              {isEditing ? '完成' : '編輯'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card">
            <h2 className="card-title">信源權重分級（T1–T3）與差異度排雷法則</h2>
            <div className="grid-3">
              {STAR_SAVIOR_SOURCE_RULES.map((rule) => (
                <div key={rule.tier} className="stat-box">
                  <span className="badge badge-accent">{rule.tier}</span>
                  <strong style={{ marginTop: '6px', fontSize: '13px' }}>{rule.sources}</strong>
                  <span className="stat-sub">{rule.usage}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {tab === 'gear' && (
        <>
          <GearBuilderPanel
            gameId="star-savior"
            ssRoster={roster}
            onUpdateStarSavior={onUpdateUnit}
            onNotify={onNotify}
          />
          <FribbelsImportPanel
            fixedGameId="star-savior"
            onApplyImport={onApplyFribbelsImport}
            onExportGameJson={onExportSingleGameJson}
            onNotify={onNotify}
          />
        </>
      )}

      {tab === 'sequencer' && (
        <TimelineSequencer
          key={(sequencerNames ?? []).join('|') || 'default'}
          gameId="star-savior"
          initialNames={sequencerNames}
          ssRoster={roster}
        />
      )}
    </div>
  );
}

