import { useCallback, useEffect, useState } from 'react';
import { AVOIDABLES, DEFAULT_SETTINGS, DINNER_RANGE, PEOPLE_RANGE } from '../types';
import type { PlanSettings } from '../types';

const STORAGE_KEY = 'groceryselector.settings.v1';
const clamp = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;

/** Whatever was saved, forced into a valid shape: a household's settings outlive app updates. */
function normalise(saved: Partial<PlanSettings> | null): PlanSettings {
  const dinners = clamp(saved?.dinners, DINNER_RANGE.min, DINNER_RANGE.max, DEFAULT_SETTINGS.dinners);
  return {
    dinners,
    people: clamp(saved?.people, PEOPLE_RANGE.min, PEOPLE_RANGE.max, DEFAULT_SETTINGS.people),
    quickNights: clamp(saved?.quickNights, 0, dinners, 0),
    avoid: AVOIDABLES.map(a => a.id).filter(id => Array.isArray(saved?.avoid) && saved.avoid.includes(id)),
  };
}

function load(): PlanSettings {
  try {
    return normalise(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'));
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** How many dinners, for how many people, and what to leave out. Remembered on this device. */
export function usePlanSettings() {
  const [settings, setSettings] = useState<PlanSettings>(load);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Private mode: the settings still work for this visit.
    }
  }, [settings]);

  const update = useCallback((change: Partial<PlanSettings>) => setSettings(current => normalise({ ...current, ...change })), []);
  return [settings, update] as const;
}
