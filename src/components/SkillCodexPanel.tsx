import { useMemo, useState } from 'react';
import { EPIC_SEVEN_SKILL_CODEX, type EpicSevenSkillEntry } from '../data/epicSevenSkills';
import { RESONANCE_SKILL_CODEX, type ResonanceSkillEntry } from '../data/resonanceSkills';
import { STAR_SAVIOR_SKILL_CODEX, type StarSaviorSkillEntry } from '../data/starSaviorSkills';
import type { CustomCodexCharacter } from '../security/schema';
import { BookCodexIcon, SearchIcon } from './Icons';

type OwnershipFilter = 'ALL' | 'OWNED' | 'UNOWNED';

function normalizeLookupName(name: string): string {
  return name.replace(/\s*\([A-Za-z0-9\s.'-]+\)\s*$/, '').trim();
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

interface StarCodexProps {
  initialSelectedName?: string | null;
  ownedNames: Set<string>;
  customEntries?: CustomCodexCharacter[];
  onMarkOwned?: (entry: StarSaviorSkillEntry) => void;
}

export function StarSaviorSkillCodexPanel({
  initialSelectedName,
  ownedNames,
  customEntries = [],
  onMarkOwned,
}: StarCodexProps) {
  const [query, setQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<'ALL' | 'SSS' | 'SS' | 'S' | 'A'>('ALL');
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>('ALL');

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
    return allEntries.filter((u) => {
      const owned = isEntryOwned(u.name, ownedNames);
      if (ownershipFilter === 'OWNED' && !owned) return false;
      if (ownershipFilter === 'UNOWNED' && owned) return false;
      if (tierFilter !== 'ALL' && u.tierPvE !== tierFilter) return false;
      if (!q) return true;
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
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [allEntries, query, tierFilter, ownershipFilter, ownedNames]);

  const active = useMemo(() => {
    const fromFiltered = filtered.find((u) => u.id === selectedId);
    return fromFiltered ?? filtered[0] ?? allEntries[0];
  }, [filtered, selectedId, allEntries]);

  const activeOwned = isEntryOwned(active.name, ownedNames);

  return (
    <section className="card" aria-label="星之拯救者全角色技能與機制圖鑑">
      <div className="card-header">
        <div>
          <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BookCodexIcon size={18} />
            全 {allEntries.length} 名 SSR 技能與機制圖鑑（已持有 {ownedCount}｜未持有 {unownedCount}）
          </h2>
          <p className="card-subtitle">
            完整涵蓋已持有與未持有 SSR（含限時女僕／兔女郎／聯動與最新實裝角）；抽到未持有角色時可一鍵加入個人角色庫。
          </p>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
          <div className="chip-row" role="group" aria-label="持有狀態篩選">
            <button
              type="button"
              className={`chip ${ownershipFilter === 'ALL' ? 'active' : ''}`}
              onClick={() => setOwnershipFilter('ALL')}
            >
              全圖鑑 ({allEntries.length})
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
          <div className="chip-row" role="group" aria-label="PvE 梯隊篩選">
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
          </div>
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
                      {u.element} · {u.role}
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
                找不到符合條件的角色，請清空搜尋詞或切換篩選條件。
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

interface ResCodexProps {
  initialSelectedName?: string | null;
  ownedNames: Set<string>;
  customEntries?: CustomCodexCharacter[];
  onMarkOwned?: (entry: ResonanceSkillEntry) => void;
}

export function ResonanceSkillCodexPanel({
  initialSelectedName,
  ownedNames,
  customEntries = [],
  onMarkOwned,
}: ResCodexProps) {
  const [query, setQuery] = useState('');
  const [rarityFilter, setRarityFilter] = useState<'ALL' | 'SSR' | 'SR' | 'R'>('ALL');
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>('ALL');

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
    return allEntries.filter((c) => {
      const owned = isEntryOwned(c.name, ownedNames);
      if (ownershipFilter === 'OWNED' && !owned) return false;
      if (ownershipFilter === 'UNOWNED' && owned) return false;
      if (rarityFilter !== 'ALL' && c.rarity !== rarityFilter) return false;
      if (!q) return true;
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
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [allEntries, query, rarityFilter, ownershipFilter, ownedNames]);

  const active = useMemo(() => {
    const fromFiltered = filtered.find((c) => c.id === selectedId);
    return fromFiltered ?? filtered[0] ?? allEntries[0];
  }, [filtered, selectedId, allEntries]);

  const activeOwned = isEntryOwned(active.name, ownedNames);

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
            涵蓋已持有乘員＋S1 協議 12 SSR 完整卡池與熱門未持有核心（星花、妮蔻拉、約書亞、夏洛蒂等），依台服 L1/L2 標準核對。
          </p>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
          <div className="chip-row" role="group" aria-label="持有狀態篩選">
            <button
              type="button"
              className={`chip ${ownershipFilter === 'ALL' ? 'active' : ''}`}
              onClick={() => setOwnershipFilter('ALL')}
            >
              全圖鑑 ({allEntries.length})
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
          <div className="chip-row" role="group" aria-label="稀有度篩選">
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
          </div>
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
                找不到符合條件的乘員，請更換關鍵字或切換篩選。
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

interface E7CodexProps {
  initialSelectedName?: string | null;
  ownedNames: Set<string>;
  customEntries?: CustomCodexCharacter[];
  onMarkOwned?: (entry: EpicSevenSkillEntry) => void;
}

export function EpicSevenSkillCodexPanel({
  initialSelectedName,
  ownedNames,
  customEntries = [],
  onMarkOwned,
}: E7CodexProps) {
  const [query, setQuery] = useState('');
  const [focusFilter, setFocusFilter] = useState<'ALL' | 'CORE' | 'PVE_SS' | 'PVP_TOP'>('ALL');
  const [elemFilter, setElemFilter] = useState<'ALL' | '火焰' | '寒氣' | '自然' | '光明' | '黑暗'>('ALL');
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>('ALL');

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
    return allEntries.filter((h) => {
      const owned = isEntryOwned(h.name, ownedNames);
      if (ownershipFilter === 'OWNED' && !owned) return false;
      if (ownershipFilter === 'UNOWNED' && owned) return false;
      if (elemFilter !== 'ALL' && h.element !== elemFilter) return false;
      if (focusFilter === 'CORE' && h.verificationTier !== 'T1 Epic7DB+Fribbels') return false;
      if (focusFilter === 'PVE_SS' && h.pveTier !== 'SS') return false;
      if (focusFilter === 'PVP_TOP' && h.pvpTier !== 'SS' && h.pvpTier !== 'S') return false;
      if (!q) return true;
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
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [allEntries, query, focusFilter, elemFilter, ownershipFilter, ownedNames]);

  const active = useMemo(() => {
    const fromFiltered = filtered.find((h) => h.id === selectedId);
    return fromFiltered ?? filtered[0] ?? allEntries[0];
  }, [filtered, selectedId, allEntries]);

  const activeOwned = isEntryOwned(active.name, ownedNames);

  return (
    <section className="card" aria-label="第七史詩全英雄技能與機制圖鑑">
      <div className="card-header">
        <div>
          <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BookCodexIcon size={18} />
            全 {allEntries.length} 位英雄完整圖鑑（已持有 {ownedCount}｜未持有 {unownedCount}）
          </h2>
          <p className="card-subtitle">
            100% 收錄第七史詩全 5★／4★／3★／月光／轉職英雄（含官方繁中譯名、Lv.60 6★ 覺醒白值與 Fribbels T1 拆包倍率），置頂 23 位深度反制手冊並支援一鍵納編。
          </p>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
          <div className="chip-row" role="group" aria-label="持有狀態篩選">
            <button
              type="button"
              className={`chip ${ownershipFilter === 'ALL' ? 'active' : ''}`}
              onClick={() => setOwnershipFilter('ALL')}
            >
              全圖鑑 ({allEntries.length})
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
          <div className="chip-row" role="group" aria-label="模式篩選">
            <button
              type="button"
              className={`chip ${focusFilter === 'ALL' ? 'active' : ''}`}
              onClick={() => setFocusFilter('ALL')}
            >
              全部英雄
            </button>
            <button
              type="button"
              className={`chip ${focusFilter === 'CORE' ? 'active' : ''}`}
              onClick={() => setFocusFilter('CORE')}
            >
              深度攻略核心 (23)
            </button>
            <button
              type="button"
              className={`chip ${focusFilter === 'PVE_SS' ? 'active' : ''}`}
              onClick={() => setFocusFilter('PVE_SS')}
            >
              PvE SS
            </button>
            <button
              type="button"
              className={`chip ${focusFilter === 'PVP_TOP' ? 'active' : ''}`}
              onClick={() => setFocusFilter('PVP_TOP')}
            >
              PvP S/SS
            </button>
          </div>
          <div className="chip-row" role="group" aria-label="屬性篩選">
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
              placeholder="搜尋英雄或機制（限速／穿防減半／抗暴／必搶一速／禁復活）"
              aria-label="搜尋第七史詩英雄或技能機制"
            />
          </div>
          <div className="codex-list-scroll" role="listbox" aria-label="英雄列表">
            {filtered.map((h) => {
              const owned = isEntryOwned(h.name, ownedNames);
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
                    <strong style={{ fontSize: 'var(--text-sm)' }}>{h.name}</strong>
                    <span className={`badge ${owned ? 'badge-success' : 'badge-neutral'}`}>
                      {owned ? '已持有' : '未持有'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                    <span>
                      {h.element} · {h.heroClass}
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
                找不到符合條件的英雄，請調整篩選條件。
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
                {active.element} · {active.heroClass} ｜ {active.baseStats}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              <span className={`badge ${activeOwned ? 'badge-success' : 'badge-neutral'}`}>
                {activeOwned ? '已持有' : '未持有'}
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
