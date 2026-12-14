interface ProgressBarProps {
  /** What is happening, shown above the bar and used as its accessible name. */
  label: string;
  /** Progress from 0 to 1, or null when it can't be measured (shows a moving bar). */
  value: number | null;
  className?: string;
}

export function ProgressBar({ label, value, className = '' }: ProgressBarProps) {
  const percent = value === null ? null : Math.round(Math.min(Math.max(value, 0), 1) * 100);

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex justify-between items-start gap-3 text-meta text-ink">
        <span className="break-words min-w-0">{label}</span>
        {percent !== null && <span className="font-semibold whitespace-nowrap">{percent}%</span>}
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent ?? undefined}
        className="relative w-full h-2 rounded-full bg-tint overflow-hidden"
      >
        {percent === null ? (
          <div className="absolute inset-y-0 w-2/5 rounded-full bg-ink motion-safe:animate-indeterminate" />
        ) : (
          <div
            className={`h-full rounded-full transition-[width] duration-300 bg-ink`}
            style={{ width: `${percent}%` }}
          />
        )}
      </div>
    </div>
  );
}
