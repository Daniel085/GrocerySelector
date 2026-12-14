import { STORE_SECTIONS } from '../../types';
import type { CuisineTheme, GroceryItem, MealPlan, StoreId } from '../../types';
import { ASIAN_RECIPES, STIR_FRY_SAUCE } from './asian';
import { COSTCO_ITEMS, COSTCO_RECIPES, COSTCO_SERVINGS } from './costco';
import { MEXICAN_RECIPES, TACO_SPICE_MIX } from './mexican';
import { formatIngredient, toMeal } from './types';
import { formatQuantity, PLAN_DAYS } from '../../utils/mealParser';
import type { HouseMix, LibraryIngredient, LibraryRecipe, StoreItem } from './types';

interface ThemeLibrary {
  recipes: LibraryRecipe[];
  mixes: HouseMix[];
}

const RECIPE_LIBRARY: Partial<Record<CuisineTheme, ThemeLibrary>> = {
  mexican: { recipes: MEXICAN_RECIPES, mixes: [TACO_SPICE_MIX] },
  asian: { recipes: ASIAN_RECIPES, mixes: [STIR_FRY_SAUCE] },
};

interface StoreLibrary {
  recipes: LibraryRecipe[];
  servings: number;
  /** Every ingredient the recipes shop for, keyed by name. */
  items: Record<string, StoreItem>;
}

const STORE_LIBRARY: Record<StoreId, StoreLibrary> = {
  costco: { recipes: COSTCO_RECIPES, servings: COSTCO_SERVINGS, items: COSTCO_ITEMS },
};

export function storeRecipeCount(store: StoreId): number {
  return STORE_LIBRARY[store].recipes.length;
}

export function libraryRecipeCount(theme: CuisineTheme): number {
  return RECIPE_LIBRARY[theme]?.recipes.length ?? 0;
}

export function testedRecipeCount(theme: CuisineTheme): number {
  return RECIPE_LIBRARY[theme]?.recipes.filter((recipe) => recipe.tested).length ?? 0;
}

/**
 * Picks `days` recipes that share as many ingredients as possible.
 * Starts from a random recipe so repeat plans differ, then greedily adds
 * whichever remaining recipe overlaps most with what is already chosen,
 * avoiding a third dinner built on the same protein.
 */
function pickWeek(recipes: LibraryRecipe[], days: number, random: () => number): LibraryRecipe[] {
  const remaining = [...recipes];
  const chosen = remaining.splice(Math.floor(random() * remaining.length), 1);
  const have = new Set(chosen.flatMap((recipe) => recipe.ingredients.map((i) => i.name)));

  while (chosen.length < days && remaining.length > 0) {
    let best = 0;
    let bestScore = -Infinity;
    remaining.forEach((candidate, index) => {
      const shared = candidate.ingredients.filter((i) => have.has(i.name)).length;
      const sameProtein = chosen.filter((c) => c.protein === candidate.protein).length;
      const score = shared - (sameProtein >= 2 ? 3 : sameProtein) + random() * 0.5;
      if (score > bestScore) {
        bestScore = score;
        best = index;
      }
    });
    const [next] = remaining.splice(best, 1);
    chosen.push(next);
    next.ingredients.forEach((i) => have.add(i.name));
  }
  return chosen;
}

/**
 * Sums structured ingredients into one shopping line per item. With
 * `wholeItems`, counted items are rounded up: a store sells a whole chicken,
 * not half of one.
 */
function buildGroceryList(recipes: LibraryRecipe[], mixes: HouseMix[], wholeItems = false): GroceryItem[] {
  const totals = new Map<string, { name: string; quantity: number; unit: LibraryIngredient['unit']; days: Set<number> }>();
  const add = (ingredient: LibraryIngredient, days: number[]) => {
    const key = `${ingredient.name}|${ingredient.unit}`;
    const entry = totals.get(key) ?? { name: ingredient.name, quantity: 0, unit: ingredient.unit, days: new Set<number>() };
    entry.quantity += ingredient.quantity;
    days.forEach((day) => entry.days.add(day));
    totals.set(key, entry);
  };

  const mixByName = new Map(mixes.map((mix) => [mix.name, mix]));
  const mixDays = new Map<string, number[]>();

  recipes.forEach((recipe, index) => {
    const day = index + 1;
    recipe.ingredients.forEach((ingredient) => {
      if (mixByName.has(ingredient.name)) {
        mixDays.set(ingredient.name, [...(mixDays.get(ingredient.name) ?? []), day]);
      } else {
        add(ingredient, [day]);
      }
    });
  });

  // A house mix is made once as a full batch, so shop for the batch rather than per-recipe spoonfuls.
  const pantry = new Set(recipes.flatMap((recipe) => recipe.pantry));
  mixDays.forEach((days, name) => {
    mixByName
      .get(name)!
      .ingredients.filter((ingredient) => !pantry.has(ingredient.name))
      .forEach((ingredient) => add(ingredient, days));
  });

  return Array.from(totals.values())
    .map(({ name, quantity, unit, days }) => ({
      name,
      quantity: formatQuantity(wholeItems && unit === '' ? Math.ceil(quantity - 0.001) : quantity, unit),
      usedInDays: Array.from(days).sort((a, b) => a - b),
    }))
    .sort((a, b) => b.usedInDays.length - a.usedInDays.length || a.name.localeCompare(b.name));
}

/** A week of cookbook dinners and its grocery list. `random` is replaceable so tests can fix the pick. */
export function buildLibraryPlan(
  theme: CuisineTheme,
  random: () => number = Math.random,
): { mealPlan: MealPlan; groceryList: GroceryItem[] } | null {
  const library = RECIPE_LIBRARY[theme];
  if (!library) return null;

  const week = pickWeek(library.recipes, PLAN_DAYS, random);
  const usedNames = new Set(week.flatMap((recipe) => recipe.ingredients.map((i) => i.name)));
  const mixes = library.mixes.filter((mix) => usedNames.has(mix.name));

  return {
    mealPlan: {
      theme,
      meals: week.map((recipe, index) => toMeal(recipe, index + 1)),
      prep: mixes.map((mix) => ({
        name: mix.name,
        yields: mix.yields,
        ingredients: mix.ingredients.map(formatIngredient),
      })),
    },
    groceryList: buildGroceryList(week, mixes),
  };
}

/**
 * Five dinners and one shopping list for a single trip to `store`. Dinners
 * are ordered so what spoils first is cooked first, and the list is grouped
 * by store section. Staples the recipes assume are at home come back
 * separately, for the shopper to check before leaving.
 */
export function buildStorePlan(
  store: StoreId,
  random: () => number = Math.random,
): { mealPlan: MealPlan; groceryList: GroceryItem[] } {
  const library = STORE_LIBRARY[store];
  const week = pickWeek(library.recipes, PLAN_DAYS, random)
    .map((recipe, picked) => ({ recipe, picked }))
    .sort((a, b) => (a.recipe.cookOrder ?? 2) - (b.recipe.cookOrder ?? 2) || a.picked - b.picked)
    .map(({ recipe }) => recipe);

  const groceryList = buildGroceryList(week, [], true)
    .map((item) => ({ ...item, ...library.items[item.name] }))
    .sort(
      (a, b) =>
        STORE_SECTIONS.indexOf(a.section ?? 'Pantry') - STORE_SECTIONS.indexOf(b.section ?? 'Pantry') ||
        a.name.localeCompare(b.name),
    );

  return {
    mealPlan: {
      store,
      servings: library.servings,
      staples: [...new Set(week.flatMap((recipe) => recipe.pantry))],
      meals: week.map((recipe, index) => ({
        ...toMeal(recipe, index + 1),
        minutes: recipe.totalMinutes,
        cuisine: recipe.theme,
      })),
    },
    groceryList,
  };
}
