import { useState } from 'react';
import { STORES } from './types';
import type { CuisineTheme } from './types';
import { useWebLLM } from './hooks/useWebLLM';
import { useMealPlan } from './hooks/useMealPlan';
import { useConsoleCapture } from './hooks/useConsoleCapture';
import { libraryRecipeCount, storeRecipeCount } from './data/recipes';
import { StorePicker } from './components/StorePicker';
import type { ShopAt } from './components/StorePicker';
import { StoreChecklist } from './components/StoreChecklist';
import { ThemePicker } from './components/ThemePicker';
import { PlanActions } from './components/PlanActions';
import { SetupPanel } from './components/SetupPanel';
import { MealPlanView } from './components/MealPlanView';
import { GroceryListCard } from './components/GroceryListCard';
import { DebugConsole } from './components/DebugConsole';
import { Emoji, Notice } from './components/ui';
import { buttonClass } from './components/buttonClass';

const debugEnabled = new URLSearchParams(window.location.search).has('debug');

function App() {
  const ai = useWebLLM();
  const plan = useMealPlan({ generate: ai.generate, interrupt: ai.interrupt });
  const debug = useConsoleCapture(debugEnabled);
  const [shopAt, setShopAt] = useState<ShopAt>('any');
  const [selectedTheme, setSelectedTheme] = useState<CuisineTheme | null>(null);
  /** Where keyboard focus should go after the screen changes. */
  const [focus, setFocus] = useState<'plan' | 'start' | null>(null);
  const storeName = STORES.find(store => store.id === plan.mealPlan?.store)?.name;

  const generate = async () => {
    if (!selectedTheme) return;
    await plan.generateWithAI(selectedTheme);
    setFocus('plan');
  };

  const planFromCookbook = () => {
    if (!selectedTheme) return;
    plan.planFromCookbook(selectedTheme);
    setFocus('plan');
  };

  const planFromStore = () => {
    if (shopAt === 'any') return;
    plan.planFromStore(shopAt);
    setFocus('plan');
  };

  const startOver = () => {
    plan.startOver();
    setFocus('start');
  };

  const chooseAnother = () => {
    plan.dismissError();
    setSelectedTheme(null);
    setFocus('start');
  };

  return (
    <div className="min-h-screen py-8 px-4 retro-dots">
      <div className="max-w-6xl mx-auto">
        <header className="text-center mb-10 text-ink">
          <h1 className="font-display font-bold text-4xl sm:text-6xl md:text-7xl mb-4 retro-text-shadow break-words">
            <Emoji className="inline-block">🍽️</Emoji> Grocery Selector
          </h1>
          <p className="text-lg sm:text-2xl max-w-3xl mx-auto font-semibold">
            Five dinners that share ingredients, and one grocery list for all of them.
          </p>
        </header>

        <main>
          {plan.mealPlan ? (
            <>
              <MealPlanView plan={plan.mealPlan} onStartOver={startOver} autoFocus={focus === 'plan'} />
              <GroceryListCard items={plan.groceryList} onStartOver={startOver} storeName={storeName}>
                {storeName && (
                  <StoreChecklist
                    storeName={storeName}
                    items={plan.groceryList}
                    staples={plan.mealPlan.staples ?? []}
                    dinners={plan.mealPlan.meals.length}
                    checked={plan.checked}
                    onToggle={plan.toggleChecked}
                  />
                )}
              </GroceryListCard>
            </>
          ) : (
            <>
              {plan.canUndo && (
                <Notice
                  kind="info"
                  className="mb-8"
                  actions={
                    <button onClick={plan.undoStartOver} className={buttonClass.secondary}>
                      Undo
                    </button>
                  }
                >
                  Your meal plan was cleared.
                </Notice>
              )}

              <section aria-label="Plan your week" className="retro-card food-accent relative overflow-hidden p-4 sm:p-8 mb-8">
                <StorePicker selected={shopAt} onSelect={setShopAt} autoFocus={focus === 'start'} />
                {shopAt !== 'any' && (
                  <div className="relative z-10 text-center text-ink">
                    <p className="mb-6 max-w-2xl mx-auto">
                      Five dinners for four from one short list, picked from {storeRecipeCount(shopAt)} recipes that share ingredients
                      but not flavours. You get a checklist in store order, and a reminder of the staples to check at home first.
                    </p>
                    <button onClick={planFromStore} className={`${buttonClass.primary} w-full sm:w-auto`}>
                      Plan one {STORES.find(store => store.id === shopAt)?.name} trip
                    </button>
                  </div>
                )}
                {shopAt === 'any' && <ThemePicker selected={selectedTheme} onSelect={setSelectedTheme} />}
                {shopAt === 'any' && selectedTheme && (
                  <PlanActions
                    theme={selectedTheme}
                    hasCookbook={libraryRecipeCount(selectedTheme) > 0}
                    aiReady={ai.engine !== null}
                    modelLabel={ai.device.model?.label ?? null}
                    isPhone={ai.device.tier === 'mobile'}
                    status={plan.status}
                    startedAt={plan.startedAt}
                    error={plan.error}
                    onCookbook={planFromCookbook}
                    onGenerate={generate}
                    onCancel={plan.cancel}
                    onChooseAnother={chooseAnother}
                  />
                )}
              </section>

              <SetupPanel
                device={ai.device}
                webGPU={ai.webGPU}
                isReady={ai.engine !== null}
                isLoading={ai.isLoading}
                progress={ai.progress}
                progressText={ai.progressText}
                error={ai.error}
                onLoad={ai.initialize}
              />
            </>
          )}

          {debugEnabled && <DebugConsole logs={debug.logs} onClear={debug.clear} />}
        </main>

        <footer className="mt-16 text-center text-muted">
          <p className="font-semibold mb-1">Everything runs in your browser.</p>
          <p className="text-sm">
            Your plans stay on this device. The only download is the AI model, and only if you choose to load it.
          </p>
        </footer>
      </div>
    </div>
  );
}

export default App;
