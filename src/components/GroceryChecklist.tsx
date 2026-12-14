import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import type { GroceryItem } from '../types';
import type { CopyState } from '../hooks/useCopyList';
import { groupBySection } from '../utils/storeSections';
import { Notice } from './ui';
import { buttonClass } from './buttonClass';

const stapleKey = (name: string) => `staple:${name}`;

/** "chipotle peppers in adobo" -> "Chipotle peppers in adobo". */
const sentenceCase = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

interface GroceryChecklistProps {
  items: GroceryItem[];
  /** Staples the recipes assume are at home (store plans). */
  staples?: string[];
  storeName?: string;
  /** Names ticked off so far: items and staples. Saved with the plan. */
  checked: string[];
  onToggle: (name: string) => void;
  copyState: CopyState;
  copyText: string;
  onStartOver: () => void;
}

/** The shopping list, in store order, with a round box to tick per item. */
export function GroceryChecklist({ items, staples = [], storeName, checked, onToggle, copyState, copyText, onStartOver }: GroceryChecklistProps) {
  const fallback = useRef<HTMLTextAreaElement>(null);
  const inCart = items.filter(item => checked.includes(item.name)).length;

  useEffect(() => {
    if (copyState === 'failed') fallback.current?.select();
  }, [copyState]);

  if (items.length === 0) {
    return (
      <Notice kind="warn" actions={<button onClick={onStartOver} className={buttonClass.small}>Start over</button>}>
        This plan has no grocery items, which means the AI left out its ingredients. Start over and make a new plan.
      </Notice>
    );
  }

  return (
    <>
      <div role="status">
        {copyState === 'copied' && (
          <Notice kind="success" className="mb-4">
            Copied {items.length} items, one per line. Paste them into your notes{storeName ? '' : ", or one at a time into a store's search"}.
          </Notice>
        )}
      </div>

      {copyState === 'failed' && (
        <Notice kind="warn" title="Couldn't copy automatically" className="mb-4">
          <label htmlFor="list-text" className="block mb-2">
            Your browser blocked the clipboard. The list is selected below: copy it with your keyboard or a long press.
          </label>
          <textarea
            id="list-text"
            ref={fallback}
            readOnly
            value={copyText}
            rows={Math.min(items.length, 10)}
            className="w-full rounded-xl border border-line bg-surface p-3 font-mono text-meta"
          />
        </Notice>
      )}

      <div className="mb-5">
        <div className="flex justify-between items-baseline mb-2">
          <p className="font-semibold">{inCart === items.length ? 'Everything is in the cart' : `${inCart} of ${items.length} in the cart`}</p>
        </div>
        <div className="h-2 rounded-full bg-line overflow-hidden" aria-hidden="true">
          <div className="h-full rounded-full bg-ink transition-[width] duration-300" style={{ width: `${(inCart / items.length) * 100}%` }} />
        </div>
      </div>

      {staples.length > 0 && (
        <Group title="Before you go: check at home" note="The recipes assume you have these. Tick what you have.">
          {staples.map(staple => (
            <TickRow key={staple} checked={checked.includes(stapleKey(staple))} onChange={() => onToggle(stapleKey(staple))}>
              <span>{sentenceCase(staple)}</span>
            </TickRow>
          ))}
        </Group>
      )}

      {groupBySection(items).map(({ section, items: sectionItems }) => (
        <Group key={section} title={section}>
          {sectionItems.map(item => (
            <TickRow key={item.name} checked={checked.includes(item.name)} onChange={() => onToggle(item.name)}>
              <span className="block">
                <span>{sentenceCase(item.name)}</span>
                {item.quantity && <span className="text-muted"> · {item.quantity}</span>}
              </span>
              <span className="block text-meta text-muted">
                Day{item.usedInDays.length > 1 ? 's' : ''} {item.usedInDays.join(', ')}
                {item.note && `. ${item.note}`}
                {item.swap && `. If it's out: ${item.swap}`}
              </span>
            </TickRow>
          ))}
        </Group>
      ))}

      <p className="text-caption text-muted">
        {storeName
          ? `Amounts are what the dinners use, not pack sizes. Stock varies: these are items ${storeName} usually carries, with a swap where one may be missing. This app isn't affiliated with ${storeName}.`
          : 'Amounts are what the dinners use. Ticks are saved on this device, so the list survives a lost signal in the store.'}
      </p>
    </>
  );
}

function Group({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  const id = `group-${title.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <section aria-labelledby={id} className="mb-5">
      <h3 id={id} className="font-slab font-bold text-subhead mb-1 px-1">
        {title}
      </h3>
      {note && <p className="text-meta text-muted mb-2 px-1">{note}</p>}
      <ul className="bg-surface rounded-2xl border border-line overflow-hidden">{children}</ul>
    </section>
  );
}

function TickRow({ checked, onChange, children }: { checked: boolean; onChange: () => void; children: ReactNode }) {
  return (
    <li className="border-b border-line last:border-b-0">
      <label className="flex items-start gap-3 min-h-11 px-4 py-3 cursor-pointer hover:bg-paper transition-colors">
        <input type="checkbox" checked={checked} onChange={onChange} className="tick mt-0.5" />
        <span className={`min-w-0 flex-1 break-words ${checked ? 'line-through text-muted' : ''}`}>{children}</span>
      </label>
    </li>
  );
}
