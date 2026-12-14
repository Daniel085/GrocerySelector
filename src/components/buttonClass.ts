const base =
  'inline-flex items-center justify-center gap-2 rounded-full font-accent tracking-wide disabled:opacity-50 disabled:cursor-not-allowed';

/** Button styles. Every one is at least 44px tall, so it can be hit on a phone. */
export const buttonClass = {
  /** The main action on a screen: white on cta, 5.5:1. */
  primary: `retro-button ${base} min-h-12 bg-cta hover:bg-cta-hover text-white text-xl sm:text-2xl px-6 sm:px-10 py-3`,
  /** A second main action, in teal: white on action, 5.7:1. */
  action: `retro-button retro-button-action ${base} min-h-12 bg-action hover:bg-action-hover text-white text-xl sm:text-2xl px-6 sm:px-10 py-3`,
  /** Lower-emphasis actions: ink on cream. */
  secondary: `${base} min-h-11 bg-cream hover:bg-mustard/40 text-ink border-3 border-ink text-lg px-5 py-2 transition-colors`,
};
