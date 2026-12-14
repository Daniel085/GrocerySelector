import type { LibraryRecipe, StoreItem } from './types';

/**
 * Costco one-trip recipe set, written for this project.
 *
 * Costco sells few items in large packs, so these dinners draw on a short
 * shared list: rotisserie chicken, chicken thighs, ground beef, bell peppers,
 * spinach, rice, penne, tortillas, shredded cheese, salsa and limes. The
 * cuisines differ so the week doesn't taste the same twice. All recipes
 * serve 4.
 *
 * The app has no live stock data. Every item is one Costco usually carries,
 * and COSTCO_ITEMS gives a swap for the ones most likely to be missing.
 */

const PANTRY = ['olive oil', 'salt', 'black pepper'];

export const COSTCO_SERVINGS = 4;

export const COSTCO_RECIPES: LibraryRecipe[] = [
  {
    id: 'cos-lime-butter-salmon',
    name: 'Lime-Butter Salmon with Rice and Garlicky Spinach',
    theme: 'mediterranean',
    servings: 4,
    totalMinutes: 30,
    protein: 'fish',
    cookOrder: 0,
    ingredients: [
      { name: 'salmon fillets', quantity: 1.5, unit: 'lb' },
      { name: 'jasmine rice', quantity: 1.5, unit: 'cup' },
      { name: 'baby spinach', quantity: 10, unit: 'oz' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'lime', quantity: 2, unit: '' },
    ],
    pantry: [...PANTRY, 'butter'],
    steps: [
      'Heat the oven to 425°F. Rinse the rice, then bring it to a boil with 2 1/4 cups of water and a pinch of salt. Cover and cook on low for 15 minutes, then leave it covered off the heat.',
      'Cut the salmon into 4 pieces and set them skin-side down on a lined baking sheet. Season with salt and pepper. Roast for 10 to 12 minutes, until the thickest part flakes and reads 145°F.',
      'While the salmon roasts, melt 3 tablespoons of butter in a large skillet over medium heat. Add the minced garlic and cook for 30 seconds. Take out half of the garlic butter and stir the juice of one lime into it.',
      'Add the spinach to the skillet a handful at a time, turning it until it has just wilted, about 2 minutes. Season with salt.',
      'Spoon the lime butter over the salmon. Serve with the rice, the spinach and the second lime cut into wedges.',
    ],
  },
  {
    id: 'cos-rotisserie-chicken-tacos',
    name: 'Rotisserie Chicken Tacos with Peppers and Lime',
    theme: 'mexican',
    servings: 4,
    totalMinutes: 20,
    protein: 'chicken',
    cookOrder: 1,
    ingredients: [
      { name: 'rotisserie chicken', quantity: 0.5, unit: '' },
      { name: 'flour tortillas', quantity: 8, unit: '' },
      { name: 'bell pepper', quantity: 2, unit: '' },
      { name: 'yellow onion', quantity: 0.5, unit: '' },
      { name: 'shredded Mexican cheese blend', quantity: 1, unit: 'cup' },
      { name: 'avocado', quantity: 2, unit: '' },
      { name: 'lime', quantity: 1, unit: '' },
      { name: 'plain Greek yogurt', quantity: 0.25, unit: 'cup' },
      { name: 'salsa', quantity: 0.5, unit: 'cup' },
    ],
    pantry: [...PANTRY, 'chili powder'],
    steps: [
      'Pull the meat from half of the chicken and shred it with two forks; you want about 3 cups. Slice the peppers and the onion into thin strips.',
      'Heat 1 tablespoon of oil in a large skillet over medium-high. Cook the peppers and onion with a pinch of salt for 6 to 8 minutes, until soft and browned at the edges.',
      'Add the chicken, 2 teaspoons of chili powder and 2 tablespoons of water. Stir for 2 to 3 minutes, until the chicken is hot all the way through. Squeeze in half the lime.',
      'Warm the tortillas in a dry pan for about 20 seconds a side. Slice the avocados and cut the rest of the lime into wedges.',
      'Fill the tortillas with the chicken and peppers. Top with cheese, avocado, salsa and a spoonful of yogurt.',
    ],
  },
  {
    id: 'cos-rotisserie-pesto-penne',
    name: 'Rotisserie Chicken Pesto Penne',
    theme: 'italian',
    servings: 4,
    totalMinutes: 25,
    protein: 'chicken',
    cookOrder: 1,
    ingredients: [
      { name: 'rotisserie chicken', quantity: 0.5, unit: '' },
      { name: 'penne pasta', quantity: 1, unit: 'lb' },
      { name: 'basil pesto', quantity: 0.5, unit: 'cup' },
      { name: 'baby spinach', quantity: 5, unit: 'oz' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'grated Parmesan', quantity: 0.5, unit: 'cup' },
    ],
    pantry: PANTRY,
    steps: [
      'Bring a large pot of well-salted water to a boil. Cook the penne as the package says. Scoop out a cup of the cooking water before you drain it.',
      'While the pasta cooks, pull the meat from half of the chicken and tear it into bite-size pieces; you want about 3 cups.',
      'In the empty pasta pot, warm 1 tablespoon of oil over medium heat. Cook the minced garlic for 30 seconds, then add the chicken and stir for 2 minutes to heat it through.',
      'Add the spinach and stir until it wilts, about 1 minute. Take the pot off the heat.',
      'Add the drained penne, the pesto and half of the Parmesan. Toss, loosening with splashes of the cooking water until the sauce coats the pasta. Season with pepper and serve with the rest of the Parmesan.',
    ],
  },
  {
    id: 'cos-chicken-bean-quesadillas',
    name: 'Chicken and Black Bean Quesadillas',
    theme: 'american',
    servings: 4,
    totalMinutes: 25,
    protein: 'chicken',
    cookOrder: 1,
    ingredients: [
      { name: 'rotisserie chicken', quantity: 0.5, unit: '' },
      { name: 'flour tortillas', quantity: 8, unit: '' },
      { name: 'shredded Mexican cheese blend', quantity: 2, unit: 'cup' },
      { name: 'black beans (15 oz can)', quantity: 1, unit: '' },
      { name: 'bell pepper', quantity: 1, unit: '' },
      { name: 'salsa', quantity: 0.5, unit: 'cup' },
      { name: 'plain Greek yogurt', quantity: 0.25, unit: 'cup' },
    ],
    pantry: [...PANTRY, 'ground cumin'],
    steps: [
      'Pull the meat from half of the chicken and chop it small; you want about 3 cups. Drain and rinse the beans. Dice the pepper finely.',
      'In a bowl, mix the chicken, beans, pepper, 1 teaspoon of cumin and a pinch of salt.',
      'Lay out 4 tortillas. Scatter each with 1/4 cup of cheese, a quarter of the filling, then another 1/4 cup of cheese. Top with a second tortilla and press down.',
      'Heat a large skillet over medium with a thin film of oil. Cook one quesadilla at a time, 2 to 3 minutes a side, until crisp and golden and the cheese has melted. Keep the finished ones warm in a 200°F oven.',
      'Cut into wedges and serve with the salsa and yogurt for dipping.',
    ],
  },
  {
    id: 'cos-sheet-pan-chicken-sweet-potato',
    name: 'Sheet-Pan Chicken Thighs with Sweet Potatoes and Broccoli',
    theme: 'american',
    servings: 4,
    totalMinutes: 45,
    protein: 'chicken',
    ingredients: [
      { name: 'boneless, skinless chicken thighs', quantity: 2, unit: 'lb' },
      { name: 'sweet potato', quantity: 2, unit: '' },
      { name: 'broccoli florets', quantity: 1, unit: 'lb' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'lime', quantity: 1, unit: '' },
    ],
    pantry: [...PANTRY, 'chili powder'],
    steps: [
      'Heat the oven to 425°F. Peel the sweet potatoes and cut them into 3/4-inch cubes. Toss on a large baking sheet with 1 tablespoon of oil and a good pinch of salt. Roast for 10 minutes.',
      'Meanwhile, toss the chicken with 1 tablespoon of oil, the minced garlic, 2 teaspoons of chili powder, 1 teaspoon of salt and some pepper.',
      'Push the sweet potatoes to one side of the sheet. Add the chicken in a single layer and roast for 10 minutes.',
      'Toss the broccoli with 1 tablespoon of oil and a pinch of salt. Add it to the sheet, using a second sheet if it is crowded. Roast for 12 to 15 minutes more, until the chicken reads 165°F and the broccoli is browned at the edges.',
      'Squeeze the lime over everything and serve from the pan.',
    ],
  },
  {
    id: 'cos-honey-soy-chicken-stir-fry',
    name: 'Honey-Soy Chicken Stir-Fry with Rice',
    theme: 'asian',
    servings: 4,
    totalMinutes: 35,
    protein: 'chicken',
    ingredients: [
      { name: 'boneless, skinless chicken thighs', quantity: 1.5, unit: 'lb' },
      { name: 'jasmine rice', quantity: 1.5, unit: 'cup' },
      { name: 'bell pepper', quantity: 2, unit: '' },
      { name: 'broccoli florets', quantity: 0.75, unit: 'lb' },
      { name: 'yellow onion', quantity: 0.5, unit: '' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
    ],
    pantry: ['olive oil', 'salt', 'soy sauce', 'honey', 'cornstarch'],
    steps: [
      'Rinse the rice, then bring it to a boil with 2 1/4 cups of water and a pinch of salt. Cover and cook on low for 15 minutes, then leave it covered off the heat.',
      'Stir together 1/4 cup of soy sauce, 2 tablespoons of honey, 2 teaspoons of cornstarch and 1/4 cup of water. Cut the chicken into bite-size pieces. Slice the peppers and onion, and cut any large broccoli florets in half.',
      'Heat 1 tablespoon of oil in a large skillet or wok over high heat. Cook the chicken in a single layer for 6 to 8 minutes, turning once, until browned and 165°F inside. Move it to a plate.',
      'Add another tablespoon of oil to the pan. Stir-fry the broccoli, peppers and onion for 4 to 5 minutes, until crisp-tender. Add the minced garlic for the last 30 seconds.',
      'Return the chicken to the pan. Stir the sauce again, pour it in and cook for 1 to 2 minutes, until it thickens and turns glossy. Serve over the rice.',
    ],
  },
  {
    id: 'cos-beef-black-bean-burrito-bowls',
    name: 'Beef and Black Bean Burrito Bowls',
    theme: 'mexican',
    servings: 4,
    totalMinutes: 35,
    protein: 'beef',
    ingredients: [
      { name: 'ground beef', quantity: 1.5, unit: 'lb' },
      { name: 'jasmine rice', quantity: 1.5, unit: 'cup' },
      { name: 'black beans (15 oz can)', quantity: 1, unit: '' },
      { name: 'bell pepper', quantity: 1, unit: '' },
      { name: 'yellow onion', quantity: 0.5, unit: '' },
      { name: 'garlic', quantity: 2, unit: 'clove' },
      { name: 'salsa', quantity: 1, unit: 'cup' },
      { name: 'shredded Mexican cheese blend', quantity: 1, unit: 'cup' },
      { name: 'avocado', quantity: 2, unit: '' },
      { name: 'lime', quantity: 1, unit: '' },
      { name: 'plain Greek yogurt', quantity: 0.25, unit: 'cup' },
    ],
    pantry: [...PANTRY, 'chili powder', 'ground cumin'],
    steps: [
      'Rinse the rice, then bring it to a boil with 2 1/4 cups of water and a pinch of salt. Cover and cook on low for 15 minutes, then leave it covered off the heat.',
      'Dice the pepper and onion. Heat 1 tablespoon of oil in a large skillet over medium-high and cook them for 4 minutes, until starting to soften.',
      'Add the beef and break it up. Cook for 6 to 8 minutes, until no pink remains and it reads 160°F. Spoon off extra fat if there is a lot.',
      'Stir in the minced garlic, 1 tablespoon of chili powder, 2 teaspoons of cumin, 1 teaspoon of salt, the drained beans and half of the salsa. Simmer for 3 minutes.',
      'Stir the juice of half the lime into the rice. Divide the rice among bowls and top with the beef, cheese, sliced avocado, the rest of the salsa and a spoonful of yogurt. Serve with lime wedges.',
    ],
  },
  {
    id: 'cos-skillet-beef-spinach-penne',
    name: 'Skillet Beef and Spinach Penne',
    theme: 'italian',
    servings: 4,
    totalMinutes: 30,
    protein: 'beef',
    ingredients: [
      { name: 'ground beef', quantity: 1, unit: 'lb' },
      { name: 'penne pasta', quantity: 1, unit: 'lb' },
      { name: 'marinara sauce (jar)', quantity: 1, unit: '' },
      { name: 'baby spinach', quantity: 5, unit: 'oz' },
      { name: 'yellow onion', quantity: 0.5, unit: '' },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'grated Parmesan', quantity: 0.5, unit: 'cup' },
    ],
    pantry: PANTRY,
    steps: [
      'Bring a large pot of well-salted water to a boil. Cook the penne for 1 minute less than the package says. Scoop out a cup of the cooking water before you drain it.',
      'Meanwhile, dice the onion. Heat 1 tablespoon of oil in a large, deep skillet over medium-high and cook the onion for 3 minutes.',
      'Add the beef and break it up. Cook for 6 to 8 minutes, until no pink remains and it reads 160°F. Stir in the minced garlic for the last 30 seconds. Spoon off extra fat if there is a lot.',
      'Pour in about 3 cups of the marinara and simmer for 5 minutes. Stir in the spinach until it wilts.',
      'Add the drained penne and toss over low heat for 1 minute, loosening with the cooking water if it looks dry. Serve with the Parmesan.',
    ],
  },
];

const BIG_PACK = 'Comes in a large pack: freeze what this week doesn\'t use.';

/** Every ingredient the recipes above shop for, with where to find it. */
export const COSTCO_ITEMS: Record<string, StoreItem> = {
  avocado: { section: 'Produce', note: 'Sold by the bag. Pick firm ones if you cook them late in the week.', swap: 'ready-made guacamole' },
  'baby spinach': { section: 'Produce', note: 'Sold in a large tub. The extra is good in eggs or smoothies.', swap: 'kale, or frozen spinach', atHome: 'Put a paper towel in the tub to keep it dry. Freeze a few handfuls for cooking if the week looks busy.' },
  'bell pepper': { section: 'Produce', note: 'Sold by the bag, any colours.' },
  'broccoli florets': { section: 'Produce', note: 'Sold in a large bag.', swap: 'frozen broccoli florets' },
  garlic: { section: 'Produce', note: 'Sold as a bag of whole heads; it keeps for weeks.' },
  lime: { section: 'Produce', note: 'Sold by the bag.', swap: 'lemons' },
  'sweet potato': { section: 'Produce', note: 'Sold by the bag; they keep for weeks.', swap: 'gold potatoes' },
  'yellow onion': { section: 'Produce', note: 'Sold by the bag; they keep for weeks.' },

  'boneless, skinless chicken thighs': { section: 'Meat and fish', note: BIG_PACK, swap: 'chicken breasts', atHome: "Keep what you'll cook in the next two days in the fridge. Freeze the rest today, in dinner-size bags with the date on." },
  'ground beef': { section: 'Meat and fish', note: BIG_PACK, swap: 'ground turkey', atHome: "Split it into the amounts each dinner needs. Fridge what you'll cook in two days; freeze the rest flat, with the date on." },
  'rotisserie chicken': { section: 'Meat and fish', note: 'Cook with it within 3 days.', swap: '1 1/2 lb chicken thighs per half chicken, cooked through', atHome: "If more than one dinner uses it, pull all the meat off tonight and split it into a tub for each. Freeze any you won't use within 3 days." },
  'salmon fillets': { section: 'Meat and fish', note: 'Cook it within a day or two, or buy frozen.', swap: 'any firm fish fillets', atHome: "Fridge, and cook it first. If that won't be within two days, freeze it today." },

  'basil pesto': { section: 'Fridge', note: 'A large jar: freeze the rest in an ice-cube tray.', atHome: 'Once opened, spoon what this week won\'t use into an ice-cube tray and freeze it.' },
  'grated Parmesan': { section: 'Fridge', swap: 'a wedge of Parmesan to grate' },
  'plain Greek yogurt': { section: 'Fridge', note: 'A large tub. It stands in for sour cream here.', swap: 'sour cream' },
  'shredded Mexican cheese blend': { section: 'Fridge', note: 'A large bag: it freezes well.', swap: 'shredded cheddar', atHome: "Freeze half the bag if you won't finish it in two weeks." },

  'flour tortillas': { section: 'Bakery', note: 'A large pack: they freeze well.', atHome: "Freeze what this week won't use, with paper between every few so they come apart." },

  'black beans (15 oz can)': { section: 'Pantry', note: 'Sold as a case of cans.' },
  'jasmine rice': { section: 'Pantry', note: 'A very large bag that lasts months.', swap: 'any long-grain white rice' },
  'marinara sauce (jar)': { section: 'Pantry', note: 'Sold as a multi-pack of jars.' },
  'penne pasta': { section: 'Pantry', note: 'Sold as a multi-pack.', swap: 'any short pasta' },
  salsa: { section: 'Pantry', note: 'A large jar. Also sold fresh in the fridge section.' },
};
