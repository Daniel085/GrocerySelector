import { useEffect, useState } from 'react';
import type { CuisineTheme } from '../types';
import { CUISINE_THEMES } from '../types';
import type { GenerationStatus } from '../hooks/useMealPlan';
import { PLAN_DAYS } from '../utils/mealParser';
import { ProgressBar } from './ProgressBar';
import { Notice } from './ui';
import { buttonClass } from './buttonClass';

interface PlanActionsProps {
  theme: CuisineTheme;
  hasCookbook: boolean;
  /** The AI model is loaded. */
  aiReady: boolean;
  modelLabel: string | null;
  isPhone: boolean;
  status: GenerationStatus;
  startedAt: number | null;
  error: string | null;
  onCookbook: () => void;
  onGenerate: () => void;
  onCancel: () => void;
  onChooseAnother: () => void;
}

function useElapsedSeconds(startedAt: number | null): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (startedAt === null) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [startedAt]);
  return startedAt === null ? 0 : Math.max(0, Math.floor((now - startedAt) / 1000));
}

/** The buttons that make a plan for the chosen cuisine, and what happens while one is being made. */
export function PlanActions(props: PlanActionsProps) {
  const { theme, hasCookbook, aiReady, modelLabel, isPhone, status, startedAt, error } = props;
  const elapsed = useElapsedSeconds(startedAt);
  const busy = status !== 'idle';
  const name = CUISINE_THEMES.find(t => t.id === theme)?.name ?? theme;

  const cookbookButton = hasCookbook && (
    <button key="cookbook" onClick={props.onCookbook} disabled={busy} className={`${aiReady ? buttonClass.action : buttonClass.primary} w-full sm:w-auto`}>
      Plan {PLAN_DAYS} days from the cookbook
    </button>
  );
  const aiButton = aiReady && (
    <button key="ai" onClick={props.onGenerate} disabled={busy} className={`${buttonClass.primary} w-full sm:w-auto`}>
      Write {PLAN_DAYS} new meals with AI
    </button>
  );

  return (
    <div className="relative z-10 mt-8 text-center text-ink">
      <div className="flex flex-col sm:flex-row flex-wrap justify-center gap-4">
        {/* With the AI loaded, its button leads; without it, the cookbook does. */}
        {aiReady ? [aiButton, cookbookButton] : [cookbookButton]}
      </div>

      {!aiReady && (
        <p className="mt-4 text-base">
          {hasCookbook
            ? `Cookbook plans are ready now, no download needed. To write new ${name} dishes instead, turn on the AI below.`
            : `There are no ${name} recipes in the cookbook yet. Turn on the AI below to write a ${name} week, or pick Mexican or Asian.`}
        </p>
      )}

      {busy && (
        <div role="status" className="mt-6 p-4 rounded-2xl bg-sage/40 border-2 border-teal text-left">
          <ProgressBar
            label={
              status === 'writing'
                ? `${modelLabel ?? 'The AI'} is writing ${PLAN_DAYS} ${name} dinners… ${elapsed}s`
                : 'Reading the plan and building your grocery list…'
            }
            value={null}
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm">
              {isPhone ? 'This can take a few minutes on a phone.' : 'This usually takes 10 to 60 seconds, depending on your computer.'}
            </p>
            {status === 'writing' && (
              <button onClick={props.onCancel} className={buttonClass.secondary}>
                Cancel
              </button>
            )}
          </div>
        </div>
      )}

      {error && (
        <Notice
          kind="error"
          title="No plan this time"
          className="mt-6 text-left"
          actions={
            <>
              {aiReady && (
                <button onClick={props.onGenerate} className={buttonClass.secondary}>
                  Try again
                </button>
              )}
              {hasCookbook && (
                <button onClick={props.onCookbook} className={buttonClass.secondary}>
                  Use the cookbook
                </button>
              )}
              <button onClick={props.onChooseAnother} className={buttonClass.secondary}>
                Choose another cuisine
              </button>
            </>
          }
        >
          {error}
        </Notice>
      )}
    </div>
  );
}
