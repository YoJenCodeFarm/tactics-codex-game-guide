import { describe, expect, it } from 'vitest';
import desktopMainRaw from '../../desktop/main.cjs?raw';
import desktopPreloadRaw from '../../desktop/preload.cjs?raw';
import { EPIC_SEVEN_SKILL_CODEX } from '../data/epicSevenSkills';
import { INITIAL_RESONANCE_ROSTER } from '../data/resonanceData';
import { RESONANCE_SKILL_CODEX } from '../data/resonanceSkills';
import { INITIAL_STAR_SAVIOR_ROSTER } from '../data/starSaviorData';
import { STAR_SAVIOR_SKILL_CODEX } from '../data/starSaviorSkills';
import {
  validateCustomCodexCharacter,
  validateCustomCodexPatchBatch,
} from '../security/schema';

describe('Full Character Skill & Mechanics Codex Integrity (100% Full Roster = 556)', () => {
  it('covers all 59 Star Savior playable Saviors (27 owned + 32 unowned) with complete Passive/S1/S2/S3/Nova and T1 corrections', () => {
    expect(STAR_SAVIOR_SKILL_CODEX.length).toBe(59);
    const codexNames = new Set(STAR_SAVIOR_SKILL_CODEX.map((u) => u.name));
    expect(codexNames.size).toBe(59);
    for (const unit of INITIAL_STAR_SAVIOR_ROSTER) {
      expect(codexNames.has(unit.name)).toBe(true);
    }

    // Key unowned Saviors verified in codex
    expect(codexNames.has('關')).toBe(true);
    expect(codexNames.has('女僕·瑟萊絲')).toBe(true);
    expect(codexNames.has('女僕·莉迪亞')).toBe(true);
    expect(codexNames.has('兔女郎·克蕾兒')).toBe(true);
    expect(codexNames.has('柳美娜')).toBe(true);
    expect(codexNames.has('瑟爾潘')).toBe(true);
    expect(codexNames.has('羅貝爾塔')).toBe(true);
    expect(codexNames.has('兔女郎·絲卡蕾')).toBe(true);

    for (const entry of STAR_SAVIOR_SKILL_CODEX) {
      expect(entry.passive.name.length).toBeGreaterThan(0);
      expect(entry.passive.detail.length).toBeGreaterThan(5);
      expect(entry.s1.detail.length).toBeGreaterThan(3);
      expect(entry.s2.detail.length).toBeGreaterThan(3);
      expect(entry.s3.detail.length).toBeGreaterThan(3);
      expect(entry.pveMechanics.length).toBeGreaterThan(5);
      expect(entry.pvpMechanics.length).toBeGreaterThan(2);
    }

    // Key T1 verified facts
    const witch = STAR_SAVIOR_SKILL_CODEX.find((u) => u.id === 'ss-witch');
    expect(witch?.passive.detail).toContain('180%');
    expect(witch?.passive.detail).toContain('固定傷害');

    const hilde = STAR_SAVIOR_SKILL_CODEX.find((u) => u.id === 'ss-hilde');
    expect(hilde?.s2.detail).toContain('自身');
    expect(hilde?.trapWarning).toContain('全隊免疫');

    const profM = STAR_SAVIOR_SKILL_CODEX.find((u) => u.id === 'ss-prof-m');
    expect(profM?.passive.detail).toContain('黑白論理');
  });

  it('covers all 104 Resonance crew (29 owned + 75 unowned BWiki full roster) with zero duplicates and L1 TW overrides', () => {
    expect(RESONANCE_SKILL_CODEX.length).toBe(104);
    const codexNames = new Set(RESONANCE_SKILL_CODEX.map((c) => c.name));
    expect(codexNames.size).toBe(104);
    for (const crew of INITIAL_RESONANCE_ROSTER) {
      expect(codexNames.has(crew.name)).toBe(true);
    }
    expect(codexNames.has('星花')).toBe(true);
    expect(codexNames.has('卡洛琳')).toBe(true);
    expect(codexNames.has('妮蔻拉')).toBe(true);
    expect(codexNames.has('奧莉薇恩')).toBe(true);
    expect(codexNames.has('朵拉彌絲')).toBe(true);
    expect(codexNames.has('夏娜')).toBe(true);
    expect(codexNames.has('聖劍波克士')).toBe(true);

    // L1 override check: Starflower TATAKAU is 1 cost in TW 2026
    const starflower = RESONANCE_SKILL_CODEX.find((c) => c.id === 'res-starflower');
    const tatakau = starflower?.cards.find((k) => k.name.includes('TATAKAU'));
    expect(tatakau?.cost).toContain('1 費');

    // Transparent isolation check for unverified Ganya
    const ganya = RESONANCE_SKILL_CODEX.find((c) => c.id === 'res-ganya');
    expect(ganya?.verificationTier).toBe('待台服實機核對');
  });

  it('covers all 393 Epic Seven heroes (23 curated deep guides + 370 full Fribbels/TW roster) with S1/S2/S3 & base stats', () => {
    expect(EPIC_SEVEN_SKILL_CODEX.length).toBe(393);
    const names = new Set(EPIC_SEVEN_SKILL_CODEX.map((h) => h.name));
    expect(names.has('天穹伊莉娜芙')).toBe(true);
    expect(names.has('海軍上校蘭蒂')).toBe(true);
    expect(names.has('奇歐')).toBe(true);
    expect(names.has('武蔚')).toBe(true);
    // Non-top-meta / full-roster heroes also present with Traditional Chinese names
    expect(names.has('瑟琳')).toBe(true);
    expect(names.has('克勞烏')).toBe(true);
    expect(names.has('午時戲水芙蘭')).toBe(true);
    expect(names.has('雅碧凱')).toBe(true);
    expect(names.has('魔神的暗影')).toBe(true);

    for (const h of EPIC_SEVEN_SKILL_CODEX) {
      expect(h.s1.detail.length).toBeGreaterThan(5);
      expect(h.s2.detail.length).toBeGreaterThan(5);
      expect(h.s3.detail.length).toBeGreaterThan(5);
      expect(h.fribbels2026Build.length).toBeGreaterThan(5);
      expect(h.counterTip.length).toBeGreaterThan(5);
    }

    const harsetti = EPIC_SEVEN_SKILL_CODEX.find((h) => h.id === 'e7-harsetti');
    expect(harsetti?.s2.detail).toContain('90%');
    expect(harsetti?.s2.name).toContain('PvP');

    const fenne = EPIC_SEVEN_SKILL_CODEX.find((h) => h.id === 'e7-fenne');
    expect(fenne?.s2.detail).toContain('30%');
  });

  it('sanitizes dynamically ingested new characters and rejects malformed patch batches', () => {
    const clean = validateCustomCodexCharacter(
      {
        gameId: 'star-savior',
        name: '<script>alert(1)</script>新星使者',
        releasePatch: 'v2.5',
        passiveOrCore: '全隊加攻 <b>+20%</b>',
      },
      0
    );
    expect(clean).not.toBeNull();
    expect(clean?.name).not.toContain('<');
    expect(clean?.name).not.toContain('>');
    expect(clean?.passiveOrCore).not.toContain('<');

    const invalid = validateCustomCodexCharacter({ gameId: 'unknown-game', name: 'Bad' }, 1);
    expect(invalid).toBeNull();

    const batchOk = validateCustomCodexPatchBatch({
      characters: [{ gameId: 'epic-seven', name: '新月光英雄', releasePatch: '2026-12' }],
    });
    expect(batchOk.ok).toBe(true);
    if (batchOk.ok) {
      expect(batchOk.items.length).toBe(1);
    }

    const batchFail = validateCustomCodexPatchBatch({ characters: [] });
    expect(batchFail.ok).toBe(false);
  });

  it('enforces OWASP Electron desktop security hardening in desktop/main.cjs and desktop/preload.cjs', () => {
    expect(desktopMainRaw).toContain('contextIsolation: true');
    expect(desktopMainRaw).toContain('nodeIntegration: false');
    expect(desktopMainRaw).toContain('sandbox: true');
    expect(desktopMainRaw).toContain('webSecurity: true');
    expect(desktopMainRaw).toContain('setWindowOpenHandler');
    expect(desktopMainRaw).toContain('setPermissionRequestHandler');
    expect(desktopPreloadRaw).toContain('contextBridge.exposeInMainWorld');
  });
});
