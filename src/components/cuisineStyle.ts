import type { CuisineTheme } from '../types';

interface CuisineStyle {
  /** Tile fill with its text colour (AA for 16px bold). */
  fill: string;
  /** The cuisine's deep shade, for text and accents on white. */
  deep: string;
  /** A left border in the cuisine colour, for each dinner. */
  bar: string;
}

// Literal class strings, so Tailwind finds them.
const STYLES: Record<CuisineTheme, CuisineStyle> = {
  italian: { fill: 'bg-italian text-white', deep: 'text-italian-deep', bar: 'border-italian' },
  mexican: { fill: 'bg-mexican text-coal', deep: 'text-mexican-deep', bar: 'border-mexican' },
  asian: { fill: 'bg-asian text-white', deep: 'text-asian-deep', bar: 'border-asian' },
  mediterranean: { fill: 'bg-mediterranean text-white', deep: 'text-mediterranean-deep', bar: 'border-mediterranean' },
  american: { fill: 'bg-american text-white', deep: 'text-american-deep', bar: 'border-american' },
  indian: { fill: 'bg-indian text-coal', deep: 'text-indian-deep', bar: 'border-indian' },
};

/** Without a cuisine (an AI plan that didn't say), dinners use the brand green. */
const NEUTRAL: CuisineStyle = { fill: 'bg-ink text-white', deep: 'text-ink', bar: 'border-ink' };

export function cuisineStyle(cuisine?: CuisineTheme): CuisineStyle {
  return cuisine ? STYLES[cuisine] : NEUTRAL;
}
