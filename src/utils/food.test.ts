import { describe, expect, it } from 'vitest';
import { contains, shoppingList, skippedDinnerAdvice } from './food';
import type { GroceryItem } from '../types';

describe('contains', () => {
  it('spots what people leave out, without false alarms', () => {
    expect(contains(['1 lb ground pork', '2 tbsp butter'])).toEqual(['meat', 'pork', 'dairy']);
    expect(contains(['salmon fillets'])).toEqual(['meat', 'fish']);
    expect(contains(['1/2 cup basil pesto', '2 tbsp chopped peanuts'])).toEqual(['nuts']);
    expect(contains(['peanut butter', 'coconut milk', 'butternut squash', 'nutmeg', 'cream of tartar'])).toEqual(['nuts']);
    expect(contains(['black beans', 'rice', 'lime'])).toEqual([]);
  });
});

const item = (name: string, usedInDays: number[]): GroceryItem => ({ name, quantity: '1', usedInDays });

describe('skippedDinnerAdvice', () => {
  const list = [item('salmon fillets', [1]), item('baby spinach', [1, 3]), item('jasmine rice', [1, 2]), item('lime', [1])];

  it('says what to do with the things only the skipped dinner needed', () => {
    expect(skippedDinnerAdvice(1, list, { 1: 'skipped' })).toEqual([
      "Salmon fillets: freeze it today unless you'll cook it within a day or two.",
    ]);
  });

  it('includes a shared item once no other dinner is left to use it', () => {
    expect(skippedDinnerAdvice(1, list, { 1: 'skipped', 3: 'cooked' })).toHaveLength(2);
  });
});

describe('shoppingList', () => {
  it('drops what is at home and adds the staples that ran out', () => {
    const list = shoppingList([item('garlic', [1]), item('lime', [2])], ['garlic'], ['olive oil']);
    expect(list.map(i => i.name)).toEqual(['lime', 'olive oil']);
    expect(list[1].section).toBe('Pantry');
  });
});
