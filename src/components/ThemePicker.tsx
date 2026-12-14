import { useEffect, useRef } from 'react';
import { CUISINE_THEMES } from '../types';
import type { CuisineTheme } from '../types';
import { libraryRecipeCount, testedRecipeCount } from '../data/recipes';
import { Emoji } from './ui';

interface ThemePickerProps {
  selected: CuisineTheme | null;
  onSelect: (theme: CuisineTheme) => void;
  /** Move focus to the heading when shown, e.g. after Start Over. */
  autoFocus?: boolean;
}

export function ThemePicker({ selected, onSelect, autoFocus = false }: ThemePickerProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (autoFocus) heading.current?.focus();
  }, [autoFocus]);

  return (
    <>
      <h2 ref={heading} tabIndex={-1} className="relative z-10 font-display font-bold text-ink text-2xl sm:text-4xl mb-6 text-center retro-text-shadow">
        Choose a cuisine
      </h2>
      <div className="relative z-10 grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
        {CUISINE_THEMES.map(theme => {
          const isSelected = selected === theme.id;
          const cookbook = libraryRecipeCount(theme.id);
          const tested = testedRecipeCount(theme.id);
          return (
            <button
              key={theme.id}
              onClick={() => onSelect(theme.id)}
              aria-pressed={isSelected}
              className={`relative min-h-11 p-3 sm:p-6 rounded-2xl border-4 text-ink transition-[transform,box-shadow,border-color] ${
                isSelected
                  ? 'border-ink bg-mustard ring-4 ring-ink/30 shadow-xl motion-safe:scale-[1.03]'
                  : 'border-teal bg-cream hover:border-ink hover:shadow-lg motion-safe:hover:scale-[1.03]'
              }`}
            >
              {isSelected && (
                <span className="absolute top-2 right-2 rounded-full bg-ink text-cream text-xs font-bold px-2 py-0.5">
                  ✓ Selected
                </span>
              )}
              <Emoji className="block text-4xl sm:text-6xl mb-2">{theme.emoji}</Emoji>
              <span className="block font-slab font-bold text-lg sm:text-xl break-words">{theme.name}</span>
              <span className={`block mt-1 text-sm font-semibold ${isSelected ? 'text-ink' : 'text-muted'}`}>
                {cookbook > 0 ? `${cookbook} cookbook recipes${tested > 0 ? `, ${tested} tested` : ''}` : 'AI only'}
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
