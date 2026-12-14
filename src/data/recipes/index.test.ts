import { describe, expect, it } from 'vitest';
import { buildLibraryPlan, buildStorePlan, cookbookRecipeCount, libraryRecipeCount, storeRecipeCount } from './index';
import { COSTCO_ITEMS, COSTCO_RECIPES } from './costco';
import { TRADER_JOES_ITEMS, TRADER_JOES_RECIPES } from './traderJoes';
import { DEFAULT_SETTINGS, QUICK_MINUTES, STORE_SECTIONS } from '../../types';
import type { PlanSettings } from '../../types';
import { contains } from '../../utils/food';
import { PLAN_DAYS } from '../../utils/mealParser';

/** A small seeded random generator, so a test always picks the same week. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 2 ** 32;
    return s / 2 ** 32;
  };
}

/** The cuisine cookbooks are written for two. */
const TWO: PlanSettings = { ...DEFAULT_SETTINGS, people: 2 };

describe('buildLibraryPlan', () => {
  it.each(['mexican', 'asian'] as const)('always gives %s %i distinct dinners and a clean list', theme => {
    for (let seed = 1; seed <= 100; seed++) {
      const plan = buildLibraryPlan([theme], TWO, seeded(seed))!;
      const names = plan.mealPlan.meals.map(m => m.name);
      expect(new Set(names).size).toBe(PLAN_DAYS);
      expect(plan.mealPlan.meals.map(m => m.day)).toEqual([1, 2, 3, 4, 5]);

      const lines = plan.groceryList.map(item => `${item.name}|${item.quantity.replace(/^[\d/ ]+/, '')}`);
      expect(new Set(lines).size).toBe(lines.length);
      for (const item of plan.groceryList) expect(item.quantity).not.toMatch(/NaN|undefined/);
    }
  });

  it('writes counted units in the plural, like the AI list does', () => {
    const quantities = Array.from({ length: 30 }, (_, seed) => buildLibraryPlan(['mexican'], TWO, seeded(seed + 1))!.groceryList)
      .flat()
      .map(item => item.quantity);
    expect(quantities.some(q => /^\d.* cloves$/.test(q))).toBe(true);
    expect(quantities.filter(q => /^([2-9]|\d{2,}).* clove$/.test(q))).toEqual([]);
  });

  it('has no plan for a cuisine without cookbook recipes', () => {
    expect(libraryRecipeCount('italian')).toBe(0);
    expect(buildLibraryPlan(['italian'])).toBeNull();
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
      const { mealPlan, groceryList } = buildStorePlan('costco', DEFAULT_SETTINGS, seeded(seed))!;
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
      const names = buildStorePlan('costco', DEFAULT_SETTINGS, seeded(seed))!.mealPlan.meals.map(m => m.name);
      const salmon = names.findIndex(name => name.includes('Salmon'));
      const lastRotisserie = Math.max(...names.map((name, i) => (/Rotisserie|Quesadillas/.test(name) ? i : -1)));
      const firstFresh = names.findIndex(name => /Thighs|Stir-Fry|Beef/.test(name));
      if (salmon >= 0) expect(salmon).toBe(0);
      if (lastRotisserie >= 0 && firstFresh >= 0) expect(lastRotisserie).toBeLessThan(firstFresh);
    }
  });

  it('shops for whole items: one chicken, not half of one', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const counted = buildStorePlan('costco', DEFAULT_SETTINGS, seeded(seed))!.groceryList.filter(item => /^[\d /]+$/.test(item.quantity));
      for (const item of counted) expect(item.quantity, item.name).toMatch(/^\d+$/);
    }
  });

  it('shares its list: five dinners need fewer items than cooking them separately', () => {
    const { mealPlan, groceryList } = buildStorePlan('costco', DEFAULT_SETTINGS, seeded(7))!;
    const separately = mealPlan.meals.reduce((sum, meal) => sum + meal.ingredients.length, 0);
    expect(groceryList.length).toBeLessThan(separately);
    expect(groceryList.some(item => item.usedInDays.length >= 3)).toBe(true);
  });
});

describe('the week\'s settings', () => {
  const amountOf = (list: { name: string; quantity: string }[], name: string) => list.find(item => item.name === name)?.quantity;

  it('gives the number of dinners asked for, from 2 to 7', () => {
    for (const dinners of [2, 3, 7]) {
      expect(buildStorePlan('costco', { ...DEFAULT_SETTINGS, dinners }, seeded(3))!.mealPlan.meals).toHaveLength(dinners);
      expect(buildLibraryPlan(['mexican'], { ...TWO, dinners }, seeded(3))!.mealPlan.meals).toHaveLength(dinners);
    }
  });

  it('mixes cuisines when more than one is chosen', () => {
    const cuisines = new Set<string>();
    for (let seed = 1; seed <= 20; seed++) {
      const { mealPlan } = buildLibraryPlan(['mexican', 'asian'], { ...TWO, dinners: 6 }, seeded(seed))!;
      mealPlan.meals.forEach(meal => cuisines.add(meal.cuisine!));
      // Six dinners from two cuisines: three of each.
      expect(mealPlan.meals.filter(m => m.cuisine === 'mexican')).toHaveLength(3);
      expect(new Set(mealPlan.meals.map(m => m.name)).size).toBe(6);
    }
    expect([...cuisines].sort()).toEqual(['asian', 'mexican']);
    expect(cookbookRecipeCount(['mexican', 'asian', 'italian'])).toBe(16);
  });

  it('scales amounts to the number of people, and says the steps were written for fewer', () => {
    const all = { ...DEFAULT_SETTINGS, dinners: 7 };
    const four = buildStorePlan('costco', all, seeded(5))!;
    const eight = buildStorePlan('costco', { ...all, people: 8 }, seeded(5))!;
    const two = buildStorePlan('costco', { ...all, people: 2 }, seeded(5))!;
    expect(four.mealPlan.meals.map(m => m.name)).toEqual(eight.mealPlan.meals.map(m => m.name));

    // Seven of the eight dinners: 2 lb + 1 1/2 lb of thighs unless one of those two was left out.
    // "3 1/2 lb" -> 3.5
    const pounds = (text = '0') => text.split(' ').slice(0, -1).reduce((sum, part) => sum + (part.includes('/') ? Number(part.split('/')[0]) / Number(part.split('/')[1]) : Number(part)), 0);
    const thighs = (list: typeof four.groceryList) => pounds(amountOf(list, 'boneless, skinless chicken thighs'));
    expect(thighs(eight.groceryList)).toBe(thighs(four.groceryList) * 2);
    expect(four.mealPlan.meals[0].writtenFor).toBeUndefined();
    expect(eight.mealPlan.meals[0].writtenFor).toBe(4);
    expect(eight.mealPlan.people).toBe(8);

    // Half a household still buys whole things.
    for (const item of two.groceryList.filter(i => /^[\d /]+$/.test(i.quantity))) expect(item.quantity, item.name).toMatch(/^\d+$/);
  });

  it('makes more batches of a house mix when the dinners need more than one', () => {
    const forTwo = buildLibraryPlan(['mexican'], TWO, seeded(2))!;
    const forEight = buildLibraryPlan(['mexican'], { ...TWO, people: 8 }, seeded(2))!;
    expect(forTwo.mealPlan.prep![0].yields).toMatch(/1\/2 cup/);
    expect(forEight.mealPlan.prep![0].yields).toMatch(/^[2-9] batches/);
    expect(parseFloat(amountOf(forEight.groceryList, 'chili powder')!)).toBeGreaterThan(parseFloat(amountOf(forTwo.groceryList, 'chili powder')!));
  });

  it('includes at least the quick nights asked for', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const { mealPlan } = buildStorePlan('costco', { ...DEFAULT_SETTINGS, quickNights: 3 }, seeded(seed))!;
      expect(mealPlan.meals.filter(m => m.minutes! <= QUICK_MINUTES).length).toBeGreaterThanOrEqual(3);
    }
  });

  it('leaves out recipes with something to avoid, and says when fewer fit', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const { mealPlan } = buildStorePlan('costco', { ...DEFAULT_SETTINGS, avoid: ['nuts', 'fish'] }, seeded(seed))!;
      for (const meal of mealPlan.meals) expect(contains(meal.ingredients), meal.name).not.toContain('nuts');
      expect(mealPlan.meals.some(m => /Salmon|Pesto/.test(m.name))).toBe(false);
    }
    // Only the two vegetarian cookbook recipes are left without meat.
    const veg = buildLibraryPlan(['mexican', 'asian'], { ...TWO, avoid: ['meat'] }, seeded(1))!;
    expect(veg.mealPlan.meals).toHaveLength(cookbookRecipeCount(['mexican', 'asian'], ['meat']));
    expect(veg.mealPlan.requested).toBe(5);
    expect(storeRecipeCount('costco', ['meat'])).toBe(0);
    expect(buildStorePlan('costco', { ...DEFAULT_SETTINGS, avoid: ['meat'] })).toBeNull();
  });
});

describe("Trader Joe's plans", () => {
  it('knows the store section of every ingredient it shops for, and no others', () => {
    const names = new Set(TRADER_JOES_RECIPES.flatMap(recipe => recipe.ingredients.map(i => i.name)));
    expect([...names].filter(name => !TRADER_JOES_ITEMS[name])).toEqual([]);
    expect(Object.keys(TRADER_JOES_ITEMS).filter(name => !names.has(name))).toEqual([]);
  });

  it('names items plainly, not by store product names', () => {
    const names = [...TRADER_JOES_RECIPES.flatMap(r => r.ingredients.map(i => i.name)), ...TRADER_JOES_RECIPES.map(r => r.name)];
    expect(names.filter(name => /trader|joe'?s|\btj\b/i.test(name))).toEqual([]);
  });

  it('gives distinct dinners, a list in store-section order and frozen items last', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const { mealPlan, groceryList } = buildStorePlan('traderJoes', DEFAULT_SETTINGS, seeded(seed))!;
      expect(mealPlan.store).toBe('traderJoes');
      expect(new Set(mealPlan.meals.map(m => m.name)).size).toBe(PLAN_DAYS);
      const sections = groceryList.map(item => STORE_SECTIONS.indexOf(item.section!));
      expect(sections).not.toContain(-1);
      expect(sections).toEqual([...sections].sort((a, b) => a - b));
    }
  });

  it('keeps every dinner quick, and cooks the fish first', () => {
    expect(TRADER_JOES_RECIPES.filter(r => r.totalMinutes <= QUICK_MINUTES).length).toBe(TRADER_JOES_RECIPES.length);
    for (let seed = 1; seed <= 50; seed++) {
      const names = buildStorePlan('traderJoes', DEFAULT_SETTINGS, seeded(seed))!.mealPlan.meals.map(m => m.name);
      const cod = names.findIndex(name => name.includes('Cod'));
      if (cod >= 0) expect(cod).toBe(0);
    }
  });

  it('has a vegetarian week', () => {
    expect(storeRecipeCount('traderJoes', ['meat'])).toBeGreaterThanOrEqual(2);
    const { mealPlan } = buildStorePlan('traderJoes', { ...DEFAULT_SETTINGS, avoid: ['meat'] }, seeded(1))!;
    expect(contains(mealPlan.meals.flatMap(m => m.ingredients))).not.toContain('meat');
  });
});
