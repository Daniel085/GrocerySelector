const base =
  'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed';

/** Button styles. Every one is at least 44px tall, so it can be hit on a phone. One primary per screen. */
export const buttonClass = {
  /** The main action: white on ink, 13.7:1. */
  primary: `${base} min-h-12 bg-ink hover:bg-ink-hover text-white text-body px-6 py-3`,
  /** A second choice next to the primary. */
  secondary: `${base} min-h-12 bg-surface hover:bg-tint text-ink border border-ink/30 text-body px-5 py-3`,
  /** Small actions in headers and notices. */
  small: `${base} min-h-11 bg-surface hover:bg-tint text-ink border border-ink/30 text-meta px-4 py-2`,
  /** Text-only actions, like Start over. */
  quiet: `${base} min-h-11 text-ink hover:bg-tint text-meta px-3 py-2`,
};
