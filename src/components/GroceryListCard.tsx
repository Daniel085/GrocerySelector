import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { GroceryItem } from '../types';
import { exportGroceryListAsText } from '../utils/mealParser';
import { Emoji, Notice } from './ui';
import { buttonClass } from './buttonClass';

interface GroceryListCardProps {
  items: GroceryItem[];
  onStartOver: () => void;
  /** The store a one-trip plan is for. */
  storeName?: string;
  /** Shown in place of the plain list, e.g. a store checklist. */
  children?: ReactNode;
}

type CopyState = 'idle' | 'copied' | 'failed';

export function GroceryListCard({ items, onStartOver, storeName, children }: GroceryListCardProps) {
  const [copy, setCopy] = useState<CopyState>('idle');
  const fallback = useRef<HTMLTextAreaElement>(null);
  const text = exportGroceryListAsText(items);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopy('copied');
    } catch {
      setCopy('failed');
    }
  };

  // If the clipboard is blocked, hand over the text, selected and ready to copy by hand.
  useEffect(() => {
    if (copy === 'failed') fallback.current?.select();
  }, [copy]);

  return (
    <section aria-labelledby="list-heading" className="retro-card food-accent relative overflow-hidden p-4 sm:p-8 text-ink">
      <div className="relative z-10 flex flex-wrap justify-between items-center gap-4 mb-6">
        <h2 id="list-heading" className="font-display font-bold text-2xl sm:text-4xl retro-text-shadow">
          <Emoji>📋</Emoji> {storeName ? `${storeName} shopping list` : 'Grocery list'}
        </h2>
        {items.length > 0 && (
          <button onClick={handleCopy} className={`${buttonClass.action} w-full sm:w-auto !text-xl`}>
            Copy list
          </button>
        )}
      </div>

      {/* Always in the page so the result is announced when it changes. */}
      <div role="status" className="relative z-10">
        {copy === 'copied' && (
          <Notice kind="success" className="mb-6">
            Copied {items.length} items.{' '}
            {storeName ? 'Paste them into your notes or a message.' : "Paste them into your notes, or one line at a time into Walmart.com's search."}
          </Notice>
        )}
      </div>

      {copy === 'failed' && (
        <Notice kind="warn" title="Couldn't copy automatically" className="relative z-10 mb-6">
          <label htmlFor="list-text" className="block mb-2">
            Your browser blocked the clipboard. The list is selected below: copy it with your keyboard or a long press.
          </label>
          <textarea
            id="list-text"
            ref={fallback}
            readOnly
            value={text}
            rows={Math.min(items.length, 12)}
            className="w-full rounded-xl border-2 border-ink bg-cream p-3 font-mono text-sm"
          />
        </Notice>
      )}

      {children ? (
        children
      ) : items.length > 0 ? (
        <ul className="relative z-10 space-y-3">
          {items.map((item, i) => (
            <li
              key={`${item.name}-${i}`}
              className="flex flex-wrap justify-between items-center gap-3 p-4 rounded-2xl bg-cream border-2 border-teal"
            >
              <span className="flex-1 min-w-0 break-words">
                <span className="font-slab font-bold text-lg capitalize">{item.name}</span>
                {item.quantity && <span className="ml-2">{item.quantity}</span>}
              </span>
              <span className="text-sm font-bold whitespace-nowrap bg-mustard text-ink px-3 py-1 rounded-full">
                Day{item.usedInDays.length > 1 ? 's' : ''} {item.usedInDays.join(', ')}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Notice kind="warn" className="relative z-10" actions={<button onClick={onStartOver} className={buttonClass.secondary}>Start over</button>}>
          This plan has no grocery items, which means the AI left out its ingredients. Start over and make a new plan.
        </Notice>
      )}

      {!storeName && (
        <p className="relative z-10 mt-6 text-muted">
          <Emoji>💡</Emoji> The copied list has one item per line, like “2 lb ground beef”, ready to paste into Walmart.com's search or
          your notes app.
        </p>
      )}
    </section>
  );
}
