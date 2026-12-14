import { useEffect, useState } from 'react';
import type { CuisineTheme } from '../types';
import { CUISINE_THEMES } from '../types';
import type { GenerationStatus } from '../hooks/useMealPlan';
import { PLAN_DAYS } from '../utils/mealParser';
import { ProgressBar } from './ProgressBar';
import { Notice } from './ui';
import { buttonClass } from './buttonClass';

interface PlanStatusProps {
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

/**
 * What happens with the chosen cuisine: what the buttons in the bottom bar
 * will do, progress while the AI writes, and what went wrong if it failed.
 */
export function PlanStatus(props: PlanStatusProps) {
  const { theme, hasCookbook, aiReady, modelLabel, isPhone, status, startedAt, error } = props;
  const elapsed = useElapsedSeconds(startedAt);
  const name = CUISINE_THEMES.find(t => t.id === theme)?.name ?? theme;

  if (status !== 'idle') {
    return (
      <div role="status" className="mb-8 p-4 rounded-2xl bg-surface border border-line">
        <ProgressBar
          label={
            status === 'writing'
              ? `${modelLabel ?? 'The AI'} is writing ${PLAN_DAYS} ${name} dinners… ${elapsed}s`
              : 'Reading the plan and building your grocery list…'
          }
          value={null}
        />
        <p className="mt-3 text-meta text-muted">
          {isPhone ? 'This can take a few minutes on a phone.' : 'This usually takes 10 to 60 seconds, depending on your computer.'}
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <Notice
        kind="error"
        title="No plan this time"
        className="mb-8"
        actions={
          <>
            {aiReady && (
              <button onClick={props.onGenerate} className={buttonClass.small}>
                Try again
              </button>
            )}
            {hasCookbook && (
              <button onClick={props.onCookbook} className={buttonClass.small}>
                Use the cookbook
              </button>
            )}
            <button onClick={props.onChooseAnother} className={buttonClass.small}>
              Choose another cuisine
            </button>
          </>
        }
      >
        {error}
      </Notice>
    );
  }

  return (
    <p className="mb-8 text-meta text-muted">
      {hasCookbook
        ? aiReady
          ? `Plan from the cookbook, or have the AI write ${PLAN_DAYS} new ${name} dinners.`
          : `${name} plans come from the cookbook, with no download.`
        : aiReady
          ? `The AI will write ${PLAN_DAYS} ${name} dinners on this device.`
          : `There are no ${name} recipes in the cookbook yet. Turn on the AI to write some, or pick Mexican or Asian.`}
    </p>
  );
}
