import { STORE_SECTIONS } from '../types';
import type { GroceryItem, StoreSection } from '../types';

// Checked in order: the first list with a matching word wins, so "frozen
// spinach" is Frozen, "flour
// tortillas" is Bakery and "red pepper flakes" is Pantry before "pepper" can
// make it Produce.
const RULES: [StoreSection, RegExp][] = [
  ['Frozen', /\bfrozen\b/i],
  ['Bakery', /\b(bread|tortillas?|buns?|pita|naan|baguette|rolls?|ciabatta)\b/i],
  ['Pantry', /\b(dried|ground (cumin|coriander|ginger|cinnamon)|flakes|powder|paprika|seasoning|spice|broth|stock|canned|sauce|paste|vinegar|oil|flour|sugar|honey|salt|black pepper|peppercorns|rice|pasta|penne|spaghetti|linguine|noodles|beans|lentils|chickpeas|oats|salsa|pesto)\b/i],
  ['Meat and fish', /\b(chicken|beef|pork|turkey|lamb|sausage|bacon|chorizo|shrimp|prawns|salmon|cod|tilapia|fish|steak|ham|prosciutto)\b/i],
  ['Fridge', /\b(milk|cheese|cheddar|mozzarella|parmesan|feta|butter|yogurt|cream|eggs?|tofu|hummus|tzatziki)\b/i],
  ['Produce', /\b(onions?|garlic|tomato(es)?|limes?|lemons?|cilantro|parsley|basil|mint|dill|thyme|rosemary|peppers?|jalape[nñ]os?|avocados?|lettuce|spinach|kale|cabbage|carrots?|celery|potato(es)?|ginger|scallions?|shallots?|mushrooms?|zucchini|broccoli|cauliflower|cucumbers?|corn|apples?|mangoes|mango|squash|eggplant|bok choy|sprouts|green beans|herbs?)\b/i],
];

/** Where in a supermarket an ingredient usually is. Anything unrecognised is Pantry. */
export function sectionFor(item: Pick<GroceryItem, 'name' | 'quantity'>): StoreSection {
  // "2 cans tomatoes" is a pantry item, whatever the tomatoes are.
  if (/\bcans?\b/i.test(item.quantity)) return 'Pantry';
  return RULES.find(([, pattern]) => pattern.test(item.name))?.[0] ?? 'Pantry';
}

/** The list in store order: sections as STORE_SECTIONS orders them, items alphabetical within each. */
export function groupBySection(items: GroceryItem[]): { section: StoreSection; items: GroceryItem[] }[] {
  return STORE_SECTIONS.map(section => ({
    section,
    items: items
      .filter(item => (item.section ?? sectionFor(item)) === section)
      .sort((a, b) => a.name.localeCompare(b.name)),
  })).filter(group => group.items.length > 0);
}
