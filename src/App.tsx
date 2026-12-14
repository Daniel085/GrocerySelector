import { useEffect, useRef, useState } from 'react';
import { CUISINE_THEMES, STORES } from './types';
import type { CuisineTheme } from './types';
import { useWebLLM } from './hooks/useWebLLM';
import { useMealPlan } from './hooks/useMealPlan';
import { useConsoleCapture } from './hooks/useConsoleCapture';
import { libraryRecipeCount } from './data/recipes';
import { PLAN_DAYS } from './utils/mealParser';
import { StorePicker } from './components/StorePicker';
import type { ShopAt } from './components/StorePicker';
import { ThemePicker } from './components/ThemePicker';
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
  const copyList = useCopyList(plan.groceryList);
  const [shopAt, setShopAt] = useState<ShopAt>('any');
  const [selectedTheme, setSelectedTheme] = useState<CuisineTheme | null>(null);
  const [view, setView] = useState<PlanView>('dinners');
  const [aiOpen, setAIOpen] = useState(false);
  /** Where keyboard focus should go after the screen changes. */
  const [focus, setFocus] = useState<'plan' | 'start' | null>(null);
  const planHeading = useRef<HTMLHeadingElement>(null);

  const mealPlan = plan.mealPlan;
  const storeName = STORES.find(store => store.id === mealPlan?.store)?.name;
  const themeName = CUISINE_THEMES.find(theme => theme.id === mealPlan?.theme)?.name;
  const aiReady = ai.engine !== null;
  const busy = plan.status !== 'idle';
  const inCart = plan.groceryList.filter(item => plan.checked.includes(item.name)).length;

  useEffect(() => {
    if (focus === 'plan' && mealPlan) planHeading.current?.focus();
  }, [focus, mealPlan]);

  const showPlan = () => {
    setView('dinners');
    setFocus('plan');
  };

  const generate = async () => {
    if (!selectedTheme) return;
    await plan.generateWithAI(selectedTheme);
    showPlan();
  };

  const planFromCookbook = () => {
    if (!selectedTheme) return;
    plan.planFromCookbook(selectedTheme);
    showPlan();
  };

  const planFromStore = () => {
    if (shopAt === 'any') return;
    plan.planFromStore(shopAt);
    showPlan();
  };

  const startOver = () => {
    plan.startOver();
    setFocus('start');
  };

  const chooseAnother = () => {
    plan.dismissError();
    setSelectedTheme(null);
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
          Groceries · {inCart} of {plan.groceryList.length}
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
      return (
        <button onClick={planFromStore} className={`${buttonClass.primary} flex-1`}>
          Plan one {STORES.find(store => store.id === shopAt)?.name} trip
        </button>
      );
    }
    if (!selectedTheme) return null;
    const hasCookbook = libraryRecipeCount(selectedTheme) > 0;
    if (aiReady) {
      return (
        <>
          {hasCookbook && (
            <button onClick={planFromCookbook} className={`${buttonClass.secondary} flex-1`}>
              Use the cookbook
            </button>
          )}
          <button onClick={generate} className={`${buttonClass.primary} flex-1`}>
            Write {PLAN_DAYS} new dinners
          </button>
        </>
      );
    }
    return hasCookbook ? (
      <button onClick={planFromCookbook} className={`${buttonClass.primary} flex-1`}>
        Plan {PLAN_DAYS} dinners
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
                {storeName ? `Your ${storeName} week` : `Your ${themeName ?? ''} week`}
              </h1>
              <button onClick={startOver} className={`${buttonClass.quiet} shrink-0 -mr-3`}>
                Start over
              </button>
            </div>
            <p className="text-meta text-muted mb-5">
              {[`${mealPlan.meals.length} dinners`, `${plan.groceryList.length} items`, mealPlan.servings && `serves ${mealPlan.servings}`]
                .filter(Boolean)
                .join(' · ')}
              {storeName && '. Cook in this order: the freshest things come first.'}
            </p>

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
              <MealPlanView plan={mealPlan} groceryList={plan.groceryList} />
            ) : (
              <GroceryChecklist
                items={plan.groceryList}
                staples={mealPlan.staples}
                storeName={storeName}
                checked={plan.checked}
                onToggle={plan.toggleChecked}
                copyState={copyList.state}
                copyText={copyList.text}
                onStartOver={startOver}
              />
            )}
          </>
        ) : (
          <>
            <h1 className="font-slab font-bold text-title mb-1">Plan your week</h1>
            <p className="text-muted mb-6">Five dinners that share ingredients, and one list for the store.</p>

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
                <ThemePicker selected={selectedTheme} onSelect={setSelectedTheme} />
                {selectedTheme && (
                  <PlanStatus
                    theme={selectedTheme}
                    hasCookbook={libraryRecipeCount(selectedTheme) > 0}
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
              <p className="mb-8 text-meta text-muted">
                Five dinners for four from one short list, in cooking order. You get a checklist in store order, and a reminder of the
                staples to check at home first.
              </p>
            )}
          </>
        )}

        {debugEnabled && <DebugConsole logs={debug.logs} onClear={debug.clear} />}

        <footer className="mt-10 text-center text-caption text-muted">
          Everything runs in your browser. Your plans stay on this device.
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
