import { EPIC_SEVEN_SKILL_CODEX } from '../data/epicSevenSkills';
import { RESONANCE_SKILL_CODEX } from '../data/resonanceSkills';
import { STAR_SAVIOR_SKILL_CODEX } from '../data/starSaviorSkills';
import { calculateE7GearScore } from './epicSevenMath';
import {
  clampNumber,
  MAX_FRIBBELS_IMPORT_BYTES,
  safeJsonParse,
  sanitizeText,
} from '../security/sanitize';
import {
  type AccountState,
  type EpicSevenGearPiece,
  type EpicSevenHero,
  type GameId,
  type ResonanceCrew,
  type StarSaviorUnit,
  validateEpicSevenGear,
  validateEpicSevenHero,
  validateResonanceCrew,
  validateStarSaviorUnit,
} from '../security/schema';

export type ImportMergeMode = 'merge' | 'replace';

export interface FribbelsImportPreview {
  gameId: GameId;
  detectedFormatLabel: string;
  starSaviorUnits?: StarSaviorUnit[];
  resonanceCrew?: ResonanceCrew[];
  epicSevenHeroes?: EpicSevenHero[];
  epicSevenGear?: EpicSevenGearPiece[];
  summary: {
    characterCount: number;
    gearCount: number;
    avgEquipmentScore?: number;
    matchedCodexCount: number;
    warnings: string[];
  };
}

const E7_SLOT_MAP: Record<string, EpicSevenGearPiece['slot']> = {
  weapon: '武器',
  helmet: '頭盔',
  armor: '鎧甲',
  necklace: '項鍊',
  ring: '戒指',
  boots: '鞋子',
  武器: '武器',
  頭盔: '頭盔',
  鎧甲: '鎧甲',
  項鍊: '項鍊',
  戒指: '戒指',
  鞋子: '鞋子',
};

const E7_SET_MAP: Record<string, string> = {
  speedset: '速度套',
  destructionset: '破滅套',
  critset: '暴擊套',
  criticalset: '暴擊套',
  healthset: '生命套',
  defenseset: '防禦套',
  attackset: '攻擊套',
  hitset: '命中套',
  resistset: '抗性套',
  counterset: '反擊套',
  lifestealset: '吸血套',
  immunityset: '免疫套',
  penetrationset: '貫穿套',
  torrentset: '激流套',
  protectionset: '守護套',
  revengeset: '復仇套',
  injuryset: '傷口套',
  rageset: '憤怒套',
  unityset: '夾攻套',
  riposteset: '反制套',
  reversalset: '逆轉套',
};

const E7_MAIN_STAT_MAP: Record<string, string> = {
  attack: '攻擊力',
  attackpercent: '攻擊力 %',
  health: '生命值',
  healthpercent: '生命值 %',
  defense: '防禦力',
  defensepercent: '防禦力 %',
  speed: '速度',
  criticalhitchancepercent: '暴擊率 %',
  criticalhitdamagepercent: '暴擊傷害 %',
  effectivenesspercent: '效果命中 %',
  effectresistancepercent: '效果抗性 %',
};

const E7_ELEMENT_MAP: Record<string, EpicSevenHero['element']> = {
  fire: '火焰',
  ice: '寒氣',
  earth: '自然',
  wind: '自然',
  light: '光明',
  dark: '黑暗',
  火焰: '火焰',
  寒氣: '寒氣',
  自然: '自然',
  光明: '光明',
  黑暗: '黑暗',
};

const E7_ROLE_MAP: Record<string, string> = {
  warrior: '戰士',
  knight: '騎士',
  ranger: '射手',
  mage: '魔導士',
  soulweaver: '精靈師',
  manauser: '精靈師',
  assassin: '盜賊',
  thief: '盜賊',
};

const E7_EN_TO_CODEX = new Map(
  EPIC_SEVEN_SKILL_CODEX.map((h) => [h.enName.toLowerCase(), h])
);
const E7_ZH_TO_CODEX = new Map(EPIC_SEVEN_SKILL_CODEX.map((h) => [h.name, h]));
const SS_NAME_TO_CODEX = new Map(STAR_SAVIOR_SKILL_CODEX.map((u) => [u.name, u]));
const RES_NAME_TO_CODEX = new Map(RESONANCE_SKILL_CODEX.map((c) => [c.name, c]));

function localizeE7HeroName(rawName: unknown): { name: string; matchedCodex: boolean } {
  const clean = sanitizeText(rawName, 48);
  if (!clean) return { name: '', matchedCodex: false };
  if (E7_ZH_TO_CODEX.has(clean)) return { name: clean, matchedCodex: true };
  const fromEn = E7_EN_TO_CODEX.get(clean.toLowerCase());
  if (fromEn) return { name: fromEn.name, matchedCodex: true };
  return { name: clean, matchedCodex: false };
}

function mapE7Set(rawSet: unknown): string {
  const clean = sanitizeText(rawSet, 32);
  if (!clean) return '速度套';
  const mapped = E7_SET_MAP[clean.toLowerCase().replace(/[\s_-]/g, '')];
  return mapped || clean;
}

function parseFribbelsE7Item(raw: unknown, idx: number): EpicSevenGearPiece | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;

  const rawSlot = sanitizeText(r.gear ?? r.slot, 20).toLowerCase();
  const slot = E7_SLOT_MAP[rawSlot] ?? E7_SLOT_MAP[sanitizeText(r.slot, 20)] ?? '武器';
  const setName = mapE7Set(r.set ?? r.setName);

  const rawLevel = Number(r.level ?? 85);
  const level: 85 | 88 | 90 = rawLevel >= 90 ? 90 : rawLevel >= 88 ? 88 : 85;
  const enhance = Math.round(clampNumber(r.enhance, 0, 15, 15));

  // Main stat (Fribbels uses { type, value } or plain string mainStat)
  let mainStat = sanitizeText(r.mainStat, 24);
  if (!mainStat && r.main && typeof r.main === 'object') {
    const mObj = r.main as Record<string, unknown>;
    const mType = sanitizeText(mObj.type, 36).toLowerCase();
    mainStat = E7_MAIN_STAT_MAP[mType] || sanitizeText(mObj.type, 24) || '攻擊力';
  }
  if (!mainStat) mainStat = '攻擊力';

  // Substats (Fribbels array [{ type, value }] OR direct numeric properties)
  let atkPct = Number(r.atkPct ?? 0);
  let hpPct = Number(r.hpPct ?? 0);
  let defPct = Number(r.defPct ?? 0);
  let spd = Number(r.spd ?? 0);
  let critRate = Number(r.critRate ?? 0);
  let critDmg = Number(r.critDmg ?? 0);
  let eff = Number(r.eff ?? 0);
  let er = Number(r.er ?? 0);

  if (Array.isArray(r.substats)) {
    for (const sub of r.substats) {
      if (!sub || typeof sub !== 'object') continue;
      const s = sub as Record<string, unknown>;
      const t = sanitizeText(s.type, 36).toLowerCase();
      const val = Number(s.value ?? 0);
      if (!Number.isFinite(val)) continue;
      if (t === 'attackpercent') atkPct += val;
      else if (t === 'healthpercent') hpPct += val;
      else if (t === 'defensepercent') defPct += val;
      else if (t === 'speed') spd += val;
      else if (t === 'criticalhitchancepercent') critRate += val;
      else if (t === 'criticalhitdamagepercent') critDmg += val;
      else if (t === 'effectivenesspercent') eff += val;
      else if (t === 'effectresistancepercent') er += val;
    }
  }

  const rawOwner = r.equippedByName ?? r.equippedBy ?? '';
  const localizedOwner = localizeE7HeroName(rawOwner).name || '倉庫';

  return validateEpicSevenGear(
    {
      id: sanitizeText(r.id, 40) || `e7f-${Date.now()}-${idx}`,
      slot,
      setName,
      level,
      enhance,
      mainStat,
      atkPct,
      hpPct,
      defPct,
      spd,
      critRate,
      critDmg,
      eff,
      er,
      equippedBy: localizedOwner,
    },
    idx
  );
}

function parseFribbelsE7Hero(
  raw: unknown,
  idx: number,
  gearByOwner: Map<string, EpicSevenGearPiece[]>
): { hero: EpicSevenHero; matchedCodex: boolean } | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const { name, matchedCodex } = localizeE7HeroName(r.name);
  if (!name) return null;

  const codex = E7_ZH_TO_CODEX.get(name);
  const rawElem = sanitizeText(r.element ?? r.attribute, 20).toLowerCase();
  const element = E7_ELEMENT_MAP[rawElem] ?? codex?.element ?? '光明';
  const rawRole = sanitizeText(r.className ?? r.role, 24).toLowerCase();
  const className = E7_ROLE_MAP[rawRole] ?? (sanitizeText(r.className, 20) || codex?.heroClass || '戰士');

  // Derive equipped set summary if not explicitly given
  let sets = sanitizeText(r.sets, 48);
  if (!sets) {
    const ownedGear = gearByOwner.get(name) ?? [];
    if (ownedGear.length > 0) {
      const counts = new Map<string, number>();
      for (const piece of ownedGear) {
        counts.set(piece.setName, (counts.get(piece.setName) ?? 0) + 1);
      }
      const activeSets = [...counts.entries()]
        .filter(([, count]) => count >= 2)
        .sort((a, b) => b[1] - a[1])
        .map(([setName]) => setName.replace(/套$/, ''));
      if (activeSets.length > 0) sets = activeSets.join(' + ');
    }
  }

  const focus: EpicSevenHero['focus'] =
    r.focus === 'PvE' || r.focus === 'PvP' || r.focus === '雙棲'
      ? r.focus
      : codex
        ? codex.pveTier === 'SS' && codex.pvpTier !== 'SS'
          ? 'PvE'
          : codex.pvpTier === 'SS' && codex.pveTier !== 'SS'
            ? 'PvP'
            : '雙棲'
        : '雙棲';

  const hero = validateEpicSevenHero(
    {
      id: sanitizeText(r.id, 40) || `e7fh-${Date.now()}-${idx}`,
      name,
      element,
      className,
      focus,
      imprint: sanitizeText(r.imprint ?? r.devotion, 16) || 'B',
      artifact: sanitizeText(r.artifact ?? r.artifactName, 48) || '未裝備',
      sets: sets || '速度 + 免疫',
      atk: r.atk ?? r.attack ?? 3200,
      hp: r.hp ?? r.health ?? 12000,
      def: r.def ?? r.defense ?? 1100,
      spd: r.spd ?? r.speed ?? 220,
      critRate: r.critRate ?? r.cr ?? 100,
      critDmg: r.critDmg ?? r.cd ?? 260,
      eff: r.eff ?? r.effectiveness ?? 0,
      er: r.er ?? r.res ?? r.effectResistance ?? 0,
      note: sanitizeText(r.note, 160) || '由 Fribbels JSON 匯入',
    },
    idx
  );
  if (!hero) return null;
  return { hero, matchedCodex };
}

function parseStarSaviorFribbels(list: unknown[]): FribbelsImportPreview {
  const units: StarSaviorUnit[] = [];
  let matchedCodexCount = 0;
  const warnings: string[] = [];

  for (let i = 0; i < Math.min(list.length, 250); i += 1) {
    const raw = list[i];
    if (!raw || typeof raw !== 'object') continue;
    const r = raw as Record<string, unknown>;
    const cleanName = sanitizeText(r.name, 40);
    if (!cleanName) continue;
    const codex = SS_NAME_TO_CODEX.get(cleanName);
    if (codex) matchedCodexCount += 1;

    const unit = validateStarSaviorUnit(
      {
        id: sanitizeText(r.id, 40) || `ssf-${Date.now()}-${i}`,
        name: cleanName,
        tag: sanitizeText(r.tag, 32) || codex?.versionTag || '匯入角色',
        element: sanitizeText(r.element, 16) || codex?.element || '秩序',
        role: sanitizeText(r.role, 16) || codex?.role.split('（')[0] || '突擊',
        tierPvE: r.tierPvE ?? codex?.tierPvE ?? 'S',
        tierPvP: r.tierPvP ?? codex?.tierPvP ?? 'S',
        stars: r.stars ?? r.limitBreak ?? 0,
        maxed: Boolean(r.maxed),
        starArchive: sanitizeText(r.starArchive ?? r.archive, 60) || '待養成',
        gearSet: sanitizeText(r.gearSet ?? r.sets, 60) || '攻爆 / 速度套',
        atk: r.atk ?? 3000,
        spd: r.spd ?? 100,
        critRate: r.critRate ?? 85,
        critDmg: r.critDmg ?? 220,
        investTier: sanitizeText(r.investTier, 32) || (codex ? `圖鑑自動補齊 (${codex.tierPvE})` : '匯入同步'),
        coreNote: sanitizeText(r.coreNote ?? r.note, 200) || codex?.pveMechanics.slice(0, 120) || '由 JSON 批量匯入',
      },
      i
    );
    if (unit) units.push(unit);
  }

  if (units.length === 0) {
    warnings.push('未解析到任何有效星之拯救者角色條目');
  }

  return {
    gameId: 'star-savior',
    detectedFormatLabel: '星之拯救者 Fribbels 風格 JSON（自動對齊 42 SSR 圖鑑）',
    starSaviorUnits: units,
    summary: {
      characterCount: units.length,
      gearCount: units.filter((u) => u.gearSet && u.gearSet !== '待配置').length,
      matchedCodexCount,
      warnings,
    },
  };
}

function parseResonanceFribbels(list: unknown[]): FribbelsImportPreview {
  const crew: ResonanceCrew[] = [];
  let matchedCodexCount = 0;
  const warnings: string[] = [];

  for (let i = 0; i < Math.min(list.length, 250); i += 1) {
    const raw = list[i];
    if (!raw || typeof raw !== 'object') continue;
    const r = raw as Record<string, unknown>;
    const cleanName = sanitizeText(r.name, 40);
    if (!cleanName) continue;
    const codex = RES_NAME_TO_CODEX.get(cleanName);
    if (codex) matchedCodexCount += 1;

    const eq = r.equipment && typeof r.equipment === 'object' ? (r.equipment as Record<string, unknown>) : {};
    const entry = validateResonanceCrew(
      {
        id: sanitizeText(r.id, 40) || `resf-${Date.now()}-${i}`,
        name: cleanName,
        rarity: r.rarity ?? codex?.rarity ?? 'SSR',
        position: r.position ?? codex?.position ?? '中排',
        level: r.level ?? 1,
        resonance: r.resonance ?? 0,
        awakening: r.awakening ?? 0,
        weapon: sanitizeText(r.weapon ?? eq.weapon, 48) || '未配置',
        armor: sanitizeText(r.armor ?? eq.armor, 48) || '未配置',
        accessory: sanitizeText(r.accessory ?? eq.accessory, 48) || '未配置',
        affixNote: sanitizeText(r.affixNote ?? eq.affixNote, 120),
        teamRole: sanitizeText(r.teamRole ?? r.note, 80) || codex?.tags.slice(0, 3).join('／') || '由 JSON 批量匯入',
      },
      i
    );
    if (entry) crew.push(entry);
  }

  if (crew.length === 0) {
    warnings.push('未解析到任何有效雷索納斯乘員條目');
  }

  return {
    gameId: 'resonance',
    detectedFormatLabel: '雷索納斯 Fribbels 風格 JSON（自動對齊 44 乘員圖鑑）',
    resonanceCrew: crew,
    summary: {
      characterCount: crew.length,
      gearCount: crew.reduce(
        (acc, c) =>
          acc +
          (c.weapon !== '未配置' ? 1 : 0) +
          (c.armor !== '未配置' ? 1 : 0) +
          (c.accessory !== '未配置' ? 1 : 0),
        0
      ),
      matchedCodexCount,
      warnings,
    },
  };
}

/**
 * Auto-detects & safely parses Fribbels Epic 7 Optimizer JSON
 * OR Tactics Codex Fribbels-style Star Savior / Resonance JSON.
 */
export function parseFribbelsStyleJson(
  rawText: string,
  expectedGameId?: GameId
): { ok: true; preview: FribbelsImportPreview } | { ok: false; error: string } {
  const parsed = safeJsonParse<Record<string, unknown>>(rawText, MAX_FRIBBELS_IMPORT_BYTES);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  const root = parsed.data;

  // 1. Explicit game tag detection
  const explicitGame = sanitizeText(root.game ?? root.gameId, 24) as GameId;

  // 2. Native Epic Seven Fribbels Optimizer JSON: { items: [...], heroes: [...] }
  const looksLikeE7Fribbels =
    explicitGame === 'epic-seven' ||
    Array.isArray(root.items) ||
    Array.isArray(root.heroes) ||
    Array.isArray(root.epicSevenHeroes) ||
    Array.isArray(root.epicSevenGear);

  const looksLikeStarSavior =
    explicitGame === 'star-savior' ||
    Array.isArray(root.units) ||
    Array.isArray(root.starSaviorRoster) ||
    Array.isArray(root.starSavior);

  const looksLikeResonance =
    explicitGame === 'resonance' ||
    Array.isArray(root.crew) ||
    Array.isArray(root.resonanceRoster) ||
    Array.isArray(root.resonance);

  // If user forced a game tab, prioritize matching that game first
  const targetGame: GameId | null =
    explicitGame === 'star-savior' || explicitGame === 'resonance' || explicitGame === 'epic-seven'
      ? explicitGame
      : expectedGameId === 'star-savior' && looksLikeStarSavior
        ? 'star-savior'
        : expectedGameId === 'resonance' && looksLikeResonance
          ? 'resonance'
          : expectedGameId === 'epic-seven' && looksLikeE7Fribbels
            ? 'epic-seven'
            : looksLikeE7Fribbels
              ? 'epic-seven'
              : looksLikeStarSavior
                ? 'star-savior'
                : looksLikeResonance
                  ? 'resonance'
                  : null;

  if (!targetGame) {
    return {
      ok: false,
      error:
        '無法辨識匯入格式：請使用第七史詩 Fribbels JSON（含 items / heroes），或星之拯救者（units）／雷索納斯（crew）交換格式。',
    };
  }

  if (targetGame === 'star-savior') {
    const rawUnits = (root.units ?? root.starSaviorRoster ?? root.starSavior) as unknown;
    if (!Array.isArray(rawUnits) || rawUnits.length === 0) {
      return { ok: false, error: '星之拯救者匯入檔缺少非空的 units 角色陣列' };
    }
    const preview = parseStarSaviorFribbels(rawUnits);
    if (preview.summary.characterCount === 0) {
      return { ok: false, error: '未解析到有效的星之拯救者角色（每筆須包含 name 欄位）' };
    }
    return { ok: true, preview };
  }

  if (targetGame === 'resonance') {
    const rawCrew = (root.crew ?? root.resonanceRoster ?? root.resonance) as unknown;
    if (!Array.isArray(rawCrew) || rawCrew.length === 0) {
      return { ok: false, error: '雷索納斯匯入檔缺少非空的 crew 乘員陣列' };
    }
    const preview = parseResonanceFribbels(rawCrew);
    if (preview.summary.characterCount === 0) {
      return { ok: false, error: '未解析到有效的雷索納斯乘員（每筆須包含 name 欄位）' };
    }
    return { ok: true, preview };
  }

  // Epic Seven Fribbels parsing
  const rawItems = (root.items ?? root.epicSevenGear ?? []) as unknown[];
  const rawHeroes = (root.heroes ?? root.epicSevenHeroes ?? []) as unknown[];

  const gearList: EpicSevenGearPiece[] = [];
  const gearByOwner = new Map<string, EpicSevenGearPiece[]>();
  const warnings: string[] = [];

  if (Array.isArray(rawItems)) {
    if (rawItems.length > 600) {
      warnings.push(`偵測到 ${rawItems.length} 件裝備，為維持瀏覽器流暢度已安全擷取前 600 件`);
    }
    for (let i = 0; i < Math.min(rawItems.length, 600); i += 1) {
      const piece = parseFribbelsE7Item(rawItems[i], i);
      if (piece) {
        gearList.push(piece);
        if (piece.equippedBy && piece.equippedBy !== '倉庫') {
          const arr = gearByOwner.get(piece.equippedBy) ?? [];
          arr.push(piece);
          gearByOwner.set(piece.equippedBy, arr);
        }
      }
    }
  }

  const heroesList: EpicSevenHero[] = [];
  let matchedCodexCount = 0;
  if (Array.isArray(rawHeroes)) {
    for (let i = 0; i < Math.min(rawHeroes.length, 250); i += 1) {
      const res = parseFribbelsE7Hero(rawHeroes[i], i, gearByOwner);
      if (res) {
        heroesList.push(res.hero);
        if (res.matchedCodex) matchedCodexCount += 1;
      }
    }
  }

  if (heroesList.length === 0 && gearList.length === 0) {
    return { ok: false, error: '未在 Fribbels JSON 中解析到有效的英雄（heroes）或裝備（items）資料' };
  }

  const avgEquipmentScore =
    gearList.length > 0
      ? Math.round(
          (gearList.reduce((acc, g) => acc + calculateE7GearScore(g).equipmentScoreEst, 0) /
            gearList.length) *
            10
        ) / 10
      : undefined;

  return {
    ok: true,
    preview: {
      gameId: 'epic-seven',
      detectedFormatLabel: '第七史詩 Fribbels Optimizer 原生 JSON（自動繁中化＋ES 評分）',
      epicSevenHeroes: heroesList,
      epicSevenGear: gearList,
      summary: {
        characterCount: heroesList.length,
        gearCount: gearList.length,
        avgEquipmentScore,
        matchedCodexCount,
        warnings,
      },
    },
  };
}

export function buildFribbelsSampleJson(gameId: GameId): string {
  if (gameId === 'epic-seven') {
    return JSON.stringify(
      {
        heroes: [
          {
            name: 'Empyrean Ilynav',
            attribute: 'light',
            role: 'knight',
            artifactName: 'Elbris Ritual Sword',
            atk: 1650,
            hp: 26500,
            def: 1580,
            spd: 175,
            cr: 92,
            cd: 265,
            eff: 0,
            res: 45,
          },
          {
            name: 'Fenne',
            attribute: 'ice',
            role: 'soulweaver',
            artifactName: 'Daydream Joker',
            atk: 2300,
            hp: 20800,
            def: 1220,
            spd: 172,
            cr: 70,
            cd: 295,
            eff: 0,
            res: 0,
          },
        ],
        items: [
          {
            gear: 'Weapon',
            set: 'DestructionSet',
            level: 90,
            enhance: 15,
            main: { type: 'Attack', value: 525 },
            substats: [
              { type: 'HealthPercent', value: 18 },
              { type: 'CriticalHitChancePercent', value: 14 },
              { type: 'CriticalHitDamagePercent', value: 16 },
              { type: 'Speed', value: 10 },
            ],
            equippedByName: 'Empyrean Ilynav',
          },
          {
            gear: 'Boots',
            set: 'SpeedSet',
            level: 90,
            enhance: 15,
            main: { type: 'Speed', value: 45 },
            substats: [
              { type: 'HealthPercent', value: 22 },
              { type: 'DefensePercent', value: 15 },
              { type: 'CriticalHitDamagePercent', value: 14 },
              { type: 'EffectResistancePercent', value: 8 },
            ],
            equippedByName: 'Fenne',
          },
        ],
      },
      null,
      2
    );
  }

  if (gameId === 'star-savior') {
    return JSON.stringify(
      {
        format: 'tactics-codex-fribbels-v1',
        game: 'star-savior',
        units: [
          {
            name: '阿莫拉',
            stars: 2,
            maxed: false,
            starArchive: '星辰檔案 S+（攻爆貫穿）',
            gearSet: '破滅 + 暴率套',
            atk: 3680,
            spd: 112,
            critRate: 96,
            critDmg: 275,
            coreNote: '星穹二隊主核，已升 2★',
          },
          {
            name: '女僕·瑟萊絲',
            stars: 1,
            maxed: false,
            starArchive: '星辰檔案 A+（速度命中）',
            gearSet: '速度 + 命中套',
            atk: 3210,
            spd: 128,
            critRate: 85,
            critDmg: 230,
            coreNote: '新抽到！待補齊星穹破韌配速',
          },
        ],
      },
      null,
      2
    );
  }

  return JSON.stringify(
    {
      format: 'tactics-codex-fribbels-v1',
      game: 'resonance',
      crew: [
        {
          name: '星花',
          level: 60,
          resonance: 5,
          awakening: 0,
          equipment: {
            weapon: '繁星共振法杖',
            armor: '行車防護服',
            accessory: '列車長懷錶（回費詞條）',
            affixNote: '優先堆疊回費＋開局過牌詞條',
          },
          teamRole: '一隊 S1 自選核心（繁星全牌 -1 費）',
        },
        {
          name: '森林之外·小紅帽',
          level: 60,
          resonance: 5,
          awakening: 1,
          equipment: {
            weapon: '猩紅巨斧（紅卡增傷）',
            armor: '耐火重甲',
            accessory: '暗傷徽章',
            affixNote: '攻擊力＋紅卡傷＋暗傷詞條',
          },
          teamRole: '一隊主 C（32,000% 無視防禦暗傷）',
        },
      ],
    },
    null,
    2
  );
}

export function exportGameFribbelsJson(gameId: GameId, account: AccountState): string {
  if (gameId === 'star-savior') {
    return JSON.stringify(
      {
        format: 'tactics-codex-fribbels-v1',
        game: 'star-savior',
        exportedAt: new Date().toISOString(),
        units: account.starSaviorRoster,
      },
      null,
      2
    );
  }
  if (gameId === 'resonance') {
    return JSON.stringify(
      {
        format: 'tactics-codex-fribbels-v1',
        game: 'resonance',
        exportedAt: new Date().toISOString(),
        crew: account.resonanceRoster,
      },
      null,
      2
    );
  }
  return JSON.stringify(
    {
      format: 'tactics-codex-fribbels-v1',
      game: 'epic-seven',
      exportedAt: new Date().toISOString(),
      heroes: account.epicSevenHeroes,
      items: account.epicSevenGear,
    },
    null,
    2
  );
}
