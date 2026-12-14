export interface Meal {
  day: number;
  name: string;
  ingredients: string[];
  instructions: string;
  /** True for a cookbook recipe nobody has cooked yet. */
  untested?: boolean;
  /** Note recorded when a cookbook recipe was cooked. */
  testNote?: string;
  /** Start-to-table time, for cookbook recipes. */
  minutes?: number;
  /** Shown on store plans, where the week mixes cuisines. */
  cuisine?: CuisineTheme;
}

export interface MealPrep {
  name: string;
  yields: string;
  ingredients: string[];
}

export interface MealPlan {
  /** The cuisine of a cuisine plan. A store plan mixes cuisines and has `store` instead. */
  theme?: CuisineTheme;
  /** The store a one-trip plan was built for. */
  store?: StoreId;
  /** How many people each dinner feeds, when the plan knows. */
  servings?: number;
  /** Staples the recipes assume are at home, for the shopper to check before the trip. */
  staples?: string[];
  meals: Meal[];
  /** Mixes to make once before the week starts (recipe-library plans only). */
  prep?: MealPrep[];
}

export interface GroceryItem {
  name: string;
  quantity: string;
  usedInDays: number[];
  /** Where in the store to find it (store plans only). */
  section?: StoreSection;
  /** Something worth knowing at the shelf, e.g. that it comes in a big pack. */
  note?: string;
  /** What to buy if the store is out of it. */
  swap?: string;
}

export const STORES = [{ id: 'costco', name: 'Costco' }] as const;
export type StoreId = typeof STORES[number]['id'];

/** Store sections, in the order the shopping list shows them. */
export const STORE_SECTIONS = ['Produce', 'Meat and fish', 'Fridge', 'Bakery', 'Pantry'] as const;
export type StoreSection = typeof STORE_SECTIONS[number];

export const CUISINE_THEMES = [
  { id: 'italian', name: 'Italian', emoji: '🍝' },
  { id: 'mexican', name: 'Mexican', emoji: '🌮' },
  { id: 'asian', name: 'Asian', emoji: '🥢' },
  { id: 'mediterranean', name: 'Mediterranean', emoji: '🥙' },
  { id: 'american', name: 'American', emoji: '🍔' },
  { id: 'indian', name: 'Indian', emoji: '🍛' },
] as const;

export type CuisineTheme = typeof CUISINE_THEMES[number]['id'];
