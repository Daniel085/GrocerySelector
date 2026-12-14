import { describe, expect, it, vi } from 'vitest';
import { exportGroceryListAsText, generateGroceryList, parseMealPlan, PLAN_DAYS } from './mealParser';
import { generateMealPlanPrompt } from './prompts';
import type { Meal, MealPlan } from '../types';

vi.spyOn(console, 'warn').mockImplementation(() => {});

const day = (n: number, name = `Dish ${n}`) =>
  `Day ${n}:\nMeal: ${name}\nIngredients:\n- 2 cups rice\n- 1 onion, diced\n- 1 lb chicken\nInstructions: Cook everything together until done.\n\n`;
const week = (count = PLAN_DAYS) => Array.from({ length: count }, (_, i) => day(i + 1)).join('');

const planOf = (...ingredientLists: string[][]): MealPlan => ({
  themes: ['mexican'],
  meals: ingredientLists.map((ingredients, i): Meal => ({ day: i + 1, name: `M${i + 1}`, ingredients, instructions: 'x' })),
});

const list = (...ingredientLists: string[][]) =>
  Object.fromEntries(generateGroceryList(planOf(...ingredientLists)).map(item => [item.name, item.quantity]));

describe('parseMealPlan', () => {
  it('reads the format the prompt asks for, using the prompt\'s own example meal', () => {
    const example = generateMealPlanPrompt(['italian'], { dinners: 5, people: 4, avoid: [] }).match(/Day 1:[\s\S]*?serve immediately\./)![0];
    const text = [example, ...[2, 3, 4, 5].map(n => day(n))].join('\n\n');
    const plan = parseMealPlan(text, ['italian']);
    expect(plan?.meals).toHaveLength(PLAN_DAYS);
    expect(plan?.meals[0].name).toBe('Garlic Butter Shrimp Pasta');
    expect(plan?.meals[0].ingredients).toHaveLength(8);
  });

  it('rejects a truncated plan, fewer days, or a missing day', () => {
    expect(parseMealPlan(week().slice(0, week().lastIndexOf('Instructions')), ['mexican'])).toBeNull();
    expect(parseMealPlan(week(4), ['mexican'])).toBeNull();
    expect(parseMealPlan(day(1) + day(2) + day(3) + day(3) + day(5), ['mexican'])).toBeNull();
  });

  it('accepts days out of order, prose around the plan, bold labels and headings', () => {
    const shuffled = 'Sure! Here you go.\n\n' + [3, 1, 5, 2, 4].map(n => day(n)).join('') + '\nEnjoy!';
    expect(parseMealPlan(shuffled, ['mexican'])?.meals.map(m => m.day)).toEqual([1, 2, 3, 4, 5]);
    const marked = week().replace(/Day (\d):/g, '### **Day $1:**').replace(/Meal:/g, '**Meal:**');
    expect(parseMealPlan(marked, ['mexican'])?.meals[0].name).toBe('Dish 1');
  });

  it('reads JSON, including JSON after prose and days given as strings', () => {
    const meals = [1, 2, 3, 4, 5].map(d => ({ day: String(d), name: `M${d}`, ingredients: ['1 lb beef'], instructions: 'Cook.' }));
    const plan = parseMealPlan(`Here is the plan:\n${JSON.stringify({ meals })}`, ['mexican']);
    expect(plan?.meals.map(m => m.day)).toEqual([1, 2, 3, 4, 5]);
  });

  it('takes the meal name from the Day line when there is no Meal label, and accepts Directions', () => {
    const text = [1, 2, 3, 4, 5].map(n => `Day ${n}: Chicken Tikka ${n}\nIngredients: chicken, rice, onion\nDirections: Cook it all.\n`).join('\n');
    const plan = parseMealPlan(text, ['indian']);
    expect(plan?.meals[0].name).toBe('Chicken Tikka 1');
    expect(plan?.meals[0].ingredients).toEqual(['chicken', 'rice', 'onion']);
  });

  it('keeps "Day 2" inside an ingredient as an ingredient', () => {
    const text = week().replace('- 2 cups rice\n', '- leftovers from Day 2: rice\n- 2 cups rice\n');
    expect(parseMealPlan(text, ['mexican'])?.meals[0].ingredients[0]).toBe('leftovers from Day 2: rice');
  });
});

describe('generateGroceryList', () => {
  it('adds up amounts in the same unit', () => {
    expect(list(['2 cups rice', '1/2 lb ground beef'], ['1 cup rice', '1 1/2 lb ground beef'], ['2 cups rice'])).toMatchObject({
      rice: '5 cups',
      'ground beef': '2 lb',
    });
  });

  it('merges singular, plural and prepared forms of the same item', () => {
    expect(list(['1 onion, diced'], ['2 onions'], ['1 tomato', '2 tomatoes', '1 bay leaf', '2 bay leaves'])).toMatchObject({
      onion: '3',
      tomato: '3',
      'bay leaf': '3',
    });
  });

  it('reads mixed numbers, unicode fractions, ranges and words', () => {
    expect(list(['1 ½ cups rice', '½ cup rice', '2-3 cloves garlic', 'a pinch of salt'])).toMatchObject({
      rice: '2 cups',
      garlic: '3 cloves',
      salt: '1 pinch',
    });
  });

  it('keeps commas that are part of the name, and treats "garlic cloves" like "cloves garlic"', () => {
    expect(list(['1 lb boneless, skinless chicken thighs', '3 garlic cloves', '1 clove garlic'])).toMatchObject({
      'boneless, skinless chicken thighs': '1 lb',
      garlic: '4 cloves',
    });
  });

  it('turns pounds and ounces of one item into pounds, and marks unmeasured items as needed', () => {
    expect(list(['1 lb chicken', '8 oz chicken', 'salt to taste'])).toMatchObject({ chicken: '1 1/2 lb', salt: 'as needed' });
  });

  it('gives every ingredient line exactly one grocery line, with days in order', () => {
    const items = generateGroceryList({ themes: ['mexican'], meals: [10, 2, 1].map(d => ({ day: d, name: 'x', ingredients: ['1 lime'], instructions: 'x' })) });
    expect(items).toEqual([{ name: 'lime', quantity: '3', usedInDays: [1, 2, 10] }]);
  });
});

describe('exportGroceryListAsText', () => {
  it('writes one search-ready line per item, with no headers or symbols', () => {
    const text = exportGroceryListAsText([
      { name: 'ground beef', quantity: '2 lb', usedInDays: [1, 2] },
      { name: 'salt', quantity: 'as needed', usedInDays: [1] },
    ]);
    expect(text).toBe('2 lb ground beef\nsalt');
  });
});
