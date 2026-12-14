import { CUISINE_THEMES } from '../types';
import type { CuisineTheme } from '../types';
import { libraryRecipeCount } from '../data/recipes';
import { cuisineStyle } from './cuisineStyle';
import { Check } from './StorePicker';
import { Emoji } from './ui';

interface ThemePickerProps {
  selected: CuisineTheme[];
  /** Adds the cuisine to the week, or takes it out. */
  onToggle: (theme: CuisineTheme) => void;
}

/** Bold colour tiles, one per cuisine. The colour is only behind a short label, so it stays readable. */
export function ThemePicker({ selected, onToggle }: ThemePickerProps) {
  return (
    <section aria-labelledby="cuisine-heading" className="mb-8">
      <h2 id="cuisine-heading" className="font-slab font-bold text-subhead">
        What are you craving?
      </h2>
      <p className="text-meta text-muted mb-3">Pick one, or a few to mix through the week.</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {CUISINE_THEMES.map(theme => {
          const isSelected = selected.includes(theme.id);
          const ready = libraryRecipeCount(theme.id) > 0;
          return (
            <button
              key={theme.id}
              onClick={() => onToggle(theme.id)}
              aria-pressed={isSelected}
              className={`relative flex flex-col justify-between items-start gap-3 min-h-24 p-3 sm:p-4 rounded-xl border-2 border-ink text-left transition-transform ${
                cuisineStyle(theme.id).fill
              } ${isSelected ? 'outline-3 outline-offset-2 outline-ink' : 'motion-safe:hover:-translate-y-0.5'}`}
            >
              {isSelected && <Check />}
              <Emoji className="text-3xl">{theme.emoji}</Emoji>
              <span>
                <span className="block font-bold leading-tight">{theme.name}</span>
                <span className="block text-caption font-semibold">{ready ? 'Ready now' : 'With AI'}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
