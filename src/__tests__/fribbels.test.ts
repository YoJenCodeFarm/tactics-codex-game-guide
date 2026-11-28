import { describe, expect, it } from 'vitest';
import {
  buildFribbelsSampleJson,
  parseFribbelsStyleJson,
} from '../engines/fribbelsImporter';

describe('Fribbels-Style Multi-Game Roster & Gear JSON Importer', () => {
  it('parses native Epic Seven Fribbels Optimizer JSON ({ heroes, items }) with EN->ZH localization & ES scoring', () => {
    const sample = buildFribbelsSampleJson('epic-seven');
    const res = parseFribbelsStyleJson(sample);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.preview.gameId).toBe('epic-seven');
    expect(res.preview.epicSevenHeroes?.length).toBe(2);
    expect(res.preview.epicSevenGear?.length).toBe(2);
    expect(res.preview.summary.matchedCodexCount).toBe(2);
    expect(res.preview.summary.avgEquipmentScore).toBeGreaterThan(60);

    const ilynav = res.preview.epicSevenHeroes?.[0];
    expect(ilynav?.name).toBe('天穹伊莉娜芙');
    expect(ilynav?.element).toBe('光明');
    expect(ilynav?.className).toBe('騎士');

    const weapon = res.preview.epicSevenGear?.[0];
    expect(weapon?.slot).toBe('武器');
    expect(weapon?.setName).toBe('破滅套');
    expect(weapon?.hpPct).toBe(18);
    expect(weapon?.critRate).toBe(14);
    expect(weapon?.critDmg).toBe(16);
    expect(weapon?.spd).toBe(10);
    expect(weapon?.equippedBy).toBe('天穹伊莉娜芙');
  });

  it('parses Star Savior Fribbels-style JSON and auto-enriches element/role/tier from the 42-SSR codex', () => {
    const sample = buildFribbelsSampleJson('star-savior');
    const res = parseFribbelsStyleJson(sample);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.preview.gameId).toBe('star-savior');
    expect(res.preview.starSaviorUnits?.length).toBe(2);
    expect(res.preview.summary.matchedCodexCount).toBe(2);

    const amora = res.preview.starSaviorUnits?.[0];
    expect(amora?.name).toBe('阿莫拉');
    expect(amora?.element).toBe('秩序');
    expect(amora?.tierPvE).toBe('SSS');
    expect(amora?.stars).toBe(2);

    const maidCeres = res.preview.starSaviorUnits?.[1];
    expect(maidCeres?.name).toBe('女僕·瑟萊絲');
    expect(maidCeres?.stars).toBe(1);
  });

  it('parses Resonance Solstice Fribbels-style JSON including nested equipment and auto-enriches from 44-crew codex', () => {
    const sample = buildFribbelsSampleJson('resonance');
    const res = parseFribbelsStyleJson(sample);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.preview.gameId).toBe('resonance');
    expect(res.preview.resonanceCrew?.length).toBe(2);
    expect(res.preview.summary.matchedCodexCount).toBe(2);
    expect(res.preview.summary.gearCount).toBe(6);

    const starflower = res.preview.resonanceCrew?.[0];
    expect(starflower?.name).toBe('星花');
    expect(starflower?.rarity).toBe('SSR');
    expect(starflower?.resonance).toBe(5);
    expect(starflower?.weapon).toBe('繁星共振法杖');
  });

  it('blocks Prototype Pollution and sanitizes XSS payloads during Fribbels import', () => {
    const malicious = `{
      "__proto__": { "polluted": true },
      "heroes": [
        { "name": "<script>alert(1)</script>Harsetti", "artifactName": "<img src=x>Crown", "spd": 9999 }
      ],
      "items": [
        { "gear": "Weapon", "set": "SpeedSet", "enhance": 99, "substats": [{ "type": "Speed", "value": 999 }] }
      ]
    }`;

    const res = parseFribbelsStyleJson(malicious);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    const hero = res.preview.epicSevenHeroes?.[0];
    expect(hero?.name).not.toContain('<');
    expect(hero?.artifact).not.toContain('<');
    expect(hero?.spd).toBeLessThanOrEqual(400);

    const gear = res.preview.epicSevenGear?.[0];
    expect(gear?.enhance).toBe(15);
    expect(gear?.spd).toBeLessThanOrEqual(35);

    const bad = parseFribbelsStyleJson('{"unknown": true}');
    expect(bad.ok).toBe(false);
  });
});
