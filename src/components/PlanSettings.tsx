import { AVOIDABLES, DINNER_RANGE, PEOPLE_RANGE, QUICK_MINUTES } from '../types';
import type { PlanSettings as Settings } from '../types';

interface PlanSettingsProps {
  settings: Settings;
  onChange: (change: Partial<Settings>) => void;
}

/** The week's numbers: how many dinners, for how many people, how many must be quick, and what to leave out. */
export function PlanSettings({ settings, onChange }: PlanSettingsProps) {
  const toggleAvoid = (id: Settings['avoid'][number]) =>
    onChange({ avoid: settings.avoid.includes(id) ? settings.avoid.filter(a => a !== id) : [...settings.avoid, id] });

  return (
    <section aria-labelledby="week-heading" className="mb-8">
      <h2 id="week-heading" className="font-slab font-bold text-subhead mb-3">
        This week
      </h2>
      <div className="bg-surface rounded-2xl border border-line">
        <Stepper label="Dinners" value={settings.dinners} {...DINNER_RANGE} onChange={dinners => onChange({ dinners })} />
        <Stepper label="People" value={settings.people} {...PEOPLE_RANGE} onChange={people => onChange({ people })} />
        <Stepper
          label="Busy nights"
          hint={`Dinners that take ${QUICK_MINUTES} minutes or less`}
          value={settings.quickNights}
          min={0}
          max={settings.dinners}
          onChange={quickNights => onChange({ quickNights })}
        />
        <div className="px-4 py-3">
          <p id="avoid-label" className="font-semibold">
            Leave out
          </p>
          <div role="group" aria-labelledby="avoid-label" className="flex flex-wrap gap-2 mt-2">
            {AVOIDABLES.map(option => {
              const on = settings.avoid.includes(option.id);
              return (
                <button
                  key={option.id}
                  onClick={() => toggleAvoid(option.id)}
                  aria-pressed={on}
                  className={`min-h-11 px-4 rounded-full border text-meta font-semibold transition-colors ${
                    on ? 'bg-ink text-white border-ink' : 'bg-surface text-ink border-ink/30 hover:bg-tint'
                  }`}
                >
                  {on && <span aria-hidden="true">✕ </span>}
                  {option.name}
                </button>
              );
            })}
          </div>
          {settings.avoid.length > 0 && (
            <p className="mt-2 text-caption text-muted">
              This reads our ingredient lists, not product labels. For an allergy, check every label yourself.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

interface StepperProps {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

function Stepper({ label, hint, value, min, max, onChange }: StepperProps) {
  const button =
    'size-11 shrink-0 rounded-full border border-ink/30 bg-surface text-subhead font-semibold leading-none hover:bg-tint disabled:opacity-40 disabled:cursor-not-allowed';
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-line">
      <div className="min-w-0">
        <p className="font-semibold">{label}</p>
        {hint && <p className="text-caption text-muted">{hint}</p>}
      </div>
      <div className="flex items-center gap-2">
        <button className={button} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`Fewer ${label.toLowerCase()}`}>
          −
        </button>
        <output aria-live="polite" aria-label={label} className="w-8 text-center font-slab font-bold text-subhead">
          {value}
        </output>
        <button className={button} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`More ${label.toLowerCase()}`}>
          +
        </button>
      </div>
    </div>
  );
}
