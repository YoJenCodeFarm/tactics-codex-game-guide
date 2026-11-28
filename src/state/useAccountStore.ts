import { useCallback, useEffect, useState } from 'react';
import { INITIAL_E7_GEAR, INITIAL_E7_HEROES } from '../data/epicSevenData';
import { INITIAL_RESONANCE_ROSTER } from '../data/resonanceData';
import { INITIAL_STAR_SAVIOR_ROSTER } from '../data/starSaviorData';
import {
  exportGameFribbelsJson,
  type FribbelsImportPreview,
  type ImportMergeMode,
} from '../engines/fribbelsImporter';
import { safeJsonParse } from '../security/sanitize';
import {
  type AccountState,
  type CustomCodexCharacter,
  type EpicSevenGearPiece,
  type EpicSevenHero,
  type GameId,
  type PatchOverride,
  type ResonanceCrew,
  type StarSaviorUnit,
  validateAccountState,
  validateCustomCodexCharacter,
  validateCustomCodexPatchBatch,
  validateEpicSevenGear,
  validateEpicSevenHero,
  validatePatchOverride,
  validateResonanceCrew,
  validateStarSaviorUnit,
} from '../security/schema';

const STORAGE_KEY = 'tactics_codex_account_v1';

export function createInitialAccountState(): AccountState {
  return {
    schemaVersion: 1,
    lastSavedAt: new Date().toISOString(),
    starSaviorRoster: INITIAL_STAR_SAVIOR_ROSTER,
    resonanceRoster: INITIAL_RESONANCE_ROSTER,
    epicSevenHeroes: INITIAL_E7_HEROES,
    epicSevenGear: INITIAL_E7_GEAR,
    patchOverrides: {},
    customCodex: [],
  };
}

function loadInitialState(): AccountState {
  const fallback = createInitialAccountState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = safeJsonParse(raw);
    if (!parsed.ok) return fallback;
    const validated = validateAccountState(parsed.data, fallback);
    return validated.ok ? validated.state : fallback;
  } catch {
    return fallback;
  }
}

export function useAccountStore() {
  const [account, setAccount] = useState<AccountState>(() => loadInitialState());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(account));
    } catch {
      // Ignore quota errors in restricted iframe sandboxes gracefully
    }
  }, [account]);

  const updateStarSaviorUnit = useCallback((id: string, patch: Partial<StarSaviorUnit>) => {
    setAccount((prev) => ({
      ...prev,
      lastSavedAt: new Date().toISOString(),
      starSaviorRoster: prev.starSaviorRoster.map((u, idx) => {
        if (u.id !== id) return u;
        return validateStarSaviorUnit({ ...u, ...patch }, idx) ?? u;
      }),
    }));
  }, []);

  const addStarSaviorUnit = useCallback((draft: Partial<StarSaviorUnit>) => {
    setAccount((prev) => {
      const unit = validateStarSaviorUnit(
        { ...draft, id: `ss-custom-${Date.now()}` },
        prev.starSaviorRoster.length
      );
      if (!unit) return prev;
      return {
        ...prev,
        lastSavedAt: new Date().toISOString(),
        starSaviorRoster: [unit, ...prev.starSaviorRoster],
      };
    });
  }, []);

  const updateResonanceCrew = useCallback((id: string, patch: Partial<ResonanceCrew>) => {
    setAccount((prev) => ({
      ...prev,
      lastSavedAt: new Date().toISOString(),
      resonanceRoster: prev.resonanceRoster.map((c, idx) => {
        if (c.id !== id) return c;
        return validateResonanceCrew({ ...c, ...patch }, idx) ?? c;
      }),
    }));
  }, []);

  const addResonanceCrew = useCallback((draft: Partial<ResonanceCrew>) => {
    setAccount((prev) => {
      const crew = validateResonanceCrew(
        { ...draft, id: `res-custom-${Date.now()}` },
        prev.resonanceRoster.length
      );
      if (!crew) return prev;
      return {
        ...prev,
        lastSavedAt: new Date().toISOString(),
        resonanceRoster: [crew, ...prev.resonanceRoster],
      };
    });
  }, []);

  const updateEpicSevenHero = useCallback((id: string, patch: Partial<EpicSevenHero>) => {
    setAccount((prev) => ({
      ...prev,
      lastSavedAt: new Date().toISOString(),
      epicSevenHeroes: prev.epicSevenHeroes.map((h, idx) => {
        if (h.id !== id) return h;
        return validateEpicSevenHero({ ...h, ...patch }, idx) ?? h;
      }),
    }));
  }, []);

  const addEpicSevenHero = useCallback((draft: Partial<EpicSevenHero>) => {
    setAccount((prev) => {
      const hero = validateEpicSevenHero(
        { ...draft, id: `e7h-${Date.now()}` },
        prev.epicSevenHeroes.length
      );
      if (!hero) return prev;
      return {
        ...prev,
        lastSavedAt: new Date().toISOString(),
        epicSevenHeroes: [hero, ...prev.epicSevenHeroes],
      };
    });
  }, []);

  const removeEpicSevenHero = useCallback((id: string) => {
    setAccount((prev) => ({
      ...prev,
      lastSavedAt: new Date().toISOString(),
      epicSevenHeroes: prev.epicSevenHeroes.filter((h) => h.id !== id),
    }));
  }, []);

  const addEpicSevenGear = useCallback((draft: Partial<EpicSevenGearPiece>) => {
    setAccount((prev) => {
      const gear = validateEpicSevenGear(
        { ...draft, id: `e7g-${Date.now()}` },
        prev.epicSevenGear.length
      );
      if (!gear) return prev;
      return {
        ...prev,
        lastSavedAt: new Date().toISOString(),
        epicSevenGear: [gear, ...prev.epicSevenGear],
      };
    });
  }, []);

  const removeEpicSevenGear = useCallback((id: string) => {
    setAccount((prev) => ({
      ...prev,
      lastSavedAt: new Date().toISOString(),
      epicSevenGear: prev.epicSevenGear.filter((g) => g.id !== id),
    }));
  }, []);

  const applyPatchOverride = useCallback((rawOverride: PatchOverride) => {
    const valid = validatePatchOverride(rawOverride);
    if (!valid) return false;
    setAccount((prev) => ({
      ...prev,
      lastSavedAt: new Date().toISOString(),
      patchOverrides: {
        ...prev.patchOverrides,
        [valid.gameId]: valid,
      },
    }));
    return true;
  }, []);

  const addCustomCodexCharacter = useCallback((draft: Partial<CustomCodexCharacter>): boolean => {
    const valid = validateCustomCodexCharacter(
      { ...draft, id: `custom-${draft.gameId || 'ss'}-${Date.now()}` },
      0
    );
    if (!valid) return false;
    setAccount((prev) => {
      const deduped = prev.customCodex.filter(
        (c) => !(c.gameId === valid.gameId && c.name === valid.name)
      );
      return {
        ...prev,
        lastSavedAt: new Date().toISOString(),
        customCodex: [valid, ...deduped].slice(0, 200),
      };
    });
    return true;
  }, []);

  const removeCustomCodexCharacter = useCallback((id: string) => {
    setAccount((prev) => ({
      ...prev,
      lastSavedAt: new Date().toISOString(),
      customCodex: prev.customCodex.filter((c) => c.id !== id),
    }));
  }, []);

  const importCustomCodexPatchJson = useCallback(
    (rawText: string): { ok: true; addedCount: number } | { ok: false; error: string } => {
      const parsed = safeJsonParse(rawText);
      if (!parsed.ok) return { ok: false, error: parsed.error };
      const batch = validateCustomCodexPatchBatch(parsed.data);
      if (!batch.ok) return { ok: false, error: batch.error };
      setAccount((prev) => {
        const merged = [...prev.customCodex];
        for (const item of batch.items) {
          const existingIdx = merged.findIndex(
            (c) => c.gameId === item.gameId && c.name === item.name
          );
          if (existingIdx >= 0) {
            merged[existingIdx] = item;
          } else {
            merged.unshift(item);
          }
        }
        return {
          ...prev,
          lastSavedAt: new Date().toISOString(),
          customCodex: merged.slice(0, 200),
        };
      });
      return { ok: true, addedCount: batch.items.length };
    },
    []
  );

  const applyFribbelsImport = useCallback(
    (
      preview: FribbelsImportPreview,
      mode: ImportMergeMode
    ): { updated: number; added: number; gearImported: number } => {
      let updated = 0;
      let added = 0;
      let gearImported = 0;

      setAccount((prev) => {
        const now = new Date().toISOString();

        if (preview.gameId === 'star-savior' && preview.starSaviorUnits) {
          const incoming = preview.starSaviorUnits;
          if (mode === 'replace') {
            added = incoming.length;
            return { ...prev, lastSavedAt: now, starSaviorRoster: incoming };
          }
          const byName = new Map(prev.starSaviorRoster.map((u) => [u.name, u]));
          const newUnits: StarSaviorUnit[] = [];
          for (const u of incoming) {
            const existing = byName.get(u.name);
            if (existing) {
              updated += 1;
              byName.set(u.name, { ...existing, ...u, id: existing.id });
            } else {
              added += 1;
              newUnits.push(u);
            }
          }
          const merged = [
            ...newUnits,
            ...prev.starSaviorRoster.map((u) => byName.get(u.name) ?? u),
          ];
          return { ...prev, lastSavedAt: now, starSaviorRoster: merged };
        }

        if (preview.gameId === 'resonance' && preview.resonanceCrew) {
          const incoming = preview.resonanceCrew;
          if (mode === 'replace') {
            added = incoming.length;
            return { ...prev, lastSavedAt: now, resonanceRoster: incoming };
          }
          const byName = new Map(prev.resonanceRoster.map((c) => [c.name, c]));
          const newCrew: ResonanceCrew[] = [];
          for (const c of incoming) {
            const existing = byName.get(c.name);
            if (existing) {
              updated += 1;
              byName.set(c.name, { ...existing, ...c, id: existing.id });
            } else {
              added += 1;
              newCrew.push(c);
            }
          }
          const merged = [
            ...newCrew,
            ...prev.resonanceRoster.map((c) => byName.get(c.name) ?? c),
          ];
          return { ...prev, lastSavedAt: now, resonanceRoster: merged };
        }

        if (preview.gameId === 'epic-seven') {
          const incHeroes = preview.epicSevenHeroes ?? [];
          const incGear = preview.epicSevenGear ?? [];
          gearImported = incGear.length;

          let nextHeroes = prev.epicSevenHeroes;
          if (incHeroes.length > 0) {
            if (mode === 'replace') {
              added = incHeroes.length;
              nextHeroes = incHeroes;
            } else {
              const byName = new Map(prev.epicSevenHeroes.map((h) => [h.name, h]));
              const newHeroes: EpicSevenHero[] = [];
              for (const h of incHeroes) {
                const existing = byName.get(h.name);
                if (existing) {
                  updated += 1;
                  byName.set(h.name, { ...existing, ...h, id: existing.id });
                } else {
                  added += 1;
                  newHeroes.push(h);
                }
              }
              nextHeroes = [
                ...newHeroes,
                ...prev.epicSevenHeroes.map((h) => byName.get(h.name) ?? h),
              ];
            }
          }

          let nextGear = prev.epicSevenGear;
          if (incGear.length > 0) {
            if (mode === 'replace') {
              nextGear = incGear.slice(0, 600);
            } else {
              const incomingIds = new Set(incGear.map((g) => g.id));
              const kept = prev.epicSevenGear.filter((g) => !incomingIds.has(g.id));
              nextGear = [...incGear, ...kept].slice(0, 600);
            }
          }

          return {
            ...prev,
            lastSavedAt: now,
            epicSevenHeroes: nextHeroes,
            epicSevenGear: nextGear,
          };
        }

        return prev;
      });

      return { updated, added, gearImported };
    },
    []
  );

  const exportSingleGameJson = useCallback(
    (gameId: GameId) => exportGameFribbelsJson(gameId, account),
    [account]
  );

  const importAccountJson = useCallback((rawText: string): { ok: true } | { ok: false; error: string } => {
    const parsed = safeJsonParse(rawText);
    if (!parsed.ok) return { ok: false, error: parsed.error };
    const validated = validateAccountState(parsed.data, createInitialAccountState());
    if (!validated.ok) return { ok: false, error: validated.error };
    setAccount(validated.state);
    return { ok: true };
  }, []);

  const exportAccountJson = useCallback(() => {
    return JSON.stringify(account, null, 2);
  }, [account]);

  const resetToSnapshot = useCallback(() => {
    const fresh = createInitialAccountState();
    setAccount(fresh);
  }, []);

  return {
    account,
    updateStarSaviorUnit,
    addStarSaviorUnit,
    updateResonanceCrew,
    addResonanceCrew,
    updateEpicSevenHero,
    addEpicSevenHero,
    removeEpicSevenHero,
    addEpicSevenGear,
    removeEpicSevenGear,
    applyPatchOverride,
    addCustomCodexCharacter,
    removeCustomCodexCharacter,
    importCustomCodexPatchJson,
    applyFribbelsImport,
    exportSingleGameJson,
    importAccountJson,
    exportAccountJson,
    resetToSnapshot,
  };
}
