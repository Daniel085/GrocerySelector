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
  /** The dinner's own cuisine, since a week can mix several. */
  cuisine?: CuisineTheme;
  /** Built on something that spoils soon (fresh fish, a cooked chicken): cook it early in the week. */
  cookFirst?: boolean;
  /** Set when the ingredient amounts were scaled: how many people the steps were written for. */
  writtenFor?: number;
  /** Things the shopper asked to leave out that this dinner's ingredients seem to include (AI plans). */
  contains?: AvoidId[];
}

/** What happened to a planned dinner. No status means it is still to cook. */
export type MealStatus = 'cooked' | 'skipped';

export interface MealPrep {
  name: string;
  yields: string;
  ingredients: string[];
}

export interface MealPlan {
  /** The cuisines chosen for a cuisine plan. A store plan has `store` instead. */
  themes?: CuisineTheme[];
  /** The store a one-trip plan was built for. */
  store?: StoreId;
  /** How many people each dinner feeds. */
  people?: number;
  /** How many dinners were asked for, when fewer recipes fit than that. */
  requested?: number;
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
  /** What to do with it when the shopping comes home, e.g. how to split a big pack. */
  atHome?: string;
}

/** Things a household can ask to leave out. Matched against ingredient names: see utils/food.ts. */
export const AVOIDABLES = [
  { id: 'meat', name: 'Meat and fish' },
  { id: 'pork', name: 'Pork' },
  { id: 'fish', name: 'Fish and seafood' },
  { id: 'dairy', name: 'Dairy' },
  { id: 'nuts', name: 'Nuts' },
] as const;
export type AvoidId = typeof AVOIDABLES[number]['id'];

/** What the shopper asked for this week. */
export interface PlanSettings {
  dinners: number;
  people: number;
  /** How many of the dinners must take QUICK_MINUTES or less. */
  quickNights: number;
  avoid: AvoidId[];
}

export const QUICK_MINUTES = 30;
export const DINNER_RANGE = { min: 2, max: 7 };
export const PEOPLE_RANGE = { min: 1, max: 8 };
export const DEFAULT_SETTINGS: PlanSettings = { dinners: 5, people: 4, quickNights: 0, avoid: [] };

export const STORES = [
  { id: 'costco', name: 'Costco' },
  { id: 'traderJoes', name: "Trader Joe's" },
] as const;
export type StoreId = typeof STORES[number]['id'];

/** Store sections, in the order the shopping list shows them. */
export const STORE_SECTIONS = ['Produce', 'Meat and fish', 'Fridge', 'Bakery', 'Pantry', 'Frozen'] as const;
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
