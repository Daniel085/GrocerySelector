import { describe, expect, it } from 'vitest';
import { buildLibraryPlan, buildStorePlan, libraryRecipeCount } from './index';
import { COSTCO_ITEMS, COSTCO_RECIPES } from './costco';
import { STORE_SECTIONS } from '../../types';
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

describe('buildStorePlan', () => {
  it('knows the store section of every ingredient a Costco recipe shops for', () => {
    const names = new Set(COSTCO_RECIPES.flatMap(recipe => recipe.ingredients.map(i => i.name)));
    expect([...names].filter(name => !COSTCO_ITEMS[name])).toEqual([]);
    expect(Object.keys(COSTCO_ITEMS).filter(name => !names.has(name))).toEqual([]);
  });

  it('always gives 5 distinct dinners and a list in store-section order', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const { mealPlan, groceryList } = buildStorePlan('costco', seeded(seed));
      expect(new Set(mealPlan.meals.map(m => m.name)).size).toBe(PLAN_DAYS);
      expect(mealPlan.meals.map(m => m.day)).toEqual([1, 2, 3, 4, 5]);
      expect(mealPlan.staples).toContain('olive oil');

      const sections = groceryList.map(item => STORE_SECTIONS.indexOf(item.section!));
      expect(sections).not.toContain(-1);
      expect(sections).toEqual([...sections].sort((a, b) => a - b));
      expect(new Set(groceryList.map(item => item.name)).size).toBe(groceryList.length);
    }
  });

  it('puts what spoils first at the start of the week', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const names = buildStorePlan('costco', seeded(seed)).mealPlan.meals.map(m => m.name);
      const salmon = names.findIndex(name => name.includes('Salmon'));
      const lastRotisserie = Math.max(...names.map((name, i) => (/Rotisserie|Quesadillas/.test(name) ? i : -1)));
      const firstFresh = names.findIndex(name => /Thighs|Stir-Fry|Beef/.test(name));
      if (salmon >= 0) expect(salmon).toBe(0);
      if (lastRotisserie >= 0 && firstFresh >= 0) expect(lastRotisserie).toBeLessThan(firstFresh);
    }
  });

  it('shops for whole items: one chicken, not half of one', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const counted = buildStorePlan('costco', seeded(seed)).groceryList.filter(item => /^[\d /]+$/.test(item.quantity));
      for (const item of counted) expect(item.quantity, item.name).toMatch(/^\d+$/);
    }
  });

  it('shares its list: five dinners need fewer items than cooking them separately', () => {
    const { mealPlan, groceryList } = buildStorePlan('costco', seeded(7));
    const separately = mealPlan.meals.reduce((sum, meal) => sum + meal.ingredients.length, 0);
    expect(groceryList.length).toBeLessThan(separately);
    expect(groceryList.some(item => item.usedInDays.length >= 3)).toBe(true);
  });
});
