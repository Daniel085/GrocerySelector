import type { CuisineTheme, Meal, StoreSection } from '../../types';
import { formatQuantity } from '../../utils/mealParser';

/** Units the cookbook's own grocery list sums by, plus '' for whole items. */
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
  protein: 'chicken' | 'pork' | 'beef' | 'turkey' | 'fish' | 'vegetarian';
  ingredients: LibraryIngredient[];
  /** Staples assumed to be in the kitchen; not added to the grocery list. */
  pantry: string[];
  steps: string[];
  /**
   * Set once someone has actually cooked the recipe. Leave it out until then:
   * a recipe without it is shown as untested.
   */
  tested?: RecipeTest;
  /**
   * How soon after shopping to cook it: 0 for what spoils first (fresh fish),
   * 1 for the next (a cooked rotisserie chicken). Left out, it can wait.
   */
  cookOrder?: number;
}

/** What a store plan knows about an item on its shelves. Keyed by ingredient name. */
export interface StoreItem {
  section: StoreSection;
  note?: string;
  /** What to buy if the store is out. */
  swap?: string;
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

export function formatIngredient({ quantity, unit, name }: LibraryIngredient): string {
  return `${formatQuantity(quantity, unit)} ${name}`;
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
