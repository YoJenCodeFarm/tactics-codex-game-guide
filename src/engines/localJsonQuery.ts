import { parseFribbelsStyleJson, type FribbelsImportPreview } from './fribbelsImporter';
import { safeJsonParse, sanitizeText } from '../security/sanitize';
import { validateAccountState } from '../security/schema';

export type LocalJsonFormat =
  | 'fribbels-e7'
  | 'tactics-codex-game'
  | 'tactics-codex-backup'
  | 'game-data'
  | 'invalid';

export interface LocalJsonClassification {
  format: LocalJsonFormat;
  formatLabel: string;
  canImport: boolean;
  importKind: 'none' | 'fribbels' | 'full-backup';
  topKeys: string[];
  summary: string;
  parsedData: unknown;
  fribbelsPreview?: FribbelsImportPreview;
}

export interface JsonQueryMatch {
  path: string;
  key: string;
  valueType: string;
  valuePreview: string;
}

export function classifyLocalJson(rawText: string): LocalJsonClassification {
  const parsed = safeJsonParse(rawText);
  if (!parsed.ok) {
    return {
      format: 'invalid',
      formatLabel: '非標準 JSON（無法解析）',
      canImport: false,
      importKind: 'none',
      topKeys: [],
      summary: parsed.error || 'JSON 格式錯誤或包含不安全結構',
      parsedData: null,
    };
  }

  const data = parsed.data;
  const isObj = data !== null && typeof data === 'object' && !Array.isArray(data);
  const topKeys = isObj
    ? Object.keys(data as Record<string, unknown>).slice(0, 12)
    : Array.isArray(data)
      ? [`Array[${data.length}]`]
      : [typeof data];

  // 1. Check full Tactics Codex account backup
  if (isObj) {
    const rec = data as Record<string, unknown>;
    if (
      rec.schemaVersion === 1 &&
      (Array.isArray(rec.starSaviorRoster) ||
        Array.isArray(rec.resonanceRoster) ||
        Array.isArray(rec.epicSevenHeroes))
    ) {
      const validated = validateAccountState(data, {
        schemaVersion: 1,
        lastSavedAt: '',
        starSaviorRoster: [],
        resonanceRoster: [],
        epicSevenHeroes: [],
        epicSevenGear: [],
        patchOverrides: {},
        customCodex: [],
      });
      if (validated.ok) {
        const st = validated.state;
        return {
          format: 'tactics-codex-backup',
          formatLabel: '星軌攻略完整備份檔',
          canImport: true,
          importKind: 'full-backup',
          topKeys,
          summary: `包含星救 ${st.starSaviorRoster.length} 名、雷索 ${st.resonanceRoster.length} 名、七史 ${st.epicSevenHeroes.length} 位英雄與 ${st.epicSevenGear.length} 件裝備`,
          parsedData: data,
        };
      }
    }
  }

  // 2. Check Fribbels E7 or Tactics Codex Single-Game JSON
  const frib = parseFribbelsStyleJson(rawText);
  if (frib.ok) {
    const isNativeFribbels = frib.preview.detectedFormatLabel.includes('Fribbels');
    return {
      format: isNativeFribbels ? 'fribbels-e7' : 'tactics-codex-game',
      formatLabel: isNativeFribbels ? 'Fribbels 原生匯出檔' : '單遊戲標準匯入檔',
      canImport: true,
      importKind: 'fribbels',
      topKeys,
      summary: `${frib.preview.detectedFormatLabel}｜偵測角色 ${frib.preview.summary.characterCount} 名、裝備 ${frib.preview.summary.gearCount} 件`,
      parsedData: data,
      fribbelsPreview: frib.preview,
    };
  }

  // 3. Generic game JSON (config / manifest / table / save)
  let detailSummary = '';
  if (Array.isArray(data)) {
    detailSummary = `JSON 陣列（共 ${data.length.toLocaleString()} 筆資料）`;
  } else if (isObj) {
    const keyCount = Object.keys(data as Record<string, unknown>).length;
    detailSummary = `JSON 物件（頂層 ${keyCount} 個鍵：${topKeys.slice(0, 6).join(', ')}${keyCount > 6 ? '…' : ''}）`;
  } else {
    detailSummary = `JSON 純值（${typeof data}）`;
  }

  return {
    format: 'game-data',
    formatLabel: '一般遊戲資料／設定 JSON',
    canImport: false,
    importKind: 'none',
    topKeys,
    summary: detailSummary,
    parsedData: data,
  };
}

function summarizeValue(val: unknown): { valueType: string; valuePreview: string } {
  if (val === null) return { valueType: 'null', valuePreview: 'null' };
  if (typeof val === 'string') {
    const clean = sanitizeText(val, 140);
    return { valueType: 'string', valuePreview: `"${clean}"` };
  }
  if (typeof val === 'number' || typeof val === 'boolean') {
    return { valueType: typeof val, valuePreview: String(val) };
  }
  if (Array.isArray(val)) {
    return { valueType: `array(${val.length})`, valuePreview: `[Array · ${val.length} 項]` };
  }
  const keys = Object.keys(val as Record<string, unknown>);
  return {
    valueType: `object(${keys.length})`,
    valuePreview: `{ ${keys.slice(0, 5).join(', ')}${keys.length > 5 ? ', …' : ''} }`,
  };
}

export function queryJsonPaths(
  data: unknown,
  rawKeyword: string,
  maxResults = 150
): JsonQueryMatch[] {
  if (data === null || data === undefined) return [];
  const keyword = rawKeyword.trim().toLowerCase();
  const matches: JsonQueryMatch[] = [];
  const MAX_VISITED = 25000;
  let visited = 0;

  function visit(node: unknown, currentPath: string, keyName: string, depth: number) {
    if (matches.length >= maxResults || visited >= MAX_VISITED || depth > 14) return;
    visited += 1;

    const { valueType, valuePreview } = summarizeValue(node);
    const isPrimitive =
      node === null ||
      typeof node === 'string' ||
      typeof node === 'number' ||
      typeof node === 'boolean';

    if (!keyword) {
      // When keyword is empty, list top 2 levels so user immediately sees structure
      if (depth >= 1 && depth <= 2) {
        matches.push({ path: currentPath, key: keyName, valueType, valuePreview });
      }
    } else {
      const pathHit = currentPath.toLowerCase().includes(keyword);
      const keyHit = keyName.toLowerCase().includes(keyword);
      const valHit = isPrimitive && String(node).toLowerCase().includes(keyword);
      if (keyHit || valHit || (pathHit && isPrimitive)) {
        matches.push({ path: currentPath, key: keyName, valueType, valuePreview });
      }
    }

    if (matches.length >= maxResults) return;

    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i += 1) {
        visit(node[i], `${currentPath}[${i}]`, `[${i}]`, depth + 1);
        if (matches.length >= maxResults || visited >= MAX_VISITED) break;
      }
    } else if (node !== null && typeof node === 'object') {
      const entries = Object.entries(node as Record<string, unknown>);
      for (let i = 0; i < entries.length; i += 1) {
        const [k, v] = entries[i];
        const nextPath = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k)
          ? `${currentPath}.${k}`
          : `${currentPath}["${k}"]`;
        visit(v, nextPath, k, depth + 1);
        if (matches.length >= maxResults || visited >= MAX_VISITED) break;
      }
    }
  }

  visit(data, '$', '$', 0);
  return matches;
}

export function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
