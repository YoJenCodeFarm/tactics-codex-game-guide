import { describe, expect, it } from 'vitest';
import {
  classifyLocalJson,
  formatByteSize,
  queryJsonPaths,
} from '../engines/localJsonQuery';
import { createInitialAccountState } from '../state/useAccountStore';

describe('Local Game Folder JSON Classifier & Path Query Engine', () => {
  it('classifies native Fribbels Epic 7 JSON as importable', () => {
    const sample = JSON.stringify({
      heroes: [{ name: 'Harsetti', artifactName: 'Abyssal Crown', imprint: 'SSS' }],
      items: [
        {
          gear: 'Weapon',
          set: 'SpeedSet',
          level: 90,
          enhance: 15,
          main: { type: 'Attack', value: 525 },
          substats: [{ type: 'Speed', value: 18 }],
        },
      ],
    });
    const cls = classifyLocalJson(sample);
    expect(cls.format).toBe('fribbels-e7');
    expect(cls.canImport).toBe(true);
    expect(cls.importKind).toBe('fribbels');
    expect(cls.fribbelsPreview?.summary.characterCount).toBe(1);
    expect(cls.fribbelsPreview?.summary.gearCount).toBe(1);
  });

  it('classifies full Tactics Codex account backup JSON as importable', () => {
    const raw = JSON.stringify(createInitialAccountState());
    const cls = classifyLocalJson(raw);
    expect(cls.format).toBe('tactics-codex-backup');
    expect(cls.canImport).toBe(true);
    expect(cls.importKind).toBe('full-backup');
  });

  it('classifies generic local game config JSON and queries nested paths safely', () => {
    const raw = JSON.stringify({
      gameVersion: '2.4.1',
      graphics: { fpsLimit: 60, quality: 'Ultra' },
      characters: [
        { id: 'c01', name: '阿莫拉', speed: 124 },
        { id: 'c02', name: 'Harsetti', speed: 105 },
      ],
    });
    const cls = classifyLocalJson(raw);
    expect(cls.format).toBe('game-data');
    expect(cls.canImport).toBe(false);

    const hits = queryJsonPaths(cls.parsedData, 'Harsetti');
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].path).toBe('$.characters[1].name');

    const spdHits = queryJsonPaths(cls.parsedData, 'speed');
    expect(spdHits.length).toBe(2);
  });

  it('blocks prototype pollution and formats byte sizes cleanly', () => {
    const poisoned = '{"__proto__":{"polluted":true},"name":"test"}';
    const cls = classifyLocalJson(poisoned);
    expect(cls.format).toBe('game-data');
    expect((cls.parsedData as Record<string, unknown>).polluted).toBeUndefined();
    expect(formatByteSize(512)).toBe('512 B');
    expect(formatByteSize(2048)).toBe('2.0 KB');
  });
});
