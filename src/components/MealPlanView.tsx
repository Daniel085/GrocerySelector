import { useEffect, useRef } from 'react';
import type { MealPlan } from '../types';
import { CUISINE_THEMES } from '../types';
import { buttonClass } from './buttonClass';

interface MealPlanViewProps {
  plan: MealPlan;
  onStartOver: () => void;
  /** Move focus to the heading when shown, so keyboard and screen reader users land on the new plan. */
  autoFocus?: boolean;
}

export function MealPlanView({ plan, onStartOver, autoFocus = false }: MealPlanViewProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (autoFocus) heading.current?.focus();
  }, [autoFocus]);

  const themeName = CUISINE_THEMES.find(t => t.id === plan.theme)?.name ?? plan.theme;

  return (
    <section aria-labelledby="plan-heading" className="retro-card food-accent relative overflow-hidden p-4 sm:p-8 mb-8 text-ink">
      <div className="relative z-10 flex flex-wrap justify-between items-center gap-4 mb-6 sm:mb-8">
        <h2 id="plan-heading" ref={heading} tabIndex={-1} className="font-display font-bold text-2xl sm:text-4xl break-words retro-text-shadow">
          Your {themeName} meal plan
        </h2>
        <button onClick={onStartOver} className={buttonClass.secondary}>
          Start over
        </button>
      </div>

      {plan.prep?.map(prep => (
        <div key={prep.name} className="relative z-10 mb-8 p-4 sm:p-5 rounded-2xl bg-mustard/30 border-2 border-action">
          <h3 className="font-slab font-bold text-xl sm:text-2xl mb-2 capitalize">Make once: {prep.name}</h3>
          <p>
            Mix together {prep.ingredients.join(', ')}. Makes {prep.yields}.
          </p>
        </div>
      ))}

      <ol className="relative z-10 space-y-8">
        {plan.meals.map(meal => (
          <li key={meal.day} className="border-l-8 border-coral pl-4 sm:pl-6 py-2 rounded-r-2xl bg-gradient-to-r from-sage/30 to-transparent">
            <h3 className="font-slab font-bold text-2xl sm:text-3xl mb-3 break-words">
              Day {meal.day}: {meal.name}
              {meal.untested && (
                <span className="ml-3 align-middle inline-block text-sm font-body font-bold bg-mustard text-ink border-2 border-ink px-3 py-1 rounded-full">
                  Untested recipe
                </span>
              )}
            </h3>
            {meal.untested && (
              <p className="text-warn font-medium mb-4">Nobody has cooked this one yet, so treat the times and seasoning as a starting point.</p>
            )}
            {meal.testNote && <p className="text-action-ink font-medium mb-4">Cook's note: {meal.testNote}</p>}

            <h4 className="font-slab font-bold text-lg mb-2">Ingredients</h4>
            <ul className="list-disc pl-5 space-y-1.5 mb-4">
              {meal.ingredients.map((ingredient, i) => (
                <li key={i} className="leading-relaxed">
                  {ingredient}
                </li>
              ))}
            </ul>

            {meal.instructions && (
              <>
                <h4 className="font-slab font-bold text-lg mb-2">Instructions</h4>
                <p className="leading-relaxed whitespace-pre-line">{meal.instructions}</p>
              </>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
