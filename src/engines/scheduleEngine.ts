import type { GameId, PatchOverride } from '../security/schema';

export interface GameScheduleConfig {
  gameId: GameId;
  gameName: string;
  serverLabel: string;
  currentVersion: string;
  lastVerifiedDate: string; // YYYY-MM-DD
  cadenceLabel: string;
  maintenanceDayOfWeek: number; // 4 = Thursday
  maintenanceUtcHour: number;
  intervalDays: number; // 7 for weekly, 14 for biweekly, 21 for triweekly
  anchorMaintenanceDate: string; // YYYY-MM-DD known maintenance Thursday
  balancePatchNote: string;
  officialLinks: { label: string; url: string; tier: 'T1' | 'T2' | 'L1' | 'L2' }[];
  recentChangelog: { date: string; title: string; impact: string }[];
}

export interface ComputedScheduleStatus {
  effectiveVersion: string;
  effectiveUpdatedAt: string;
  nextMaintenanceIso: string;
  daysUntilMaintenance: number;
  daysSinceVerified: number;
  freshness: 'fresh' | 'due-soon' | 'stale';
  freshnessLabel: string;
}

export function computeScheduleStatus(
  config: GameScheduleConfig,
  override?: PatchOverride,
  now = new Date()
): ComputedScheduleStatus {
  const effectiveVersion = override?.versionLabel || config.currentVersion;
  const effectiveUpdatedAt = override?.updatedAt || config.lastVerifiedDate;

  const anchorMs = Date.parse(`${config.anchorMaintenanceDate}T${String(config.maintenanceUtcHour).padStart(2, '0')}:00:00Z`);
  const intervalMs = config.intervalDays * 24 * 60 * 60 * 1000;
  const nowMs = now.getTime();

  let nextMs = anchorMs;
  if (nextMs <= nowMs) {
    const cyclesPassed = Math.floor((nowMs - anchorMs) / intervalMs) + 1;
    nextMs = anchorMs + cyclesPassed * intervalMs;
  }

  const daysUntilMaintenance = Math.max(0, Math.ceil((nextMs - nowMs) / (24 * 60 * 60 * 1000)));
  const verifiedMs = Date.parse(`${effectiveUpdatedAt}T00:00:00Z`);
  const daysSinceVerified = Math.max(0, Math.floor((nowMs - verifiedMs) / (24 * 60 * 60 * 1000)));

  let freshness: ComputedScheduleStatus['freshness'] = 'fresh';
  let freshnessLabel = '最新已校準';

  if (daysSinceVerified > config.intervalDays + 7) {
    freshness = 'stale';
    freshnessLabel = '版本待覆核（超過維護週期）';
  } else if (daysUntilMaintenance <= 2) {
    freshness = 'due-soon';
    freshnessLabel = '即將例行維護';
  }

  return {
    effectiveVersion,
    effectiveUpdatedAt,
    nextMaintenanceIso: new Date(nextMs).toISOString().slice(0, 10),
    daysUntilMaintenance,
    daysSinceVerified,
    freshness,
    freshnessLabel,
  };
}
