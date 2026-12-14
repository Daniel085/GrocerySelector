import type { ReactNode } from 'react';
import { STORE_SECTIONS } from '../types';
import type { GroceryItem } from '../types';

interface StoreChecklistProps {
  storeName: string;
  items: GroceryItem[];
  /** Staples the recipes assume are at home. */
  staples: string[];
  dinners: number;
  /** Names ticked off so far: items and staples. */
  checked: string[];
  onToggle: (name: string) => void;
}

const stapleKey = (name: string) => `staple:${name}`;

/** A shopping list to use in the store: grouped by section, with a box to tick per item. */
export function StoreChecklist({ storeName, items, staples, dinners, checked, onToggle }: StoreChecklistProps) {
  const inCart = items.filter(item => checked.includes(item.name)).length;
  const sections = STORE_SECTIONS.map(section => ({ section, items: items.filter(item => item.section === section) })).filter(
    group => group.items.length > 0,
  );

  return (
    <div className="relative z-10">
      <dl className="grid grid-cols-3 gap-2 sm:gap-4 mb-6 text-center">
        {[
          ['Dinners', dinners],
          ['Items', items.length],
          ['Stores', 1],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl bg-sage/40 border-2 border-teal p-3">
            <dt className="text-sm font-semibold">{label}</dt>
            <dd className="font-display font-bold text-3xl">{value}</dd>
          </div>
        ))}
      </dl>

      {staples.length > 0 && (
        <section aria-labelledby="staples-heading" className="mb-6 p-4 rounded-2xl bg-mustard/30 border-2 border-mustard">
          <h3 id="staples-heading" className="font-slab font-bold text-xl mb-1">Before you go: do you have these?</h3>
          <p className="mb-2">The recipes assume these are at home. Tick what you have, and add the rest to your trip.</p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6">
            {staples.map(staple => (
              <li key={staple}>
                <CheckRow checked={checked.includes(stapleKey(staple))} onChange={() => onToggle(stapleKey(staple))}>
                  <span className="capitalize">{staple}</span>
                </CheckRow>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p role="status" className="font-semibold mb-4">
        {inCart === items.length ? `All ${items.length} items are in the cart.` : `${inCart} of ${items.length} in the cart`}
      </p>

      {sections.map(({ section, items: sectionItems }) => (
        <section key={section} aria-label={section} className="mb-6">
          <h3 className="font-slab font-bold text-xl mb-2 border-b-2 border-teal pb-1">{section}</h3>
          <ul>
            {sectionItems.map(item => (
              <li key={item.name} className="border-b border-teal/40 last:border-b-0">
                <CheckRow checked={checked.includes(item.name)} onChange={() => onToggle(item.name)}>
                  <span className="block">
                    <span className="font-slab font-bold text-lg capitalize">{item.name}</span>
                    <span className="ml-2">{item.quantity}</span>
                  </span>
                  <span className="block text-sm text-muted">
                    Day{item.usedInDays.length > 1 ? 's' : ''} {item.usedInDays.join(', ')}
                    {item.note && `. ${item.note}`}
                    {item.swap && ` If it's out: ${item.swap}.`}
                  </span>
                </CheckRow>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <p className="text-muted text-sm">
        Amounts are what the five dinners use, not pack sizes. Stock varies by warehouse and season: these are items {storeName} usually
        carries, with a swap where one is likely to be missing. This app isn't affiliated with {storeName}.
      </p>
    </div>
  );
}

function CheckRow({ checked, onChange, children }: { checked: boolean; onChange: () => void; children: ReactNode }) {
  return (
    <label className="flex items-start gap-3 min-h-11 py-2 cursor-pointer">
      <input type="checkbox" checked={checked} onChange={onChange} className="mt-1 size-6 shrink-0 accent-action" />
      <span className={`min-w-0 break-words ${checked ? 'line-through text-muted' : ''}`}>{children}</span>
    </label>
  );
}
