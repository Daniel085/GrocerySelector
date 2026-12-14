import { CUISINE_THEMES } from '../types';
import type { CuisineTheme } from '../types';
import { libraryRecipeCount } from '../data/recipes';
import { cuisineStyle } from './cuisineStyle';
import { Check } from './StorePicker';
import { Emoji } from './ui';

interface ThemePickerProps {
  selected: CuisineTheme | null;
  onSelect: (theme: CuisineTheme) => void;
}

/** Bold colour tiles, one per cuisine. The colour is only behind a short label, so it stays readable. */
export function ThemePicker({ selected, onSelect }: ThemePickerProps) {
  return (
    <section aria-labelledby="cuisine-heading" className="mb-8">
      <h2 id="cuisine-heading" className="font-slab font-bold text-subhead mb-3">
        What are you craving?
      </h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {CUISINE_THEMES.map(theme => {
          const isSelected = selected === theme.id;
          const ready = libraryRecipeCount(theme.id) > 0;
          return (
            <button
              key={theme.id}
              onClick={() => onSelect(theme.id)}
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
