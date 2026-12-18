import { DEFAULT_SETTINGS, QUICK_MINUTES, STORE_SECTIONS } from '../../types';
import type { AvoidId, CuisineTheme, GroceryItem, MealPlan, PlanSettings, StoreId } from '../../types';
import { ASIAN_RECIPES, STIR_FRY_SAUCE } from './asian';
import { COSTCO_ITEMS, COSTCO_RECIPES } from './costco';
import { TRADER_JOES_ITEMS, TRADER_JOES_RECIPES } from './traderJoes';
import { MEXICAN_RECIPES, TACO_SPICE_MIX } from './mexican';
import { formatIngredient, tidyQuantity, toMeal } from './types';
import { formatQuantity } from '../../utils/mealParser';
import { contains, homeAdvice } from '../../utils/food';
import type { HouseMix, LibraryIngredient, LibraryRecipe, StoreItem } from './types';

interface Library {
  recipes: LibraryRecipe[];
  mixes: HouseMix[];
  /** A store's shelf notes for every ingredient its recipes shop for, keyed by name. */
  items?: Record<string, StoreItem>;
  /** The shopper chose these cuisines, so the week should include each of them. */
  spread?: boolean;
}

const RECIPE_LIBRARY: Partial<Record<CuisineTheme, Library>> = {
  mexican: { recipes: MEXICAN_RECIPES, mixes: [TACO_SPICE_MIX] },
  asian: { recipes: ASIAN_RECIPES, mixes: [STIR_FRY_SAUCE] },
};

const STORE_LIBRARY: Record<StoreId, Library> = {
  costco: { recipes: COSTCO_RECIPES, mixes: [], items: COSTCO_ITEMS },
  traderJoes: { recipes: TRADER_JOES_RECIPES, mixes: [], items: TRADER_JOES_ITEMS },
};

/** The recipes and mixes of every chosen cuisine that has a cookbook. */
function cuisineLibrary(themes: CuisineTheme[]): Library {
  const libraries = themes.flatMap((theme) => RECIPE_LIBRARY[theme] ?? []);
  return { recipes: libraries.flatMap((l) => l.recipes), mixes: libraries.flatMap((l) => l.mixes), spread: true };
}

/** Every ingredient name a recipe involves: its own, its pantry staples, and what its house mixes are made of. */
function everythingIn(recipe: LibraryRecipe, mixes: HouseMix[]): string[] {
  const names = recipe.ingredients.map((i) => i.name);
  const mixParts = mixes.filter((mix) => names.includes(mix.name)).flatMap((mix) => mix.ingredients.map((i) => i.name));
  return [...names, ...recipe.pantry, ...mixParts];
}

function withoutAvoided({ recipes, mixes }: Library, avoid: AvoidId[]): LibraryRecipe[] {
  if (avoid.length === 0) return recipes;
  return recipes.filter((recipe) => !contains(everythingIn(recipe, mixes)).some((id) => avoid.includes(id)));
}

export function libraryRecipeCount(theme: CuisineTheme): number {
  return RECIPE_LIBRARY[theme]?.recipes.length ?? 0;
}

/** How many cookbook recipes the chosen cuisines offer, once anything to leave out is removed. */
export function cookbookRecipeCount(themes: CuisineTheme[], avoid: AvoidId[] = []): number {
  return withoutAvoided(cuisineLibrary(themes), avoid).length;
}

export function storeRecipeCount(store: StoreId, avoid: AvoidId[] = []): number {
  return withoutAvoided(STORE_LIBRARY[store], avoid).length;
}

const isQuick = (recipe: LibraryRecipe) => recipe.totalMinutes <= QUICK_MINUTES;

/**
 * Picks `days` recipes that share as many ingredients as possible.
 * Starts from a random recipe so repeat plans differ, then greedily adds
 * whichever remaining recipe overlaps most with what is already chosen,
 * avoiding a third dinner built on the same protein. At least `quick` of
 * them take QUICK_MINUTES or less, if the recipes allow it. With `spread`,
 * the dinners are shared evenly among the cuisines on offer: someone who
 * chose two cuisines wants both, even though one cuisine alone shares more.
 */
function pickWeek(recipes: LibraryRecipe[], days: number, quick: number, spread: boolean, random: () => number): LibraryRecipe[] {
  const perCuisine = spread ? Math.ceil(days / new Set(recipes.map((recipe) => recipe.theme)).size) : Infinity;
  const remaining = [...recipes];
  const chosen: LibraryRecipe[] = [];
  const have = new Set<string>();

  while (chosen.length < days && remaining.length > 0) {
    // Once every slot left is needed for a quick dinner, only quick ones are candidates.
    const quickStillNeeded = quick - chosen.filter(isQuick).length;
    const quickOnes = remaining.filter(isQuick);
    const candidates = quickStillNeeded >= days - chosen.length && quickOnes.length > 0 ? quickOnes : remaining;

    let best = candidates[0];
    let bestScore = -Infinity;
    for (const candidate of candidates) {
      const shared = candidate.ingredients.filter((i) => have.has(i.name)).length;
      const sameProtein = chosen.filter((c) => c.protein === candidate.protein).length;
      const overQuota = chosen.filter((c) => c.theme === candidate.theme).length >= perCuisine;
      const score = shared - (sameProtein >= 2 ? 3 : sameProtein) - (overQuota ? 1000 : 0) + random() * (chosen.length === 0 ? 100 : 0.5);
      if (score > bestScore) {
        bestScore = score;
        best = candidate;
      }
    }
    remaining.splice(remaining.indexOf(best), 1);
    chosen.push(best);
    best.ingredients.forEach((i) => have.add(i.name));
  }
  return chosen;
}

const TBSP: Partial<Record<LibraryIngredient['unit'], number>> = { tbsp: 1, tsp: 1 / 3, cup: 16 };
const inTbsp = (i: LibraryIngredient) => i.quantity * (TBSP[i.unit] ?? 0);

/**
 * Sums ingredients into one shopping line per item. `recipes` hold amounts
 * already scaled to the household. Counted items are rounded up, because a
 * store sells a whole onion, not three quarters of one; a house mix is
 * shopped for as whole batches.
 */
function buildGroceryList(recipes: LibraryRecipe[], batches: Map<HouseMix, number>, scaled: boolean): GroceryItem[] {
  const totals = new Map<string, { name: string; quantity: number; unit: LibraryIngredient['unit']; days: Set<number> }>();
  const add = (ingredient: LibraryIngredient, days: number[]) => {
    const key = `${ingredient.name}|${ingredient.unit}`;
    const entry = totals.get(key) ?? { name: ingredient.name, quantity: 0, unit: ingredient.unit, days: new Set<number>() };
    entry.quantity += ingredient.quantity;
    days.forEach((day) => entry.days.add(day));
    totals.set(key, entry);
  };

  const mixNames = new Set([...batches.keys()].map((mix) => mix.name));
  recipes.forEach((recipe, index) => {
    recipe.ingredients.filter((i) => !mixNames.has(i.name)).forEach((ingredient) => add(ingredient, [index + 1]));
  });

  const pantry = new Set(recipes.flatMap((recipe) => recipe.pantry));
  batches.forEach((count, mix) => {
    const days = recipes.flatMap((recipe, index) => (recipe.ingredients.some((i) => i.name === mix.name) ? [index + 1] : []));
    mix.ingredients
      .filter((ingredient) => !pantry.has(ingredient.name))
      .forEach((ingredient) => add({ ...ingredient, quantity: ingredient.quantity * count }, days));
  });

  const amount = (quantity: number, unit: LibraryIngredient['unit']) => {
    if (unit === '' || unit === 'clove') return Math.ceil(quantity - 0.001);
    return scaled ? tidyQuantity(quantity, unit) : quantity;
  };

  return Array.from(totals.values())
    .map(({ name, quantity, unit, days }) => ({
      name,
      quantity: formatQuantity(amount(quantity, unit), unit),
      usedInDays: Array.from(days).sort((a, b) => a - b),
    }))
    .sort((a, b) => b.usedInDays.length - a.usedInDays.length || a.name.localeCompare(b.name));
}

type Plan = { mealPlan: MealPlan; groceryList: GroceryItem[] };

/**
 * Dinners and one shopping list from a set of recipes, to the shopper's
 * settings. Null if nothing fits what they asked to leave out; fewer dinners
 * than asked if only some do (the plan then records how many were requested).
 */
function buildPlan(library: Library, settings: PlanSettings, random: () => number): Omit<MealPlan, 'themes' | 'store'> & { groceryList: GroceryItem[] } | null {
  const pool = withoutAvoided(library, settings.avoid);
  if (pool.length === 0) return null;

  // What spoils first is cooked first; otherwise the order the picker chose.
  const week = pickWeek(pool, Math.min(settings.dinners, pool.length), settings.quickNights, library.spread ?? false, random)
    .map((recipe, picked) => ({ recipe, picked }))
    .sort((a, b) => (a.recipe.cookOrder ?? 2) - (b.recipe.cookOrder ?? 2) || a.picked - b.picked)
    .map(({ recipe }) => recipe);

  const scaledWeek = week.map((recipe) => ({
    ...recipe,
    ingredients: recipe.ingredients.map((i) => ({ ...i, quantity: (i.quantity * settings.people) / recipe.servings })),
  }));
  const scaled = week.some((recipe) => recipe.servings !== settings.people);

  // A mix is made in whole batches: enough of them to cover what the scaled dinners use.
  const batches = new Map<HouseMix, number>();
  for (const mix of library.mixes) {
    const used = scaledWeek.flatMap((recipe) => recipe.ingredients.filter((i) => i.name === mix.name));
    if (used.length === 0) continue;
    const batchSize = mix.ingredients.reduce((sum, i) => sum + inTbsp(i), 0);
    const needed = used.reduce((sum, i) => sum + inTbsp(i), 0);
    batches.set(mix, Math.max(1, Math.ceil(needed / batchSize - 0.1)));
  }

  const groceryList = buildGroceryList(scaledWeek, batches, scaled).map((item) => {
    const shelf = library.items?.[item.name];
    const atHome = shelf?.atHome ?? homeAdvice(item.name) ?? undefined;
    return { ...item, ...shelf, ...(atHome && { atHome }) };
  });
  if (library.items) {
    groceryList.sort(
      (a, b) =>
        STORE_SECTIONS.indexOf(a.section ?? 'Pantry') - STORE_SECTIONS.indexOf(b.section ?? 'Pantry') || a.name.localeCompare(b.name),
    );
  }

  return {
    people: settings.people,
    requested: week.length < settings.dinners ? settings.dinners : undefined,
    staples: [...new Set(week.flatMap((recipe) => recipe.pantry))],
    meals: week.map((recipe, index) => toMeal(recipe, index + 1, settings.people)),
    prep: [...batches].map(([mix, count]) => ({
      name: mix.name,
      yields: count === 1 ? mix.yields : `${count} batches, enough for this week`,
      ingredients: mix.ingredients.map((i) => formatIngredient({ ...i, quantity: i.quantity * count })),
    })),
    groceryList,
  };
}

/** Cookbook dinners from the chosen cuisines. `random` is replaceable so tests can fix the pick. */
export function buildLibraryPlan(
  themes: CuisineTheme[],
  settings: PlanSettings = DEFAULT_SETTINGS,
  random: () => number = Math.random,
): Plan | null {
  const built = buildPlan(cuisineLibrary(themes), settings, random);
  if (!built) return null;
  const { groceryList, ...plan } = built;
  return { mealPlan: { themes, ...plan }, groceryList };
}

/**
 * Dinners and one shopping list for a single trip to `store`. The list is in
 * store-section order and carries the store's shelf notes and swaps.
 */
export function buildStorePlan(
  store: StoreId,
  settings: PlanSettings = DEFAULT_SETTINGS,
  random: () => number = Math.random,
): Plan | null {
  const built = buildPlan(STORE_LIBRARY[store], settings, random);
  if (!built) return null;
  const { groceryList, ...plan } = built;
  return { mealPlan: { store, ...plan }, groceryList };
}
