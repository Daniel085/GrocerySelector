import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { GroceryItem } from '../types';
import type { CopyState } from '../hooks/useCopyList';
import type { TickList } from '../hooks/useMealPlan';
import { groupBySection } from '../utils/storeSections';
import { groceryLines } from '../utils/mealParser';
import { hasAppleShortcuts } from '../utils/reminders';
import { SendToReminders } from './SendToReminders';
import { Notice, Segmented } from './ui';
import { buttonClass } from './buttonClass';

/** "chipotle peppers in adobo" -> "Chipotle peppers in adobo". */
const sentenceCase = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const dinners = (days: number[]) => (days.length === 0 ? '' : `Dinner${days.length > 1 ? 's' : ''} ${days.join(', ')}`);

type Step = 'home' | 'store';

interface GroceryChecklistProps {
  /** Everything the dinners use. */
  items: GroceryItem[];
  /** What is left to buy: `items` without what's at home, plus staples that ran out. */
  toBuy: GroceryItem[];
  /** Staples the recipes assume are at home. */
  staples?: string[];
  storeName?: string;
  have: string[];
  needStaples: string[];
  checked: string[];
  onToggle: (list: TickList, name: string) => void;
  copyState: CopyState;
  copyText: string;
  onStartOver: () => void;
}

/**
 * The shopping list in two steps. At home: tick what you already have, so it
 * comes off the list. In the store: the rest, in store order, ticked into the
 * cart. Then what to do with it all when you get back.
 */
export function GroceryChecklist(props: GroceryChecklistProps) {
  const { items, toBuy, staples = [], storeName, have, needStaples, checked, onToggle, copyState, copyText, onStartOver } = props;
  // Someone who has started shopping comes back to the store step.
  const [step, setStep] = useState<Step>(checked.length > 0 ? 'store' : 'home');
  const fallback = useRef<HTMLTextAreaElement>(null);
  const inCart = toBuy.filter(item => checked.includes(item.name)).length;
  const atHomeTips = toBuy.filter(item => item.atHome);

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
            Copied {toBuy.length} items to buy, one per line. Paste them into your notes{storeName ? '' : ", or one at a time into a store's search"}.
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
            rows={Math.min(toBuy.length, 10)}
            className="w-full rounded-xl border border-line bg-surface p-3 font-mono text-meta"
          />
        </Notice>
      )}

      <div className="mb-5">
        <Segmented
          label="Step"
          value={step}
          onChange={setStep}
          options={[
            { id: 'home', label: '1 · At home' },
            { id: 'store', label: '2 · In the store' },
          ]}
        />
      </div>

      {step === 'home' ? (
        <>
          <p className="font-semibold">Tick what you already have</p>
          <p className="text-meta text-muted mb-4" role="status">
            Look in the fridge, freezer and cupboards. Ticked items come off your list: {toBuy.length} to buy
            {have.length > 0 && `, ${have.length} at home`}.
          </p>

          {groupBySection(items).map(({ section, items: sectionItems }) => (
            <Group key={section} title={section}>
              {sectionItems.map(item => (
                <TickRow key={item.name} checked={have.includes(item.name)} onChange={() => onToggle('have', item.name)}>
                  <span>{sentenceCase(item.name)}</span>
                  {item.quantity && <span className="text-muted"> · {item.quantity}</span>}
                </TickRow>
              ))}
            </Group>
          ))}

          {staples.length > 0 && (
            <Group title="Run out of any staples?" note="The recipes assume you have these. Tick any you're out of, to add them to your list.">
              {staples.map(staple => (
                <TickRow key={staple} checked={needStaples.includes(staple)} onChange={() => onToggle('needStaples', staple)} strike={false}>
                  <span>{sentenceCase(staple)}</span>
                  {needStaples.includes(staple) && <span className="text-muted"> · added to your list</span>}
                </TickRow>
              ))}
            </Group>
          )}

          <button onClick={() => { setStep('store'); window.scrollTo({ top: 0 }); }} className={`${buttonClass.secondary} w-full mb-5`}>
            Done: show my list ({toBuy.length})
          </button>
        </>
      ) : toBuy.length === 0 ? (
        <Notice kind="success" className="mb-5">
          You have everything at home. Nothing to buy this week.
        </Notice>
      ) : (
        <>
          <div className="mb-5">
            <p className="font-semibold mb-2" role="status">
              {inCart === toBuy.length ? 'Everything is in the cart' : `${inCart} of ${toBuy.length} in the cart`}
            </p>
            <div className="h-2 rounded-full bg-line overflow-hidden" aria-hidden="true">
              <div className="h-full rounded-full bg-ink transition-[width] duration-300" style={{ width: `${(inCart / toBuy.length) * 100}%` }} />
            </div>
          </div>

          {hasAppleShortcuts() && (
            <SendToReminders lines={groceryLines(toBuy.filter(item => !checked.includes(item.name)))} />
          )}

          {groupBySection(toBuy).map(({ section, items: sectionItems }) => (
            <Group key={section} title={section}>
              {sectionItems.map(item => {
                const detail = [dinners(item.usedInDays), item.note, item.swap && `If it's out: ${item.swap}`].filter(Boolean).join('. ');
                return (
                  <TickRow key={item.name} checked={checked.includes(item.name)} onChange={() => onToggle('checked', item.name)}>
                    <span className="block">
                      <span>{sentenceCase(item.name)}</span>
                      {item.quantity && <span className="text-muted"> · {item.quantity}</span>}
                    </span>
                    {detail && <span className="block text-meta text-muted">{detail}</span>}
                  </TickRow>
                );
              })}
            </Group>
          ))}

          {atHomeTips.length > 0 && (
            <section aria-labelledby="home-heading" className="mb-5 p-4 rounded-2xl bg-tint">
              <h3 id="home-heading" className="font-slab font-bold text-subhead">
                When you get home
              </h3>
              <p className="text-meta text-muted mb-2">Ten minutes now saves the food later in the week.</p>
              <ul className="space-y-2">
                {atHomeTips.map(item => (
                  <li key={item.name} className="text-meta">
                    <strong>{sentenceCase(item.name)}.</strong> {item.atHome}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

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

interface TickRowProps {
  checked: boolean;
  onChange: () => void;
  /** Cross the row out when ticked. Off where a tick adds something rather than finishing it. */
  strike?: boolean;
  children: ReactNode;
}

function TickRow({ checked, onChange, strike = true, children }: TickRowProps) {
  return (
    <li className="border-b border-line last:border-b-0">
      <label className="flex items-start gap-3 min-h-11 px-4 py-3 cursor-pointer hover:bg-paper transition-colors">
        <input type="checkbox" checked={checked} onChange={onChange} className="tick mt-0.5" />
        <span className={`min-w-0 flex-1 break-words ${checked && strike ? 'line-through text-muted' : ''}`}>{children}</span>
      </label>
    </li>
  );
}
