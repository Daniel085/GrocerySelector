interface DebugConsoleProps {
  logs: string[];
  onClear: () => void;
}

/** On-screen console for phones without dev tools. Shown only with ?debug in the URL. */
export function DebugConsole({ logs, onClear }: DebugConsoleProps) {
  return (
    <section aria-labelledby="debug-heading" className="bg-surface border border-line rounded-2xl p-4 sm:p-6 mt-8 text-ink">
      <div className="flex justify-between items-center gap-4 mb-4">
        <h2 id="debug-heading" className="font-slab font-bold text-subhead">
          Debug console
        </h2>
        <button onClick={onClear} className="min-h-11 px-4 rounded-xl border border-ink/30 bg-surface font-semibold hover:bg-tint">
          Clear
        </button>
      </div>
      <div role="log" className="bg-ink text-white p-4 rounded-xl font-mono text-xs overflow-auto max-h-96 space-y-1">
        {logs.map((log, i) => (
          <div
            key={i}
            className={
              log.includes('ERROR:') ? 'text-danger-tint font-bold' : log.includes('WARN:') ? 'text-warn-tint' : 'text-white'
            }
          >
            {log}
          </div>
        ))}
      </div>
    </section>
  );
}
