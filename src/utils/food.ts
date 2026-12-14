import type { AvoidId, GroceryItem, MealStatus } from '../types';

// Read from ingredient names only. This is a filter for preferences, not a
// safety check: it can't see what a brand puts in a jar.
const CONTAINS: Record<AvoidId, RegExp> = {
  meat: /\b(chicken|beef|pork|turkey|lamb|sausages?|bacon|chorizo|ham|prosciutto|steaks?|salmon|shrimp|prawns?|fish|cod|tilapia|tuna|crab|anchov(y|ies)|oyster sauce)\b/i,
  pork: /\b(pork|sausages?|bacon|chorizo|ham|prosciutto)\b/i,
  fish: /\b(salmon|shrimp|prawns?|fish|cod|tilapia|tuna|crab|anchov(y|ies)|oyster sauce)\b/i,
  dairy: /\b((?<!coconut )milk|cheese|cheddar|mozzarella|parmesan|feta|monterey jack|queso|(?<!peanut )butter|ghee|yogurt|cream(?! of tartar))\b/i,
  nuts: /\b(nuts?|peanuts?|almonds?|cashews?|walnuts?|pecans?|pistachios?|hazelnuts?|pesto)\b/i,
};

/** Which of the things people leave out appear in these ingredient names. */
export function contains(ingredients: string[]): AvoidId[] {
  return (Object.keys(CONTAINS) as AvoidId[]).filter(id => ingredients.some(text => CONTAINS[id].test(text)));
}

const RAW_MEAT = /\b(chicken|beef|pork|turkey|lamb|sausages?|steaks?|salmon|shrimp|prawns?|fish|cod|tilapia)\b/i;
const WILTS = /\b(spinach|lettuce|cilantro|parsley|basil|mint|dill|herbs?|scallions?|kale|bok choy|sprouts|mushrooms?)\b/i;
const BREAD = /\b(tortillas?|bread|buns?|naan|pita|rolls?)\b/i;

/** What to do with an ingredient today when the dinner it was for isn't happening. Null if it will keep. */
export function rescueAdvice(name: string): string | null {
  if (/rotisserie/i.test(name)) return 'pull the meat off the bones and freeze it today';
  if (RAW_MEAT.test(name)) return "freeze it today unless you'll cook it within a day or two";
  if (WILTS.test(name)) return "use it within two days: it won't wait";
  if (/\bavocados?\b/i.test(name)) return 'move ripe ones to the fridge to buy a few days';
  if (BREAD.test(name)) return "freeze what you won't eat this week";
  return null;
}

/** What to do with an item when the shopping comes home. Null for things that just go in a cupboard. */
export function homeAdvice(name: string): string | null {
  if (/rotisserie/i.test(name)) return 'Fridge. Use it within 3 days, or pull the meat off and freeze it.';
  if (RAW_MEAT.test(name)) return "Fridge if you'll cook it within two days. Otherwise freeze it today, in dinner-size bags with the date on.";
  if (BREAD.test(name)) return 'Freeze what this week won\'t use.';
  return null;
}

/**
 * For a skipped dinner: what to do with the things only it still needed.
 * An item another uncooked dinner will use is left alone.
 */
export function skippedDinnerAdvice(day: number, groceryList: GroceryItem[], statuses: Record<number, MealStatus>): string[] {
  return groceryList
    .filter(item => item.usedInDays.includes(day) && !item.usedInDays.some(other => other !== day && !statuses[other]))
    .map(item => {
      const advice = rescueAdvice(item.name);
      return advice ? `${item.name.charAt(0).toUpperCase()}${item.name.slice(1)}: ${advice}.` : null;
    })
    .filter((line): line is string => line !== null);
}

/** The list to take to the store: everything not already at home, plus the staples that have run out. */
export function shoppingList(items: GroceryItem[], have: string[], needStaples: string[]): GroceryItem[] {
  return [
    ...items.filter(item => !have.includes(item.name)),
    ...needStaples.map((name): GroceryItem => ({ name, quantity: '', usedInDays: [], section: 'Pantry' })),
  ];
}
