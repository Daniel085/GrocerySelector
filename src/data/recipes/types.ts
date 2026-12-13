import type { CuisineTheme, Meal } from '../../types';

/** Units the grocery-list parser in utils/mealParser.ts already understands, plus '' for whole items. */
export type Unit = '' | 'lb' | 'oz' | 'cup' | 'tbsp' | 'tsp' | 'clove' | 'bunch';

export interface LibraryIngredient {
  /** Shopping name. Must be spelled identically across recipes so reuse can be counted. */
  name: string;
  quantity: number;
  unit: Unit;
}

export interface LibraryRecipe {
  id: string;
  name: string;
  theme: CuisineTheme;
  servings: number;
  totalMinutes: number;
  protein: 'chicken' | 'pork' | 'beef' | 'turkey' | 'vegetarian';
  ingredients: LibraryIngredient[];
  /** Staples assumed to be in the kitchen; not added to the grocery list. */
  pantry: string[];
  steps: string[];
  /**
   * Set once someone has actually cooked the recipe. Leave it out until then:
   * a recipe without it is shown as untested.
   */
  tested?: RecipeTest;
}

export interface RecipeTest {
  /** Date it was cooked, as YYYY-MM-DD. */
  date: string;
  /** What to know next time, e.g. "needed 5 more minutes". */
  note?: string;
}

/** A make-once mix that several recipes draw from. */
export interface HouseMix {
  name: string;
  yields: string;
  ingredients: LibraryIngredient[];
}

const FRACTIONS: [number, string][] = [
  [0.25, '1/4'],
  [0.33, '1/3'],
  [0.5, '1/2'],
  [0.67, '2/3'],
  [0.75, '3/4'],
];

export function formatQuantity(quantity: number): string {
  const whole = Math.floor(quantity);
  const rest = Math.round((quantity - whole) * 100) / 100;
  const fraction = FRACTIONS.find(([value]) => Math.abs(value - rest) < 0.02)?.[1];
  if (rest === 0) return String(whole);
  if (!fraction) return String(quantity);
  return whole > 0 ? `${whole} ${fraction}` : fraction;
}

export function formatIngredient({ quantity, unit, name }: LibraryIngredient): string {
  return [formatQuantity(quantity), unit, name].filter(Boolean).join(' ');
}

/** Converts a library recipe into the Meal shape the planner and grocery list already use. */
export function toMeal(recipe: LibraryRecipe, day: number): Meal {
  return {
    day,
    name: recipe.name,
    ingredients: recipe.ingredients.map(formatIngredient),
    instructions: recipe.steps.map((step, index) => `${index + 1}. ${step}`).join('\n'),
    untested: !recipe.tested,
    testNote: recipe.tested?.note,
  };
}
