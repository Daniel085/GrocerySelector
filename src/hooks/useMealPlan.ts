import { useCallback, useEffect, useRef, useState } from 'react';
import { CUISINE_THEMES, STORES } from '../types';
import type { CuisineTheme, GroceryItem, MealPlan, StoreId } from '../types';
import { generateMealPlanPrompt } from '../utils/prompts';
import { generateGroceryList, parseMealPlan, PLAN_DAYS } from '../utils/mealParser';
import { buildLibraryPlan, buildStorePlan } from '../data/recipes';

const STORAGE_KEY = 'groceryselector.plan.v1';
const EMPTY: string[] = [];

interface SavedPlan {
  mealPlan: MealPlan;
  groceryList: GroceryItem[];
  /** Names ticked off on a store checklist: items in the cart and staples found at home. */
  checked?: string[];
}

/** The last plan, so a reload or a phone dropping the tab doesn't lose it. */
function loadSaved(): SavedPlan | null {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as SavedPlan | null;
    const known =
      CUISINE_THEMES.some(t => t.id === saved?.mealPlan?.theme) || STORES.some(s => s.id === saved?.mealPlan?.store);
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
    async (theme: CuisineTheme) => {
      cancelled.current = false;
      setError(null);
      setCleared(null);
      setStatus('writing');
      setStartedAt(Date.now());
      try {
        const response = await generate(generateMealPlanPrompt(theme));
        if (cancelled.current) return;
        setStatus('reading');
        const mealPlan = parseMealPlan(response, theme);
        if (!mealPlan) {
          setError(`The AI's answer didn't include a complete ${PLAN_DAYS}-day plan. This happens now and then: try again, or plan from the cookbook.`);
          return;
        }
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

  const planFromCookbook = useCallback((theme: CuisineTheme) => {
    const built = buildLibraryPlan(theme);
    if (!built) return;
    setError(null);
    setCleared(null);
    setPlan(built);
  }, []);

  const planFromStore = useCallback((store: StoreId) => {
    setError(null);
    setCleared(null);
    setPlan(buildStorePlan(store));
  }, []);

  const toggleChecked = useCallback((name: string) => {
    setPlan(current => {
      if (!current) return current;
      const checked = current.checked ?? [];
      return { ...current, checked: checked.includes(name) ? checked.filter(n => n !== name) : [...checked, name] };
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
    checked: plan?.checked ?? EMPTY,
    status,
    startedAt,
    error,
    canUndo: cleared !== null,
    generateWithAI,
    cancel,
    planFromCookbook,
    planFromStore,
    toggleChecked,
    startOver,
    undoStartOver,
    dismissError,
  };
}
