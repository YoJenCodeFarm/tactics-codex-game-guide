import { useMemo, useState } from 'react';
import {
  formatImprintBonus,
  getHeroImprintEntry,
  IMPRINT_GRADES,
  type ImprintGrade,
} from '../data/epicSevenImprints';
import { EPIC_SEVEN_SKILL_CODEX, type EpicSevenSkillEntry } from '../data/epicSevenSkills';
import { RESONANCE_SKILL_CODEX, type ResonanceSkillEntry } from '../data/resonanceSkills';
import { STAR_SAVIOR_SKILL_CODEX, type StarSaviorSkillEntry } from '../data/starSaviorSkills';
import type { CustomCodexCharacter } from '../security/schema';
import { BookCodexIcon, SearchIcon } from './Icons';

type OwnershipFilter = 'ALL' | 'OWNED' | 'UNOWNED';

function normalizeLookupName(name: string): string {
  return name.replace('（範本）', '').replace(/\s*\([A-Za-z0-9\s.'-]+\)\s*$/, '').trim();
}

function isEntryOwned(name: string, ownedNames: Set<string>): boolean {
  if (ownedNames.has(name)) return true;
  const base = normalizeLookupName(name);
  if (base && ownedNames.has(base)) return true;
  for (const owned of ownedNames) {
    if (normalizeLookupName(owned) === base) return true;
  }
  return false;
}

function mapCustomToStarSavior(c: CustomCodexCharacter): StarSaviorSkillEntry {
  const validTier = (val: string): StarSaviorSkillEntry['tierPvE'] =>
    val === 'SSS' || val === 'SS' || val === 'S' || val === 'A' ? val : 'S';
  return {
    id: c.id,
    name: c.name,
    versionTag: `新實裝 · ${c.releasePatch}`,
    element: c.elementOrPos,
    role: c.roleOrClass,
    tierPvE: validTier(c.tierPvE),
    tierPvP: validTier(c.tierPvP),
    verificationTier: 'T1+T2 機制核對',
    lv200Stats: `收錄日期 ${c.addedAt}｜${c.subLabel}`,
    passive: { name: '核心被動', detail: c.passiveOrCore },
    s1: { name: 'S1 普攻', coef: '新版本收錄', detail: c.s1 },
    s2: { name: 'S2 特殊技', coef: '新版本收錄', detail: c.s2 },
    s3: { name: 'S3 終結技', coef: '新版本收錄', detail: c.s3 },
    novaBurst: '請於實裝後依官方實機數據補充 Nova Burst 優先級。',
    arcanaOrGear: c.notes || '待補齊專武／阿爾卡納建議',
    pveMechanics: c.notes || '由定期更新／版本中心動態收錄之新角色。',
    pvpMechanics: 'PvP 評價待競技場環境樣本穩定後校準。',
  };
}

function mapCustomToResonance(c: CustomCodexCharacter): ResonanceSkillEntry {
  const rarity: ResonanceSkillEntry['rarity'] =
    c.tierPvE === 'SSR' || c.tierPvE === 'SR' || c.tierPvE === 'R' ? c.tierPvE : 'SSR';
  const position: ResonanceSkillEntry['position'] =
    c.elementOrPos === '前排' || c.elementOrPos === '中排' || c.elementOrPos === '後排'
      ? c.elementOrPos
      : '中排';
  return {
    id: c.id,
    name: c.name,
    rarity,
    position,
    ownedNote: `版本更新收錄（${c.releasePatch}）`,
    verificationTier: '待台服實機核對',
    tags: [c.roleOrClass || '新版本乘員', c.releasePatch],
    captainTrigger: c.passiveOrCore,
    cards: [
      { name: '技能一', slot: '技能一', color: '紅卡', cost: '待核對', count: '—', effect: c.s1 },
      { name: '技能二', slot: '技能二', color: '黃卡', cost: '待核對', count: '—', effect: c.s2 },
      {
        name: '隊長技／得意技',
        slot: '隊長技／得意技',
        color: '藍卡',
        cost: '待核對',
        count: '—',
        effect: c.s3,
      },
    ],
    keyResonance: c.notes || '待台服實機共振測試補齊',
    keyAwakening: '0 覺醒自洽優先評估',
    autoBattleRule: '請依實戰回費與過牌定位調整三層權重排序。',
  };
}

function mapCustomToEpicSeven(c: CustomCodexCharacter): EpicSevenSkillEntry {
  const validElem = (v: string): EpicSevenSkillEntry['element'] =>
    v === '火焰' || v === '寒氣' || v === '自然' || v === '光明' || v === '黑暗' ? v : '光明';
  const validTier = (v: string): EpicSevenSkillEntry['pveTier'] =>
    v === 'SS' || v === 'S' || v === 'A' || v === 'B' || v === 'C' ? v : 'S';
  return {
    id: c.id,
    name: c.name,
    enName: c.subLabel || c.releasePatch,
    element: validElem(c.elementOrPos),
    heroClass: c.roleOrClass || '戰士',
    pveTier: validTier(c.tierPvE),
    pvpTier: validTier(c.tierPvP),
    verificationTier: 'T1 Epic7DB+Fribbels',
    baseStats: `新實裝收錄（${c.releasePatch}｜${c.addedAt}）`,
    s1: { name: 'S1 基本技', souls: '+1 靈魂', detail: c.s1 },
    s2: { name: 'S2 被動／特殊技', cooldown: '依實裝', detail: c.s2 || c.passiveOrCore },
    s3: { name: 'S3 大招', cooldown: '依實裝', souls: '+2~3 靈魂', detail: c.s3 },
    soulburn: c.passiveOrCore || '待官方實裝數據補齊',
    eeOrArtifact: c.notes || '待 Fribbels 統計穩定後補齊',
    fribbels2026Build: c.notes || '新版本動態收錄英雄，待配裝統計累積',
    pveMechanics: 'PvE 定位待實測驗證（與 PvP 嚴格分流）。',
    pvpMechanics: c.notes || 'PvP RTA／團戰定位待首週對戰數據校準。',
    counterTip: '請依版本平衡維護追蹤反制解方。',
  };
}

/* ============================================================================
   1. Star Savior Skill Codex (59+ SSR) — Multi-Dimensional Filters
   ============================================================================ */

interface StarCodexProps {
  initialSelectedName?: string | null;
  ownedNames: Set<string>;
  customEntries?: CustomCodexCharacter[];
  onMarkOwned?: (entry: StarSaviorSkillEntry) => void;
}

const SS_MECHANIC_TAGS: { id: string; label: string; pattern: RegExp }[] = [
  { id: 'ALL', label: '全部定位', pattern: /.*/ },
  { id: 'break', label: '破韌／破防', pattern: /破韌|破防|防禦減少|減防|碎裂/ },
  { id: 'pen', label: '穿防／固傷', pattern: /穿防|無視防禦|固傷|防禦貫穿/ },
  { id: 'followup', label: '追擊／協攻／再動', pattern: /追擊|協攻|反擊|再動|額外回合/ },
  { id: 'sustain', label: '護盾／治療／免疫', pattern: /護盾|治療|回復|免疫|守護|不死/ },
  { id: 'control', label: '控條／拉條／驅散', pattern: /拉條|控條|推條|驅散|行動值|速度/ },
];

export function StarSaviorSkillCodexPanel({
  initialSelectedName,
  ownedNames,
  customEntries = [],
  onMarkOwned,
}: StarCodexProps) {
  const [query, setQuery] = useState('');
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>('ALL');
  const [elemFilter, setElemFilter] = useState<string>('ALL');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [tierFilter, setTierFilter] = useState<'ALL' | 'SSS' | 'SS' | 'S' | 'A'>('ALL');
  const [mechTag, setMechTag] = useState<string>('ALL');

  const allEntries = useMemo(() => {
    const builtInNames = new Set(STAR_SAVIOR_SKILL_CODEX.map((u) => u.name));
    const extras = customEntries
      .filter((c) => c.gameId === 'star-savior' && !builtInNames.has(c.name))
      .map(mapCustomToStarSavior);
    return [...extras, ...STAR_SAVIOR_SKILL_CODEX];
  }, [customEntries]);

  const [selectedId, setSelectedId] = useState<string>(() => {
    if (initialSelectedName) {
      const matched = STAR_SAVIOR_SKILL_CODEX.find(
        (u) => u.name === initialSelectedName || normalizeLookupName(u.name) === initialSelectedName
      );
      if (matched) return matched.id;
    }
    return STAR_SAVIOR_SKILL_CODEX[0].id;
  });

  const ownedCount = useMemo(
    () => allEntries.filter((u) => isEntryOwned(u.name, ownedNames)).length,
    [allEntries, ownedNames]
  );
  const unownedCount = allEntries.length - ownedCount;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const mechRule = SS_MECHANIC_TAGS.find((m) => m.id === mechTag);
    return allEntries.filter((u) => {
      const owned = isEntryOwned(u.name, ownedNames);
      if (ownershipFilter === 'OWNED' && !owned) return false;
      if (ownershipFilter === 'UNOWNED' && owned) return false;
      if (elemFilter !== 'ALL' && u.element !== elemFilter) return false;
      if (roleFilter !== 'ALL' && !u.role.startsWith(roleFilter)) return false;
      if (tierFilter !== 'ALL' && u.tierPvE !== tierFilter) return false;

      const haystack = [
        u.name,
        u.element,
        u.role,
        u.versionTag,
        u.passive.name,
        u.passive.detail,
        u.s1.name,
        u.s1.detail,
        u.s2.name,
        u.s2.detail,
        u.s3.name,
        u.s3.detail,
        u.novaBurst,
        u.pveMechanics,
        u.pvpMechanics,
        u.trapWarning ?? '',
      ].join(' ');

      if (mechRule && mechRule.id !== 'ALL' && !mechRule.pattern.test(haystack)) {
        return false;
      }
      if (!q) return true;
      return haystack.toLowerCase().includes(q);
    });
  }, [allEntries, query, ownershipFilter, elemFilter, roleFilter, tierFilter, mechTag, ownedNames]);

  const active = useMemo(() => {
    const fromFiltered = filtered.find((u) => u.id === selectedId);
    return fromFiltered ?? filtered[0] ?? allEntries[0];
  }, [filtered, selectedId, allEntries]);

  const activeOwned = isEntryOwned(active.name, ownedNames);

  const hasActiveFilters =
    ownershipFilter !== 'ALL' ||
    elemFilter !== 'ALL' ||
    roleFilter !== 'ALL' ||
    tierFilter !== 'ALL' ||
    mechTag !== 'ALL' ||
    query.trim() !== '';

  const resetFilters = () => {
    setQuery('');
    setOwnershipFilter('ALL');
    setElemFilter('ALL');
    setRoleFilter('ALL');
    setTierFilter('ALL');
    setMechTag('ALL');
  };

  return (
    <section className="card" aria-label="星之拯救者全角色技能與機制圖鑑">
      <div className="card-header">
        <div>
          <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BookCodexIcon size={18} />
            全 {allEntries.length} 名 SSR 技能與機制圖鑑（已持有 {ownedCount}｜未持有 {unownedCount}）
          </h2>
          <p className="card-subtitle">
            支援依「持有狀態 × 屬性 × 職業 × PvE 梯隊 × 實戰定位」交叉篩選；抽到未持有角色時可一鍵加入個人角色庫。
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span className="badge badge-info mono">
            符合條件：{filtered.length} / {allEntries.length}
          </span>
          {hasActiveFilters && (
            <button type="button" className="btn btn-sm" onClick={resetFilters}>
              重設篩選
            </button>
          )}
        </div>
      </div>

      <div className="codex-filter-bar" role="region" aria-label="多維度角色篩選列">
        <div className="codex-filter-group">
          <span className="codex-filter-label">持有狀態</span>
          <button
            type="button"
            className={`chip ${ownershipFilter === 'ALL' ? 'active' : ''}`}
            onClick={() => setOwnershipFilter('ALL')}
          >
            全部 ({allEntries.length})
          </button>
          <button
            type="button"
            className={`chip ${ownershipFilter === 'OWNED' ? 'active' : ''}`}
            onClick={() => setOwnershipFilter('OWNED')}
          >
            已持有 ({ownedCount})
          </button>
          <button
            type="button"
            className={`chip ${ownershipFilter === 'UNOWNED' ? 'active' : ''}`}
            onClick={() => setOwnershipFilter('UNOWNED')}
          >
            未持有 ({unownedCount})
          </button>
        </div>

        <div className="codex-filter-group">
          <span className="codex-filter-label">屬性篩選</span>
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
        </div>

        <div className="codex-filter-group">
          <span className="codex-filter-label">職業篩選</span>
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

        <div className="codex-filter-group">
          <span className="codex-filter-label">梯隊／定位</span>
          {(['ALL', 'SSS', 'SS', 'S', 'A'] as const).map((t) => (
            <button
              key={t}
              type="button"
              className={`chip ${tierFilter === t ? 'active' : ''}`}
              onClick={() => setTierFilter(t)}
            >
              {t === 'ALL' ? '全梯隊' : `PvE ${t}`}
            </button>
          ))}
          {SS_MECHANIC_TAGS.filter((m) => m.id !== 'ALL').map((m) => (
            <button
              key={m.id}
              type="button"
              className={`chip ${mechTag === m.id ? 'active' : ''}`}
              onClick={() => setMechTag((curr) => (curr === m.id ? 'ALL' : m.id))}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="codex-layout">
        <aside className="codex-list-panel" aria-label="角色目錄">
          <div className="codex-search-wrap">
            <span className="codex-search-icon">
              <SearchIcon size={15} />
            </span>
            <input
              type="search"
              className="codex-search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜尋角色或關鍵字（破韌／穿防／固傷／女僕／聯動）"
              aria-label="搜尋星之拯救者角色或技能關鍵字"
            />
          </div>
          <div className="codex-list-scroll" role="listbox" aria-label="角色列表">
            {filtered.map((u) => {
              const owned = isEntryOwned(u.name, ownedNames);
              return (
                <button
                  key={u.id}
                  type="button"
                  role="option"
                  aria-selected={active.id === u.id}
                  className="codex-item-btn"
                  onClick={() => setSelectedId(u.id)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <strong style={{ fontSize: 'var(--text-sm)' }}>{u.name}</strong>
                    <span className={`badge ${owned ? 'badge-success' : 'badge-neutral'}`}>
                      {owned ? '已持有' : '未持有'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                    <span>
                      {u.element} · {u.role.split('（')[0]}
                    </span>
                    <span>
                      PvE {u.tierPvE} / PvP {u.tierPvP}
                    </span>
                  </div>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <p className="muted-note" style={{ padding: 12 }}>
                找不到符合條件的角色，請點「重設篩選」或清空關鍵字。
              </p>
            )}
          </div>
        </aside>

        <article className="codex-detail-panel" aria-live="polite">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 'var(--text-lg)' }}>
                {active.name}{' '}
                <span className="badge badge-neutral" style={{ marginLeft: 6 }}>
                  {active.versionTag}
                </span>
              </h3>
              <p className="mono" style={{ margin: '6px 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                {active.element}屬性 · {active.role} ｜ {active.lv200Stats}
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
              <span className={`badge ${activeOwned ? 'badge-success' : 'badge-neutral'}`}>
                {activeOwned ? '已持有' : '未持有'}
              </span>
              <span className="badge badge-gold">PvE {active.tierPvE}</span>
              <span className="badge badge-info">PvP {active.tierPvP}</span>
              <span className={`badge ${active.verificationTier === 'T1 韓服實裝驗證' ? 'badge-success' : 'badge-warn'}`}>
                {active.verificationTier}
              </span>
              {!activeOwned && onMarkOwned && (
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => onMarkOwned(active)}
                >
                  ＋ 抽到了！加入我的角色庫
                </button>
              )}
            </div>
          </div>

          {active.trapWarning && (
            <div className="callout callout-warn">
              <strong>實戰防坑與 T1 勘誤：</strong>
              {active.trapWarning}
            </div>
          )}

          <div className="skill-card-box">
            <div className="skill-card-head">
              <span className="skill-card-title">固有被動｜{active.passive.name}</span>
              <span className="badge badge-gold">PASSIVE</span>
            </div>
            <p className="skill-card-body">{active.passive.detail}</p>
          </div>

          <div className="codex-meta-grid">
            <div className="skill-card-box">
              <div className="skill-card-head">
                <span className="skill-card-title">S1 普攻｜{active.s1.name}</span>
                <span className="badge badge-neutral">{active.s1.coef}</span>
              </div>
              <p className="skill-card-body">{active.s1.detail}</p>
            </div>
            <div className="skill-card-box">
              <div className="skill-card-head">
                <span className="skill-card-title">S2 特殊技｜{active.s2.name}</span>
                <span className="badge badge-info">{active.s2.coef}</span>
              </div>
              <p className="skill-card-body">{active.s2.detail}</p>
            </div>
          </div>

          <div className="skill-card-box">
            <div className="skill-card-head">
              <span className="skill-card-title">S3 終結技｜{active.s3.name}</span>
              <span className="badge badge-gold">{active.s3.coef}</span>
            </div>
            <p className="skill-card-body">{active.s3.detail}</p>
          </div>

          <div className="codex-meta-grid">
            <div className="skill-card-box">
              <span className="skill-card-title">Nova Burst 決策</span>
              <p className="skill-card-body">{active.novaBurst}</p>
            </div>
            <div className="skill-card-box">
              <span className="skill-card-title">阿爾卡納／裝備詞條</span>
              <p className="skill-card-body">{active.arcanaOrGear}</p>
            </div>
          </div>

          <div className="codex-meta-grid">
            <div className="callout callout-info" style={{ margin: 0 }}>
              <strong>PvE 機制與配隊價值：</strong>
              {active.pveMechanics}
            </div>
            <div className="callout" style={{ margin: 0 }}>
              <strong>PvP 競技場定位（嚴格分流）：</strong>
              {active.pvpMechanics}
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}

/* ============================================================================
   2. Resonance Solstice Skill Codex (104+ Crew) — Multi-Dimensional Filters
   ============================================================================ */

interface ResCodexProps {
  initialSelectedName?: string | null;
  ownedNames: Set<string>;
  customEntries?: CustomCodexCharacter[];
  onMarkOwned?: (entry: ResonanceSkillEntry) => void;
}

const RES_ARCHETYPE_TAGS: { id: string; label: string; pattern: RegExp }[] = [
  { id: 'ALL', label: '全部定位', pattern: /.*/ },
  { id: 'cost', label: '回費／減費', pattern: /回費|產費|減費|費用|0費/ },
  { id: 'draw', label: '過牌／檢索', pattern: /過牌|抽牌|檢索|回收/ },
  { id: 'red', label: '紅卡爆發', pattern: /紅卡|爆發|赤痕|隊長技/ },
  { id: 'thunder', label: '引雷／落雷', pattern: /引雷|落雷|雷/ },
  { id: 'burn', label: '點燃／火海', pattern: /點燃|燎原|火/ },
  { id: 'ice', label: '冰凍／斬裂', pattern: /冰|凍結|凍傷|斬裂/ },
  { id: 'sustain', label: '無敵／護盾／治療', pattern: /無敵|護盾|治療|回復|保命/ },
  { id: 'discard', label: '黑卡／棄牌', pattern: /黑卡|棄牌|暗藝/ },
];

export function ResonanceSkillCodexPanel({
  initialSelectedName,
  ownedNames,
  customEntries = [],
  onMarkOwned,
}: ResCodexProps) {
  const [query, setQuery] = useState('');
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>('ALL');
  const [rarityFilter, setRarityFilter] = useState<'ALL' | 'SSR' | 'SR' | 'R'>('ALL');
  const [posFilter, setPosFilter] = useState<'ALL' | '前排' | '中排' | '後排'>('ALL');
  const [archTag, setArchTag] = useState<string>('ALL');

  const allEntries = useMemo(() => {
    const builtInNames = new Set(RESONANCE_SKILL_CODEX.map((c) => c.name));
    const extras = customEntries
      .filter((c) => c.gameId === 'resonance' && !builtInNames.has(c.name))
      .map(mapCustomToResonance);
    return [...extras, ...RESONANCE_SKILL_CODEX];
  }, [customEntries]);

  const [selectedId, setSelectedId] = useState<string>(() => {
    if (initialSelectedName) {
      const matched = RESONANCE_SKILL_CODEX.find(
        (c) => c.name === initialSelectedName || normalizeLookupName(c.name) === initialSelectedName
      );
      if (matched) return matched.id;
    }
    return RESONANCE_SKILL_CODEX[0].id;
  });

  const ownedCount = useMemo(
    () => allEntries.filter((c) => isEntryOwned(c.name, ownedNames)).length,
    [allEntries, ownedNames]
  );
  const unownedCount = allEntries.length - ownedCount;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const archRule = RES_ARCHETYPE_TAGS.find((a) => a.id === archTag);
    return allEntries.filter((c) => {
      const owned = isEntryOwned(c.name, ownedNames);
      if (ownershipFilter === 'OWNED' && !owned) return false;
      if (ownershipFilter === 'UNOWNED' && owned) return false;
      if (rarityFilter !== 'ALL' && c.rarity !== rarityFilter) return false;
      if (posFilter !== 'ALL' && c.position !== posFilter) return false;

      const haystack = [
        c.name,
        c.rarity,
        c.position,
        c.ownedNote,
        c.tags.join(' '),
        c.captainTrigger,
        c.cards.map((k) => `${k.name} ${k.color} ${k.cost} ${k.effect}`).join(' '),
        c.keyResonance,
        c.keyAwakening,
        c.autoBattleRule,
        c.trapWarning ?? '',
      ].join(' ');

      if (archRule && archRule.id !== 'ALL' && !archRule.pattern.test(haystack)) {
        return false;
      }
      if (!q) return true;
      return haystack.toLowerCase().includes(q);
    });
  }, [allEntries, query, ownershipFilter, rarityFilter, posFilter, archTag, ownedNames]);

  const active = useMemo(() => {
    const fromFiltered = filtered.find((c) => c.id === selectedId);
    return fromFiltered ?? filtered[0] ?? allEntries[0];
  }, [filtered, selectedId, allEntries]);

  const activeOwned = isEntryOwned(active.name, ownedNames);

  const hasActiveFilters =
    ownershipFilter !== 'ALL' ||
    rarityFilter !== 'ALL' ||
    posFilter !== 'ALL' ||
    archTag !== 'ALL' ||
    query.trim() !== '';

  const resetFilters = () => {
    setQuery('');
    setOwnershipFilter('ALL');
    setRarityFilter('ALL');
    setPosFilter('ALL');
    setArchTag('ALL');
  };

  const cardBadgeClass = (color: string) => {
    if (color === '紅卡') return 'badge-danger';
    if (color === '黃卡') return 'badge-gold';
    if (color === '藍卡') return 'badge-info';
    if (color === '綠卡') return 'badge-success';
    return 'badge-neutral';
  };

  return (
    <section className="card" aria-label="雷索納斯全乘員卡牌技能與共振圖鑑">
      <div className="card-header">
        <div>
          <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BookCodexIcon size={18} />
            全 {allEntries.length} 名乘員卡牌、衍生牌與共振圖鑑（已持有 {ownedCount}｜未持有 {unownedCount}）
          </h2>
          <p className="card-subtitle">
            支援依「持有狀態 × 稀有度 × 前中後站位 × 流派定位（回費／過牌／引雷／點燃／斬裂／黑卡）」交叉檢索。
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span className="badge badge-info mono">
            符合條件：{filtered.length} / {allEntries.length}
          </span>
          {hasActiveFilters && (
            <button type="button" className="btn btn-sm" onClick={resetFilters}>
              重設篩選
            </button>
          )}
        </div>
      </div>

      <div className="codex-filter-bar" role="region" aria-label="多維度乘員篩選列">
        <div className="codex-filter-group">
          <span className="codex-filter-label">持有狀態</span>
          <button
            type="button"
            className={`chip ${ownershipFilter === 'ALL' ? 'active' : ''}`}
            onClick={() => setOwnershipFilter('ALL')}
          >
            全部 ({allEntries.length})
          </button>
          <button
            type="button"
            className={`chip ${ownershipFilter === 'OWNED' ? 'active' : ''}`}
            onClick={() => setOwnershipFilter('OWNED')}
          >
            已持有 ({ownedCount})
          </button>
          <button
            type="button"
            className={`chip ${ownershipFilter === 'UNOWNED' ? 'active' : ''}`}
            onClick={() => setOwnershipFilter('UNOWNED')}
          >
            未持有 ({unownedCount})
          </button>
        </div>

        <div className="codex-filter-group">
          <span className="codex-filter-label">稀有度／位</span>
          {(['ALL', 'SSR', 'SR', 'R'] as const).map((r) => (
            <button
              key={r}
              type="button"
              className={`chip ${rarityFilter === r ? 'active' : ''}`}
              onClick={() => setRarityFilter(r)}
            >
              {r === 'ALL' ? '全稀有度' : r}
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

        <div className="codex-filter-group">
          <span className="codex-filter-label">流派定位</span>
          {RES_ARCHETYPE_TAGS.map((tag) => (
            <button
              key={tag.id}
              type="button"
              className={`chip ${archTag === tag.id ? 'active' : ''}`}
              onClick={() => setArchTag(tag.id)}
            >
              {tag.label}
            </button>
          ))}
        </div>
      </div>

      <div className="codex-layout">
        <aside className="codex-list-panel" aria-label="乘員目錄">
          <div className="codex-search-wrap">
            <span className="codex-search-icon">
              <SearchIcon size={15} />
            </span>
            <input
              type="search"
              className="codex-search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜尋乘員或關鍵字（回費／引雷／黑卡／點燃／S1自選）"
              aria-label="搜尋雷索納斯乘員或技能關鍵字"
            />
          </div>
          <div className="codex-list-scroll" role="listbox" aria-label="乘員列表">
            {filtered.map((c) => {
              const owned = isEntryOwned(c.name, ownedNames);
              return (
                <button
                  key={c.id}
                  type="button"
                  role="option"
                  aria-selected={active.id === c.id}
                  className="codex-item-btn"
                  onClick={() => setSelectedId(c.id)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <strong style={{ fontSize: 'var(--text-sm)' }}>{c.name}</strong>
                    <span className={`badge ${owned ? 'badge-success' : 'badge-neutral'}`}>
                      {owned ? '已持有' : '未持有'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                    <span>
                      {c.rarity} · {c.position}
                    </span>
                    <span>{c.verificationTier}</span>
                  </div>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <p className="muted-note" style={{ padding: 12 }}>
                找不到符合條件的乘員，請點「重設篩選」或調整搜尋詞。
              </p>
            )}
          </div>
        </aside>

        <article className="codex-detail-panel" aria-live="polite">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 'var(--text-lg)' }}>
                {active.name}{' '}
                <span className="badge badge-neutral" style={{ marginLeft: 6 }}>
                  {active.rarity} · {active.position}
                </span>
              </h3>
              <p style={{ margin: '6px 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                來源註記：{active.ownedNote} ｜ 隊長技觸發：{active.captainTrigger}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              <span className={`badge ${activeOwned ? 'badge-success' : 'badge-neutral'}`}>
                {activeOwned ? '已持有' : '未持有'}
              </span>
              <span
                className={`badge ${
                  active.verificationTier === 'L1 實機覆寫'
                    ? 'badge-success'
                    : active.verificationTier === 'L2 技能表驗證'
                      ? 'badge-info'
                      : 'badge-warn'
                }`}
              >
                {active.verificationTier}
              </span>
              {!activeOwned && onMarkOwned && (
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => onMarkOwned(active)}
                >
                  ＋ 抽到了！加入乘員庫
                </button>
              )}
            </div>
          </div>

          <div className="chip-row">
            {active.tags.map((t) => (
              <span key={t} className="badge badge-neutral">
                {t}
              </span>
            ))}
          </div>

          {active.trapWarning && (
            <div className="callout callout-warn">
              <strong>版本勘誤與實機避坑：</strong>
              {active.trapWarning}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {active.cards.map((card) => (
              <div key={`${active.id}-${card.name}`} className="skill-card-box">
                <div className="skill-card-head">
                  <span className="skill-card-title">
                    {card.slot}｜《{card.name}》
                  </span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <span className={`badge ${cardBadgeClass(card.color)}`}>{card.color}</span>
                    <span className="badge badge-neutral mono">{card.cost}</span>
                    <span className="badge badge-neutral">{card.count}</span>
                  </div>
                </div>
                <p className="skill-card-body">{card.effect}</p>
              </div>
            ))}
          </div>

          <div className="codex-meta-grid">
            <div className="skill-card-box">
              <span className="skill-card-title">關鍵共振節點</span>
              <p className="skill-card-body">{active.keyResonance}</p>
            </div>
            <div className="skill-card-box">
              <span className="skill-card-title">關鍵覺醒節點</span>
              <p className="skill-card-body">{active.keyAwakening}</p>
            </div>
          </div>

          <div className="callout callout-info" style={{ margin: 0 }}>
            <strong>自動戰鬥三層控制規則：</strong>
            {active.autoBattleRule}
          </div>
        </article>
      </div>
    </section>
  );
}

/* ============================================================================
   3. Epic Seven Skill Codex (393+ Heroes) — Multi-Dimensional Filters + E~SSS Imprints
   ============================================================================ */

interface E7CodexProps {
  initialSelectedName?: string | null;
  ownedNames: Set<string>;
  ownedImprints?: Record<string, string>;
  customEntries?: CustomCodexCharacter[];
  onMarkOwned?: (entry: EpicSevenSkillEntry) => void;
}

const E7_ROLE_TAGS: { id: string; label: string; pattern: RegExp }[] = [
  { id: 'ALL', label: '全部定位', pattern: /.*/ },
  { id: 'defbreak', label: '破防／標靶', pattern: /破防|防禦力減少|標靶/ },
  { id: 'pen', label: '穿防／固傷', pattern: /貫穿|無視防禦|穿防|固定傷害/ },
  { id: 'crpush', label: '拉條／控速', pattern: /速攻值|拉條|鎖速|速度/ },
  { id: 'strip', label: '驅散／解除強化', pattern: /解除強化|驅散|無法強化|封鎖/ },
  { id: 'revive', label: '復活／禁復活／保命', pattern: /復活|消滅|不死|無敵|護盾|分傷/ },
];

export function EpicSevenSkillCodexPanel({
  initialSelectedName,
  ownedNames,
  ownedImprints = {},
  customEntries = [],
  onMarkOwned,
}: E7CodexProps) {
  const [query, setQuery] = useState('');
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>('ALL');
  const [starFilter, setStarFilter] = useState<'ALL' | 5 | 4 | 3>('ALL');
  const [elemFilter, setElemFilter] = useState<'ALL' | '火焰' | '寒氣' | '自然' | '光明' | '黑暗'>('ALL');
  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [focusFilter, setFocusFilter] = useState<'ALL' | 'CORE' | 'PVE_SS' | 'PVP_TOP'>('ALL');
  const [roleTag, setRoleTag] = useState<string>('ALL');

  const allEntries = useMemo(() => {
    const builtInNames = new Set(EPIC_SEVEN_SKILL_CODEX.map((h) => h.name));
    const extras = customEntries
      .filter((c) => c.gameId === 'epic-seven' && !builtInNames.has(c.name))
      .map(mapCustomToEpicSeven);
    return [...extras, ...EPIC_SEVEN_SKILL_CODEX];
  }, [customEntries]);

  const [selectedId, setSelectedId] = useState<string>(() => {
    if (initialSelectedName) {
      const matched = EPIC_SEVEN_SKILL_CODEX.find(
        (h) => h.name === initialSelectedName || normalizeLookupName(h.name) === initialSelectedName
      );
      if (matched) return matched.id;
    }
    return EPIC_SEVEN_SKILL_CODEX[0].id;
  });

  const ownedCount = useMemo(
    () => allEntries.filter((h) => isEntryOwned(h.name, ownedNames)).length,
    [allEntries, ownedNames]
  );
  const unownedCount = allEntries.length - ownedCount;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const roleRule = E7_ROLE_TAGS.find((r) => r.id === roleTag);
    return allEntries.filter((h) => {
      const owned = isEntryOwned(h.name, ownedNames);
      if (ownershipFilter === 'OWNED' && !owned) return false;
      if (ownershipFilter === 'UNOWNED' && owned) return false;
      if (elemFilter !== 'ALL' && h.element !== elemFilter) return false;
      if (classFilter !== 'ALL' && !h.heroClass.startsWith(classFilter)) return false;
      if (focusFilter === 'CORE' && h.verificationTier !== 'T1 Epic7DB+Fribbels') return false;
      if (focusFilter === 'PVE_SS' && h.pveTier !== 'SS') return false;
      if (focusFilter === 'PVP_TOP' && h.pvpTier !== 'SS' && h.pvpTier !== 'S') return false;

      if (starFilter !== 'ALL') {
        const imp = getHeroImprintEntry(h.enName);
        const rarity = imp?.rarity ?? (h.heroClass.includes('3★') ? 3 : 5);
        if (rarity !== starFilter) return false;
      }

      const haystack = [
        h.name,
        h.enName,
        h.element,
        h.heroClass,
        h.s1.name,
        h.s1.detail,
        h.s2.name,
        h.s2.detail,
        h.s3.name,
        h.s3.detail,
        h.soulburn,
        h.eeOrArtifact,
        h.fribbels2026Build,
        h.pveMechanics,
        h.pvpMechanics,
        h.counterTip,
      ].join(' ');

      if (roleRule && roleRule.id !== 'ALL' && !roleRule.pattern.test(haystack)) {
        return false;
      }
      if (!q) return true;
      return haystack.toLowerCase().includes(q);
    });
  }, [
    allEntries,
    query,
    ownershipFilter,
    starFilter,
    elemFilter,
    classFilter,
    focusFilter,
    roleTag,
    ownedNames,
  ]);

  const active = useMemo(() => {
    const fromFiltered = filtered.find((h) => h.id === selectedId);
    return fromFiltered ?? filtered[0] ?? allEntries[0];
  }, [filtered, selectedId, allEntries]);

  const activeOwned = isEntryOwned(active.name, ownedNames);
  const activeImprintEntry = useMemo(() => getHeroImprintEntry(active.enName), [active.enName]);
  const ownedGrade =
    ownedImprints[active.name] ?? ownedImprints[normalizeLookupName(active.name)] ?? '';

  const hasActiveFilters =
    ownershipFilter !== 'ALL' ||
    starFilter !== 'ALL' ||
    elemFilter !== 'ALL' ||
    classFilter !== 'ALL' ||
    focusFilter !== 'ALL' ||
    roleTag !== 'ALL' ||
    query.trim() !== '';

  const resetFilters = () => {
    setQuery('');
    setOwnershipFilter('ALL');
    setStarFilter('ALL');
    setElemFilter('ALL');
    setClassFilter('ALL');
    setFocusFilter('ALL');
    setRoleTag('ALL');
  };

  return (
    <section className="card" aria-label="第七史詩全英雄技能與機制圖鑑">
      <div className="card-header">
        <div>
          <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BookCodexIcon size={18} />
            全 {allEntries.length} 位英雄完整圖鑑與 E～SSS 記憶刻印（已持有 {ownedCount}｜未持有 {unownedCount}）
          </h2>
          <p className="card-subtitle">
            100% 收錄全 5★／4★／3★／月光／轉職英雄，支援「持有 × 星級 × 屬性 × 職業 × 模式 × 實戰定位」六維篩選，並完整附帶 Fribbels 真實 E～SSS 記憶刻印成長表。
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span className="badge badge-info mono">
            符合條件：{filtered.length} / {allEntries.length}
          </span>
          {hasActiveFilters && (
            <button type="button" className="btn btn-sm" onClick={resetFilters}>
              重設篩選
            </button>
          )}
        </div>
      </div>

      <div className="codex-filter-bar" role="region" aria-label="六維度英雄篩選列">
        <div className="codex-filter-group">
          <span className="codex-filter-label">持有／星級</span>
          <button
            type="button"
            className={`chip ${ownershipFilter === 'ALL' ? 'active' : ''}`}
            onClick={() => setOwnershipFilter('ALL')}
          >
            全部 ({allEntries.length})
          </button>
          <button
            type="button"
            className={`chip ${ownershipFilter === 'OWNED' ? 'active' : ''}`}
            onClick={() => setOwnershipFilter('OWNED')}
          >
            已持有 ({ownedCount})
          </button>
          <button
            type="button"
            className={`chip ${ownershipFilter === 'UNOWNED' ? 'active' : ''}`}
            onClick={() => setOwnershipFilter('UNOWNED')}
          >
            未持有 ({unownedCount})
          </button>
          {(['ALL', 5, 4, 3] as const).map((st) => (
            <button
              key={String(st)}
              type="button"
              className={`chip ${starFilter === st ? 'active' : ''}`}
              onClick={() => setStarFilter(st)}
            >
              {st === 'ALL' ? '全星級' : `${st}★`}
            </button>
          ))}
        </div>

        <div className="codex-filter-group">
          <span className="codex-filter-label">屬性篩選</span>
          {(['ALL', '火焰', '寒氣', '自然', '光明', '黑暗'] as const).map((elName) => (
            <button
              key={elName}
              type="button"
              className={`chip ${elemFilter === elName ? 'active' : ''}`}
              onClick={() => setElemFilter(elName)}
            >
              {elName === 'ALL' ? '全屬性' : elName}
            </button>
          ))}
        </div>

        <div className="codex-filter-group">
          <span className="codex-filter-label">職業篩選</span>
          {(['ALL', '戰士', '騎士', '射手', '魔導士', '精靈師', '盜賊'] as const).map((cls) => (
            <button
              key={cls}
              type="button"
              className={`chip ${classFilter === cls ? 'active' : ''}`}
              onClick={() => setClassFilter(cls)}
            >
              {cls === 'ALL' ? '全職業' : cls}
            </button>
          ))}
        </div>

        <div className="codex-filter-group">
          <span className="codex-filter-label">模式／定位</span>
          {(
            [
              { id: 'ALL', label: '全部模式' },
              { id: 'CORE', label: '深度核心 (23)' },
              { id: 'PVE_SS', label: 'PvE SS' },
              { id: 'PVP_TOP', label: 'PvP S/SS' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              className={`chip ${focusFilter === f.id ? 'active' : ''}`}
              onClick={() => setFocusFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
          {E7_ROLE_TAGS.filter((r) => r.id !== 'ALL').map((r) => (
            <button
              key={r.id}
              type="button"
              className={`chip ${roleTag === r.id ? 'active' : ''}`}
              onClick={() => setRoleTag((curr) => (curr === r.id ? 'ALL' : r.id))}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="codex-layout">
        <aside className="codex-list-panel" aria-label="英雄目錄">
          <div className="codex-search-wrap">
            <span className="codex-search-icon">
              <SearchIcon size={15} />
            </span>
            <input
              type="search"
              className="codex-search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜尋英雄中英文名或機制（限速／穿防減半／抗暴／禁復活）"
              aria-label="搜尋第七史詩英雄或技能機制"
            />
          </div>
          <div className="codex-list-scroll" role="listbox" aria-label="英雄列表">
            {filtered.map((h) => {
              const owned = isEntryOwned(h.name, ownedNames);
              const imp = getHeroImprintEntry(h.enName);
              return (
                <button
                  key={h.id}
                  type="button"
                  role="option"
                  aria-selected={active.id === h.id}
                  className="codex-item-btn"
                  onClick={() => setSelectedId(h.id)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <strong style={{ fontSize: 'var(--text-sm)' }}>
                      {h.name}
                      {imp ? ` (${imp.rarity}★)` : ''}
                    </strong>
                    <span className={`badge ${owned ? 'badge-success' : 'badge-neutral'}`}>
                      {owned ? '已持有' : '未持有'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                    <span>
                      {h.element} · {h.heroClass.split('（')[0]}
                    </span>
                    <span>
                      PvE {h.pveTier} · PvP {h.pvpTier}
                    </span>
                  </div>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <p className="muted-note" style={{ padding: 12 }}>
                找不到符合條件的英雄，請點「重設篩選」或調整條件。
              </p>
            )}
          </div>
        </aside>

        <article className="codex-detail-panel" aria-live="polite">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 'var(--text-lg)' }}>
                {active.name}{' '}
                <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)', fontWeight: 500 }}>
                  {active.enName}
                </span>
              </h3>
              <p className="mono" style={{ margin: '6px 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                {activeImprintEntry ? `${activeImprintEntry.rarity}★ · ` : ''}
                {active.element} · {active.heroClass} ｜ {active.baseStats}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              <span className={`badge ${activeOwned ? 'badge-success' : 'badge-neutral'}`}>
                {activeOwned ? `已持有${ownedGrade && ownedGrade !== '無' ? ` · ${ownedGrade}` : ''}` : '未持有'}
              </span>
              <span className="badge badge-info">PvE {active.pveTier}</span>
              <span className="badge badge-gold">PvP {active.pvpTier}</span>
              <span className="badge badge-success">{active.verificationTier}</span>
              {!activeOwned && onMarkOwned && (
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => onMarkOwned(active)}
                >
                  ＋ 抽到了！加入英雄池
                </button>
              )}
            </div>
          </div>

          {activeImprintEntry && (
            <div className="skill-card-box">
              <div className="skill-card-head">
                <span className="skill-card-title">
                  記憶刻印集中（E ～ SSS）｜加成屬性：{activeImprintEntry.typeLabel}
                </span>
                <span className="badge badge-accent">
                  {activeImprintEntry.rarity}★ 實機數據（起跳{' '}
                  {activeImprintEntry.rarity === 5 ? 'B' : activeImprintEntry.rarity === 4 ? 'C' : 'D'} 階）
                </span>
              </div>
              <div className="imprint-grid" style={{ marginTop: 4 }}>
                {IMPRINT_GRADES.filter((g): g is Exclude<ImprintGrade, '無'> => g !== '無').map(
                  (grade) => {
                    const val = activeImprintEntry.grades[grade];
                    const isCurrent = ownedGrade === grade;
                    return (
                      <div
                        key={grade}
                        className={`imprint-cell ${isCurrent ? 'active' : ''}`}
                        style={{ opacity: typeof val === 'number' ? 1 : 0.4 }}
                      >
                        <span
                          className="mono"
                          style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            color: isCurrent ? 'var(--accent-active)' : 'var(--text-muted)',
                          }}
                        >
                          {grade}
                          {isCurrent ? ' ★' : ''}
                        </span>
                        <strong className="mono" style={{ fontSize: '13px' }}>
                          {typeof val === 'number'
                            ? formatImprintBonus(activeImprintEntry.type, val)
                            : '—'}
                        </strong>
                      </div>
                    );
                  }
                )}
              </div>
            </div>
          )}

          <div className="skill-card-box">
            <div className="skill-card-head">
              <span className="skill-card-title">S1｜{active.s1.name}</span>
              <span className="badge badge-neutral">{active.s1.souls}</span>
            </div>
            <p className="skill-card-body">{active.s1.detail}</p>
          </div>

          <div className="skill-card-box">
            <div className="skill-card-head">
              <span className="skill-card-title">S2｜{active.s2.name}</span>
              <span className="badge badge-info">{active.s2.cooldown}</span>
            </div>
            <p className="skill-card-body">{active.s2.detail}</p>
          </div>

          <div className="skill-card-box">
            <div className="skill-card-head">
              <span className="skill-card-title">S3｜{active.s3.name}</span>
              <div style={{ display: 'flex', gap: 6 }}>
                <span className="badge badge-gold">{active.s3.cooldown}</span>
                <span className="badge badge-neutral">{active.s3.souls}</span>
              </div>
            </div>
            <p className="skill-card-body">{active.s3.detail}</p>
          </div>

          <div className="codex-meta-grid">
            <div className="skill-card-box">
              <span className="skill-card-title">燃燒靈魂（Soulburn）</span>
              <p className="skill-card-body">{active.soulburn}</p>
            </div>
            <div className="skill-card-box">
              <span className="skill-card-title">推薦專武與神器</span>
              <p className="skill-card-body">{active.eeOrArtifact}</p>
            </div>
          </div>

          <div className="skill-card-box">
            <span className="skill-card-title">2026 Fribbels 主流實戰配裝門檻</span>
            <p className="skill-card-body">{active.fribbels2026Build}</p>
          </div>

          <div className="codex-meta-grid">
            <div className="callout callout-info" style={{ margin: 0 }}>
              <strong>PvE 副本機制定位：</strong>
              {active.pveMechanics}
            </div>
            <div className="callout" style={{ margin: 0 }}>
              <strong>PvP RTA／團戰定位：</strong>
              {active.pvpMechanics}
            </div>
          </div>

          <div className="callout callout-warn" style={{ margin: 0 }}>
            <strong>實戰反制與避坑要點：</strong>
            {active.counterTip}
          </div>
        </article>
      </div>
    </section>
  );
}
