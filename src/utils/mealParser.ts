import type { CuisineTheme, MealPlan, Meal, GroceryItem } from '../types';

/** How many dinners a plan has unless the shopper asks for a different number. */
export const PLAN_DAYS = 5;

/**
 * Turns the model's response into a meal plan.
 *
 * Returns null unless the response holds a complete plan: one meal for each
 * day 1..`days`, each with a name, at least one ingredient and
 * instructions. A partial or truncated plan is rejected so the user can retry
 * rather than shop from it.
 */
export function parseMealPlan(text: string, themes: CuisineTheme[], days = PLAN_DAYS): MealPlan | null {
  const meals = parseJsonMeals(text) ?? parseTextMeals(stripMarkdown(text));
  const complete = completePlan(meals, days);
  if (!complete) return null;
  const warnings = qualityWarnings(complete);
  if (warnings.length > 0) console.warn('[MealParser] Quality warnings:\n  ' + warnings.join('\n  '));
  return { themes, meals: complete };
}

/** Dish types that make two meals in one week feel like a repeat ("Chicken Tacos" and "Beef Tacos"). */
const DISH_TYPES = ['tacos', 'pasta', 'curry', 'stir fry', 'soup', 'salad', 'pizza', 'rice bowl'];

/**
 * Quality problems that don't make a plan unusable, so they are logged rather
 * than rejected: repeated or too-similar meals, thin ingredient lists, and
 * one-line instructions. (From the Recipe QA strategy, RECIPE_QA_STRATEGY.md.)
 */
function qualityWarnings(meals: Meal[]): string[] {
  const warnings: string[] = [];
  const names = meals.map(m => m.name.toLowerCase().trim());

  names.forEach((name, i) => {
    if (names.indexOf(name) !== i) warnings.push(`Duplicate meal: "${meals[i].name}"`);
    for (let j = i + 1; j < names.length; j++) {
      const dish = DISH_TYPES.find(d => name.includes(d) && names[j].includes(d));
      if (dish) warnings.push(`Meals too similar: "${meals[i].name}" and "${meals[j].name}"`);
    }
  });
  for (const meal of meals) {
    if (meal.ingredients.length < 3) warnings.push(`Day ${meal.day} has only ${meal.ingredients.length} ingredients`);
    if (meal.instructions.trim().length < 20) warnings.push(`Day ${meal.day} has very short instructions`);
  }
  return warnings;
}

/** A meal from JSON output, or null if it lacks a field. Accepts "day": "1" as well as 1. */
function toMeal(value: unknown): Meal | null {
  if (typeof value !== 'object' || value === null) return null;
  const m = value as Record<string, unknown>;
  const day = typeof m.day === 'string' ? parseInt(m.day, 10) : m.day;
  const ok =
    typeof day === 'number' &&
    Number.isFinite(day) &&
    typeof m.name === 'string' &&
    Array.isArray(m.ingredients) &&
    m.ingredients.every(i => typeof i === 'string') &&
    typeof m.instructions === 'string';
  return ok ? { day, name: m.name as string, ingredients: m.ingredients as string[], instructions: m.instructions as string } : null;
}

/**
 * Reads a JSON response: the whole reply, or a {"meals": ...} object inside
 * prose. Otherwise null, so the text parser runs.
 */
function parseJsonMeals(text: string): Meal[] | null {
  const body = text.trim().replace(/^```(?:json)?\s*|\s*```$/g, '');
  const start = body.startsWith('{') ? 0 : body.search(/\{\s*"meals"/);
  const end = body.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    const parsed: unknown = JSON.parse(body.slice(start, end + 1));
    const meals = (parsed as { meals?: unknown }).meals;
    return Array.isArray(meals) ? meals.map(toMeal).filter((m): m is Meal => m !== null) : null;
  } catch {
    return null;
  }
}

function stripMarkdown(text: string): string {
  return text
    .replace(/\*\*|__/g, '')
    .replace(/^[ \t]*#{1,6}[ \t]*/gm, '');
}

function parseTextMeals(text: string): Meal[] {
  const meals: Meal[] = [];
  // "Day N" only counts at the start of a line, so "leftovers from Day 2: rice" stays an ingredient.
  const dayPattern = /^[ \t]*Day[ \t]+(\d+)[ \t]*:?(.*?)(?=^[ \t]*Day[ \t]+\d+|(?![\s\S]))/gims;

  for (const match of text.matchAll(dayPattern)) {
    const content = match[2];
    // "Day 1: Chicken Tikka" with no "Meal:" label names the meal on the Day line itself.
    const sameLine = content.split('\n')[0].replace(/^\s*[-–—]\s*/, '').trim();
    const name =
      content.match(/(?:Meal|Dish|Recipe):[ \t]*(.+)/i)?.[1].trim() ||
      (sameLine && !INGREDIENTS_LABEL.test(sameLine) && !STEPS_LABEL.test(sameLine) ? sameLine : '');
    const ingredients = content.match(/Ingredients?:\s*([\s\S]+?)(?=(?:Instructions?|Directions?|Method|Steps):|(?![\s\S]))/i)?.[1];
    const instructions = content.match(/(?:Instructions?|Directions?|Method|Steps):\s*([\s\S]+)$/i)?.[1].trim() ?? '';
    if (!name) continue;

    meals.push({ day: parseInt(match[1], 10), name, ingredients: splitIngredients(ingredients ?? ''), instructions });
  }
  return meals;
}

const INGREDIENTS_LABEL = /^Ingredients?:/i;
const STEPS_LABEL = /^(?:Instructions?|Directions?|Method|Steps):/i;

/** One ingredient per line, or a single comma-separated line ("chicken, rice, onion"). */
function splitIngredients(block: string): string[] {
  const lines = block
    .split('\n')
    .map(line => line.trim().replace(/^(?:[-•*]|\d+[.)])\s+/, '').trim())
    .filter(Boolean);
  if (lines.length === 1 && lines[0].includes(',') && !/^[-•*]/.test(block.trim())) {
    return lines[0].split(',').map(part => part.trim()).filter(Boolean);
  }
  return lines;
}

/** One complete meal per day 1..`days`, in day order, or null. Extra or duplicate days are dropped. */
function completePlan(meals: Meal[] | null, days: number): Meal[] | null {
  if (!meals) return null;
  const byDay = new Map<number, Meal>();
  for (const meal of meals) {
    const usable = meal.name.trim() && meal.ingredients.length > 0 && meal.instructions.trim();
    if (usable && meal.day >= 1 && meal.day <= days && !byDay.has(meal.day)) {
      byDay.set(meal.day, meal);
    }
  }
  if (byDay.size !== days) return null;
  return [...byDay.values()].sort((a, b) => a.day - b.day);
}

// ---------------------------------------------------------------------------
// Grocery list

/** Spellings the model uses, mapped to the unit the list shows. */
const UNITS: Record<string, string> = {
  cup: 'cup', cups: 'cup', c: 'cup',
  tablespoon: 'tbsp', tablespoons: 'tbsp', tbsp: 'tbsp', tbs: 'tbsp',
  teaspoon: 'tsp', teaspoons: 'tsp', tsp: 'tsp',
  ounce: 'oz', ounces: 'oz', oz: 'oz',
  pound: 'lb', pounds: 'lb', lb: 'lb', lbs: 'lb',
  gram: 'g', grams: 'g', g: 'g',
  kilogram: 'kg', kilograms: 'kg', kg: 'kg',
  clove: 'clove', cloves: 'clove',
  can: 'can', cans: 'can',
  piece: 'piece', pieces: 'piece',
  bunch: 'bunch', bunches: 'bunch',
  slice: 'slice', slices: 'slice',
  pinch: 'pinch', pinches: 'pinch',
};

/** Units written in full, which take a plural form. */
const COUNTED_UNITS = new Set(['cup', 'clove', 'can', 'piece', 'bunch', 'slice', 'pinch']);

/** Preparation words that do not change what to buy. */
const PREP_WORDS = /^(?:fresh|freshly|large|medium|small|chopped|diced|minced|sliced|grated|shredded|crushed)\s+/i;

/**
 * What can follow a comma without changing what to buy ("onion, diced").
 * Anything else after a comma is part of the name ("boneless, skinless chicken").
 */
const PREP_AFTER_COMMA = /,\s*(?:(?:finely|roughly|thinly|coarsely|freshly)\s+)?(?:diced|chopped|minced|sliced|grated|shredded|crushed|cubed|halved|quartered|peeled|seeded|trimmed|drained|rinsed|divided|softened|melted|beaten|julienned|cut|torn|optional|to taste|for|plus|at room|room|or more|thawed|cooked|deveined)\b.*$/i;

const VULGAR: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };
const WORD_NUMBERS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, half: 0.5 };

const SIMPLE = String.raw`\d+\s+\d+/\d+|\d+\s*[½¼¾⅓⅔]|\d+/\d+|\d+(?:\.\d+)?|[½¼¾⅓⅔]`;
/** A number, a range ("2-3", buy the larger), or a word ("two", "a"). */
const QUANTITY = new RegExp(`^(?:(${SIMPLE})\\s*(?:[-–]|to)\\s*)?(${SIMPLE}|(?:a|an|one|two|three|four|five|six|half)(?=\\s))\\s*`, 'i');

function toNumber(text: string): number {
  const t = text.trim().toLowerCase();
  if (t in WORD_NUMBERS) return WORD_NUMBERS[t];
  return t
    .replace(/([½¼¾⅓⅔])/g, ' $1')
    .trim()
    .split(/\s+/)
    .reduce((sum, part) => {
      if (part in VULGAR) return sum + VULGAR[part];
      const [num, den] = part.split('/').map(Number);
      return sum + (den ? num / den : num);
    }, 0);
}

interface ParsedIngredient {
  amount: number | null;
  unit: string;
  name: string;
}

function parseIngredient(line: string): ParsedIngredient {
  let rest = line.replace(/\(.*?\)/g, ' ').replace(/\s+/g, ' ').trim(); // "1 (15 oz) can" -> "1 can"
  let amount: number | null = null;
  let unit = '';

  const qty = rest.match(QUANTITY);
  if (qty) {
    amount = toNumber(qty[2]);
    rest = rest.slice(qty[0].length);
    const unitWord = rest.match(/^([a-z]+)\.?\s+(?:of\s+)?/i);
    const canonical = unitWord && UNITS[unitWord[1].toLowerCase()];
    if (unitWord && canonical) {
      unit = canonical;
      rest = rest.slice(unitWord[0].length);
    }
  }

  let name = rest.replace(PREP_AFTER_COMMA, '').replace(/\bto taste\b/i, '').replace(/,\s*$/, '').trim().toLowerCase();
  while (PREP_WORDS.test(name)) name = name.replace(PREP_WORDS, '');

  // "3 garlic cloves" is the same purchase as "3 cloves garlic".
  const trailingUnit = name.match(/^(.+?)\s+([a-z]+)$/);
  if (amount !== null && !unit && trailingUnit && UNITS[trailingUnit[2]] && COUNTED_UNITS.has(UNITS[trailingUnit[2]])) {
    unit = UNITS[trailingUnit[2]];
    name = trailingUnit[1];
  }
  return { amount, unit, name: name.trim() || line.trim().toLowerCase() };
}

/** "onions", "tomatoes" and "bay leaves" share a line with "onion", "tomato" and "bay leaf". */
function itemKey(name: string): string {
  return name
    .split(' ')
    .map((word, i, words) => {
      if (i !== words.length - 1 || word.length <= 3 || word.endsWith('ss')) return word;
      if (word.endsWith('aves')) return word.slice(0, -3) + 'f';
      if (word.endsWith('oes')) return word.slice(0, -2);
      if (word.endsWith('s')) return word.slice(0, -1);
      return word;
    })
    .join(' ');
}

const FRACTIONS: [number, string][] = [[0.25, '1/4'], [1 / 3, '1/3'], [0.5, '1/2'], [2 / 3, '2/3'], [0.75, '3/4']];

export function formatAmount(amount: number): string {
  const whole = Math.floor(amount + 0.01);
  const rest = amount - whole;
  if (rest < 0.01) return String(whole);
  const fraction = FRACTIONS.find(([value]) => Math.abs(value - rest) < 0.02);
  if (!fraction) return String(Math.round(amount * 100) / 100);
  return whole ? `${whole} ${fraction[1]}` : fraction[1];
}

/** "1 1/2 cups", "3 cloves", "2 lb", "4". Used by both the AI and the cookbook grocery lists. */
export function formatQuantity(amount: number, unit: string): string {
  const number = formatAmount(amount);
  if (!unit) return number;
  const plural = COUNTED_UNITS.has(unit) && amount > 1 + 0.01;
  return `${number} ${unit}${plural ? (unit.endsWith('ch') ? 'es' : 's') : ''}`;
}

/** Pounds and ounces of the same item are one weight: show it in pounds. */
function mergeWeights(totals: Map<string, number>): Map<string, number> {
  if (totals.has('lb') && totals.has('oz')) {
    totals.set('lb', totals.get('lb')! + totals.get('oz')! / 16);
    totals.delete('oz');
  }
  return totals;
}

/**
 * One line per thing to buy, with the week's total for it. Amounts in the
 * same unit are added; different units are listed together ("1 lb + 2 cups").
 * An ingredient with no amount ("salt to taste") gets the quantity "as needed".
 */
export function generateGroceryList(mealPlan: MealPlan): GroceryItem[] {
  const items = new Map<string, { name: string; totals: Map<string, number>; unmeasured: boolean; days: Set<number> }>();

  for (const meal of mealPlan.meals) {
    for (const line of meal.ingredients) {
      const { amount, unit, name } = parseIngredient(line);
      const key = itemKey(name);
      let item = items.get(key);
      if (!item) {
        item = { name, totals: new Map(), unmeasured: false, days: new Set() };
        items.set(key, item);
      }
      item.days.add(meal.day);
      if (amount === null) item.unmeasured = true;
      else item.totals.set(unit, (item.totals.get(unit) ?? 0) + amount);
    }
  }

  return [...items.values()].map(({ name, totals, unmeasured, days }) => ({
    name,
    quantity:
      [...mergeWeights(totals)].map(([unit, amount]) => formatQuantity(amount, unit)).join(' + ') ||
      (unmeasured ? 'as needed' : ''),
    usedInDays: [...days].sort((a, b) => a - b),
  }));
}

/**
 * The list as plain text to paste into a notes app or, a line at a time, into a
 * store's search box: "3 1/2 lb ground beef", "salt". No headers or symbols.
 */
export function exportGroceryListAsText(items: GroceryItem[]): string {
  return groceryLines(items).join('\n');
}

/** One line per item, as in the plain-text list: "3 1/2 lb ground beef", "salt". */
export function groceryLines(items: GroceryItem[]): string[] {
  return items.map(item => (/^\d/.test(item.quantity) ? `${item.quantity} ${item.name}` : item.name));
}
