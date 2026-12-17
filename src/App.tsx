import { useEffect, useRef, useState } from 'react';
import { CUISINE_THEMES, STORES } from './types';
import type { CuisineTheme } from './types';
import { useWebLLM } from './hooks/useWebLLM';
import { useMealPlan } from './hooks/useMealPlan';
import { useConsoleCapture } from './hooks/useConsoleCapture';
import { usePlanSettings } from './hooks/usePlanSettings';
import { cookbookRecipeCount, storeRecipeCount } from './data/recipes';
import { shoppingList } from './utils/food';
import { StorePicker } from './components/StorePicker';
import type { ShopAt } from './components/StorePicker';
import { ThemePicker } from './components/ThemePicker';
import { PlanSettings } from './components/PlanSettings';
import { PlanStatus } from './components/PlanActions';
import { AISheet } from './components/SetupPanel';
import { MealPlanView } from './components/MealPlanView';
import { GroceryChecklist } from './components/GroceryChecklist';
import { useCopyList } from './hooks/useCopyList';
import { DebugConsole } from './components/DebugConsole';
import { BottomBar, Notice, Segmented } from './components/ui';
import { buttonClass } from './components/buttonClass';

const debugEnabled = new URLSearchParams(window.location.search).has('debug');

type PlanView = 'dinners' | 'groceries';

function App() {
  const ai = useWebLLM();
  const plan = useMealPlan({ generate: ai.generate, interrupt: ai.interrupt });
  const debug = useConsoleCapture(debugEnabled);
  const [settings, updateSettings] = usePlanSettings();
  const toBuy = shoppingList(plan.groceryList, plan.have, plan.needStaples);
  const copyList = useCopyList(toBuy);
  const [shopAt, setShopAt] = useState<ShopAt>('any');
  const [themes, setThemes] = useState<CuisineTheme[]>([]);
  const [view, setView] = useState<PlanView>('dinners');
  const [aiOpen, setAIOpen] = useState(false);
  /** Where keyboard focus should go after the screen changes. */
  const [focus, setFocus] = useState<'plan' | 'start' | null>(null);
  const planHeading = useRef<HTMLHeadingElement>(null);

  const mealPlan = plan.mealPlan;
  const storeName = STORES.find(store => store.id === mealPlan?.store)?.name;
  const themeName = mealPlan?.themes?.length === 1 ? CUISINE_THEMES.find(theme => theme.id === mealPlan.themes![0])?.name : undefined;
  const aiReady = ai.engine !== null;
  const busy = plan.status !== 'idle';
  const inCart = toBuy.filter(item => plan.checked.includes(item.name)).length;
  const toCook = mealPlan?.meals.filter(meal => !plan.statuses[meal.day]).length ?? 0;
  const fits = shopAt === 'any' ? cookbookRecipeCount(themes, settings.avoid) : storeRecipeCount(shopAt, settings.avoid);

  const toggleTheme = (theme: CuisineTheme) => {
    plan.dismissError();
    setThemes(current => (current.includes(theme) ? current.filter(t => t !== theme) : [...current, theme]));
  };

  useEffect(() => {
    if (focus === 'plan' && mealPlan) planHeading.current?.focus();
  }, [focus, mealPlan]);

  const showPlan = () => {
    setView('dinners');
    setFocus('plan');
  };

  const generate = async () => {
    if (themes.length === 0) return;
    await plan.generateWithAI(themes, settings);
    showPlan();
  };

  const planFromCookbook = () => {
    if (plan.planFromCookbook(themes, settings)) showPlan();
  };

  const planFromStore = () => {
    if (shopAt !== 'any' && plan.planFromStore(shopAt, settings)) showPlan();
  };

  const startOver = () => {
    plan.startOver();
    setFocus('start');
  };

  const chooseAnother = () => {
    plan.dismissError();
    setThemes([]);
  };

  const switchView = (next: PlanView) => {
    setView(next);
    window.scrollTo({ top: 0 });
  };

  /** The bottom bar: the one main action for this screen, and at most one other. */
  const barActions = () => {
    if (mealPlan) {
      return view === 'dinners' ? (
        <button onClick={() => switchView('groceries')} className={`${buttonClass.primary} flex-1`}>
          Groceries · {inCart} of {toBuy.length}
        </button>
      ) : (
        <>
          <button onClick={() => switchView('dinners')} className={`${buttonClass.secondary} flex-none`}>
            Dinners
          </button>
          <button onClick={copyList.copy} className={`${buttonClass.primary} flex-1`}>
            Copy list
          </button>
        </>
      );
    }
    if (busy) {
      return (
        <button onClick={plan.cancel} className={`${buttonClass.secondary} flex-1`}>
          Cancel
        </button>
      );
    }
    if (shopAt !== 'any') {
      return fits > 0 ? (
        <button onClick={planFromStore} className={`${buttonClass.primary} flex-1`}>
          Plan {Math.min(settings.dinners, fits)} dinners, one {STORES.find(store => store.id === shopAt)?.name} trip
        </button>
      ) : null;
    }
    if (themes.length === 0) return null;
    const hasCookbook = fits > 0;
    if (aiReady) {
      return (
        <>
          {hasCookbook && (
            <button onClick={planFromCookbook} className={`${buttonClass.secondary} flex-1`}>
              Use the cookbook
            </button>
          )}
          <button onClick={generate} className={`${buttonClass.primary} flex-1`}>
            Write {settings.dinners} new dinners
          </button>
        </>
      );
    }
    return hasCookbook ? (
      <button onClick={planFromCookbook} className={`${buttonClass.primary} flex-1`}>
        Plan {Math.min(settings.dinners, fits)} dinners
      </button>
    ) : (
      <button onClick={() => setAIOpen(true)} className={`${buttonClass.primary} flex-1`}>
        Turn on AI to plan
      </button>
    );
  };

  const bar = barActions();

  return (
    <div className="min-h-dvh flex flex-col">
      <header className="max-w-3xl w-full mx-auto px-4 pt-[max(12px,env(safe-area-inset-top))] flex items-center justify-between gap-3">
        <p className="font-slab font-bold text-body">Grocery Selector</p>
        <button onClick={() => setAIOpen(true)} className={buttonClass.quiet}>
          {aiReady ? '✓ AI on' : ai.isLoading ? `AI ${Math.round(ai.progress * 100)}%` : '✨ New recipes'}
        </button>
      </header>

      <main className="max-w-3xl w-full mx-auto px-4 pt-4 pb-8 flex-1">
        {mealPlan ? (
          <>
            <div className="flex items-start justify-between gap-3 mb-1">
              <h1 ref={planHeading} tabIndex={-1} className="font-slab font-bold text-title break-words">
                {storeName ? `Your ${storeName} week` : themeName ? `Your ${themeName} week` : 'Your week'}
              </h1>
              <button onClick={startOver} className={`${buttonClass.quiet} shrink-0 -mr-3`}>
                Start over
              </button>
            </div>
            <p className="text-meta text-muted mb-5">
              {[
                toCook === mealPlan.meals.length ? `${mealPlan.meals.length} dinners` : `${toCook} of ${mealPlan.meals.length} dinners to cook`,
                `${toBuy.length} items to buy`,
                mealPlan.people && `for ${mealPlan.people}`,
              ]
                .filter(Boolean)
                .join(' · ')}
              . Cook them in any order{mealPlan.meals.some(meal => meal.cookFirst) && ', starting with the ones marked “Cook first”'}.
            </p>

            {mealPlan.requested && (
              <Notice kind="info" className="mb-5">
                You asked for {mealPlan.requested} dinners. Only {mealPlan.meals.length} of our recipes fit what you're leaving out.
              </Notice>
            )}

            <div className="mb-5">
              <Segmented
                label="Show"
                value={view}
                onChange={switchView}
                options={[
                  { id: 'dinners', label: 'Dinners' },
                  { id: 'groceries', label: 'Groceries' },
                ]}
              />
            </div>

            {view === 'dinners' ? (
              <MealPlanView plan={mealPlan} groceryList={plan.groceryList} statuses={plan.statuses} onStatus={plan.setMealStatus} />
            ) : (
              <GroceryChecklist
                items={plan.groceryList}
                toBuy={toBuy}
                staples={mealPlan.staples}
                storeName={storeName}
                have={plan.have}
                needStaples={plan.needStaples}
                checked={plan.checked}
                onToggle={plan.toggle}
                copyState={copyList.state}
                copyText={copyList.text}
                onStartOver={startOver}
              />
            )}
          </>
        ) : (
          <>
            <h1 className="font-slab font-bold text-title mb-1">Plan your week</h1>
            <p className="text-muted mb-6">Dinners that share ingredients, and one list for the store.</p>

            {plan.canUndo && (
              <Notice
                kind="info"
                className="mb-6"
                actions={
                  <button onClick={plan.undoStartOver} className={buttonClass.small}>
                    Undo
                  </button>
                }
              >
                Your meal plan was cleared.
              </Notice>
            )}

            <StorePicker selected={shopAt} onSelect={setShopAt} autoFocus={focus === 'start'} />

            {shopAt === 'any' ? (
              <>
                <ThemePicker selected={themes} onToggle={toggleTheme} />
                <PlanSettings settings={settings} onChange={updateSettings} />
                {themes.length > 0 && (
                  <PlanStatus
                    themes={themes}
                    dinners={settings.dinners}
                    hasCookbook={fits > 0}
                    aiReady={aiReady}
                    modelLabel={ai.device.model?.label ?? null}
                    isPhone={ai.device.tier === 'mobile'}
                    status={plan.status}
                    startedAt={plan.startedAt}
                    error={plan.error}
                    onCookbook={planFromCookbook}
                    onGenerate={generate}
                    onChooseAnother={chooseAnother}
                  />
                )}
              </>
            ) : (
              <>
                <PlanSettings settings={settings} onChange={updateSettings} />
                {fits === 0 ? (
                  <Notice kind="warn" className="mb-8">
                    None of our {STORES.find(store => store.id === shopAt)?.name} recipes fit what you're leaving out yet. Leave out less, or
                    choose “Any supermarket”.
                  </Notice>
                ) : (
                  <p className="mb-8 text-meta text-muted">
                    {fits < settings.dinners && `Only ${fits} recipes fit what you're leaving out, so you'll get ${fits} dinners. `}
                    Dinners from one short list. First you tick off what's already at home, then you get a checklist in store order.
                    {shopAt === 'traderJoes' && (
                      <>
                        {' '}These are our own recipes. For more ideas, see{' '}
                        <a href="https://www.traderjoes.com/home/recipes" target="_blank" rel="noopener noreferrer" className="underline font-semibold text-ink">
                          Trader Joe's recipes
                        </a>
                        .
                      </>
                    )}
                  </p>
                )}
              </>
            )}
          </>
        )}

        {debugEnabled && <DebugConsole logs={debug.logs} onClear={debug.clear} />}

        <footer className="mt-10 text-center text-caption text-muted">
          Everything runs in your browser. Your plans stay on this device unless you send your list to Reminders.
        </footer>
      </main>

      {bar && <BottomBar>{bar}</BottomBar>}

      <AISheet
        open={aiOpen}
        onClose={() => setAIOpen(false)}
        device={ai.device}
        webGPU={ai.webGPU}
        isReady={aiReady}
        isLoading={ai.isLoading}
        progress={ai.progress}
        progressText={ai.progressText}
        error={ai.error}
        onLoad={ai.initialize}
      />
    </div>
  );
}

export default App;
