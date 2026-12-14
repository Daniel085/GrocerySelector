import type { LibraryRecipe, StoreItem } from './types';

/**
 * Trader Joe's one-trip recipe set, written for this project.
 *
 * None of these come from Trader Joe's own recipes: their site's terms don't
 * allow republishing them (see docs/trader-joes-outreach.md). These are
 * original recipes built around what the store is good at: small packs,
 * frozen rice and vegetables, jarred sauces and shelf-stable gnocchi, so most
 * dinners take 30 minutes or less. They share a short list: chicken thighs,
 * ground turkey, cod, frozen rice and stir-fry vegetables, baby spinach,
 * cherry tomatoes, lemons, garlic, Greek yogurt and feta. All serve 2.
 *
 * Items are named plainly ("frozen jasmine rice"), not by Trader Joe's product
 * names: the store rotates its range often, and a plain name makes a swap easy.
 * The app has no live stock data.
 */

const PANTRY = ['olive oil', 'salt', 'black pepper'];

export const TRADER_JOES_RECIPES: LibraryRecipe[] = [
  {
    id: 'tj-lemon-cod-spinach-orzo',
    name: 'Lemon Cod with Spinach and Tomato Orzo',
    theme: 'mediterranean',
    servings: 2,
    totalMinutes: 25,
    protein: 'fish',
    cookOrder: 0,
    ingredients: [
      { name: 'cod fillets', quantity: 0.75, unit: 'lb' },
      { name: 'orzo', quantity: 0.75, unit: 'cup' },
      { name: 'baby spinach', quantity: 3, unit: 'oz' },
      { name: 'cherry tomatoes', quantity: 1, unit: 'cup' },
      { name: 'lemon', quantity: 1, unit: '' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'crumbled feta', quantity: 0.25, unit: 'cup' },
    ],
    pantry: [...PANTRY, 'dried oregano'],
    steps: [
      'Bring a pot of salted water to a boil and cook the orzo until tender, about 8 minutes. Drain it.',
      'Meanwhile, pat the cod dry, then sprinkle it all over with salt, pepper and a pinch of oregano. Halve the tomatoes and mince the garlic.',
      'Heat 1 tablespoon of oil in a nonstick skillet over medium-high. Cook the cod for 3 to 4 minutes a side, until it flakes easily and reads 145°F. Move it to a plate.',
      'In the same pan, cook the garlic and tomatoes for 2 minutes, until the tomatoes start to burst. Add the spinach and stir until it wilts.',
      'Stir in the orzo, the zest of the lemon and the juice of half. Season, spoon onto plates, top with the cod and the feta, and serve with the rest of the lemon in wedges.',
    ],
  },
  {
    id: 'tj-shortcut-chicken-tikka',
    name: 'Shortcut Chicken Tikka with Spinach and Naan',
    theme: 'indian',
    servings: 2,
    totalMinutes: 30,
    protein: 'chicken',
    ingredients: [
      { name: 'boneless, skinless chicken thighs', quantity: 0.75, unit: 'lb' },
      { name: 'tikka masala simmer sauce (jar)', quantity: 1, unit: '' },
      { name: 'frozen jasmine rice (pouch)', quantity: 1, unit: '' },
      { name: 'baby spinach', quantity: 2, unit: 'oz' },
      { name: 'naan', quantity: 2, unit: '' },
      { name: 'plain Greek yogurt', quantity: 0.25, unit: 'cup' },
    ],
    pantry: PANTRY,
    steps: [
      'Cut the chicken into bite-size pieces and season with salt.',
      'Heat 1 tablespoon of oil in a deep skillet over medium-high. Brown the chicken for 5 to 6 minutes, turning it now and then.',
      'Pour in the sauce, lower the heat and simmer for 8 to 10 minutes, until the chicken reads 165°F. Stir in the spinach for the last minute.',
      'While it simmers, heat the rice as its package says, and warm the naan in a dry pan or the oven.',
      'Serve the chicken over the rice, with a spoonful of yogurt on top and the naan on the side.',
    ],
  },
  {
    id: 'tj-crispy-gnocchi-tomatoes',
    name: 'Crispy Gnocchi with Burst Tomatoes and Spinach',
    theme: 'italian',
    servings: 2,
    totalMinutes: 20,
    protein: 'vegetarian',
    ingredients: [
      { name: 'shelf-stable potato gnocchi', quantity: 1, unit: '' },
      { name: 'cherry tomatoes', quantity: 1.5, unit: 'cup' },
      { name: 'baby spinach', quantity: 3, unit: 'oz' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'grated Parmesan', quantity: 0.25, unit: 'cup' },
    ],
    pantry: [...PANTRY, 'red pepper flakes'],
    steps: [
      'Heat 2 tablespoons of oil in a large nonstick skillet over medium-high. Add the gnocchi straight from the package in a single layer, without boiling them first.',
      'Let them brown undisturbed for 4 minutes, then stir and give them another 3 or 4, until crisp on most sides. Move them to a bowl.',
      'Lower the heat to medium. Add a little more oil, the sliced garlic, a pinch of pepper flakes and the tomatoes. Cook for 4 to 5 minutes, pressing the tomatoes with a spoon as they burst.',
      'Add the spinach and stir until it wilts. Return the gnocchi, season with salt and pepper, and toss.',
      'Serve with the Parmesan scattered over.',
    ],
  },
  {
    id: 'tj-turkey-veg-fried-rice',
    name: 'Turkey and Vegetable Fried Rice',
    theme: 'asian',
    servings: 2,
    totalMinutes: 20,
    protein: 'turkey',
    ingredients: [
      { name: 'ground turkey', quantity: 0.5, unit: 'lb' },
      { name: 'frozen jasmine rice (pouch)', quantity: 1, unit: '' },
      { name: 'frozen stir-fry vegetables', quantity: 2, unit: 'cup' },
      { name: 'eggs', quantity: 2, unit: '' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'green onions', quantity: 0.5, unit: 'bunch' },
    ],
    pantry: [...PANTRY, 'soy sauce'],
    steps: [
      'Heat the rice as its package says, then spread it on a plate to steam off. Slice the green onions, keeping the white and green parts apart.',
      'Heat 1 tablespoon of oil in a large skillet or wok over high. Cook the turkey with the onion whites and minced garlic, breaking it up, for 5 to 6 minutes, until no pink remains and it reads 165°F.',
      'Add the frozen vegetables and cook for 3 to 4 minutes, until hot and any water has cooked off.',
      'Push everything to one side. Add a little oil and the beaten eggs to the empty side, and scramble them until just set.',
      'Add the rice and 2 tablespoons of soy sauce. Toss over high heat for 2 to 3 minutes, until the rice sizzles. Taste for soy sauce and top with the onion greens.',
    ],
  },
  {
    id: 'tj-greek-chicken-pitas',
    name: 'Greek Chicken Pitas with Cucumber Yogurt Sauce',
    theme: 'mediterranean',
    servings: 2,
    totalMinutes: 25,
    protein: 'chicken',
    ingredients: [
      { name: 'boneless, skinless chicken thighs', quantity: 0.75, unit: 'lb' },
      { name: 'pita bread', quantity: 4, unit: '' },
      { name: 'cucumber', quantity: 1, unit: '' },
      { name: 'plain Greek yogurt', quantity: 0.5, unit: 'cup' },
      { name: 'cherry tomatoes', quantity: 1, unit: 'cup' },
      { name: 'lemon', quantity: 1, unit: '' },
      { name: 'crumbled feta', quantity: 0.25, unit: 'cup' },
      { name: 'garlic', quantity: 1, unit: 'clove' },
    ],
    pantry: [...PANTRY, 'dried oregano'],
    steps: [
      'Toss the chicken with 1 tablespoon of oil, 1 teaspoon of oregano, the juice of half the lemon, salt and pepper.',
      'Grate half the cucumber, squeeze out the water, and stir it into the yogurt with the grated garlic and a pinch of salt. Dice the other half and halve the tomatoes.',
      'Heat a skillet over medium-high. Cook the chicken for 5 to 6 minutes a side, until it reads 165°F. Rest it for 3 minutes, then slice it.',
      'Warm the pitas in the same pan for about 30 seconds a side.',
      'Fill the pitas with chicken, the diced cucumber and tomatoes, a spoonful of sauce and the feta. Serve with the rest of the lemon.',
    ],
  },
  {
    id: 'tj-turkey-taco-rice-bowls',
    name: 'Turkey Taco Rice Bowls',
    theme: 'mexican',
    servings: 2,
    totalMinutes: 20,
    protein: 'turkey',
    ingredients: [
      { name: 'ground turkey', quantity: 0.5, unit: 'lb' },
      { name: 'frozen jasmine rice (pouch)', quantity: 1, unit: '' },
      { name: 'black beans (15 oz can)', quantity: 1, unit: '' },
      { name: 'salsa', quantity: 0.5, unit: 'cup' },
      { name: 'avocado', quantity: 1, unit: '' },
      { name: 'cherry tomatoes', quantity: 0.5, unit: 'cup' },
      { name: 'plain Greek yogurt', quantity: 0.25, unit: 'cup' },
    ],
    pantry: [...PANTRY, 'chili powder', 'ground cumin'],
    steps: [
      'Heat 1 tablespoon of oil in a skillet over medium-high. Cook the turkey, breaking it up, for 5 to 6 minutes, until no pink remains and it reads 165°F.',
      'Stir in 2 teaspoons of chili powder, 1 teaspoon of cumin and a pinch of salt, then the drained beans and 1/4 cup of the salsa. Simmer for 3 minutes.',
      'Meanwhile, heat the rice as its package says. Slice the avocado and quarter the tomatoes.',
      'Spoon the rice into two bowls. Add the turkey and beans, the avocado and the tomatoes.',
      'Finish with the yogurt and the rest of the salsa.',
    ],
  },
  {
    id: 'tj-coconut-chickpea-curry',
    name: 'Coconut Chickpea Curry with Spinach',
    theme: 'indian',
    servings: 2,
    totalMinutes: 25,
    protein: 'vegetarian',
    ingredients: [
      { name: 'chickpeas (15 oz can)', quantity: 1, unit: '' },
      { name: 'coconut milk (13.5 oz can)', quantity: 1, unit: '' },
      { name: 'yellow onion', quantity: 1, unit: '' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'cherry tomatoes', quantity: 1, unit: 'cup' },
      { name: 'baby spinach', quantity: 3, unit: 'oz' },
      { name: 'frozen jasmine rice (pouch)', quantity: 1, unit: '' },
    ],
    pantry: [...PANTRY, 'curry powder'],
    steps: [
      'Dice the onion and mince the garlic. Heat 1 tablespoon of oil in a saucepan over medium and cook the onion for 5 minutes, until soft.',
      'Add the garlic and 1 1/2 tablespoons of curry powder and stir for 1 minute, until fragrant.',
      'Add the drained chickpeas, the halved tomatoes and the coconut milk. Simmer for 10 minutes, stirring now and then, until it thickens a little.',
      'Meanwhile, heat the rice as its package says.',
      'Stir the spinach into the curry until it wilts. Season with salt and serve over the rice.',
    ],
  },
  {
    id: 'tj-ginger-chicken-stir-fry',
    name: 'Ginger-Soy Chicken Stir-Fry',
    theme: 'asian',
    servings: 2,
    totalMinutes: 25,
    protein: 'chicken',
    ingredients: [
      { name: 'boneless, skinless chicken thighs', quantity: 0.75, unit: 'lb' },
      { name: 'frozen stir-fry vegetables', quantity: 3, unit: 'cup' },
      { name: 'frozen jasmine rice (pouch)', quantity: 1, unit: '' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'green onions', quantity: 0.5, unit: 'bunch' },
    ],
    pantry: [...PANTRY, 'soy sauce', 'honey', 'ground ginger'],
    steps: [
      'Mix 3 tablespoons of soy sauce, 1 tablespoon of honey, 1/2 teaspoon of ground ginger and 2 tablespoons of water in a cup.',
      'Cut the chicken into thin strips. Heat 1 tablespoon of oil in a large skillet over high and cook the chicken for 5 to 6 minutes, until browned and it reads 165°F. Move it to a plate.',
      'Add the frozen vegetables and minced garlic to the pan. Stir-fry for 4 to 5 minutes, until hot and any water has cooked off.',
      'Meanwhile, heat the rice as its package says.',
      'Return the chicken, pour in the sauce and toss for 1 minute until glossy. Serve over the rice with sliced green onions.',
    ],
  },
];

/** Every ingredient the recipes above shop for, with where to find it. */
export const TRADER_JOES_ITEMS: Record<string, StoreItem> = {
  avocado: { section: 'Produce', note: 'Sold singly or in a small bag.', swap: 'ready-made guacamole' },
  'baby spinach': { section: 'Produce', note: 'Sold in a small bag or tub.', swap: 'baby kale or a spring mix', atHome: 'Put a paper towel in the bag to keep it dry. Use it in the first half of the week.' },
  'cherry tomatoes': { section: 'Produce', note: 'Sold in a small tub. Keep them out of the fridge.', swap: 'grape tomatoes' },
  cucumber: { section: 'Produce', swap: 'a few mini cucumbers' },
  garlic: { section: 'Produce', note: 'Also sold peeled, or frozen in cubes.' },
  'green onions': { section: 'Produce', swap: 'chives' },
  lemon: { section: 'Produce', note: 'Sold singly or by the bag.' },
  'yellow onion': { section: 'Produce', note: 'Sold singly or by the bag.' },

  'boneless, skinless chicken thighs': { section: 'Meat and fish', note: 'Sold in packs of about 1 1/2 lb.', swap: 'chicken breasts' },
  'cod fillets': { section: 'Meat and fish', note: 'Sold fresh or frozen.', swap: 'any firm white fish, fresh or frozen', atHome: "Cook it first. If that won't be within a day, freeze it today." },
  'ground turkey': { section: 'Meat and fish', note: 'Sold in packs of about 1 lb.', swap: 'ground chicken or beef' },

  eggs: { section: 'Fridge' },
  'crumbled feta': { section: 'Fridge', note: 'Sold in a small tub.', swap: 'a block of feta to crumble' },
  'grated Parmesan': { section: 'Fridge', swap: 'shredded Parmesan or Pecorino' },
  'plain Greek yogurt': { section: 'Fridge', note: 'A tub covers the whole week.', swap: 'sour cream' },
  salsa: { section: 'Fridge', note: 'Fresh salsa is in the fridge; jarred is in the aisles.' },

  naan: { section: 'Bakery', note: 'Often sold frozen as well.', swap: 'pita bread' },
  'pita bread': { section: 'Bakery', swap: 'naan or flatbread' },

  'black beans (15 oz can)': { section: 'Pantry' },
  'chickpeas (15 oz can)': { section: 'Pantry' },
  'coconut milk (13.5 oz can)': { section: 'Pantry', swap: 'light coconut milk' },
  orzo: { section: 'Pantry', swap: 'any small pasta' },
  'shelf-stable potato gnocchi': { section: 'Pantry', note: 'Vacuum-packed, in the pasta aisle. Also sold frozen.', swap: 'frozen gnocchi, browned from frozen' },
  'tikka masala simmer sauce (jar)': { section: 'Pantry', note: 'With the jarred Indian sauces.', swap: 'any jarred curry simmer sauce' },

  'frozen jasmine rice (pouch)': { section: 'Frozen', note: 'Sold as a box of microwave pouches; each pouch serves about 2.', swap: 'frozen brown rice, or cook 3/4 cup dry rice' },
  'frozen stir-fry vegetables': { section: 'Frozen', note: 'Any mixed stir-fry blend.', swap: 'a bag of frozen broccoli and peppers' },
};
