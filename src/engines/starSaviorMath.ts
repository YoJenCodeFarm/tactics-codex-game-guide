/**
 * 《星之拯救者 Star Savior》官方 NOA 戰鬥傷害與 DPT 核算引擎 (2026/11/12 基準)
 *
 * Final Damage = ATK_eff * SkillCoef * (1 + sum(DMG%) + CritDMG_bonus)
 *                * DEF_Mult(DEF_eff, Break%) * ElemMult
 * DEF_eff = DEF_base * (1 - DefDown%) * (1 - DefPen%)
 */

export interface StarSaviorCalcInput {
  baseAtk: number;
  atkPassivePct: number; // e.g., 15 for +15% passive
  atkBuffPct: number; // e.g., 30 for team +30% or 50 for Sera superior ATK buff
  skillCoefPct: number; // e.g., 325 for Swimsuit Smile S3 (115% + 70%*3)
  dmgBonusPct: number; // additive DMG% pool
  critDmgBonusPct: number; // bonus above 100%, e.g., 150 means 250% CritDMG (+150% bonus)
  isCrit: boolean;
  targetDef: number; // Cosmo Gate benchmark = 1800
  defDownPct: number; // e.g., 50 or 70
  defPenPct: number; // e.g., 20 for Amora, 25 for Tilia
  isBroken: boolean; // boss toughness broken
  breakBonusPct: number; // e.g., 30% extra on broken
  elemAdvantage: 'advantage' | 'neutral' | 'disadvantage';
  offTurnBonusPct: number; // extra off-turn follow-up / counter coef per turn
}

export interface StarSaviorCalcOutput {
  effectiveAtk: number;
  effectiveDef: number;
  defMultiplier: number;
  additivePool: number;
  elemMultiplier: number;
  singleHitDamage: number;
  totalTurnDamage: number;
  dptRatioVsClarissa: number;
  marginalAtkGainPct: number;
  marginalDmgGainPct: number;
  dilutionWarning: boolean;
}

// NOA standard defense curve constant calibrated for Lv.200 benchmark (DEF 1800)
const DEF_CONST = 1000;
// Baseline DPT reference: Blossom Clarissa (real-combat 150 EFF, DEF 1800, +30% team ATK)
const CLARISSA_BASELINE_DPT = 8850;

export function calculateStarSaviorDamage(input: StarSaviorCalcInput): StarSaviorCalcOutput {
  const effectiveAtk =
    input.baseAtk * (1 + input.atkPassivePct / 100) * (1 + input.atkBuffPct / 100);

  const clampedDefDown = Math.min(90, Math.max(0, input.defDownPct)) / 100;
  const clampedDefPen = Math.min(100, Math.max(0, input.defPenPct)) / 100;
  const effectiveDef = Math.max(0, input.targetDef * (1 - clampedDefDown) * (1 - clampedDefPen));

  // Nonlinear DEF mitigation multiplier + Break amplification
  const baseDefMult = DEF_CONST / (DEF_CONST + effectiveDef);
  const breakMult = input.isBroken ? 1 + Math.max(0, input.breakBonusPct) / 100 : 1;
  const defMultiplier = baseDefMult * breakMult;

  // Critical rule from NOA formula: DMG% and CritDMG_bonus share the SAME additive pool
  const critBonus = input.isCrit ? Math.max(0, input.critDmgBonusPct) / 100 : 0;
  const additivePool = 1 + Math.max(0, input.dmgBonusPct) / 100 + critBonus;

  const elemMultiplier =
    input.elemAdvantage === 'advantage'
      ? 1.2
      : input.elemAdvantage === 'disadvantage'
        ? 0.85
        : 1.0;

  const singleHitDamage =
    effectiveAtk * (input.skillCoefPct / 100) * additivePool * defMultiplier * elemMultiplier;

  const offTurnDamage =
    effectiveAtk * (input.offTurnBonusPct / 100) * additivePool * defMultiplier * elemMultiplier;

  const totalTurnDamage = singleHitDamage + offTurnDamage;
  const dptRatioVsClarissa = totalTurnDamage / CLARISSA_BASELINE_DPT;

  // Compare +10% additive DMG vs +10% ATK passive to highlight dilution
  const marginalDmgGainPct = (0.1 / additivePool) * 100;
  const marginalAtkGainPct = (0.1 / (1 + input.atkPassivePct / 100)) * 100;

  return {
    effectiveAtk: Math.round(effectiveAtk),
    effectiveDef: Math.round(effectiveDef),
    defMultiplier: Number(defMultiplier.toFixed(4)),
    additivePool: Number(additivePool.toFixed(2)),
    elemMultiplier,
    singleHitDamage: Math.round(singleHitDamage),
    totalTurnDamage: Math.round(totalTurnDamage),
    dptRatioVsClarissa: Number(dptRatioVsClarissa.toFixed(2)),
    marginalAtkGainPct: Number(marginalAtkGainPct.toFixed(2)),
    marginalDmgGainPct: Number(marginalDmgGainPct.toFixed(2)),
    dilutionWarning: additivePool >= 3.2,
  };
}
