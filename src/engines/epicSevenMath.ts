/**
 * 《第七史詩 Epic Seven》官方拆包戰鬥機制與裝備評分計算引擎
 *
 * 1. 官方傷害公式:
 *    DMG = ((ATK * att_rate + flat_stat * flat_rate) * 1.871 * pow
 *           * (1 + skill_up + dmg_mod) * elem_mod * crit_mod)
 *          / ((DEF_eff / 300) + 1) * mitigation_mult
 *    註：白日夢小丑 (DDJ) 傷害 = TargetMaxHP * ddj% * pow * (1 + skill_up) * elem * crit / ((DEF_eff/300)+1)（不乘 1.871）
 *
 * 2. 開場 ±5% 速攻值 (CR) 亂速檢定:
 *    開局每位英雄獲得 0% ~ +5% 隨機起始 CR，保證先手門檻為 SPD_A >= SPD_B / 0.95 (約 1.0526x)
 *
 * 3. 效果命中 vs 效果抗性 (15% 絕對抵抗底線):
 *    ResistRate = clamp(max(15%, ER - EFF), 15%, 100%)
 *
 * 4. 裝備評分 (Gear Score / Equipment Score):
 *    GS = ATK% + HP% + DEF% + EFF + ER + CritDMG + 1.5 * CritRate + 2 * SPD
 *    ES (遊戲內裝備分數) ≈ GS + 強化/基礎加權 (參考實戰 +0 >= 27、+9 >= 55)
 */

export interface E7DamageInput {
  atk: number;
  atkBuff: 'none' | 'atk_up' | 'greater_atk_up' | 'atk_down';
  attRate: number; // e.g., 1.0, 1.8
  pow: number; // e.g., 1.0, 0.95
  flatStatValue: number; // e.g., HP or DEF for bruisers
  flatStatRate: number; // e.g., 0.12 for 12% MaxHP scaling
  skillEnhancePct: number; // e.g., 30 for +30% MolaGora
  dmgModPct: number; // Artifact / Rage / Torrent / Target (+15%)
  critDmgPct: number; // 150 - 350
  hitType: 'crit' | 'crush' | 'normal' | 'miss';
  elemAdvantage: boolean;
  targetDef: number;
  defBuff: 'none' | 'def_up' | 'def_break'; // +60% / -70%
  penetrationPct: number; // skill pen + Pen set (multiplicative stacking handled)
  penSetActive: boolean; // +15% single-target pen
  damageReductionPct: number; // e.g., Proof of Valor / Adamant
  damageSharePct: number; // e.g., Aurius 20% / Escort 30%
  ddjTargetHp: number; // optional PvE Boss Max HP for Daydream Joker
  ddjPct: number; // 0 or 3%
}

export interface E7DamageOutput {
  effectiveAtk: number;
  effectiveDef: number;
  totalPenPct: number;
  defMitigationRatio: number;
  skillDamage: number;
  ddjExtraDamage: number;
  totalDamage: number;
}

const E7_CONST = 1.871;

export function calculateE7Damage(input: E7DamageInput): E7DamageOutput {
  const atkMult =
    input.atkBuff === 'greater_atk_up'
      ? 1.75
      : input.atkBuff === 'atk_up'
        ? 1.5
        : input.atkBuff === 'atk_down'
          ? 0.5
          : 1.0;

  const effectiveAtk = input.atk * atkMult;

  const defStateMult =
    input.defBuff === 'def_up' ? 1.6 : input.defBuff === 'def_break' ? 0.3 : 1.0;

  // Penetration stacks multiplicatively: 1 - (1 - skillPen)*(1 - setPen)
  const skillPen = Math.min(100, Math.max(0, input.penetrationPct)) / 100;
  const setPen = input.penSetActive ? 0.15 : 0;
  const combinedPen = 1 - (1 - skillPen) * (1 - setPen);

  const effectiveDef = Math.max(0, input.targetDef * defStateMult * (1 - combinedPen));
  const defDivisor = effectiveDef / 300 + 1;

  const hitMult =
    input.hitType === 'crit'
      ? Math.max(150, Math.min(350, input.critDmgPct)) / 100
      : input.hitType === 'crush'
        ? 1.3
        : input.hitType === 'miss'
          ? 0.75
          : 1.0;

  const elemMult = input.elemAdvantage ? 1.1 : 1.0;
  const skillBonusMult = 1 + Math.max(0, input.skillEnhancePct) / 100;
  const dmgModMult = 1 + Math.max(0, input.dmgModPct) / 100;
  const mitigationMult =
    (1 - Math.min(80, Math.max(0, input.damageReductionPct)) / 100) *
    (1 - Math.min(80, Math.max(0, input.damageSharePct)) / 100);

  const rawBase = effectiveAtk * input.attRate + input.flatStatValue * input.flatStatRate;
  const skillDamage =
    (rawBase * E7_CONST * input.pow * skillBonusMult * dmgModMult * elemMult * hitMult * mitigationMult) /
    defDivisor;

  // DDJ does NOT multiply by 1.871, but scales with pow, skill enhance, elem, crit, and target DEF
  const ddjExtraDamage =
    input.ddjPct > 0 && input.ddjTargetHp > 0
      ? (input.ddjTargetHp * (input.ddjPct / 100) * input.pow * skillBonusMult * elemMult * hitMult * mitigationMult) /
        defDivisor
      : 0;

  return {
    effectiveAtk: Math.round(effectiveAtk),
    effectiveDef: Math.round(effectiveDef),
    totalPenPct: Number((combinedPen * 100).toFixed(1)),
    defMitigationRatio: Number((1 / defDivisor).toFixed(3)),
    skillDamage: Math.round(skillDamage),
    ddjExtraDamage: Math.round(ddjExtraDamage),
    totalDamage: Math.round(skillDamage + ddjExtraDamage),
  };
}

export interface E7SpeedRngResult {
  safeMinFastSpeed: number;
  guaranteedOutspeed: boolean;
  worstCaseCrAtFastTurn: number;
  speedGap: number;
  verdict: string;
}

export function calculateE7SpeedRng(fastSpeed: number, slowSpeed: number): E7SpeedRngResult {
  const safeFast = Math.max(1, fastSpeed);
  const safeSlow = Math.max(1, slowSpeed);
  // Worst case: slow unit starts at +5% CR (needs 95% CR), fast unit starts at 0% CR (needs 100% CR)
  // Fast reaches 100% in time T = 100 / fastSpeed. Slow CR at T = 5 + slowSpeed * (100 / fastSpeed)
  const worstCaseCrAtFastTurn = 5 + (safeSlow / safeFast) * 100;
  const safeMinFastSpeed = Math.ceil(safeSlow / 0.95);
  const guaranteedOutspeed = worstCaseCrAtFastTurn < 100;
  const speedGap = safeFast - safeSlow;

  const verdict = guaranteedOutspeed
    ? `安全先手：即使對手開局觸發 +5% 亂速，我方出手時對手最差僅達 ${worstCaseCrAtFastTurn.toFixed(1)}% 速攻值。`
    : `存在被亂速超車風險！若對手開局 +5% 亂速將達 ${worstCaseCrAtFastTurn.toFixed(1)}% 速攻值，建議先手至少拉至 ${safeMinFastSpeed} 速。`;

  return {
    safeMinFastSpeed,
    guaranteedOutspeed,
    worstCaseCrAtFastTurn: Number(worstCaseCrAtFastTurn.toFixed(1)),
    speedGap,
    verdict,
  };
}

export interface E7EffErResult {
  resistChancePct: number;
  landChancePct: number;
  hitFloor: boolean;
}

export function calculateE7EffEr(eff: number, er: number, skillProcPct = 100): E7EffErResult {
  const rawResist = er - eff;
  const resistChancePct = Math.min(100, Math.max(15, rawResist));
  const landChancePct = (Math.min(100, Math.max(0, skillProcPct)) / 100) * (100 - resistChancePct);
  return {
    resistChancePct: Number(resistChancePct.toFixed(1)),
    landChancePct: Number(landChancePct.toFixed(1)),
    hitFloor: rawResist <= 15,
  };
}

export interface E7GearScoreInput {
  atkPct: number;
  hpPct: number;
  defPct: number;
  spd: number;
  critRate: number;
  critDmg: number;
  eff: number;
  er: number;
  enhance: number;
}

export interface E7GearScoreResult {
  gearScore: number;
  equipmentScoreEst: number;
  grade: string;
  advice: string;
}

export function calculateE7GearScore(g: E7GearScoreInput): E7GearScoreResult {
  const gs =
    g.atkPct +
    g.hpPct +
    g.defPct +
    g.eff +
    g.er +
    g.critDmg * 1.14 +
    g.critRate * 1.6 +
    g.spd * 2.0;

  // In-game Equipment Score (ES) adds ~24-28 base on +15 Lv85/90 relative to raw substat GS
  const baseOffset = Math.round((g.enhance / 15) * 26);
  const equipmentScoreEst = Math.round(gs + baseOffset);

  let grade = '過渡裝';
  let advice = '分數偏低，除非具備 16+ 高速詞條，否則建議萃取或當強化素材。';

  if (g.enhance === 0) {
    if (gs >= 27) {
      grade = '優質胚子（+0 ≥ 27）';
      advice = '符合 2026 實戰紅裝強化門檻，建議先強至 +6 / +9 觀察跳幅。';
    } else {
      grade = '普通胚子';
      advice = '若無 4 速詞條拚速度，建議省下強化石。';
    }
  } else if (g.enhance >= 15) {
    if (equipmentScoreEst >= 100) {
      grade = '傳說級頂配 (ES 100+)';
      advice = 'RTA 頂尖主力核心裝，重鑄至 90 級收益極高！';
    } else if (equipmentScoreEst >= 92) {
      grade = '高配實戰裝 (ES 92+)';
      advice = '適合主力 PvP / 陣地核心角色常駐配裝。';
    } else if (equipmentScoreEst >= 84) {
      grade = '標準可用裝 (ES 84+)';
      advice = '可配給 PvE 討伐 / 遠征 / 龜裂專用角色。';
    }
  } else if (equipmentScoreEst >= 55 && g.enhance <= 9) {
    grade = '達標潛力裝（+9 ≥ 55）';
    advice = '中段強化走勢良好，可繼續衝至 +15。';
  }

  return {
    gearScore: Number(gs.toFixed(1)),
    equipmentScoreEst,
    grade,
    advice,
  };
}
