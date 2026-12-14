import { useState } from 'react';
import type { CuisineTheme } from './types';
import { useWebLLM } from './hooks/useWebLLM';
import { useMealPlan } from './hooks/useMealPlan';
import { useConsoleCapture } from './hooks/useConsoleCapture';
import { libraryRecipeCount } from './data/recipes';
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
  const [selectedTheme, setSelectedTheme] = useState<CuisineTheme | null>(null);
  /** Where keyboard focus should go after the screen changes. */
  const [focus, setFocus] = useState<'plan' | 'themes' | null>(null);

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

  const startOver = () => {
    plan.startOver();
    setFocus('themes');
  };

  const chooseAnother = () => {
    plan.dismissError();
    setSelectedTheme(null);
    setFocus('themes');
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
              <GroceryListCard items={plan.groceryList} onStartOver={startOver} />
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
                <ThemePicker selected={selectedTheme} onSelect={setSelectedTheme} autoFocus={focus === 'themes'} />
                {selectedTheme && (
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
