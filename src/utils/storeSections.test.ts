import { describe, expect, it } from 'vitest';
import { groupBySection, sectionFor } from './storeSections';

const item = (name: string, quantity = '1') => ({ name, quantity, usedInDays: [1] });

describe('sectionFor', () => {
  it.each([
    ['yellow onion', 'Produce'],
    ['bell pepper', 'Produce'],
    ['cilantro', 'Produce'],
    ['red pepper flakes', 'Pantry'],
    ['black pepper', 'Pantry'],
    ['chili powder', 'Pantry'],
    ['ground cumin', 'Pantry'],
    ['boneless, skinless chicken thighs', 'Meat and fish'],
    ['ground beef', 'Meat and fish'],
    ['shredded mexican cheese blend', 'Fridge'],
    ['eggs', 'Fridge'],
    ['flour tortillas', 'Bakery'],
    ['jasmine rice', 'Pantry'],
    ['something unusual', 'Pantry'],
    ['frozen stir-fry vegetables', 'Frozen'],
    ['frozen jasmine rice', 'Frozen'],
  ])('puts %s in %s', (name, section) => {
    expect(sectionFor(item(name))).toBe(section);
  });

  it('treats anything sold in cans as pantry', () => {
    expect(sectionFor(item('diced tomatoes', '2 cans'))).toBe('Pantry');
  });
});

describe('groupBySection', () => {
  it('orders sections like a store and keeps a section the plan already gave', () => {
    const groups = groupBySection([
      item('rice'),
      { ...item('rotisserie chicken'), section: 'Meat and fish' as const },
      item('lime'),
      item('garlic'),
    ]);
    expect(groups.map(g => [g.section, g.items.map(i => i.name)])).toEqual([
      ['Produce', ['garlic', 'lime']],
      ['Meat and fish', ['rotisserie chicken']],
      ['Pantry', ['rice']],
    ]);
  });
});
