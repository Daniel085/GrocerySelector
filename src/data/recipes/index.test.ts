import { describe, expect, it } from 'vitest';
import { buildLibraryPlan, libraryRecipeCount } from './index';
import { PLAN_DAYS } from '../../utils/mealParser';

/** A small seeded random generator, so a test always picks the same week. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 2 ** 32;
    return s / 2 ** 32;
  };
}

describe('buildLibraryPlan', () => {
  it.each(['mexican', 'asian'] as const)('always gives %s %i distinct dinners and a clean list', theme => {
    for (let seed = 1; seed <= 100; seed++) {
      const plan = buildLibraryPlan(theme, seeded(seed))!;
      const names = plan.mealPlan.meals.map(m => m.name);
      expect(new Set(names).size).toBe(PLAN_DAYS);
      expect(plan.mealPlan.meals.map(m => m.day)).toEqual([1, 2, 3, 4, 5]);

      const lines = plan.groceryList.map(item => `${item.name}|${item.quantity.replace(/^[\d/ ]+/, '')}`);
      expect(new Set(lines).size).toBe(lines.length);
      for (const item of plan.groceryList) expect(item.quantity).not.toMatch(/NaN|undefined/);
    }
  });

  it('writes counted units in the plural, like the AI list does', () => {
    const quantities = Array.from({ length: 30 }, (_, seed) => buildLibraryPlan('mexican', seeded(seed + 1))!.groceryList)
      .flat()
      .map(item => item.quantity);
    expect(quantities.some(q => /^\d.* cloves$/.test(q))).toBe(true);
    expect(quantities.filter(q => /^([2-9]|\d{2,}).* clove$/.test(q))).toEqual([]);
  });

  it('has no plan for a cuisine without cookbook recipes', () => {
    expect(libraryRecipeCount('italian')).toBe(0);
    expect(buildLibraryPlan('italian')).toBeNull();
  });
});
