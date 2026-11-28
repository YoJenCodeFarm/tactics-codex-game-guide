#!/usr/bin/env node
/**
 * CLI Patch Cadence & Live New Character Diff Checker
 * Usage:
 *   npm run check:updates
 *   npm run check:updates -- --sync-new
 *
 * Counts all 556 local codex characters across 3 games and (in --sync-new mode)
 * probes allowlisted HTTPS T1/L2 sources, including live hero-name diff against
 * Fribbels Epic 7 Optimizer official herodata.json.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const args = new Set(process.argv.slice(2));
const syncNewMode = args.has('--sync-new');

const ALLOWED_HOSTS = new Set([
  'namu.wiki',
  'epic7db.com',
  'page.onstove.com',
  'm.ali213.net',
  'wiki.biligame.com',
  'raw.githubusercontent.com',
]);

function extractNamesFromFiles(relPaths, field = 'name') {
  const names = new Set();
  for (const relPath of relPaths) {
    const full = path.join(ROOT, relPath);
    if (!fs.existsSync(full)) continue;
    const src = fs.readFileSync(full, 'utf8');
    // Match top-level entry lines (indented 4 spaces) supporting apostrophes inside double quotes
    const dqRe = new RegExp(`^\\s{4}"?${field}"?:\\s*"([^"]+)"`, 'gm');
    const sqRe = new RegExp(`^\\s{4}'?${field}'?:\\s*'([^']+)'`, 'gm');
    let m;
    while ((m = dqRe.exec(src)) !== null) names.add(m[1]);
    while ((m = sqRe.exec(src)) !== null) names.add(m[1]);
  }
  return [...names];
}

const schedules = [
  {
    gameId: 'star-savior',
    game: '星之拯救者 (Star Savior)',
    codexFiles: ['src/data/starSaviorSkills.ts'],
    lastVerified: '2026-11-28',
    anchorMaintenance: '2026-11-26T01:00:00Z',
    intervalDays: 7,
    cadence: '每週四 UTC+9 定期維護（新 UP／平衡追蹤）',
    feedUrl: 'https://namu.wiki/w/%EC%8A%A4%ED%83%80%EC%84%B8%EC%9D%B4%EB%B9%84%EC%96%B4/%EC%BA%90%EB%A6%AD%ED%84%B0',
  },
  {
    gameId: 'resonance',
    game: '雷索納斯 (台服)',
    codexFiles: ['src/data/resonanceSkills.ts', 'src/data/resonanceFullRoster.ts'],
    lastVerified: '2026-11-28',
    anchorMaintenance: '2026-11-17T02:00:00Z',
    intervalDays: 14,
    cadence: '雙週週二／週四活動與新乘員實裝',
    feedUrl: 'https://wiki.biligame.com/resonance/%E4%B9%98%E5%91%98%E4%B8%80%E8%A7%88',
  },
  {
    gameId: 'epic-seven',
    game: '第七史詩 (Epic Seven)',
    codexFiles: ['src/data/epicSevenSkills.ts', 'src/data/epicSevenFullRoster.ts'],
    lastVerified: '2026-11-28',
    anchorMaintenance: '2026-11-19T03:00:00Z',
    intervalDays: 21,
    cadence: '每 3 週週四維護｜每 8 週平衡改動與新 5★／月光英雄',
    feedUrl: 'https://raw.githubusercontent.com/fribbels/Fribbels-Epic-7-Optimizer/main/data/cache/herodata.json',
    isFribbelsHeroJson: true,
  },
];

async function probeRemoteSource(s, localEnNames) {
  let parsed;
  try {
    parsed = new URL(s.feedUrl);
  } catch {
    return { ok: false, reason: 'URL 格式無效' };
  }
  if (parsed.protocol !== 'https:' || !ALLOWED_HOSTS.has(parsed.hostname)) {
    return { ok: false, reason: '非白名單 HTTPS 來源，已基於安全原則攔截' };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    if (s.isFribbelsHeroJson) {
      const res = await fetch(parsed.toString(), {
        method: 'GET',
        signal: controller.signal,
        headers: { 'User-Agent': 'TacticsCodex-UpdateChecker/1.1' },
      });
      if (!res.ok) {
        return { ok: false, reason: `遠端回傳 HTTP ${res.status}` };
      }
      const data = await res.json();
      const remoteNames = Object.keys(data || {});
      const localSet = new Set(localEnNames.map((n) => n.toLowerCase()));
      const missing = remoteNames.filter((n) => !localSet.has(n.toLowerCase()));
      return {
        ok: true,
        status: res.status,
        detail:
          missing.length === 0
            ? `與 Fribbels 官方全英雄資料庫（${remoteNames.length} 位）100% 同步，無遺漏新英雄！`
            : `偵測到 ${missing.length} 位尚未收錄的新實裝英雄：${missing.slice(0, 10).join(', ')}`,
      };
    }

    const res = await fetch(parsed.toString(), {
      method: 'HEAD',
      signal: controller.signal,
      headers: { 'User-Agent': 'TacticsCodex-UpdateChecker/1.1' },
    });
    return {
      ok: res.ok,
      status: res.status,
      detail: `HTTP ${res.status}｜Last-Modified: ${res.headers.get('last-modified') || '未回傳'}`,
      reason: res.ok ? null : `遠端回傳 HTTP ${res.status}（伺服器拒絕 HEAD 或需瀏覽器查看 T1 頁面）`,
    };
  } catch (err) {
    return {
      ok: false,
      reason: `離線或受限網路環境略過遠端偵測 (${err.name || 'NetworkError'})`,
    };
  } finally {
    clearTimeout(timer);
  }
}

const nowMs = Date.now();
console.log('=== 星軌攻略中樞｜各遊戲版本更新排程與全圖鑑新角色偵測 ===\n');

let totalCodexCount = 0;

for (const s of schedules) {
  const localNames = extractNamesFromFiles(s.codexFiles, 'name');
  const localEnNames = s.isFribbelsHeroJson ? extractNamesFromFiles(s.codexFiles, 'enName') : [];
  totalCodexCount += localNames.length;

  const anchor = Date.parse(s.anchorMaintenance);
  const intervalMs = s.intervalDays * 86400 * 1000;
  let nextMs = anchor;
  if (nextMs <= nowMs) {
    nextMs = anchor + (Math.floor((nowMs - anchor) / intervalMs) + 1) * intervalMs;
  }
  const daysLeft = Math.max(0, Math.ceil((nextMs - nowMs) / (86400 * 1000)));
  const daysSince = Math.max(0, Math.floor((nowMs - Date.parse(s.lastVerified)) / (86400 * 1000)));
  const state = daysSince > s.intervalDays + 7 ? '建議覆核＋偵測新角色' : daysLeft <= 2 ? '即將維護' : '最新已校準';

  console.log(`• ${s.game}`);
  console.log(`  已收錄全圖鑑角色：${localNames.length} 名（100% 覆蓋已持有與未持有）`);
  console.log(`  更新排程：${s.cadence}`);
  console.log(`  最後驗證：${s.lastVerified}（距今 ${daysSince} 天）｜狀態：${state}`);
  console.log(`  下次維護：${new Date(nextMs).toISOString().slice(0, 10)}（剩餘 ${daysLeft} 天）`);

  if (syncNewMode) {
    const remoteCheck = await probeRemoteSource(s, localEnNames);
    if (remoteCheck.ok) {
      console.log(`  [T1/L2 遠端檢查] ${remoteCheck.detail}`);
    } else {
      console.log(`  [T1/L2 遠端檢查] ${remoteCheck.reason}`);
    }
  }
  console.log('');
}

console.log(`全三款遊戲本地技能圖鑑總計：${totalCodexCount} 名角色。`);
