import type { MealPlan, Meal, GroceryItem } from '../types';

/** The prompt asks for exactly this many days (see prompts.ts). */
export const PLAN_DAYS = 5;

/**
 * Turns the model's response into a meal plan.
 *
 * Returns null unless the response holds a complete plan: one meal for each
 * day 1..PLAN_DAYS, each with a name, at least one ingredient and
 * instructions. A partial or truncated plan is rejected so the user can retry
 * rather than shop from it.
 */
export function parseMealPlan(text: string, theme: string): MealPlan | null {
  const meals = parseJsonMeals(text) ?? parseTextMeals(stripMarkdown(text));
  const complete = completePlan(meals);
  if (!complete) return null;
  const warnings = qualityWarnings(complete);
  if (warnings.length > 0) console.warn('[MealParser] Quality warnings:\n  ' + warnings.join('\n  '));
  return { theme, meals: complete };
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

function isMeal(value: unknown): value is Meal {
  if (typeof value !== 'object' || value === null) return false;
  const m = value as Record<string, unknown>;
  return (
    typeof m.day === 'number' &&
    typeof m.name === 'string' &&
    Array.isArray(m.ingredients) &&
    m.ingredients.every(i => typeof i === 'string') &&
    typeof m.instructions === 'string'
  );
}

/** Reads a JSON response, if the whole response is JSON. Otherwise null, so the text parser runs. */
function parseJsonMeals(text: string): Meal[] | null {
  const body = text.trim().replace(/^```(?:json)?\s*|\s*```$/g, '');
  if (!body.startsWith('{')) return null;
  try {
    const parsed: unknown = JSON.parse(body);
    const meals = (parsed as { meals?: unknown }).meals;
    return Array.isArray(meals) ? meals.filter(isMeal) : null;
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
    const name = content.match(/(?:Meal|Dish|Recipe):[ \t]*(.+)/i)?.[1].trim();
    const ingredients = content.match(/Ingredients?:\s*([\s\S]+?)(?=Instructions?:|(?![\s\S]))/i)?.[1];
    const instructions = content.match(/Instructions?:\s*([\s\S]+)$/i)?.[1].trim() ?? '';
    if (!name) continue;

    meals.push({
      day: parseInt(match[1], 10),
      name,
      ingredients: (ingredients ?? '')
        .split('\n')
        .map(line => line.trim().replace(/^(?:[-•*]|\d+[.)])\s+/, '').trim())
        .filter(Boolean),
      instructions,
    });
  }
  return meals;
}

/** One complete meal per day 1..PLAN_DAYS, in day order, or null. Extra or duplicate days are dropped. */
function completePlan(meals: Meal[] | null): Meal[] | null {
  if (!meals) return null;
  const byDay = new Map<number, Meal>();
  for (const meal of meals) {
    const usable = meal.name.trim() && meal.ingredients.length > 0 && meal.instructions.trim();
    if (usable && meal.day >= 1 && meal.day <= PLAN_DAYS && !byDay.has(meal.day)) {
      byDay.set(meal.day, meal);
    }
  }
  if (byDay.size !== PLAN_DAYS) return null;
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

const NUMBER = String.raw`\d+\s+\d+/\d+|\d+/\d+|\d+(?:\.\d+)?|[½¼¾⅓⅔]`;
const VULGAR: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };

function toNumber(text: string): number {
  if (text in VULGAR) return VULGAR[text];
  return text.trim().split(/\s+/).reduce((sum, part) => {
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

  const qty = rest.match(new RegExp(`^(${NUMBER})\\s*`));
  if (qty) {
    amount = toNumber(qty[1]);
    rest = rest.slice(qty[0].length);
    const unitWord = rest.match(/^([a-z]+)\.?\s+(?:of\s+)?/i);
    const canonical = unitWord && UNITS[unitWord[1].toLowerCase()];
    if (unitWord && canonical) {
      unit = canonical;
      rest = rest.slice(unitWord[0].length);
    }
  }

  let name = rest
    .replace(/,.*$/, '')         // ", diced"
    .replace(/\bto taste\b/i, '')
    .trim()
    .toLowerCase();
  while (PREP_WORDS.test(name)) name = name.replace(PREP_WORDS, '');
  return { amount, unit, name: name.trim() || line.trim().toLowerCase() };
}

/** "onions" and "tomatoes" share a line with "onion" and "tomato". */
function itemKey(name: string): string {
  return name
    .split(' ')
    .map((word, i, words) => {
      if (i !== words.length - 1 || word.length <= 3 || word.endsWith('ss')) return word;
      if (word.endsWith('oes')) return word.slice(0, -2);
      if (word.endsWith('s')) return word.slice(0, -1);
      return word;
    })
    .join(' ');
}

const FRACTIONS: [number, string][] = [[0.25, '1/4'], [1 / 3, '1/3'], [0.5, '1/2'], [2 / 3, '2/3'], [0.75, '3/4']];

function formatAmount(amount: number): string {
  const whole = Math.floor(amount + 0.01);
  const rest = amount - whole;
  if (rest < 0.01) return String(whole);
  const fraction = FRACTIONS.find(([value]) => Math.abs(value - rest) < 0.02);
  if (!fraction) return String(Math.round(amount * 100) / 100);
  return whole ? `${whole} ${fraction[1]}` : fraction[1];
}

function formatQuantity(amount: number, unit: string): string {
  const number = formatAmount(amount);
  if (!unit) return number;
  const plural = COUNTED_UNITS.has(unit) && amount > 1;
  return `${number} ${unit}${plural ? (unit.endsWith('ch') ? 'es' : 's') : ''}`;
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
      [...totals].map(([unit, amount]) => formatQuantity(amount, unit)).join(' + ') ||
      (unmeasured ? 'as needed' : ''),
    usedInDays: [...days].sort((a, b) => a - b),
  }));
}

export function exportGroceryListAsText(items: GroceryItem[]): string {
  let text = 'GROCERY LIST\n';
  text += '='.repeat(50) + '\n\n';

  items.forEach(item => {
    text += `□ ${item.name} - ${item.quantity}\n`;
    text += `  (Used in: Day${item.usedInDays.length > 1 ? 's' : ''} ${item.usedInDays.join(', ')})\n\n`;
  });

  text += '\n' + '='.repeat(50) + '\n';
  text += 'Copy this list to use on Walmart.com\n';

  return text;
}
