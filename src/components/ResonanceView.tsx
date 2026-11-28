import { useMemo, useState } from 'react';
import {
  RESONANCE_DERIVATIVE_AUDIT,
  RESONANCE_EVIDENCE_PYRAMID,
  RESONANCE_S1_TREE,
  RESONANCE_TEAMS,
  RESONANCE_UNVERIFIED_ITEMS,
} from '../data/resonanceData';
import { RESONANCE_SKILL_CODEX } from '../data/resonanceSkills';
import type { FribbelsImportPreview, ImportMergeMode } from '../engines/fribbelsImporter';
import {
  calculateResonanceCycle,
  calculateResonanceDamage,
  type ResonanceCycleInput,
  type ResonanceDamageInput,
} from '../engines/resonanceMath';
import type { CustomCodexCharacter, GameId, ResonanceCrew } from '../security/schema';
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
import { ResonanceSkillCodexPanel } from './SkillCodexPanel';
import { TimelineSequencer } from './TimelineSequencer';

type ResTab = 'cycle' | 'codex' | 'pve' | 'pvp' | 'roster' | 'gear' | 'sequencer';

interface Props {
  roster: ResonanceCrew[];
  customCodex: CustomCodexCharacter[];
  onUpdateCrew: (id: string, patch: Partial<ResonanceCrew>) => void;
  onAddCrew: (draft: Partial<ResonanceCrew>) => void;
  onApplyFribbelsImport: (
    preview: FribbelsImportPreview,
    mode: ImportMergeMode
  ) => { updated: number; added: number; gearImported: number };
  onExportSingleGameJson: (gameId: GameId) => string;
  onNotify: (msg: string) => void;
}

export function ResonanceView({
  roster,
  customCodex,
  onUpdateCrew,
  onAddCrew,
  onApplyFribbelsImport,
  onExportSingleGameJson,
  onNotify,
}: Props) {
  const [tab, setTab] = useState<ResTab>('cycle');
  const [codexFocusName, setCodexFocusName] = useState<string | null>(null);
  const [sequencerNames, setSequencerNames] = useState<string[] | undefined>(undefined);
  const [selectedTeamId, setSelectedTeamId] = useState(RESONANCE_TEAMS[0].id);
  const [useAltVariant, setUseAltVariant] = useState(false);
  const [rarityFilter, setRarityFilter] = useState<'ALL' | 'SSR' | 'SR' | 'R'>('ALL');
  const [posFilter, setPosFilter] = useState<'ALL' | '前排' | '中排' | '後排'>('ALL');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newRarity, setNewRarity] = useState<'SSR' | 'SR' | 'R'>('SSR');
  const [newPos, setNewPos] = useState<'前排' | '中排' | '後排'>('前排');

  const [cycleInput, setCycleInput] = useState<ResonanceCycleInput>({
    baseUltCooldownSec: 30,
    cdReductionPerCardSec: 6,
    cardsPlayedPer10Sec: 7,
    zeroCostCardsInHandCycle: 7,
    costGeneratedPerCycle: 10,
    costConsumedPerCycle: 11,
    hasStarflowerReduce: true,
  });

  const [dmgInput, setDmgInput] = useState<ResonanceDamageInput>({
    baseAtk: 1450,
    skillMultiplierPct: 32000,
    redCardBonusPct: 100,
    holyCrownStacks: 5,
    scarletMarkBonusPct: 60,
    vulnerabilityPct: 30,
    iceShatterState: 'none',
    ignoreDef: true,
    enemyDefReductionPct: 35,
  });

  const cycleResult = useMemo(() => calculateResonanceCycle(cycleInput), [cycleInput]);
  const dmgResult = useMemo(() => calculateResonanceDamage(dmgInput), [dmgInput]);
  const ownedNames = useMemo(() => new Set(roster.map((c) => c.name)), [roster]);
  const resCustomCount = useMemo(
    () => customCodex.filter((c) => c.gameId === 'resonance').length,
    [customCodex]
  );

  const activeTeam = useMemo(
    () => RESONANCE_TEAMS.find((t) => t.id === selectedTeamId) ?? RESONANCE_TEAMS[0],
    [selectedTeamId]
  );

  const filteredRoster = useMemo(
    () =>
      roster.filter((c) => {
        if (rarityFilter !== 'ALL' && c.rarity !== rarityFilter) return false;
        if (posFilter !== 'ALL' && c.position !== posFilter) return false;
        return true;
      }),
    [roster, rarityFilter, posFilter]
  );

  const openCodexFor = (name: string) => {
    setCodexFocusName(name);
    setTab('codex');
  };

  const sendToSequencer = (names: string[]) => {
    setSequencerNames(names);
    setTab('sequencer');
    onNotify(`已將「${names.join('、')}」送入雷索納斯牌序排軸器！`);
  };

  const handleAddCrew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddCrew({
      name: newName,
      rarity: newRarity,
      position: newPos,
      level: 1,
      resonance: 0,
      awakening: 0,
      teamRole: '新入隊乘員（待編入）',
    });
    setNewName('');
    onNotify(`已新增雷索納斯乘員：${newName}`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="subtabs" role="tablist" aria-label="雷索納斯攻略分頁">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'cycle'}
          className="tab-btn"
          onClick={() => setTab('cycle')}
        >
          <CalculatorIcon size={16} />
          費用循環與圖表
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'codex'}
          className="tab-btn"
          onClick={() => setTab('codex')}
        >
          <BookCodexIcon size={16} />
          全 {RESONANCE_SKILL_CODEX.length + resCustomCount} 名圖鑑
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
          高難演算／PvP邊界
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'roster'}
          className="tab-btn"
          onClick={() => setTab('roster')}
        >
          <UsersRosterIcon size={16} />
          我的乘員庫 ({roster.length})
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
          牌序排軸器
        </button>
      </div>

      {tab === 'codex' && (
        <ResonanceSkillCodexPanel
          key={codexFocusName ?? 'default'}
          initialSelectedName={codexFocusName}
          ownedNames={ownedNames}
          customEntries={customCodex}
          onMarkOwned={(entry) => {
            onAddCrew({
              name: entry.name,
              rarity: entry.rarity,
              position: entry.position,
              level: 1,
              resonance: 0,
              awakening: 0,
              teamRole: entry.tags.slice(0, 3).join('／') || '新入隊乘員',
            });
            onNotify(`恭喜抽到！已將「${entry.name}」加入雷索納斯個人乘員庫`);
          }}
        />
      )}

      {tab === 'cycle' && (
        <>
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">即時卡牌費用循環與隊長技縮冷卻計算器</h2>
                <p className="card-desc">
                  以 SSR「森林之外·小紅帽」5 費 30 秒大招（每出 1 張牌縮短 6 秒）為例，驗證星花《繁星》全牌 -1 費與雙 T0 過牌對牌庫週轉的質變影響。
                </p>
              </div>
              <span className="badge badge-accent">v8 定案｜0 覺醒自洽原則</span>
            </div>

            <div className="grid-4">
              <div className="field">
                <label htmlFor="res-cd">隊長技基礎冷卻（秒）</label>
                <input
                  id="res-cd"
                  className="input mono"
                  type="number"
                  value={cycleInput.baseUltCooldownSec}
                  onChange={(e) =>
                    setCycleInput({ ...cycleInput, baseUltCooldownSec: Number(e.target.value) || 0 })
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="res-red">每出 1 張牌縮短秒數</label>
                <input
                  id="res-red"
                  className="input mono"
                  type="number"
                  value={cycleInput.cdReductionPerCardSec}
                  onChange={(e) =>
                    setCycleInput({
                      ...cycleInput,
                      cdReductionPerCardSec: Number(e.target.value) || 0,
                    })
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="res-rate">每 10 秒出牌張數（手速／過牌）</label>
                <input
                  id="res-rate"
                  className="input mono"
                  type="number"
                  value={cycleInput.cardsPlayedPer10Sec}
                  onChange={(e) =>
                    setCycleInput({
                      ...cycleInput,
                      cardsPlayedPer10Sec: Number(e.target.value) || 1,
                    })
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="res-starflower">星花《繁星》全牌 -1 費</label>
                <select
                  id="res-starflower"
                  className="select"
                  value={cycleInput.hasStarflowerReduce ? 'yes' : 'no'}
                  onChange={(e) =>
                    setCycleInput({ ...cycleInput, hasStarflowerReduce: e.target.value === 'yes' })
                  }
                >
                  <option value="yes">已攜帶星花（T0 唯一首選）</option>
                  <option value="no">未攜帶星花（體驗缺費瓶頸）</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="res-gen">單輪技能直接產費（例：歌唱+7、靜流+2）</label>
                <input
                  id="res-gen"
                  className="input mono"
                  type="number"
                  value={cycleInput.costGeneratedPerCycle}
                  onChange={(e) =>
                    setCycleInput({
                      ...cycleInput,
                      costGeneratedPerCycle: Number(e.target.value) || 0,
                    })
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="res-use">單輪主力耗費（例：大招5+肉斷2+教皇皇帝）</label>
                <input
                  id="res-use"
                  className="input mono"
                  type="number"
                  value={cycleInput.costConsumedPerCycle}
                  onChange={(e) =>
                    setCycleInput({
                      ...cycleInput,
                      costConsumedPerCycle: Number(e.target.value) || 0,
                    })
                  }
                />
              </div>
            </div>

            <div className="grid-3">
              <div className="stat-box">
                <span className="stat-label">實際大招實戰冷卻</span>
                <span className="stat-value mono" style={{ color: 'var(--accent-active)' }}>
                  {cycleResult.effectiveUltCooldownSec} 秒
                </span>
                <span className="stat-sub">
                  純出牌直刷需 {cycleResult.cardsNeededForInstantReset} 張牌歸零冷卻
                </span>
              </div>
              <div className="stat-box">
                <span className="stat-label">單輪淨費用結餘</span>
                <span className="stat-value mono">
                  {cycleResult.netCostPerCycle >= 0 ? `+${cycleResult.netCostPerCycle}` : cycleResult.netCostPerCycle} 費
                </span>
                <span className="stat-sub">已計入《繁星》減費節省量</span>
              </div>
              <div className="stat-box">
                <span className="stat-label">費用循環健康度</span>
                <span className="stat-value" style={{ fontSize: '18px' }}>
                  {cycleResult.costSustainability}
                </span>
                <span className="stat-sub">小紅帽操作底線：波羅不可陣亡</span>
              </div>
            </div>

            <HorizontalBarChart
              title="單輪卡牌費用供需視覺比較"
              subtitle="產費＋減費節省若高於或等於總耗費，即可無斷檔連發隊長技"
              data={[
                {
                  label: '單輪技能直接產費',
                  value: cycleInput.costGeneratedPerCycle,
                  displayValue: `+${cycleInput.costGeneratedPerCycle} 費`,
                  accent: 'ok',
                },
                {
                  label: '星花《繁星》減費節省',
                  value: cycleInput.hasStarflowerReduce ? 3 : 0,
                  displayValue: cycleInput.hasStarflowerReduce ? '+3 費等效' : '0 費（未帶星花）',
                  accent: 'info',
                },
                {
                  label: '單輪主力耗費需求',
                  value: cycleInput.costConsumedPerCycle,
                  displayValue: `-${cycleInput.costConsumedPerCycle} 費`,
                  accent: cycleResult.netCostPerCycle >= 0 ? 'primary' : 'danger',
                },
              ]}
            />
          </section>

          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">技能乘區與異常增傷估算（【赤痕】／【聖冕】／卡塔斯冰系斬裂）</h2>
                <p className="card-desc">紅卡增傷與技能增傷處於卡傷乘區，【赤痕】最終傷害與易傷為獨立乘區；實機核對卡塔斯「斬裂」對凍結／凍傷／冰封／封凍額外物理增傷 50%~100%。</p>
              </div>
            </div>

            <div className="grid-4">
              <div className="field">
                <label htmlFor="res-atk">基礎攻擊面板</label>
                <input
                  id="res-atk"
                  className="input mono"
                  type="number"
                  value={dmgInput.baseAtk}
                  onChange={(e) => setDmgInput({ ...dmgInput, baseAtk: Number(e.target.value) || 0 })}
                />
              </div>
              <div className="field">
                <label htmlFor="res-mult">技能倍率 %（小紅帽 32000／卡塔斯 20000）</label>
                <input
                  id="res-mult"
                  className="input mono"
                  type="number"
                  value={dmgInput.skillMultiplierPct}
                  onChange={(e) =>
                    setDmgInput({ ...dmgInput, skillMultiplierPct: Number(e.target.value) || 0 })
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="res-redbonus">紅卡／技能增傷 %（星花+50、惡果+50）</label>
                <input
                  id="res-redbonus"
                  className="input mono"
                  type="number"
                  value={dmgInput.redCardBonusPct}
                  onChange={(e) =>
                    setDmgInput({ ...dmgInput, redCardBonusPct: Number(e.target.value) || 0 })
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="res-crown">真咲《教皇》【聖冕】層數（0–5）</label>
                <input
                  id="res-crown"
                  className="input mono"
                  type="number"
                  min={0}
                  max={5}
                  value={dmgInput.holyCrownStacks}
                  onChange={(e) =>
                    setDmgInput({ ...dmgInput, holyCrownStacks: Number(e.target.value) || 0 })
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="res-scarlet">【赤痕】最終傷害加成 %</label>
                <input
                  id="res-scarlet"
                  className="input mono"
                  type="number"
                  value={dmgInput.scarletMarkBonusPct}
                  onChange={(e) =>
                    setDmgInput({ ...dmgInput, scarletMarkBonusPct: Number(e.target.value) || 0 })
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="res-vuln">易傷 %（真咲無界之淵每層 15%）</label>
                <input
                  id="res-vuln"
                  className="input mono"
                  type="number"
                  value={dmgInput.vulnerabilityPct}
                  onChange={(e) =>
                    setDmgInput({ ...dmgInput, vulnerabilityPct: Number(e.target.value) || 0 })
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="res-ice">卡塔斯「斬裂」冰系異常（L1 截圖核對）</label>
                <select
                  id="res-ice"
                  className="select"
                  value={dmgInput.iceShatterState}
                  onChange={(e) =>
                    setDmgInput({
                      ...dmgInput,
                      iceShatterState: e.target.value as ResonanceDamageInput['iceShatterState'],
                    })
                  }
                >
                  <option value="none">無冰系異常 (+0%)</option>
                  <option value="凍結">【凍結】額外物傷 +50%</option>
                  <option value="凍傷">【凍傷】額外物傷 +75%</option>
                  <option value="冰封">【冰封】額外物傷 +100%</option>
                  <option value="封凍">【封凍】額外物傷 +100%</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="res-ign">無視防禦（紅之慘劇內建）</label>
                <select
                  id="res-ign"
                  className="select"
                  value={dmgInput.ignoreDef ? 'yes' : 'no'}
                  onChange={(e) =>
                    setDmgInput({ ...dmgInput, ignoreDef: e.target.value === 'yes' })
                  }
                >
                  <option value="yes">無視防禦（暗傷直穿）</option>
                  <option value="no">計入敵方防禦減免</option>
                </select>
              </div>
            </div>

            <div className="grid-3">
              <div className="stat-box">
                <span className="stat-label">綜合乘區倍率</span>
                <span className="stat-value mono">{dmgResult.totalMultiplier}×</span>
              </div>
              <div className="stat-box">
                <span className="stat-label">估算單發技能總傷</span>
                <span className="stat-value mono" style={{ color: 'var(--accent-active)' }}>
                  {dmgResult.estimatedSkillDamage.toLocaleString()}
                </span>
              </div>
              <div className="stat-box">
                <span className="stat-label">斬裂附加物理增傷</span>
                <span className="stat-value mono">+{dmgResult.iceShatterBonusPct}%</span>
                <span className="stat-sub">註：不建議為此放棄星花硬塞苔妮</span>
              </div>
            </div>
          </section>

          <section className="card">
            <h2 className="card-title">安提基特拉協議 S1 實機 12 人自選決策邏輯鏈</h2>
            <div className="grid-3">
              {RESONANCE_S1_TREE.map((node) => (
                <div key={node.step} className="stat-box" style={{ gap: '8px' }}>
                  <span className="badge badge-accent">{node.step}</span>
                  <strong>{node.target}</strong>
                  <span className="badge badge-ok">{node.verdict}</span>
                  <span className="stat-sub">{node.detail}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {tab === 'pve' && (
        <>
          <DynamicTeamBuilder
            gameId="resonance"
            mode="pve"
            resRoster={roster}
            onOpenCodex={openCodexFor}
            onSendToSequencer={sendToSequencer}
          />
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">台服自動戰鬥「三層架構」實戰配置器（v8 最終定案版）</h2>
                <p className="card-desc">
                  第一層【卡牌設置】全域覆寫 → 第二層【權重排序】七層泛用公式（0 費回費置於 3 費《夥伴》之前）→ 第三層【選擇操作】單卡目標鎖定。
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {RESONANCE_TEAMS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`btn btn-sm ${activeTeam.id === t.id ? 'btn-primary' : ''}`}
                    onClick={() => {
                      setSelectedTeamId(t.id);
                      setUseAltVariant(false);
                    }}
                  >
                    {t.name.split('｜')[0]}
                  </button>
                ))}
              </div>
            </div>

            <div className="callout">
              <strong>{activeTeam.name}</strong>
              <span>{activeTeam.roleSummary}</span>
            </div>

            <div className="grid-3">
              {activeTeam.lineup.map((row) => (
                <div key={row.pos} className="stat-box">
                  <span className="stat-label">{row.pos}站位</span>
                  <strong style={{ fontSize: '14px' }}>{row.members.join(' ＋ ')}</strong>
                </div>
              ))}
            </div>

            <div>
              <h3 style={{ margin: '0 0 10px', fontSize: '15px' }}>第一層：右頁【卡牌設置】五大全域參數</h3>
              <div className="grid-3">
                <div className="stat-box">
                  <span className="stat-label">多設備同步</span>
                  <strong>{activeTeam.layer1Settings.multiSync}</strong>
                </div>
                <div className="stat-box">
                  <span className="stat-label">隊長技（無視權重立即施放）</span>
                  <strong>{activeTeam.layer1Settings.captainSkill}</strong>
                </div>
                <div className="stat-box">
                  <span className="stat-label">得意技能（無視權重優先）</span>
                  <strong>{activeTeam.layer1Settings.ultimateSkill}</strong>
                </div>
                <div className="stat-box">
                  <span className="stat-label">保留手牌數</span>
                  <strong>{activeTeam.layer1Settings.holdCards}</strong>
                </div>
                <div className="stat-box">
                  <span className="stat-label">敵對／其他卡牌</span>
                  <strong>{activeTeam.layer1Settings.enemyCards}</strong>
                </div>
                <div className="stat-box">
                  <span className="stat-label">全域棄牌控制</span>
                  <strong>{activeTeam.layer1Settings.discardPolicy}</strong>
                </div>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                <h3 style={{ margin: 0, fontSize: '15px' }}>第二層：左頁【權重排序】（由左上至右下出牌順序）</h3>
                {activeTeam.altVariant && (
                  <button
                    type="button"
                    className={`btn btn-sm ${useAltVariant ? 'btn-primary' : ''}`}
                    onClick={() => setUseAltVariant((v) => !v)}
                  >
                    {useAltVariant ? '切回常規高輸出牌序' : activeTeam.altVariant.toggleLabel}
                  </button>
                )}
              </div>

              {useAltVariant && activeTeam.altVariant && (
                <div className="callout callout-warn" style={{ marginBottom: '12px' }}>
                  <strong>已切換高壓備案：</strong> {activeTeam.altVariant.description}
                </div>
              )}

              <div className="sequence-flow">
                {(useAltVariant && activeTeam.altVariant
                  ? activeTeam.altVariant.altSequence
                  : activeTeam.layer2Sequence
                ).map((card, i) => (
                  <span key={`${card}-${i}`} className="seq-chip">
                    <span className="seq-index">{i + 1}</span>
                    {card}
                  </span>
                ))}
              </div>
              <p style={{ margin: '10px 0 0', fontSize: '13px', color: 'var(--text-secondary)' }}>
                {activeTeam.layer2HighPressureNote}
              </p>
            </div>

            <div className="grid-2">
              <div>
                <h3 style={{ margin: '0 0 8px', fontSize: '15px' }}>第三層：單卡【選擇操作】目標鎖定</h3>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>卡牌</th>
                        <th>實機設定</th>
                        <th>原因</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeTeam.layer3Targets.map((item) => (
                        <tr key={item.card}>
                          <td><strong>{item.card}</strong></td>
                          <td><span className="badge badge-ok">{item.setting}</span></td>
                          <td style={{ fontSize: '13px' }}>{item.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h3 style={{ margin: '0 0 8px', fontSize: '15px' }}>第 7 層：必禁卡牌區（防卡費與黑卡汙染）</h3>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>禁用卡牌</th>
                        <th>禁用邏輯</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeTeam.disabledCards.map((d) => (
                        <tr key={d.card}>
                          <td><span className="badge badge-danger">{d.card}</span></td>
                          <td style={{ fontSize: '13px' }}>{d.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </section>

          <section className="card">
            <h2 className="card-title">11 名主力乘員衍生牌全量清查表＆尚待確認項目（透明隔離）</h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>乘員</th>
                    <th>獨立顯示衍生牌清單</th>
                    <th>核對狀態</th>
                  </tr>
                </thead>
                <tbody>
                  {RESONANCE_DERIVATIVE_AUDIT.map((row) => (
                    <tr key={row.crew}>
                      <td><strong>{row.crew}</strong></td>
                      <td>{row.cards}</td>
                      <td><span className="badge badge-ok">{row.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="callout callout-warn">
              <strong>尚未實機核對之透明保留清單（絕不以猜測填補）：</strong>
              <ul style={{ margin: '4px 0 0', paddingLeft: '18px' }}>
                {RESONANCE_UNVERIFIED_ITEMS.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </section>
        </>
      )}

      {tab === 'pvp' && (
        <>
          <DynamicTeamBuilder
            gameId="resonance"
            mode="pvp"
            resRoster={roster}
            onOpenCodex={openCodexFor}
            onSendToSequencer={sendToSequencer}
          />
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">PvP 邊界說明與高難競速（深度演算／長期抽卡規劃）</h2>
                <p className="card-desc">不強行套用其他遊戲的競技場模板：台服《雷索納斯》核心為即時卡牌 PvE、商路經營與高難關卡。</p>
              </div>
              <span className="badge badge-info">無傳統即時 PvP 競技場</span>
            </div>

            <div className="callout">
              <strong>為何本遊戲不設 PvP 強度榜？</strong>
              《雷索納斯》台服無傳統玩家即時對戰競技場，遊戲資源與強度檢定完全集中於「高難首領週轉」、「深度演算高免傷機制對策」與「跑商疲勞效率」。因此將常規三隊 PvE 與特殊高難對策／長期抽卡分開呈現。
            </div>

            <div className="grid-3">
              <div className="stat-box">
                <span className="badge badge-accent">深度演算高免傷對策</span>
                <strong style={{ marginTop: '6px' }}>SR 塞西爾（精神傷害）</strong>
                <span className="stat-sub">面對物理／常規屬性高額免傷之深度演算關卡，直接啟用倉庫內的塞西爾破防壁。</span>
              </div>
              <div className="stat-box">
                <span className="badge badge-accent">高頻斬裂破盾備援</span>
                <strong style={{ marginTop: '6px' }}>2 覺醒 SR 奈彌</strong>
                <span className="stat-sub">針對需要高頻【斬裂】段數擊破護盾的特殊機制首領上陣替補。</span>
              </div>
              <div className="stat-box">
                <span className="badge badge-ok">長期抽卡鎖定目標</span>
                <strong style={{ marginTop: '6px' }}>奧莉薇恩（女僕）＞ 伊卡菈 ／ 朵拉彌絲</strong>
                <span className="stat-sub">奧莉薇恩同時為小紅帽頂配「蕾克低標隊」與真咲體系的關鍵產費核心。</span>
              </div>
            </div>
          </section>
        </>
      )}

      {tab === 'roster' && (
        <>
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">我的乘員庫管理（共 {roster.length} 名｜與裝備配裝分頁獨立）</h2>
                <p className="card-desc">
                  管理等級、共振（0–5）與覺醒（0–5）；裝備配裝器與 JSON 批次匯入已分離至專屬【裝備與配裝器】分頁。
                </p>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => setTab('gear')}
              >
                前往獨立裝備與配裝器 →
              </button>
            </div>

            <div className="codex-filter-bar">
              <div className="codex-filter-group">
                <span className="codex-filter-label">稀有度／位</span>
                {(['ALL', 'SSR', 'SR', 'R'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={`chip ${rarityFilter === r ? 'active' : ''}`}
                    onClick={() => setRarityFilter(r)}
                  >
                    {r === 'ALL' ? `全部 (${roster.length})` : r}
                  </button>
                ))}
                {(['ALL', '前排', '中排', '後排'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`chip ${posFilter === p ? 'active' : ''}`}
                    onClick={() => setPosFilter(p)}
                  >
                    {p === 'ALL' ? '全站位' : p}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={handleAddCrew}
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
                <label htmlFor="res-new-name">新增抽到的乘員（例：星花）</label>
                <input
                  id="res-new-name"
                  className="input"
                  placeholder="輸入乘員名稱"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="res-new-rar">稀有度</label>
                <select
                  id="res-new-rar"
                  className="select"
                  value={newRarity}
                  onChange={(e) => setNewRarity(e.target.value as 'SSR' | 'SR' | 'R')}
                >
                  <option value="SSR">SSR</option>
                  <option value="SR">SR</option>
                  <option value="R">R</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="res-new-pos">站位</label>
                <select
                  id="res-new-pos"
                  className="select"
                  value={newPos}
                  onChange={(e) => setNewPos(e.target.value as '前排' | '中排' | '後排')}
                >
                  <option value="前排">前排</option>
                  <option value="中排">中排</option>
                  <option value="後排">後排</option>
                </select>
              </div>
              <div className="field" style={{ justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary">
                  新增至乘員庫
                </button>
              </div>
            </form>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>乘員／站位</th>
                    <th>等級／共振／覺醒</th>
                    <th>武器／防具／裝飾與詞條備註</th>
                    <th>隊伍定位</th>
                    <th>編輯</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRoster.map((c) => {
                    const isEditing = editingId === c.id;
                    return (
                      <tr key={c.id}>
                        <td>
                          <strong>{c.name}</strong>
                          <div style={{ display: 'flex', gap: '4px', marginTop: '4px' }}>
                            <span className={`badge ${c.rarity === 'SSR' ? 'badge-accent' : ''}`}>
                              {c.rarity}
                            </span>
                            <span className="badge">{c.position}</span>
                          </div>
                        </td>
                        <td className="mono">
                          {isEditing ? (
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <input
                                aria-label={`${c.name} 等級`}
                                className="input mono"
                                style={{ width: '64px' }}
                                type="number"
                                min={1}
                                max={100}
                                value={c.level}
                                onChange={(e) =>
                                  onUpdateCrew(c.id, { level: Number(e.target.value) || 1 })
                                }
                              />
                              <input
                                aria-label={`${c.name} 共振`}
                                className="input mono"
                                style={{ width: '58px' }}
                                type="number"
                                min={0}
                                max={5}
                                value={c.resonance}
                                onChange={(e) =>
                                  onUpdateCrew(c.id, { resonance: Number(e.target.value) || 0 })
                                }
                              />
                              <input
                                aria-label={`${c.name} 覺醒`}
                                className="input mono"
                                style={{ width: '58px' }}
                                type="number"
                                min={0}
                                max={5}
                                value={c.awakening}
                                onChange={(e) =>
                                  onUpdateCrew(c.id, { awakening: Number(e.target.value) || 0 })
                                }
                              />
                            </div>
                          ) : (
                            `Lv.${c.level} · 共${c.resonance} · ${c.awakening}覺`
                          )}
                        </td>
                        <td>
                          {isEditing ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                              <input
                                aria-label={`${c.name} 武器`}
                                className="input"
                                placeholder="武器名稱"
                                value={c.weapon}
                                onChange={(e) => onUpdateCrew(c.id, { weapon: e.target.value })}
                              />
                              <input
                                aria-label={`${c.name} 詞條備註`}
                                className="input"
                                placeholder="裝備詞條備註"
                                value={c.affixNote}
                                onChange={(e) => onUpdateCrew(c.id, { affixNote: e.target.value })}
                              />
                            </div>
                          ) : (
                            <>
                              <div style={{ fontSize: '13px' }}>
                                武：{c.weapon} ｜ 防：{c.armor} ｜ 飾：{c.accessory}
                              </div>
                              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                                {c.affixNote}
                              </div>
                            </>
                          )}
                        </td>
                        <td style={{ fontSize: '13px' }}>{c.teamRole}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() => {
                                setCodexFocusName(c.name);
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
                                  onNotify(`已儲存乘員「${c.name}」資料`);
                                } else {
                                  setEditingId(c.id);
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
            <h2 className="card-title">L1–L4 證據權威分級金字塔（衝突仲裁順序）</h2>
            <div className="grid-2">
              {RESONANCE_EVIDENCE_PYRAMID.map((e) => (
                <div key={e.level} className="stat-box">
                  <span className="badge badge-accent">{e.level}</span>
                  <strong style={{ marginTop: '6px' }}>{e.type}</strong>
                  <span className="stat-sub">實例：{e.example}</span>
                  <span className="stat-sub">規則：{e.rule}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {tab === 'gear' && (
        <>
          <GearBuilderPanel
            gameId="resonance"
            resRoster={roster}
            onUpdateResonance={onUpdateCrew}
            onNotify={onNotify}
          />
          <FribbelsImportPanel
            fixedGameId="resonance"
            onApplyImport={onApplyFribbelsImport}
            onExportGameJson={onExportSingleGameJson}
            onNotify={onNotify}
          />
        </>
      )}

      {tab === 'sequencer' && (
        <TimelineSequencer
          key={(sequencerNames ?? []).join('|') || 'default'}
          gameId="resonance"
          initialNames={sequencerNames}
          resRoster={roster}
        />
      )}
    </div>
  );
}

