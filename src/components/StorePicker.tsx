import { useEffect, useRef } from 'react';
import type { StoreId } from '../types';
import { Emoji } from './ui';

/** Where the week's shopping happens: a store with its own plans, or anywhere. */
export type ShopAt = StoreId | 'any';

const OPTIONS: { id: ShopAt; emoji: string; name: string; detail: string }[] = [
  { id: 'costco', emoji: '🛒', name: 'Costco', detail: 'One trip. Big packs shared across five dinners.' },
  { id: 'any', emoji: '🧺', name: 'Any supermarket', detail: 'Pick a cuisine and shop anywhere.' },
];

interface StorePickerProps {
  selected: ShopAt;
  onSelect: (shopAt: ShopAt) => void;
  /** Move focus to the heading when shown, e.g. after Start Over. */
  autoFocus?: boolean;
}

export function StorePicker({ selected, onSelect, autoFocus = false }: StorePickerProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (autoFocus) heading.current?.focus();
  }, [autoFocus]);

  return (
    <>
      <h2 ref={heading} tabIndex={-1} className="relative z-10 font-display font-bold text-ink text-2xl sm:text-4xl mb-6 text-center retro-text-shadow">
        Where are you shopping?
      </h2>
      <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-5 mb-8">
        {OPTIONS.map(option => {
          const isSelected = selected === option.id;
          return (
            <button
              key={option.id}
              onClick={() => onSelect(option.id)}
              aria-pressed={isSelected}
              className={`relative flex items-center gap-4 min-h-11 p-4 rounded-2xl border-4 text-left text-ink transition-[box-shadow,border-color] ${
                isSelected ? 'border-ink bg-mustard ring-4 ring-ink/30 shadow-xl' : 'border-teal bg-cream hover:border-ink hover:shadow-lg'
              }`}
            >
              <Emoji className="text-4xl">{option.emoji}</Emoji>
              <span className="min-w-0">
                <span className="block font-slab font-bold text-xl">
                  {option.name}
                  {isSelected && <span className="ml-2 align-middle rounded-full bg-ink text-cream text-xs font-body px-2 py-0.5">✓ Selected</span>}
                </span>
                <span className={`block text-sm font-semibold ${isSelected ? 'text-ink' : 'text-muted'}`}>{option.detail}</span>
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
