import { useMemo, useState } from 'react';
import { E7_PVE_MODULES, E7_PVP_ARCHETYPES, E7_SKILL_PRESETS } from '../data/epicSevenData';
import {
  computeImprintDelta,
  IMPRINT_GRADES,
  type ImprintGrade,
} from '../data/epicSevenImprints';
import { EPIC_SEVEN_SKILL_CODEX } from '../data/epicSevenSkills';
import type { FribbelsImportPreview, ImportMergeMode } from '../engines/fribbelsImporter';
import {
  calculateE7Damage,
  calculateE7EffEr,
  calculateE7GearScore,
  calculateE7SpeedRng,
  type E7DamageInput,
} from '../engines/epicSevenMath';
import type {
  CustomCodexCharacter,
  EpicSevenGearPiece,
  EpicSevenHero,
  GameId,
} from '../security/schema';
import { SpeedRngRangeChart } from './DataCharts';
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
import { EpicSevenSkillCodexPanel } from './SkillCodexPanel';
import { TimelineSequencer } from './TimelineSequencer';

type E7Tab = 'mechanics' | 'codex' | 'pve' | 'pvp' | 'roster' | 'gear' | 'sequencer';

interface Props {
  heroes: EpicSevenHero[];
  gear: EpicSevenGearPiece[];
  customCodex: CustomCodexCharacter[];
  onAddHero: (draft: Partial<EpicSevenHero>) => void;
  onUpdateHero: (id: string, patch: Partial<EpicSevenHero>) => void;
  onRemoveHero: (id: string) => void;
  onAddGear: (draft: Partial<EpicSevenGearPiece>) => void;
  onRemoveGear: (id: string) => void;
  onApplyFribbelsImport: (
    preview: FribbelsImportPreview,
    mode: ImportMergeMode
  ) => { updated: number; added: number; gearImported: number };
  onExportSingleGameJson: (gameId: GameId) => string;
  onNotify: (msg: string) => void;
}

function resolveHeroEnName(heroName: string): string {
  const clean = heroName.replace('（範本）', '').trim();
  const hit = EPIC_SEVEN_SKILL_CODEX.find(
    (h) => h.name === clean || h.enName.toLowerCase() === clean.toLowerCase()
  );
  return hit?.enName ?? '';
}

export function EpicSevenView({
  heroes,
  gear,
  customCodex,
  onAddHero,
  onUpdateHero,
  onRemoveHero,
  onAddGear,
  onRemoveGear,
  onApplyFribbelsImport,
  onExportSingleGameJson,
  onNotify,
}: Props) {
  const [tab, setTab] = useState<E7Tab>('mechanics');
  const [codexFocusName, setCodexFocusName] = useState<string | null>(null);
  const [sequencerNames, setSequencerNames] = useState<string[] | undefined>(undefined);

  // Roster filters
  const [rosterElemFilter, setRosterElemFilter] = useState<string>('ALL');
  const [rosterFocusFilter, setRosterFocusFilter] = useState<string>('ALL');
  const [rosterClassFilter, setRosterClassFilter] = useState<string>('ALL');

  // Damage Calculator state
  const [dmgInput, setDmgInput] = useState<E7DamageInput>({
    atk: 4200,
    atkBuff: 'atk_up',
    attRate: 1.7,
    pow: 0.8,
    flatStatValue: 0,
    flatStatRate: 0,
    skillEnhancePct: 30,
    dmgModPct: 15,
    critDmgPct: 310,
    hitType: 'crit',
    elemAdvantage: true,
    targetDef: 1950,
    defBuff: 'def_break',
    penetrationPct: 50,
    penSetActive: false,
    damageReductionPct: 0,
    damageSharePct: 0,
    ddjTargetHp: 233578,
    ddjPct: 3,
  });

  // Speed RNG state
  const [fastSpd, setFastSpd] = useState(306);
  const [slowSpd, setSlowSpd] = useState(290);

  // EFF vs ER state
  const [effStat, setEffStat] = useState(65);
  const [erStat, setErStat] = useState(80);

  // Gear Score Quick Evaluator state
  const [gsDraft, setGsDraft] = useState<Omit<EpicSevenGearPiece, 'id'>>({
    slot: '武器',
    setName: '破滅套',
    level: 85,
    enhance: 15,
    mainStat: '攻擊力',
    atkPct: 20,
    hpPct: 10,
    defPct: 0,
    spd: 12,
    critRate: 12,
    critDmg: 14,
    eff: 0,
    er: 0,
    equippedBy: '倉庫',
  });

  // Quick Add Hero state
  const [heroName, setHeroName] = useState('');
  const [heroElem, setHeroElem] = useState<EpicSevenHero['element']>('黑暗');
  const [heroFocus, setHeroFocus] = useState<EpicSevenHero['focus']>('PvP');
  const [heroImprint, setHeroImprint] = useState<ImprintGrade>('B');
  const [heroSets, setHeroSets] = useState('破滅 + 免疫');
  const [heroSpd, setHeroSpd] = useState(215);
  const [editingHeroId, setEditingHeroId] = useState<string | null>(null);

  const dmgOut = useMemo(() => calculateE7Damage(dmgInput), [dmgInput]);
  const speedOut = useMemo(() => calculateE7SpeedRng(fastSpd, slowSpd), [fastSpd, slowSpd]);
  const effOut = useMemo(() => calculateE7EffEr(effStat, erStat, 100), [effStat, erStat]);
  const gsOut = useMemo(() => calculateE7GearScore(gsDraft), [gsDraft]);
  const ownedNames = useMemo(() => new Set(heroes.map((h) => h.name)), [heroes]);
  const ownedImprints = useMemo(() => {
    const map: Record<string, string> = {};
    for (const h of heroes) {
      map[h.name] = h.imprint;
      map[h.name.replace('（範本）', '').trim()] = h.imprint;
    }
    return map;
  }, [heroes]);

  const filteredHeroes = useMemo(
    () =>
      heroes.filter((h) => {
        if (rosterElemFilter !== 'ALL' && h.element !== rosterElemFilter) return false;
        if (rosterFocusFilter !== 'ALL' && h.focus !== rosterFocusFilter) return false;
        if (rosterClassFilter !== 'ALL' && !h.className.startsWith(rosterClassFilter)) return false;
        return true;
      }),
    [heroes, rosterElemFilter, rosterFocusFilter, rosterClassFilter]
  );

  const e7CustomCount = useMemo(
    () => customCodex.filter((c) => c.gameId === 'epic-seven').length,
    [customCodex]
  );

  const openCodexFor = (name: string) => {
    setCodexFocusName(name);
    setTab('codex');
  };

  const sendToSequencer = (names: string[]) => {
    setSequencerNames(names);
    setTab('sequencer');
    onNotify(`已將「${names.join('、')}」送入第七史詩速度排軸器！`);
  };

  const applyPreset = (presetId: string) => {
    const p = E7_SKILL_PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    setDmgInput((prev) => ({
      ...prev,
      atk: p.atk,
      attRate: p.attRate,
      pow: p.pow,
      flatStatValue: p.flatStatValue,
      flatStatRate: p.flatStatRate,
      skillEnhancePct: p.skillEnhancePct,
      penetrationPct: p.penetrationPct,
      critDmgPct: p.critDmgPct,
      ddjPct: presetId === 'sigret-s3' ? 3 : 0,
    }));
  };

  const handleCreateHero = (e: React.FormEvent) => {
    e.preventDefault();
    if (!heroName.trim()) return;
    onAddHero({
      name: heroName,
      element: heroElem,
      focus: heroFocus,
      imprint: heroImprint,
      sets: heroSets,
      spd: heroSpd,
      note: '手動登錄英雄',
    });
    setHeroName('');
    onNotify(`已新增第七史詩英雄：${heroName}（刻印 ${heroImprint}）`);
  };

  const handleSaveGearFromCalc = () => {
    onAddGear(gsDraft);
    onNotify(`已將「${gsDraft.setName} · ${gsDraft.slot} (ES ${gsOut.equipmentScoreEst})」存入裝備庫`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="subtabs" role="tablist" aria-label="第七史詩攻略分頁">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'mechanics'}
          className="tab-btn"
          onClick={() => setTab('mechanics')}
        >
          <CalculatorIcon size={16} />
          傷害與亂速圖表
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'codex'}
          className="tab-btn"
          onClick={() => setTab('codex')}
        >
          <BookCodexIcon size={16} />
          全 {EPIC_SEVEN_SKILL_CODEX.length + e7CustomCount} 位圖鑑＆E~SSS刻印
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
          PvP RTA／團戰配隊
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'roster'}
          className="tab-btn"
          onClick={() => setTab('roster')}
        >
          <UsersRosterIcon size={16} />
          我的英雄池 ({heroes.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'gear'}
          className="tab-btn"
          onClick={() => setTab('gear')}
        >
          <WrenchGearIcon size={16} />
          裝備庫 ({gear.length}) 與配裝器
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'sequencer'}
          className="tab-btn"
          onClick={() => setTab('sequencer')}
        >
          <TimelineClockIcon size={16} />
          速度排軸器
        </button>
      </div>

      {tab === 'codex' && (
        <EpicSevenSkillCodexPanel
          key={codexFocusName ?? 'default'}
          initialSelectedName={codexFocusName}
          ownedNames={ownedNames}
          ownedImprints={ownedImprints}
          customEntries={customCodex}
          onMarkOwned={(entry) => {
            const focus: EpicSevenHero['focus'] =
              entry.pveTier === 'SS' && entry.pvpTier !== 'SS'
                ? 'PvE'
                : entry.pvpTier === 'SS' && entry.pveTier !== 'SS'
                  ? 'PvP'
                  : '雙棲';
            onAddHero({
              name: entry.name,
              element: entry.element,
              className: entry.heroClass,
              focus,
              imprint: 'B',
              artifact: entry.eeOrArtifact.slice(0, 44),
              sets: entry.fribbels2026Build.slice(0, 44),
              note: `自圖鑑一鍵納編（${entry.enName}）`,
            });
            onNotify(`恭喜抽到！已將「${entry.name}」加入第七史詩英雄池`);
          }}
        />
      )}

      {tab === 'mechanics' && (
        <>
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">第七史詩官方拆包傷害公式（1.871 常數與防禦曲線）</h2>
                <p className="card-desc">
                  支援攻擊／生命雙倍率、技能貫穿與貫穿套乘算疊加、騎士分傷減免，以及 PvE 白日夢小丑（不乘 1.871 但吃 pow 與暴傷）。
                </p>
              </div>
              <span className="badge badge-accent">T1 拆包公式基準</span>
            </div>

            <div className="formula-box">
              <div>DMG = ((ATK × att_rate + FlatStat × rate) × 1.871 × pow × (1 + SkillUp) × (1 + DmgMod) × Elem × Crit) / ((DEF_eff / 300) + 1) × Mitigation</div>
              <div>總貫穿率 = 1 - (1 - 技能貫穿) × (1 - 貫穿套 15%) ｜ 防禦破甲 = -70% DEF ｜ 防禦強化 = +60% DEF</div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {E7_SKILL_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="btn btn-sm"
                  onClick={() => applyPreset(p.id)}
                >
                  套用：{p.label}
                </button>
              ))}
            </div>

            <div className="grid-4">
              <div className="field">
                <label htmlFor="e7-atk">面板攻擊力</label>
                <input
                  id="e7-atk"
                  className="input mono"
                  type="number"
                  value={dmgInput.atk}
                  onChange={(e) => setDmgInput({ ...dmgInput, atk: Number(e.target.value) || 0 })}
                />
              </div>
              <div className="field">
                <label htmlFor="e7-atkbuff">攻擊狀態</label>
                <select
                  id="e7-atkbuff"
                  className="select"
                  value={dmgInput.atkBuff}
                  onChange={(e) =>
                    setDmgInput({ ...dmgInput, atkBuff: e.target.value as E7DamageInput['atkBuff'] })
                  }
                >
                  <option value="none">無 Buff (1.0×)</option>
                  <option value="atk_up">攻擊力增加 (+50%)</option>
                  <option value="greater_atk_up">攻擊力大幅增加 (+75%)</option>
                  <option value="atk_down">攻擊力減少 (-50%)</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="e7-attrate">技能倍率 att_rate / pow</label>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <input
                    id="e7-attrate"
                    aria-label="att_rate"
                    className="input mono"
                    type="number"
                    step="0.05"
                    value={dmgInput.attRate}
                    onChange={(e) =>
                      setDmgInput({ ...dmgInput, attRate: Number(e.target.value) || 0 })
                    }
                  />
                  <input
                    aria-label="pow"
                    className="input mono"
                    type="number"
                    step="0.05"
                    value={dmgInput.pow}
                    onChange={(e) => setDmgInput({ ...dmgInput, pow: Number(e.target.value) || 0 })}
                  />
                </div>
              </div>
              <div className="field">
                <label htmlFor="e7-cdmg">暴擊傷害 % (150–350)</label>
                <input
                  id="e7-cdmg"
                  className="input mono"
                  type="number"
                  value={dmgInput.critDmgPct}
                  onChange={(e) =>
                    setDmgInput({ ...dmgInput, critDmgPct: Number(e.target.value) || 150 })
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="e7-tdef">目標防禦力（飛龍 1950／PvP坦 1600）</label>
                <input
                  id="e7-tdef"
                  className="input mono"
                  type="number"
                  value={dmgInput.targetDef}
                  onChange={(e) =>
                    setDmgInput({ ...dmgInput, targetDef: Number(e.target.value) || 0 })
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="e7-defbuff">目標防禦狀態</label>
                <select
                  id="e7-defbuff"
                  className="select"
                  value={dmgInput.defBuff}
                  onChange={(e) =>
                    setDmgInput({ ...dmgInput, defBuff: e.target.value as E7DamageInput['defBuff'] })
                  }
                >
                  <option value="none">無狀態</option>
                  <option value="def_break">破防 (-70% DEF)</option>
                  <option value="def_up">防禦強化 (+60% DEF)</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="e7-pen">技能貫穿 % / 貫穿套</label>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <input
                    id="e7-pen"
                    aria-label="技能貫穿百分比"
                    className="input mono"
                    type="number"
                    value={dmgInput.penetrationPct}
                    onChange={(e) =>
                      setDmgInput({ ...dmgInput, penetrationPct: Number(e.target.value) || 0 })
                    }
                  />
                  <select
                    aria-label="是否啟用貫穿套"
                    className="select"
                    value={dmgInput.penSetActive ? 'yes' : 'no'}
                    onChange={(e) =>
                      setDmgInput({ ...dmgInput, penSetActive: e.target.value === 'yes' })
                    }
                  >
                    <option value="no">無貫穿套</option>
                    <option value="yes">+貫穿套</option>
                  </select>
                </div>
              </div>
              <div className="field">
                <label htmlFor="e7-mit">減傷%（金剛石）／分傷%（亞烏利斯20）</label>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <input
                    id="e7-mit"
                    aria-label="傷害減少百分比"
                    className="input mono"
                    type="number"
                    value={dmgInput.damageReductionPct}
                    onChange={(e) =>
                      setDmgInput({ ...dmgInput, damageReductionPct: Number(e.target.value) || 0 })
                    }
                  />
                  <input
                    aria-label="傷害分攤百分比"
                    className="input mono"
                    type="number"
                    value={dmgInput.damageSharePct}
                    onChange={(e) =>
                      setDmgInput({ ...dmgInput, damageSharePct: Number(e.target.value) || 0 })
                    }
                  />
                </div>
              </div>
            </div>

            <div className="grid-4">
              <div className="stat-box">
                <span className="stat-label">有效攻擊 / 有效防禦</span>
                <span className="stat-value mono">
                  {dmgOut.effectiveAtk.toLocaleString()} / {dmgOut.effectiveDef.toLocaleString()}
                </span>
                <span className="stat-sub">總防禦貫穿：{dmgOut.totalPenPct}%</span>
              </div>
              <div className="stat-box">
                <span className="stat-label">技能本體暴擊傷害</span>
                <span className="stat-value mono">{dmgOut.skillDamage.toLocaleString()}</span>
                <span className="stat-sub">防禦穿透係數：{dmgOut.defMitigationRatio}×</span>
              </div>
              <div className="stat-box">
                <span className="stat-label">白日夢小丑附加傷（PvE）</span>
                <span className="stat-value mono">{dmgOut.ddjExtraDamage.toLocaleString()}</span>
                <span className="stat-sub">套用目標血量 {dmgInput.ddjTargetHp.toLocaleString()}</span>
              </div>
              <div className="stat-box">
                <span className="stat-label">最終結算總傷害</span>
                <span className="stat-value mono" style={{ color: 'var(--accent-active)' }}>
                  {dmgOut.totalDamage.toLocaleString()}
                </span>
                <span className="stat-sub">已含屬性克制與減傷分攤</span>
              </div>
            </div>
          </section>

          <div className="grid-2">
            <section className="card">
              <h2 className="card-title">速攻值（CR）與 ±5% 開場亂速檢定器</h2>
              <p className="card-desc">
                開局所有英雄會隨機獲得 0%～5% 起始速攻值；唯有「先手速 &gt;= 對手速 / 0.95」才 100% 不會被亂速超車。
              </p>
              <div className="grid-2">
                <div className="field">
                  <label htmlFor="e7-spd-fast">我方先手速度</label>
                  <input
                    id="e7-spd-fast"
                    className="input mono"
                    type="number"
                    value={fastSpd}
                    onChange={(e) => setFastSpd(Number(e.target.value) || 1)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="e7-spd-slow">對手或我方二速</label>
                  <input
                    id="e7-spd-slow"
                    className="input mono"
                    type="number"
                    value={slowSpd}
                    onChange={(e) => setSlowSpd(Number(e.target.value) || 1)}
                  />
                </div>
              </div>
              <div className={`callout ${speedOut.guaranteedOutspeed ? 'callout-ok' : 'callout-danger'}`}>
                <strong>{speedOut.guaranteedOutspeed ? '安全防亂速通過' : '亂速警告'}</strong>
                <span>{speedOut.verdict}</span>
                <span className="mono" style={{ fontSize: '12px' }}>
                  目前速差：{speedOut.speedGap} ｜ 絕對安全門檻：{speedOut.safeMinFastSpeed} 速
                </span>
              </div>

              <SpeedRngRangeChart
                title="±5% 開場亂速重疊區間圖"
                units={[
                  { name: '我方先手', speed: fastSpd, isEnemy: false },
                  { name: '對手／二速', speed: slowSpd, isEnemy: true },
                ]}
              />
            </section>

            <section className="card">
              <h2 className="card-title">效果命中 vs 效果抗性（15% 絕對抵抗底線）</h2>
              <p className="card-desc">
                抵抗率 = max(15%, 目標抗性 - 攻擊方命中)。PvE 飛龍 80 抗只需 65 命中；高難常規 PvE 130 命中封頂。
              </p>
              <div className="grid-2">
                <div className="field">
                  <label htmlFor="e7-eff">我方效果命中 %</label>
                  <input
                    id="e7-eff"
                    className="input mono"
                    type="number"
                    value={effStat}
                    onChange={(e) => setEffStat(Number(e.target.value) || 0)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="e7-er">目標效果抗性 %</label>
                  <input
                    id="e7-er"
                    className="input mono"
                    type="number"
                    value={erStat}
                    onChange={(e) => setErStat(Number(e.target.value) || 0)}
                  />
                </div>
              </div>
              <div className="grid-2">
                <div className="stat-box">
                  <span className="stat-label">實際抵抗機率</span>
                  <span className="stat-value mono">{effOut.resistChancePct}%</span>
                  <span className="stat-sub">
                    {effOut.hitFloor ? '已觸及 15% 絕對抵抗底線' : '可繼續補命中壓低抵抗'}
                  </span>
                </div>
                <div className="stat-box">
                  <span className="stat-label">100% 技能成功上 Debuff 機率</span>
                  <span className="stat-value mono" style={{ color: 'var(--accent-active)' }}>
                    {effOut.landChancePct}%
                  </span>
                  <span className="stat-sub">僅「無視效果抗性」可突破 85% 上限</span>
                </div>
              </div>
            </section>
          </div>
        </>
      )}

      {tab === 'pve' && (
        <>
          <DynamicTeamBuilder
            gameId="epic-seven"
            mode="pve"
            e7Heroes={heroes}
            onOpenCodex={openCodexFor}
            onSendToSequencer={sendToSequencer}
          />
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">PvE｜2026 裝備產線優先序（異界之隙、討伐地獄、龜裂與星座）</h2>
                <p className="card-desc">
                  已依 2026 版本現況更新，淘汰過時「龍13舊階」用語與舊聖域配置，嚴格與 PvP 裝分流。
                </p>
              </div>
              <span className="badge badge-ok">PvE 專屬｜2026 環境校準</span>
            </div>

            <div className="grid-2">
              {E7_PVE_MODULES.map((mod) => (
                <article key={mod.mode} className="stat-box" style={{ gap: '8px' }}>
                  <strong style={{ fontSize: '15px' }}>{mod.mode}</strong>
                  <span className="badge badge-accent" style={{ whiteSpace: 'normal' }}>
                    門檻：{mod.threshold}
                  </span>
                  <div style={{ fontSize: '13px' }}>
                    <strong>核心編隊：</strong> {mod.coreTeam}
                  </div>
                  <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>
                    {mod.keyNotes}
                  </p>
                </article>
              ))}
            </div>

            <div className="callout">
              <strong>2026 裝備強化與套裝鐵律：</strong>
              210 速以下暴擊輸出角全面優先<strong>破滅套</strong>（收益高於速度套約 0.6 組兩件套）；主產優先序為「速度 → 破滅 → 生命 → 免疫」；防禦力 1,500 為高 CP 起點、2,000~2,100 後轉堆生命；+0 紅裝 27 分起跳、+9 達 55 分續衝。
            </div>
          </section>
        </>
      )}

      {tab === 'pvp' && (
        <>
          <DynamicTeamBuilder
            gameId="epic-seven"
            mode="pvp"
            e7Heroes={heroes}
            onOpenCodex={openCodexFor}
            onSendToSequencer={sendToSequencer}
          />
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">PvP｜RTA 世界競技場、一般競技場與騎士團戰（GVG）</h2>
                <p className="card-desc">
                  與 PvE 嚴格分流：涵蓋赫爾賽蒂（Harsetti）鎖速生態、核爆亂速門檻、標準陣地血防線與每 8 週平衡改動檢核。
                </p>
              </div>
              <span className="badge badge-danger">PvP 獨立體系</span>
            </div>

            <div className="grid-3">
              {E7_PVP_ARCHETYPES.map((arch) => (
                <article key={arch.style} className="stat-box" style={{ gap: '10px' }}>
                  <span className="badge badge-accent">{arch.tag}</span>
                  <strong style={{ fontSize: '15px' }}>{arch.style}</strong>
                  <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>
                    <strong>運作邏輯：</strong> {arch.coreLogic}
                  </p>
                  <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>
                    <strong>反制與 BP 對策：</strong> {arch.counters}
                  </p>
                  <div className="callout" style={{ padding: '8px 10px', fontSize: '12px' }}>
                    <strong>配裝重點：</strong> {arch.gearFocus}
                  </div>
                </article>
              ))}
            </div>
          </section>
        </>
      )}

      {tab === 'roster' && (
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">我的第七史詩英雄池與 E～SSS 記憶刻印管理（與裝備配裝分頁獨立）</h2>
              <p className="card-desc">
                管理持有英雄、用途分流與 E～SSS 記憶刻印集中數值；六件套裝備庫、配裝器與 Fribbels JSON 匯入已分離至【裝備庫與配裝器】分頁。
              </p>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => setTab('gear')}
            >
              前往獨立裝備庫與配裝器 →
            </button>
          </div>

          <div className="codex-filter-bar">
            <div className="codex-filter-group">
              <span className="codex-filter-label">分流／屬性</span>
              {(['ALL', 'PvE', 'PvP', '雙棲'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`chip ${rosterFocusFilter === f ? 'active' : ''}`}
                  onClick={() => setRosterFocusFilter(f)}
                >
                  {f === 'ALL' ? `全部 (${heroes.length})` : f}
                </button>
              ))}
              {(['ALL', '火焰', '寒氣', '自然', '光明', '黑暗'] as const).map((el) => (
                <button
                  key={el}
                  type="button"
                  className={`chip ${rosterElemFilter === el ? 'active' : ''}`}
                  onClick={() => setRosterElemFilter(el)}
                >
                  {el === 'ALL' ? '全屬性' : el}
                </button>
              ))}
            </div>
            <div className="codex-filter-group">
              <span className="codex-filter-label">職業篩選</span>
              {(['ALL', '戰士', '騎士', '射手', '魔導士', '精靈師', '盜賊'] as const).map((cls) => (
                <button
                  key={cls}
                  type="button"
                  className={`chip ${rosterClassFilter === cls ? 'active' : ''}`}
                  onClick={() => setRosterClassFilter(cls)}
                >
                  {cls === 'ALL' ? '全職業' : cls}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleCreateHero}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
              gap: '10px',
              padding: '12px',
              background: 'var(--bg-elevated)',
              borderRadius: '10px',
            }}
          >
            <div className="field">
              <label htmlFor="e7-new-hero">英雄名稱</label>
              <input
                id="e7-new-hero"
                className="input"
                placeholder="例：支配者莉莉亞斯"
                value={heroName}
                onChange={(e) => setHeroName(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="e7-new-elem">屬性</label>
              <select
                id="e7-new-elem"
                className="select"
                value={heroElem}
                onChange={(e) => setHeroElem(e.target.value as EpicSevenHero['element'])}
              >
                <option value="火焰">火焰</option>
                <option value="寒氣">寒氣</option>
                <option value="自然">自然</option>
                <option value="光明">光明</option>
                <option value="黑暗">黑暗</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="e7-new-focus">用途分流</label>
              <select
                id="e7-new-focus"
                className="select"
                value={heroFocus}
                onChange={(e) => setHeroFocus(e.target.value as EpicSevenHero['focus'])}
              >
                <option value="PvE">PvE 專用</option>
                <option value="PvP">PvP 專用</option>
                <option value="雙棲">PvE / PvP 雙棲</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="e7-new-imprint">陣型刻印 (E~SSS)</label>
              <select
                id="e7-new-imprint"
                className="select mono"
                value={heroImprint}
                onChange={(e) => setHeroImprint(e.target.value as ImprintGrade)}
              >
                {IMPRINT_GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="e7-new-sets">套裝組合</label>
              <input
                id="e7-new-sets"
                className="input"
                value={heroSets}
                onChange={(e) => setHeroSets(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="e7-new-spd">面板速度</label>
              <input
                id="e7-new-spd"
                className="input mono"
                type="number"
                value={heroSpd}
                onChange={(e) => setHeroSpd(Number(e.target.value) || 100)}
              />
            </div>
            <div className="field" style={{ justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary">
                新增英雄
              </button>
            </div>
          </form>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>英雄／屬性</th>
                  <th>陣型刻印 (E～SSS)</th>
                  <th>分流</th>
                  <th>神器與套裝</th>
                  <th>關鍵面板（攻／血／速／爆傷／命抗）</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {filteredHeroes.map((h) => {
                  const isEd = editingHeroId === h.id;
                  const enName = resolveHeroEnName(h.name);
                  const impDelta = computeImprintDelta(enName, h.imprint);
                  return (
                    <tr key={h.id}>
                      <td>
                        <strong>{h.name}</strong>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          {h.element} · {h.className}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <select
                            aria-label={`${h.name} 陣型刻印`}
                            className="select mono"
                            style={{ width: '92px', padding: '4px 8px', fontSize: '12px' }}
                            value={IMPRINT_GRADES.includes(h.imprint as ImprintGrade) ? h.imprint : '無'}
                            onChange={(e) => {
                              onUpdateHero(h.id, { imprint: e.target.value });
                              onNotify(`已更新「${h.name}」記憶刻印為 ${e.target.value}`);
                            }}
                          >
                            {IMPRINT_GRADES.map((g) => (
                              <option key={g} value={g}>
                                {g}
                              </option>
                            ))}
                          </select>
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                            {impDelta.summary}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            h.focus === 'PvP'
                              ? 'badge-danger'
                              : h.focus === 'PvE'
                                ? 'badge-ok'
                                : 'badge-info'
                          }`}
                        >
                          {h.focus}
                        </span>
                      </td>
                      <td>
                        {isEd ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            <input
                              aria-label={`${h.name} 神器`}
                              className="input"
                              value={h.artifact}
                              onChange={(e) => onUpdateHero(h.id, { artifact: e.target.value })}
                            />
                            <input
                              aria-label={`${h.name} 套裝`}
                              className="input"
                              value={h.sets}
                              onChange={(e) => onUpdateHero(h.id, { sets: e.target.value })}
                            />
                          </div>
                        ) : (
                          <>
                            <div style={{ fontSize: '13px' }}>{h.artifact}</div>
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                              {h.sets}
                            </div>
                          </>
                        )}
                      </td>
                      <td className="mono" style={{ fontSize: '12px' }}>
                        {isEd ? (
                          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                            <input
                              aria-label={`${h.name} 速度`}
                              className="input mono"
                              style={{ width: '74px' }}
                              type="number"
                              value={h.spd}
                              onChange={(e) =>
                                onUpdateHero(h.id, { spd: Number(e.target.value) || 100 })
                              }
                            />
                            <input
                              aria-label={`${h.name} 暴傷`}
                              className="input mono"
                              style={{ width: '74px' }}
                              type="number"
                              value={h.critDmg}
                              onChange={(e) =>
                                onUpdateHero(h.id, { critDmg: Number(e.target.value) || 150 })
                              }
                            />
                          </div>
                        ) : (
                          <>
                            <div>
                              攻 {h.atk} ｜ 血 {h.hp} ｜ 速 <strong>{h.spd}</strong>
                            </div>
                            <div style={{ color: 'var(--text-muted)' }}>
                              暴 {h.critRate}% / 傷 {h.critDmg}% ｜ 命 {h.eff}% / 抗 {h.er}%
                            </div>
                          </>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => openCodexFor(h.name)}
                          >
                            技能＆刻印
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => {
                              if (isEd) {
                                setEditingHeroId(null);
                                onNotify(`已更新英雄「${h.name}」配置`);
                              } else {
                                setEditingHeroId(h.id);
                              }
                            }}
                          >
                            {isEd ? '完成' : '編輯'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => {
                              onRemoveHero(h.id);
                              onNotify(`已移除英雄「${h.name}」`);
                            }}
                          >
                            刪除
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
      )}

      {tab === 'gear' && (
        <>
          <GearBuilderPanel
            gameId="epic-seven"
            e7Heroes={heroes}
            e7Gear={gear}
            onUpdateEpicSevenHero={onUpdateHero}
            onNotify={onNotify}
          />

          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">六件套裝備庫＆即時裝備評分（GS / ES 篩選器）</h2>
                <p className="card-desc">
                  輸入裝備副屬性立即計算 Gear Score 與預估遊戲內裝備分數（ES），一鍵存入個人裝備庫供上方配裝器取用。
                </p>
              </div>
              <span className="badge badge-accent">
                預估 ES {gsOut.equipmentScoreEst}（GS {gsOut.gearScore}）· {gsOut.grade}
              </span>
            </div>

            <div className="grid-4">
              <div className="field">
                <label htmlFor="e7g-slot">部位</label>
                <select
                  id="e7g-slot"
                  className="select"
                  value={gsDraft.slot}
                  onChange={(e) =>
                    setGsDraft({ ...gsDraft, slot: e.target.value as EpicSevenGearPiece['slot'] })
                  }
                >
                  <option value="武器">武器</option>
                  <option value="頭盔">頭盔</option>
                  <option value="鎧甲">鎧甲</option>
                  <option value="項鍊">項鍊</option>
                  <option value="戒指">戒指</option>
                  <option value="鞋子">鞋子</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="e7g-set">套裝</label>
                <select
                  id="e7g-set"
                  className="select"
                  value={gsDraft.setName}
                  onChange={(e) => setGsDraft({ ...gsDraft, setName: e.target.value })}
                >
                  <option value="速度套">速度套</option>
                  <option value="破滅套">破滅套</option>
                  <option value="反擊套">反擊套</option>
                  <option value="貫穿套">貫穿套</option>
                  <option value="免疫套">免疫套</option>
                  <option value="激流套">激流套</option>
                  <option value="傷口套">傷口套</option>
                  <option value="守護套">守護套</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="e7g-enh">強化等級 (+0 ~ +15)</label>
                <input
                  id="e7g-enh"
                  className="input mono"
                  type="number"
                  min={0}
                  max={15}
                  value={gsDraft.enhance}
                  onChange={(e) => setGsDraft({ ...gsDraft, enhance: Number(e.target.value) || 0 })}
                />
              </div>
              <div className="field">
                <label htmlFor="e7g-owner">裝備於</label>
                <input
                  id="e7g-owner"
                  className="input"
                  value={gsDraft.equippedBy}
                  onChange={(e) => setGsDraft({ ...gsDraft, equippedBy: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="e7g-spd">速度副屬 (×2.0)</label>
                <input
                  id="e7g-spd"
                  className="input mono"
                  type="number"
                  value={gsDraft.spd}
                  onChange={(e) => setGsDraft({ ...gsDraft, spd: Number(e.target.value) || 0 })}
                />
              </div>
              <div className="field">
                <label htmlFor="e7g-cr">暴擊率 % (×1.6)</label>
                <input
                  id="e7g-cr"
                  className="input mono"
                  type="number"
                  value={gsDraft.critRate}
                  onChange={(e) =>
                    setGsDraft({ ...gsDraft, critRate: Number(e.target.value) || 0 })
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="e7g-cd">暴擊傷害 % (×1.14)</label>
                <input
                  id="e7g-cd"
                  className="input mono"
                  type="number"
                  value={gsDraft.critDmg}
                  onChange={(e) => setGsDraft({ ...gsDraft, critDmg: Number(e.target.value) || 0 })}
                />
              </div>
              <div className="field">
                <label htmlFor="e7g-atk">攻% / 血% / 防%</label>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <input
                    id="e7g-atk"
                    aria-label="攻擊百分比"
                    className="input mono"
                    type="number"
                    value={gsDraft.atkPct}
                    onChange={(e) => setGsDraft({ ...gsDraft, atkPct: Number(e.target.value) || 0 })}
                  />
                  <input
                    aria-label="生命百分比"
                    className="input mono"
                    type="number"
                    value={gsDraft.hpPct}
                    onChange={(e) => setGsDraft({ ...gsDraft, hpPct: Number(e.target.value) || 0 })}
                  />
                  <input
                    aria-label="防禦百分比"
                    className="input mono"
                    type="number"
                    value={gsDraft.defPct}
                    onChange={(e) => setGsDraft({ ...gsDraft, defPct: Number(e.target.value) || 0 })}
                  />
                </div>
              </div>
            </div>

            <div className="callout" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <strong>評分診斷：</strong> {gsOut.advice}
              </div>
              <button type="button" className="btn btn-primary" onClick={handleSaveGearFromCalc}>
                存入個人裝備庫
              </button>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>部位／套裝</th>
                    <th>等級強化</th>
                    <th>副屬性明細</th>
                    <th>GS / 預估 ES</th>
                    <th>裝備對象</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {gear.map((item) => {
                    const score = calculateE7GearScore(item);
                    return (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.setName} · {item.slot}</strong>
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                            主屬：{item.mainStat}
                          </div>
                        </td>
                        <td className="mono">Lv.{item.level} +{item.enhance}</td>
                        <td className="mono" style={{ fontSize: '12px' }}>
                          {[
                            item.spd ? `速 ${item.spd}` : '',
                            item.atkPct ? `攻 ${item.atkPct}%` : '',
                            item.hpPct ? `血 ${item.hpPct}%` : '',
                            item.defPct ? `防 ${item.defPct}%` : '',
                            item.critRate ? `暴率 ${item.critRate}%` : '',
                            item.critDmg ? `暴傷 ${item.critDmg}%` : '',
                            item.eff ? `命 ${item.eff}%` : '',
                            item.er ? `抗 ${item.er}%` : '',
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </td>
                        <td className="mono">
                          <strong>ES {score.equipmentScoreEst}</strong>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                            GS {score.gearScore}
                          </div>
                        </td>
                        <td>{item.equippedBy}</td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => {
                              onRemoveGear(item.id);
                              onNotify(`已移除裝備「${item.setName} ${item.slot}」`);
                            }}
                          >
                            移除
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <FribbelsImportPanel
            fixedGameId="epic-seven"
            onApplyImport={onApplyFribbelsImport}
            onExportGameJson={onExportSingleGameJson}
            onNotify={onNotify}
          />
        </>
      )}

      {tab === 'sequencer' && (
        <TimelineSequencer
          key={(sequencerNames ?? []).join('|') || 'default'}
          gameId="epic-seven"
          initialNames={sequencerNames}
          e7Heroes={heroes}
        />
      )}
    </div>
  );
}

