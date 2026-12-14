import { useCallback, useEffect, useRef, useState } from 'react';
import { CUISINE_THEMES, STORES } from '../types';
import type { CuisineTheme, GroceryItem, MealPlan, MealStatus, PlanSettings, StoreId } from '../types';
import { generateMealPlanPrompt } from '../utils/prompts';
import { generateGroceryList, parseMealPlan } from '../utils/mealParser';
import { contains } from '../utils/food';
import { buildLibraryPlan, buildStorePlan } from '../data/recipes';

const STORAGE_KEY = 'groceryselector.plan.v1';
const EMPTY: string[] = [];
const NO_STATUSES: Record<number, MealStatus> = {};

/** The three lists of ticks a plan keeps. */
export type TickList = 'have' | 'needStaples' | 'checked';

interface SavedPlan {
  mealPlan: MealPlan;
  groceryList: GroceryItem[];
  /** Items already at home, so left off the shopping list. */
  have?: string[];
  /** Staples that have run out, so added to the shopping list. */
  needStaples?: string[];
  /** Items in the cart. */
  checked?: string[];
  /** Dinners cooked or skipped, by day number. */
  statuses?: Record<number, MealStatus>;
}

/** The last plan, so a reload or a phone dropping the tab doesn't lose it. */
function loadSaved(): SavedPlan | null {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as SavedPlan | null;
    // Plans saved before a week could mix cuisines had one `theme` and `servings`.
    const old = saved?.mealPlan as (MealPlan & { theme?: CuisineTheme; servings?: number }) | undefined;
    if (saved && old?.theme && !old.themes) saved.mealPlan = { ...old, themes: [old.theme], people: old.people ?? old.servings };
    const themes = saved?.mealPlan?.themes;
    const known =
      (Array.isArray(themes) && themes.length > 0 && themes.every(id => CUISINE_THEMES.some(t => t.id === id))) ||
      STORES.some(s => s.id === saved?.mealPlan?.store);
    if (saved && known && Array.isArray(saved.mealPlan.meals) && Array.isArray(saved.groceryList)) return saved;
  } catch {
    // Unreadable or blocked storage: start fresh.
  }
  return null;
}

function save(plan: SavedPlan | null) {
  try {
    if (plan) localStorage.setItem(STORAGE_KEY, JSON.stringify(plan));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Private mode or full storage: the plan still works, it just won't survive a reload.
  }
}

const NOTHING_FITS = "No recipes fit what you're leaving out. Leave out less, or choose another cuisine or store.";

export type GenerationStatus = 'idle' | 'writing' | 'reading';

interface Options {
  generate: (prompt: string) => Promise<string>;
  interrupt: () => void;
}

export function useMealPlan({ generate, interrupt }: Options) {
  const [plan, setPlan] = useState<SavedPlan | null>(loadSaved);
  const [status, setStatus] = useState<GenerationStatus>('idle');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** The plan Start Over cleared, kept so it can be undone. */
  const [cleared, setCleared] = useState<SavedPlan | null>(null);
  const cancelled = useRef(false);

  useEffect(() => save(plan), [plan]);

  const generateWithAI = useCallback(
    async (themes: CuisineTheme[], settings: PlanSettings) => {
      cancelled.current = false;
      setError(null);
      setCleared(null);
      setStatus('writing');
      setStartedAt(Date.now());
      try {
        const response = await generate(generateMealPlanPrompt(themes, settings));
        if (cancelled.current) return;
        setStatus('reading');
        const parsed = parseMealPlan(response, themes, settings.dinners);
        if (!parsed) {
          setError(`The AI's answer didn't include ${settings.dinners} complete dinners. This happens now and then: try again, or plan from the cookbook.`);
          return;
        }
        // The AI was asked to leave things out, but nothing makes it obey: flag any dinner that seems not to.
        const meals = parsed.meals.map(meal => {
          const found = contains(meal.ingredients).filter(id => settings.avoid.includes(id));
          return found.length > 0 ? { ...meal, contains: found } : meal;
        });
        const mealPlan = { ...parsed, meals, people: settings.people };
        setPlan({ mealPlan, groceryList: generateGroceryList(mealPlan) });
      } catch (err) {
        if (cancelled.current) return;
        const message = err instanceof Error ? err.message : String(err);
        setError(
          /device.*lost|out of memory/i.test(message)
            ? 'Your device ran out of graphics memory while writing the plan. Close other tabs, load the AI again and retry, or plan from the cookbook.'
            : `Something went wrong while writing your meals (${message}). Try again.`,
        );
      } finally {
        setStatus('idle');
        setStartedAt(null);
      }
    },
    [generate],
  );

  const cancel = useCallback(() => {
    cancelled.current = true;
    interrupt();
  }, [interrupt]);

  const planFromCookbook = useCallback((themes: CuisineTheme[], settings: PlanSettings) => {
    const built = buildLibraryPlan(themes, settings);
    setCleared(null);
    setError(built ? null : NOTHING_FITS);
    if (built) setPlan(built);
    return built !== null;
  }, []);

  const planFromStore = useCallback((store: StoreId, settings: PlanSettings) => {
    const built = buildStorePlan(store, settings);
    setCleared(null);
    setError(built ? null : NOTHING_FITS);
    if (built) setPlan(built);
    return built !== null;
  }, []);

  /** Ticks or unticks a name on one of the plan's lists. */
  const toggle = useCallback((list: TickList, name: string) => {
    setPlan(current => {
      if (!current) return current;
      const names = current[list] ?? [];
      return { ...current, [list]: names.includes(name) ? names.filter(n => n !== name) : [...names, name] };
    });
  }, []);

  /** Marks a dinner cooked or skipped; null puts it back to "to cook". */
  const setMealStatus = useCallback((day: number, status: MealStatus | null) => {
    setPlan(current => {
      if (!current) return current;
      const statuses = { ...current.statuses };
      if (status) statuses[day] = status;
      else delete statuses[day];
      return { ...current, statuses };
    });
  }, []);

  const startOver = useCallback(() => {
    setCleared(plan);
    setPlan(null);
    setError(null);
  }, [plan]);

  const undoStartOver = useCallback(() => {
    setPlan(cleared);
    setCleared(null);
  }, [cleared]);

  const dismissError = useCallback(() => setError(null), []);

  return {
    mealPlan: plan?.mealPlan ?? null,
    groceryList: plan?.groceryList ?? [],
    have: plan?.have ?? EMPTY,
    needStaples: plan?.needStaples ?? EMPTY,
    checked: plan?.checked ?? EMPTY,
    statuses: plan?.statuses ?? NO_STATUSES,
    status,
    startedAt,
    error,
    canUndo: cleared !== null,
    generateWithAI,
    cancel,
    planFromCookbook,
    planFromStore,
    toggle,
    setMealStatus,
    startOver,
    undoStartOver,
    dismissError,
  };
}
