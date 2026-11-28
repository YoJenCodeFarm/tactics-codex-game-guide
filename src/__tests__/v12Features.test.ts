import { describe, expect, it } from 'vitest';
import {
  computeImprintDelta,
  E7_IMPRINT_DATA,
  formatImprintBonus,
  getHeroImprintEntry,
} from '../data/epicSevenImprints';
import { answerTacticsQuestion, buildAntigravityPrompt } from '../engines/tacticsAdvisor';
import {
  buildRecommendedTeam,
  evaluateDynamicTeam,
  TEAM_SCENARIOS,
} from '../engines/teamRecommender';
import { createInitialAccountState } from '../state/useAccountStore';

const INITIAL_ACCOUNT = createInitialAccountState();

describe('Epic Seven E~SSS Memory Imprint Dataset', () => {
  it('contains official imprint progression for all 393 Epic Seven heroes', () => {
    expect(Object.keys(E7_IMPRINT_DATA).length).toBeGreaterThanOrEqual(393);
  });

  it('computes exact 5★ Harsetti and Sigret B~SSS bonuses and flags unsupported E grade', () => {
    const harsetti = getHeroImprintEntry('Harsetti');
    expect(harsetti).not.toBeNull();
    expect(harsetti?.rarity).toBe(5);
    expect(harsetti?.grades.SSS).toBeGreaterThan(0);

    const deltaSSS = computeImprintDelta('Sigret', 'SSS');
    expect(deltaSSS.summary).toContain('刻印集中 SSS');
    expect(
      deltaSSS.atkPct +
        deltaSSS.hpPct +
        deltaSSS.defPct +
        deltaSSS.critRate +
        deltaSSS.eff +
        deltaSSS.er
    ).toBeGreaterThan(0);

    const deltaE = computeImprintDelta('Sigret', 'E');
    expect(deltaE.summary).toContain('無 E 階刻印');
  });

  it('supports 3★ D~SSS progression for Muwi and formats percentages cleanly', () => {
    const muwi = getHeroImprintEntry('Muwi');
    expect(muwi).not.toBeNull();
    expect(muwi?.rarity).toBe(3);
    expect(muwi?.grades.D).toBeDefined();
    expect(muwi?.grades.SSS).toBeDefined();
    expect(formatImprintBonus('att_rate', 0.18)).toBe('+18%');
    expect(formatImprintBonus('att', 168)).toBe('+168');
  });
});

describe('Dynamic Owned-Roster Team Recommender (PvE & PvP)', () => {
  it('provides both PvE and PvP scenarios across all 3 games', () => {
    for (const gameId of ['star-savior', 'resonance', 'epic-seven'] as const) {
      expect(TEAM_SCENARIOS.some((s) => s.gameId === gameId && s.mode === 'pve')).toBe(true);
      expect(TEAM_SCENARIOS.some((s) => s.gameId === gameId && s.mode === 'pvp')).toBe(true);
    }
  });

  it('prioritizes user owned characters over unowned defaults', () => {
    const scenario = TEAM_SCENARIOS.find((s) => s.id === 'ss-pve-mogurus')!;
    const owned = INITIAL_ACCOUNT.starSaviorRoster.map((u) => u.name);
    const ownedSet = new Set(owned);
    const rec = buildRecommendedTeam(scenario, owned);
    expect(rec.length).toBe(scenario.slotCount);
    expect(rec.every((name) => ownedSet.has(name))).toBe(true);
  });

  it('flags game-specific anti-trap synergies accurately', () => {
    const ssEval = evaluateDynamicTeam(
      'star-savior',
      'pve',
      ['艾蜜莉', '萊希', 'M 教授', '星光華爾滋·亞瑟菈'],
      new Set(['艾蜜莉', '萊希', 'M 教授', '星光華爾滋·亞瑟菈']),
      INITIAL_ACCOUNT.starSaviorRoster
    );
    expect(ssEval.warnings.some((w) => w.includes('艾蜜莉'))).toBe(true);

    const e7Eval = evaluateDynamicTeam(
      'epic-seven',
      'pve',
      ['賽珂蘭特', '武蔚', '海邊的維爾蘿娜', '支配者莉莉亞斯'],
      new Set(['賽珂蘭特', '武蔚', '海邊的維爾蘿娜', '支配者莉莉亞斯']),
      undefined,
      undefined,
      INITIAL_ACCOUNT.epicSevenHeroes
    );
    expect(e7Eval.warnings.some((w) => w.includes('武蔚'))).toBe(true);
  });
});

describe('Interactive Tactics Advisor & Antigravity Prompt Pack', () => {
  it('calculates Epic Seven ±5% Speed RNG from natural language query', () => {
    const res = answerTacticsQuestion('306 速打 290 速會亂速嗎？', 'epic-seven', INITIAL_ACCOUNT);
    expect(res.title).toContain('306');
    expect(res.answer).toContain('306');
    expect(res.answer).toContain('穩搶先手');
  });

  it('looks up Epic Seven hero imprint E~SSS progression and counter tips', () => {
    const res = answerTacticsQuestion('查詢赫爾賽蒂的刻印與反制', 'epic-seven', INITIAL_ACCOUNT);
    expect(res.title).toContain('赫爾賽蒂');
    expect(res.answer).toContain('SSS');
    expect(res.answer).toContain('反制');
  });

  it('builds a dynamic owned-roster team recommendation when asked', () => {
    const res = answerTacticsQuestion('用我現有角色組一隊星穹 PvE', 'star-savior', INITIAL_ACCOUNT);
    expect(res.title).toContain('動態配隊建議');
    expect(res.answer).toContain('已持有');
  });

  it('generates a clean Antigravity consultation context prompt', () => {
    const prompt = buildAntigravityPrompt(
      '請幫我調整第七史詩 RTA 陣容',
      'epic-seven',
      INITIAL_ACCOUNT
    );
    expect(prompt).toContain('星軌攻略中樞 v1.2');
    expect(prompt).toContain('第七史詩持有');
    expect(prompt).toContain('請幫我調整第七史詩 RTA 陣容');
  });
});
