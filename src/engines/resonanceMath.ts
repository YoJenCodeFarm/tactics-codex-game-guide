/**
 * 《雷索納斯 Resonance Solstice（台服）》費用循環、隊長技冷卻與乘區估算引擎
 * 基於 v8 定案版研究邏輯（2026/11/17 BLACK SOULS II 聯動基準）
 */

export interface ResonanceCycleInput {
  baseUltCooldownSec: number; // e.g., 30s for Little Red Riding Hood
  cdReductionPerCardSec: number; // e.g., 6s per card played
  cardsPlayedPer10Sec: number; // cycle speed from Starflower + Nayuta + Shizuru
  zeroCostCardsInHandCycle: number; // 0-cost generators (Singing, Nayuta 4x, Magician, TATAKAE)
  costGeneratedPerCycle: number; // e.g., Starflower Singing (+7), Shizuru resonance (+1), Ult (+1)
  costConsumedPerCycle: number; // e.g., Red Riding Hood Ult (5) + Meat Axe (2) + Masaki Emperor (2)
  hasStarflowerReduce: boolean; // 《繁星》全牌減 1 費
}

export interface ResonanceCycleOutput {
  effectiveUltCooldownSec: number;
  cardsNeededForInstantReset: number;
  netCostPerCycle: number;
  costSustainability: '充裕（高速永動）' | '平衡（穩定循環）' | '缺費（易卡手）';
}

export function calculateResonanceCycle(input: ResonanceCycleInput): ResonanceCycleOutput {
  const rateCardsPerSec = Math.max(0.1, input.cardsPlayedPer10Sec / 10);
  // Time t satisfies: t + (rate * t * cdRed) = baseCD => t = baseCD / (1 + rate * cdRed)
  const effectiveUltCooldownSec =
    input.baseUltCooldownSec / (1 + rateCardsPerSec * Math.max(0, input.cdReductionPerCardSec));

  const cardsNeededForInstantReset =
    input.cdReductionPerCardSec > 0
      ? Math.ceil(input.baseUltCooldownSec / input.cdReductionPerCardSec)
      : 0;

  const discountSavings = input.hasStarflowerReduce ? Math.max(2, Math.round(input.cardsPlayedPer10Sec * 0.5)) : 0;
  const netCostPerCycle = input.costGeneratedPerCycle + discountSavings - input.costConsumedPerCycle;

  const costSustainability =
    netCostPerCycle >= 2
      ? '充裕（高速永動）'
      : netCostPerCycle >= 0
        ? '平衡（穩定循環）'
        : '缺費（易卡手）';

  return {
    effectiveUltCooldownSec: Number(effectiveUltCooldownSec.toFixed(1)),
    cardsNeededForInstantReset,
    netCostPerCycle: Number(netCostPerCycle.toFixed(1)),
    costSustainability,
  };
}

export interface ResonanceDamageInput {
  baseAtk: number;
  skillMultiplierPct: number; // e.g., 32000% for Red Tragedy, 20000% for Katas
  redCardBonusPct: number; // e.g., Starflower +50%, Masaki Evil Fruit +50%
  holyCrownStacks: number; // 0-5 stacks, +10% each -> max +50%
  scarletMarkBonusPct: number; // 【赤痕】最終傷害加成
  vulnerabilityPct: number; // 易傷 (e.g., Masaki Abyss 15% per stack)
  iceShatterState: 'none' | '凍結' | '凍傷' | '冰封' | '封凍'; // Katas 斬裂實機實測增傷
  ignoreDef: boolean;
  enemyDefReductionPct: number;
}

export interface ResonanceDamageOutput {
  totalMultiplier: number;
  iceShatterBonusPct: number;
  estimatedSkillDamage: number;
}

const ICE_SHATTER_MAP: Record<ResonanceDamageInput['iceShatterState'], number> = {
  none: 0,
  凍結: 50,
  凍傷: 75,
  冰封: 100,
  封凍: 100,
};

export function calculateResonanceDamage(input: ResonanceDamageInput): ResonanceDamageOutput {
  const crownPct = Math.min(5, Math.max(0, input.holyCrownStacks)) * 10;
  const cardBucket = 1 + (input.redCardBonusPct + crownPct) / 100;
  const finalDmgBucket = 1 + Math.max(0, input.scarletMarkBonusPct) / 100;
  const vulnBucket = 1 + Math.max(0, input.vulnerabilityPct) / 100;
  const defFactor = input.ignoreDef ? 1 : Math.max(0.2, 1 - input.enemyDefReductionPct / 100);
  const iceShatterBonusPct = ICE_SHATTER_MAP[input.iceShatterState];

  const totalMultiplier = cardBucket * finalDmgBucket * vulnBucket * defFactor;
  const estimatedSkillDamage = input.baseAtk * (input.skillMultiplierPct / 100) * totalMultiplier;

  return {
    totalMultiplier: Number(totalMultiplier.toFixed(2)),
    iceShatterBonusPct,
    estimatedSkillDamage: Math.round(estimatedSkillDamage),
  };
}
