import { clampNumber, sanitizeText } from './sanitize';

export type StarSaviorTier = 'SSS' | 'SS' | 'S' | 'A';
export type ResonanceRarity = 'SSR' | 'SR' | 'R';
export type GameId = 'star-savior' | 'resonance' | 'epic-seven';

export interface StarSaviorUnit {
  id: string;
  name: string;
  tag: string;
  element: string;
  role: string;
  tierPvE: StarSaviorTier;
  tierPvP: StarSaviorTier;
  stars: number; // 0 - 3
  maxed: boolean;
  starArchive: string;
  gearSet: string;
  atk: number;
  spd: number;
  critRate: number;
  critDmg: number;
  investTier: string;
  coreNote: string;
}

export interface ResonanceCrew {
  id: string;
  name: string;
  rarity: ResonanceRarity;
  position: '前排' | '中排' | '後排';
  level: number;
  resonance: number;
  awakening: number;
  weapon: string;
  armor: string;
  accessory: string;
  affixNote: string;
  teamRole: string;
}

export interface EpicSevenHero {
  id: string;
  name: string;
  element: '火焰' | '寒氣' | '自然' | '光明' | '黑暗';
  className: string;
  focus: 'PvE' | 'PvP' | '雙棲';
  imprint: string;
  artifact: string;
  sets: string;
  atk: number;
  hp: number;
  def: number;
  spd: number;
  critRate: number;
  critDmg: number;
  eff: number;
  er: number;
  note: string;
}

export interface EpicSevenGearPiece {
  id: string;
  slot: '武器' | '頭盔' | '鎧甲' | '項鍊' | '戒指' | '鞋子';
  setName: string;
  level: 85 | 88 | 90;
  enhance: number;
  mainStat: string;
  atkPct: number;
  hpPct: number;
  defPct: number;
  spd: number;
  critRate: number;
  critDmg: number;
  eff: number;
  er: number;
  equippedBy: string;
}

export interface PatchOverride {
  gameId: GameId;
  versionLabel: string;
  updatedAt: string; // YYYY-MM-DD
  summary: string;
  sourceTier: 'T1' | 'T2' | 'L1' | 'L2';
}

export interface CustomCodexCharacter {
  id: string;
  gameId: GameId;
  name: string;
  subLabel: string;
  elementOrPos: string;
  roleOrClass: string;
  tierPvE: string;
  tierPvP: string;
  releasePatch: string;
  passiveOrCore: string;
  s1: string;
  s2: string;
  s3: string;
  notes: string;
  addedAt: string;
}

export interface AccountState {
  schemaVersion: 1;
  lastSavedAt: string;
  starSaviorRoster: StarSaviorUnit[];
  resonanceRoster: ResonanceCrew[];
  epicSevenHeroes: EpicSevenHero[];
  epicSevenGear: EpicSevenGearPiece[];
  patchOverrides: Partial<Record<GameId, PatchOverride>>;
  customCodex: CustomCodexCharacter[];
}

const VALID_SS_TIERS = new Set<StarSaviorTier>(['SSS', 'SS', 'S', 'A']);
const VALID_RES_RARITY = new Set<ResonanceRarity>(['SSR', 'SR', 'R']);
const VALID_RES_POS = new Set(['前排', '中排', '後排']);
const VALID_E7_ELEM = new Set(['火焰', '寒氣', '自然', '光明', '黑暗']);
const VALID_E7_FOCUS = new Set(['PvE', 'PvP', '雙棲']);
const VALID_E7_SLOT = new Set(['武器', '頭盔', '鎧甲', '項鍊', '戒指', '鞋子']);
const VALID_GAME_IDS = new Set<GameId>(['star-savior', 'resonance', 'epic-seven']);
const VALID_SOURCE_TIERS = new Set(['T1', 'T2', 'L1', 'L2']);

export function validateStarSaviorUnit(raw: unknown, idx: number): StarSaviorUnit | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const name = sanitizeText(r.name, 40);
  if (!name) return null;
  const tierPvE = VALID_SS_TIERS.has(r.tierPvE as StarSaviorTier) ? (r.tierPvE as StarSaviorTier) : 'S';
  const tierPvP = VALID_SS_TIERS.has(r.tierPvP as StarSaviorTier) ? (r.tierPvP as StarSaviorTier) : 'S';
  return {
    id: sanitizeText(r.id, 40) || `ss-${idx}`,
    name,
    tag: sanitizeText(r.tag, 32),
    element: sanitizeText(r.element, 16) || '未知',
    role: sanitizeText(r.role, 16) || '突擊',
    tierPvE,
    tierPvP,
    stars: Math.round(clampNumber(r.stars, 0, 5, 0)),
    maxed: Boolean(r.maxed),
    starArchive: sanitizeText(r.starArchive, 60) || '待養成',
    gearSet: sanitizeText(r.gearSet, 60) || '攻爆 / 速度套',
    atk: Math.round(clampNumber(r.atk, 0, 99999, 3000)),
    spd: Math.round(clampNumber(r.spd, 50, 500, 120)),
    critRate: Math.round(clampNumber(r.critRate, 0, 100, 85)),
    critDmg: Math.round(clampNumber(r.critDmg, 100, 500, 220)),
    investTier: sanitizeText(r.investTier, 32) || '按需投入',
    coreNote: sanitizeText(r.coreNote, 200),
  };
}

export function validateResonanceCrew(raw: unknown, idx: number): ResonanceCrew | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const name = sanitizeText(r.name, 40);
  if (!name) return null;
  const rarity = VALID_RES_RARITY.has(r.rarity as ResonanceRarity) ? (r.rarity as ResonanceRarity) : 'R';
  const position = VALID_RES_POS.has(String(r.position)) ? (r.position as '前排' | '中排' | '後排') : '中排';
  return {
    id: sanitizeText(r.id, 40) || `res-${idx}`,
    name,
    rarity,
    position,
    level: Math.round(clampNumber(r.level, 1, 100, 1)),
    resonance: Math.round(clampNumber(r.resonance, 0, 5, 0)),
    awakening: Math.round(clampNumber(r.awakening, 0, 5, 0)),
    weapon: sanitizeText(r.weapon, 48) || '未配置',
    armor: sanitizeText(r.armor, 48) || '未配置',
    accessory: sanitizeText(r.accessory, 48) || '未配置',
    affixNote: sanitizeText(r.affixNote, 120),
    teamRole: sanitizeText(r.teamRole, 80),
  };
}

export function validateEpicSevenHero(raw: unknown, idx: number): EpicSevenHero | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const name = sanitizeText(r.name, 40);
  if (!name) return null;
  const element = VALID_E7_ELEM.has(String(r.element))
    ? (r.element as EpicSevenHero['element'])
    : '光明';
  const focus = VALID_E7_FOCUS.has(String(r.focus)) ? (r.focus as EpicSevenHero['focus']) : '雙棲';
  return {
    id: sanitizeText(r.id, 40) || `e7h-${idx}`,
    name,
    element,
    className: sanitizeText(r.className, 20) || '戰士',
    focus,
    imprint: sanitizeText(r.imprint, 16) || 'B',
    artifact: sanitizeText(r.artifact, 48) || '未裝備',
    sets: sanitizeText(r.sets, 48) || '速度 + 免疫',
    atk: Math.round(clampNumber(r.atk, 0, 20000, 3200)),
    hp: Math.round(clampNumber(r.hp, 0, 60000, 12000)),
    def: Math.round(clampNumber(r.def, 0, 6000, 1100)),
    spd: Math.round(clampNumber(r.spd, 80, 400, 220)),
    critRate: Math.round(clampNumber(r.critRate, 0, 100, 100)),
    critDmg: Math.round(clampNumber(r.critDmg, 150, 350, 260)),
    eff: Math.round(clampNumber(r.eff, 0, 400, 0)),
    er: Math.round(clampNumber(r.er, 0, 400, 0)),
    note: sanitizeText(r.note, 160),
  };
}

export function validateEpicSevenGear(raw: unknown, idx: number): EpicSevenGearPiece | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const slot = VALID_E7_SLOT.has(String(r.slot)) ? (r.slot as EpicSevenGearPiece['slot']) : '武器';
  const rawLevel = Number(r.level);
  const level: 85 | 88 | 90 = rawLevel === 88 || rawLevel === 90 ? rawLevel : 85;
  return {
    id: sanitizeText(r.id, 40) || `e7g-${idx}`,
    slot,
    setName: sanitizeText(r.setName, 24) || '速度套',
    level,
    enhance: Math.round(clampNumber(r.enhance, 0, 15, 15)),
    mainStat: sanitizeText(r.mainStat, 24) || '攻擊力',
    atkPct: Math.round(clampNumber(r.atkPct, 0, 60, 0)),
    hpPct: Math.round(clampNumber(r.hpPct, 0, 60, 0)),
    defPct: Math.round(clampNumber(r.defPct, 0, 60, 0)),
    spd: Math.round(clampNumber(r.spd, 0, 35, 0)),
    critRate: Math.round(clampNumber(r.critRate, 0, 40, 0)),
    critDmg: Math.round(clampNumber(r.critDmg, 0, 50, 0)),
    eff: Math.round(clampNumber(r.eff, 0, 60, 0)),
    er: Math.round(clampNumber(r.er, 0, 60, 0)),
    equippedBy: sanitizeText(r.equippedBy, 40) || '倉庫',
  };
}

export function validatePatchOverride(raw: unknown): PatchOverride | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (!VALID_GAME_IDS.has(r.gameId as GameId)) return null;
  const versionLabel = sanitizeText(r.versionLabel, 60);
  const updatedAt = sanitizeText(r.updatedAt, 20);
  if (!versionLabel || !/^\d{4}-\d{2}-\d{2}$/.test(updatedAt)) return null;
  const sourceTier = VALID_SOURCE_TIERS.has(String(r.sourceTier))
    ? (r.sourceTier as PatchOverride['sourceTier'])
    : 'T1';
  return {
    gameId: r.gameId as GameId,
    versionLabel,
    updatedAt,
    summary: sanitizeText(r.summary, 240),
    sourceTier,
  };
}

export function validateCustomCodexCharacter(raw: unknown, idx: number): CustomCodexCharacter | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (!VALID_GAME_IDS.has(r.gameId as GameId)) return null;
  const name = sanitizeText(r.name, 48);
  if (!name) return null;
  const addedAtRaw = sanitizeText(r.addedAt, 24);
  const addedAt = /^\d{4}-\d{2}-\d{2}/.test(addedAtRaw)
    ? addedAtRaw.slice(0, 10)
    : new Date().toISOString().slice(0, 10);
  return {
    id: sanitizeText(r.id, 48) || `custom-${r.gameId}-${idx}`,
    gameId: r.gameId as GameId,
    name,
    subLabel: sanitizeText(r.subLabel, 48) || '新版本實裝',
    elementOrPos: sanitizeText(r.elementOrPos, 24) || '待補充',
    roleOrClass: sanitizeText(r.roleOrClass, 24) || '待補充',
    tierPvE: sanitizeText(r.tierPvE, 16) || 'S',
    tierPvP: sanitizeText(r.tierPvP, 16) || 'S',
    releasePatch: sanitizeText(r.releasePatch, 40) || '定期更新收錄',
    passiveOrCore: sanitizeText(r.passiveOrCore, 360) || '待官方實裝數據補齊',
    s1: sanitizeText(r.s1, 320) || '待官方實裝數據補齊',
    s2: sanitizeText(r.s2, 320) || '待官方實裝數據補齊',
    s3: sanitizeText(r.s3, 360) || '待官方實裝數據補齊',
    notes: sanitizeText(r.notes, 320),
    addedAt,
  };
}

export function validateCustomCodexPatchBatch(
  raw: unknown
): { ok: true; items: CustomCodexCharacter[] } | { ok: false; error: string } {
  let list: unknown[] | null = null;
  if (Array.isArray(raw)) {
    list = raw;
  } else if (raw && typeof raw === 'object' && Array.isArray((raw as Record<string, unknown>).characters)) {
    list = (raw as Record<string, unknown>).characters as unknown[];
  }
  if (!list || list.length === 0) {
    return { ok: false, error: '補丁格式須為非空陣列或 { "characters": [...] }' };
  }
  const items = list
    .slice(0, 100)
    .map((entry, idx) => validateCustomCodexCharacter(entry, idx))
    .filter((x): x is CustomCodexCharacter => x !== null);
  if (items.length === 0) {
    return { ok: false, error: '未解析到任何有效角色條目（須含 gameId 與 name）' };
  }
  return { ok: true, items };
}

export function validateAccountState(raw: unknown, fallback: AccountState): { ok: true; state: AccountState } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: '無效的帳號資產結構' };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.schemaVersion !== 1) {
    return { ok: false, error: '不支援的匯入檔版本 (需 schemaVersion: 1)' };
  }

  const ssList = Array.isArray(obj.starSaviorRoster)
    ? obj.starSaviorRoster.map(validateStarSaviorUnit).filter((x): x is StarSaviorUnit => x !== null)
    : fallback.starSaviorRoster;

  const resList = Array.isArray(obj.resonanceRoster)
    ? obj.resonanceRoster.map(validateResonanceCrew).filter((x): x is ResonanceCrew => x !== null)
    : fallback.resonanceRoster;

  const e7Heroes = Array.isArray(obj.epicSevenHeroes)
    ? obj.epicSevenHeroes.map(validateEpicSevenHero).filter((x): x is EpicSevenHero => x !== null)
    : fallback.epicSevenHeroes;

  const e7Gear = Array.isArray(obj.epicSevenGear)
    ? obj.epicSevenGear.map(validateEpicSevenGear).filter((x): x is EpicSevenGearPiece => x !== null)
    : fallback.epicSevenGear;

  const patchOverrides: Partial<Record<GameId, PatchOverride>> = {};
  if (obj.patchOverrides && typeof obj.patchOverrides === 'object') {
    for (const [k, v] of Object.entries(obj.patchOverrides as Record<string, unknown>)) {
      if (!VALID_GAME_IDS.has(k as GameId)) continue;
      const valid = validatePatchOverride(v);
      if (valid) patchOverrides[k as GameId] = valid;
    }
  }

  const customCodex = Array.isArray(obj.customCodex)
    ? obj.customCodex
        .slice(0, 200)
        .map(validateCustomCodexCharacter)
        .filter((x): x is CustomCodexCharacter => x !== null)
    : fallback.customCodex;

  return {
    ok: true,
    state: {
      schemaVersion: 1,
      lastSavedAt: new Date().toISOString(),
      starSaviorRoster: ssList,
      resonanceRoster: resList,
      epicSevenHeroes: e7Heroes,
      epicSevenGear: e7Gear,
      patchOverrides,
      customCodex,
    },
  };
}
