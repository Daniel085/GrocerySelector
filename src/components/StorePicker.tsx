import { useEffect, useRef } from 'react';
import type { StoreId } from '../types';
import { Emoji } from './ui';

/** Where the week's shopping happens: a store with its own plans, or anywhere. */
export type ShopAt = StoreId | 'any';

// Plain white tiles: no store colours, so the app never looks like a store's own.
const OPTIONS: { id: ShopAt; emoji: string; name: string; detail: string }[] = [
  { id: 'any', emoji: '🧺', name: 'Any supermarket', detail: 'Pick a cuisine' },
  { id: 'costco', emoji: '🛒', name: 'Costco', detail: 'One trip, one short list' },
  { id: 'traderJoes', emoji: '🛍️', name: "Trader Joe's", detail: 'Quick dinners, small packs' },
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
    <section aria-labelledby="store-heading" className="mb-8">
      <h2 id="store-heading" ref={heading} tabIndex={-1} className="font-slab font-bold text-subhead mb-3">
        Where are you shopping?
      </h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {OPTIONS.map(option => {
          const isSelected = selected === option.id;
          return (
            <button
              key={option.id}
              onClick={() => onSelect(option.id)}
              // Three tiles on a two-column phone grid: "Any supermarket" takes the top row.
              data-wide={option.id === 'any' || undefined}
              aria-pressed={isSelected}
              className={`relative flex flex-col items-start gap-1 min-h-11 data-wide:col-span-2 sm:data-wide:col-span-1 p-3 sm:p-4 rounded-xl border-2 border-ink text-left text-ink transition-colors ${
                isSelected ? 'bg-tint outline-3 outline-offset-2 outline-ink' : 'bg-surface hover:bg-tint'
              }`}
            >
              {isSelected && <Check />}
              <Emoji className="text-3xl">{option.emoji}</Emoji>
              <span className="font-semibold leading-tight">{option.name}</span>
              <span className="text-caption text-muted">{option.detail}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/** The selected tile's badge: shape and words, not only colour. */
export function Check() {
  return (
    <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-ink text-white text-caption font-semibold px-2 py-0.5">
      <span aria-hidden="true">✓</span>
      <span className="sr-only">Selected</span>
    </span>
  );
}
