import { useState } from 'react';
import type { ReactNode } from 'react';
import type { GroceryItem, Meal, MealPlan, MealStatus, StoreSection } from '../types';
import { AVOIDABLES, CUISINE_THEMES } from '../types';
import { skippedDinnerAdvice } from '../utils/food';
import { sectionFor } from '../utils/storeSections';
import { cuisineStyle } from './cuisineStyle';
import { Segmented, Sheet } from './ui';
import { buttonClass } from './buttonClass';

const NOT_FRESH: StoreSection[] = ['Pantry', 'Frozen'];

interface MealPlanViewProps {
  plan: MealPlan;
  groceryList: GroceryItem[];
  /** Dinners cooked or skipped so far, by day number. */
  statuses: Record<number, MealStatus>;
  onStatus: (day: number, status: MealStatus | null) => void;
}

const avoidNames = (ids: Meal['contains'] = []) => ids.map(id => AVOIDABLES.find(a => a.id === id)!.name.toLowerCase()).join(', ');

const cuisineName = (id?: string) => CUISINE_THEMES.find(t => t.id === id)?.name;

/**
 * The week as one short row per dinner. A row opens the dinner in a sheet.
 * Dinners are numbered, not pinned to days: cook them in any order, and mark
 * each one cooked or skipped as the week goes.
 */
export function MealPlanView({ plan, groceryList, statuses, onStatus }: MealPlanViewProps) {
  const [openDay, setOpenDay] = useState<number | null>(null);
  const meals = plan.meals;
  const openIndex = meals.findIndex(meal => meal.day === openDay);
  // Fresh things bought once and used on more than one night: the point of the plan. Pantry staples are shared by nearly everything, and frozen things keep, so they don't count.
  const sharedWith = (day: number) =>
    groceryList.filter(item => item.usedInDays.includes(day) && item.usedInDays.length > 1 && !NOT_FRESH.includes(item.section ?? sectionFor(item))).length;

  return (
    <>
      {plan.prep?.map(prep => (
        <div key={prep.name} className="mb-4 p-4 rounded-2xl bg-tint">
          <h3 className="font-slab font-bold text-subhead">Make once: {prep.name.toLowerCase()}</h3>
          <p className="text-meta mt-1">
            Mix {prep.ingredients.join(', ')}. Makes {prep.yields}.
          </p>
        </div>
      ))}

      <ol className="bg-surface rounded-2xl border border-line overflow-hidden">
        {meals.map(meal => {
          const style = cuisineStyle(meal.cuisine ?? plan.themes?.[0]);
          const status = statuses[meal.day];
          const shared = sharedWith(meal.day);
          const meta = [cuisineName(meal.cuisine), meal.minutes && `${meal.minutes} min`, shared > 0 && `shares ${shared} fresh item${shared > 1 ? 's' : ''}`]
            .filter(Boolean)
            .join(' · ');
          return (
            <li key={meal.day} className="border-b border-line last:border-b-0">
              <button
                onClick={() => setOpenDay(meal.day)}
                className={`w-full flex items-center gap-4 min-h-11 pl-4 pr-3 py-4 text-left border-l-4 ${style.bar} hover:bg-paper transition-colors`}
              >
                <span className={`font-slab font-bold text-headline w-6 text-center shrink-0 ${style.deep}`} aria-label={`Dinner ${meal.day}${status === 'cooked' ? ', cooked' : ''}`}>
                  {status === 'cooked' ? '✓' : meal.day}
                </span>
                <span className="flex-1 min-w-0">
                  <span className={`block font-slab font-bold text-subhead break-words ${status ? 'line-through text-muted' : ''}`}>{meal.name}</span>
                  {meta && <span className="block text-meta text-muted">{meta}</span>}
                  {status === 'skipped' && <Badge tone="warn">Skipped: open to save its food</Badge>}
                  {!status && meal.cookFirst && <Badge tone="tint">Cook first</Badge>}
                  {meal.contains && <Badge tone="warn">Check: may have {avoidNames(meal.contains)}</Badge>}
                  {meal.untested && <Badge tone="warn">Untested</Badge>}
                </span>
                <span aria-hidden="true" className="text-control text-subhead">
                  ›
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      {/* Always mounted, so closing it hands focus back to the row that opened it. */}
      <DinnerSheet
        meal={meals[openIndex]}
        cuisine={meals[openIndex]?.cuisine ?? plan.themes?.[0]}
        people={plan.people}
        status={openDay === null ? undefined : statuses[openDay]}
        onStatus={status => openDay !== null && onStatus(openDay, status)}
        rescue={openDay !== null && statuses[openDay] === 'skipped' ? skippedDinnerAdvice(openDay, groceryList, statuses) : []}
        previous={meals[openIndex - 1]}
        next={meals[openIndex + 1]}
        onGo={setOpenDay}
        onClose={() => setOpenDay(null)}
      />
    </>
  );
}

/** Splits instructions into numbered steps: by line if it has lines, otherwise by sentence. */
function toSteps(instructions: string): string[] {
  const lines = instructions.split('\n').map(line => line.replace(/^\s*(?:\d+[.)]|[-•*])\s*/, '').trim()).filter(Boolean);
  if (lines.length > 1) return lines;
  return instructions.split(/(?<=[.!?])\s+(?=[A-Z0-9])/).map(step => step.trim()).filter(Boolean);
}

interface DinnerSheetProps {
  /** The dinner to show; none keeps the sheet closed. */
  meal?: Meal;
  cuisine?: Meal['cuisine'];
  /** How many people the plan's amounts are for. */
  people?: number;
  status?: MealStatus;
  onStatus: (status: MealStatus | null) => void;
  /** For a skipped dinner: what to do today with the food only it needed. */
  rescue: string[];
  previous?: Meal;
  next?: Meal;
  onGo: (day: number) => void;
  onClose: () => void;
}

function DinnerSheet({ meal, cuisine, people, status, onStatus, rescue, previous, next, onGo, onClose }: DinnerSheetProps) {
  const [tab, setTab] = useState<'ingredients' | 'steps'>('ingredients');
  const style = cuisineStyle(cuisine);
  if (!meal) return <Sheet open={false} onClose={onClose} title="">{null}</Sheet>;
  const eyebrow = [`Dinner ${meal.day}`, cuisineName(cuisine), meal.minutes && `${meal.minutes} min`].filter(Boolean).join(' · ');

  return (
    <Sheet
      open
      onClose={onClose}
      band={style.fill.split(' ')[0]}
      eyebrow={<span className={`font-semibold ${style.deep}`}>{eyebrow}</span>}
      title={meal.name}
      footer={
        <div className="flex gap-2">
          {/* The first and last dinners leave their slot empty rather than show a dead button. */}
          {previous ? (
            <button onClick={() => onGo(previous.day)} className={`${buttonClass.secondary} flex-1`}>
              ‹ Dinner {previous.day}
            </button>
          ) : (
            <span className="flex-1" />
          )}
          {next ? (
            <button onClick={() => onGo(next.day)} className={`${buttonClass.secondary} flex-1`}>
              Dinner {next.day} ›
            </button>
          ) : (
            <span className="flex-1" />
          )}
        </div>
      }
    >
      {meal.untested && (
        <p className="mb-4 p-3 rounded-xl bg-warn-tint text-meta">
          <strong>Untested recipe.</strong> Nobody has cooked this one yet, so treat the times and seasoning as a starting point.
        </p>
      )}
      {meal.testNote && <p className="mb-4 p-3 rounded-xl bg-tint text-meta">Cook's note: {meal.testNote}</p>}
      {meal.contains && (
        <p className="mb-4 p-3 rounded-xl bg-warn-tint text-meta">
          <strong>Check this one.</strong> You asked to leave out {avoidNames(meal.contains)}, and the AI seems to have used some anyway.
        </p>
      )}

      <div className="mb-4">
        <Segmented
          label="This dinner"
          value={status ?? 'todo'}
          onChange={value => onStatus(value === 'todo' ? null : value)}
          options={[
            { id: 'todo', label: 'To cook' },
            { id: 'cooked', label: 'Cooked' },
            { id: 'skipped', label: 'Skipped' },
          ]}
        />
        {status === 'skipped' && (
          <div role="status" className="mt-3 p-3 rounded-xl bg-warn-tint text-meta">
            {rescue.length > 0 ? (
              <>
                <p className="font-semibold mb-1">Not cooking this one? Save its food today:</p>
                <ul className="list-disc pl-5 space-y-1">
                  {rescue.map(line => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </>
            ) : (
              <p>Nothing to rescue: what this dinner needed will keep, or another dinner still uses it.</p>
            )}
          </div>
        )}
      </div>

      <Segmented
        label="Show"
        value={tab}
        onChange={setTab}
        options={[
          { id: 'ingredients', label: `Ingredients (${meal.ingredients.length})` },
          { id: 'steps', label: 'Steps' },
        ]}
      />

      {tab === 'ingredients' ? (
        <ul className="mt-3">
          {meal.ingredients.map((ingredient, i) => (
            <li key={i} className="py-2.5 border-b border-line last:border-b-0">
              {ingredient}
            </li>
          ))}
        </ul>
      ) : (
        <ol className="mt-3 space-y-4">
          {meal.writtenFor && (
            <li className="p-3 rounded-xl bg-tint text-meta list-none">
              These steps were written for {meal.writtenFor}. The ingredient amounts are for {people ?? 'your household'}, so adjust any amounts
              the steps mention.
            </li>
          )}
          {toSteps(meal.instructions).map((step, i) => (
            <li key={i} className="flex gap-3">
              <span className={`font-slab font-bold text-subhead w-6 shrink-0 ${style.deep}`}>{i + 1}</span>
              <span className="leading-relaxed">{step}</span>
            </li>
          ))}
        </ol>
      )}
    </Sheet>
  );
}

function Badge({ tone, children }: { tone: 'warn' | 'tint'; children: ReactNode }) {
  return (
    <span className={`inline-block mt-1 mr-1 rounded-full text-ink text-caption font-semibold px-2 py-0.5 ${tone === 'warn' ? 'bg-warn-tint' : 'bg-tint'}`}>
      {children}
    </span>
  );
}
