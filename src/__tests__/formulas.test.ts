import { describe, expect, it } from 'vitest';
import {
  calculateE7Damage,
  calculateE7EffEr,
  calculateE7GearScore,
  calculateE7SpeedRng,
} from '../engines/epicSevenMath';
import { calculateResonanceCycle, calculateResonanceDamage } from '../engines/resonanceMath';
import { calculateStarSaviorDamage } from '../engines/starSaviorMath';

describe('Star Savior NOA Damage Formula Engine', () => {
  it('reduces effective DEF multiplicatively for DefDown and DefPen and warns on additive dilution', () => {
    const out = calculateStarSaviorDamage({
      baseAtk: 3487,
      atkPassivePct: 15,
      atkBuffPct: 30,
      skillCoefPct: 240,
      dmgBonusPct: 80,
      critDmgBonusPct: 180,
      isCrit: true,
      targetDef: 1800,
      defDownPct: 50,
      defPenPct: 20,
      isBroken: true,
      breakBonusPct: 30,
      elemAdvantage: 'neutral',
      offTurnBonusPct: 80,
    });
    expect(out.effectiveDef).toBe(720); // 1800 * 0.5 * 0.8
    expect(out.additivePool).toBe(3.6); // 1 + 0.8 + 1.8
    expect(out.dilutionWarning).toBe(true);
    expect(out.totalTurnDamage).toBeGreaterThan(out.singleHitDamage);
  });
});

describe('Resonance Solstice Cycle & Multiplier Engine', () => {
  it('computes Little Red Riding Hood effective cooldown under high card play rate', () => {
    const out = calculateResonanceCycle({
      baseUltCooldownSec: 30,
      cdReductionPerCardSec: 6,
      cardsPlayedPer10Sec: 8,
      zeroCostCardsInHandCycle: 7,
      costGeneratedPerCycle: 10,
      costConsumedPerCycle: 11,
      hasStarflowerReduce: true,
    });
    expect(out.cardsNeededForInstantReset).toBe(5);
    expect(out.effectiveUltCooldownSec).toBeLessThan(6);
    expect(out.netCostPerCycle).toBeGreaterThan(0);
  });

  it('applies verified Katas Ice Shatter physical bonus tiers', () => {
    const out = calculateResonanceDamage({
      baseAtk: 1400,
      skillMultiplierPct: 20000,
      redCardBonusPct: 50,
      holyCrownStacks: 5,
      scarletMarkBonusPct: 0,
      vulnerabilityPct: 0,
      iceShatterState: '冰封',
      ignoreDef: false,
      enemyDefReductionPct: 20,
    });
    expect(out.iceShatterBonusPct).toBe(100);
    expect(out.estimatedSkillDamage).toBeGreaterThan(0);
  });
});

describe('Epic Seven Official Mechanics Engine', () => {
  it('applies 1.871 constant, multiplicative penetration, and DDJ without 1.871', () => {
    const out = calculateE7Damage({
      atk: 4200,
      atkBuff: 'atk_up',
      attRate: 1.7,
      pow: 0.8,
      flatStatValue: 0,
      flatStatRate: 0,
      skillEnhancePct: 30,
      dmgModPct: 0,
      critDmgPct: 300,
      hitType: 'crit',
      elemAdvantage: true,
      targetDef: 1950,
      defBuff: 'def_break',
      penetrationPct: 50,
      penSetActive: true,
      damageReductionPct: 0,
      damageSharePct: 0,
      ddjTargetHp: 233578,
      ddjPct: 3,
    });
    expect(out.totalPenPct).toBe(57.5); // 1 - 0.5 * 0.85
    expect(out.ddjExtraDamage).toBeGreaterThan(10000);
    expect(out.totalDamage).toBe(out.skillDamage + out.ddjExtraDamage);
  });

  it('detects ±5% Speed RNG risk accurately', () => {
    const unsafe = calculateE7SpeedRng(300, 290);
    expect(unsafe.guaranteedOutspeed).toBe(false);
    expect(unsafe.safeMinFastSpeed).toBe(306);

    const safe = calculateE7SpeedRng(306, 290);
    expect(safe.guaranteedOutspeed).toBe(true);
  });

  it('enforces 15% innate Effect Resistance floor', () => {
    const out = calculateE7EffEr(200, 80, 100);
    expect(out.resistChancePct).toBe(15);
    expect(out.landChancePct).toBe(85);
    expect(out.hitFloor).toBe(true);
  });

  it('calculates Equipment Score accurately', () => {
    const score = calculateE7GearScore({
      atkPct: 24,
      hpPct: 8,
      defPct: 0,
      spd: 12,
      critRate: 14,
      critDmg: 15,
      eff: 0,
      er: 0,
      enhance: 15,
    });
    expect(score.gearScore).toBeGreaterThan(90);
    expect(score.equipmentScoreEst).toBeGreaterThan(110);
  });
});
