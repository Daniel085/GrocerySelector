import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';

type NoticeKind = 'info' | 'warn' | 'error' | 'success';

const noticeStyles: Record<NoticeKind, string> = {
  info: 'bg-tint border-ink/15',
  warn: 'bg-warn-tint border-warn/30',
  error: 'bg-danger-tint border-danger/40',
  success: 'bg-tint border-ink/25',
};

interface NoticeProps {
  kind: NoticeKind;
  title?: string;
  children: ReactNode;
  actions?: ReactNode;
  className?: string;
}

/**
 * A boxed message. Errors are announced to screen readers straight away
 * (role="alert"); the rest are announced when they change (role="status").
 * Meaning is in the words, not only the colour.
 */
export function Notice({ kind, title, children, actions, className = '' }: NoticeProps) {
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={`rounded-2xl border p-4 text-ink ${noticeStyles[kind]} ${className}`}>
      {title && <p className="font-semibold mb-1">{title}</p>}
      <div className="text-meta">{children}</div>
      {actions && <div className="mt-3 flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** Decorative emoji: shown, but not read aloud. */
export function Emoji({ children, className = '' }: { children: string; className?: string }) {
  return (
    <span className={`emoji ${className}`} aria-hidden="true">
      {children}
    </span>
  );
}

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Shown above the title, e.g. "Monday · 30 min". */
  eyebrow?: ReactNode;
  /** A colour band across the top, e.g. the dinner's cuisine. */
  band?: string;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * A bottom sheet on phones and a dialog on wider screens, built on <dialog>:
 * it keeps focus inside, closes on Escape or a tap outside, and returns focus
 * to whatever opened it.
 */
export function Sheet({ open, onClose, title, eyebrow, band, children, footer }: SheetProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className="sheet"
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={event => {
        if (event.target === dialog.current) onClose();
      }}
    >
      {open && (
        <div className="flex flex-col max-h-[88dvh]">
          {band && <div className={`h-2 shrink-0 ${band}`} />}
          <div className="flex items-start gap-3 px-5 pt-4 pb-3 border-b border-line">
            <div className="flex-1 min-w-0">
              {eyebrow && <p className="text-meta text-muted">{eyebrow}</p>}
              <h2 id={titleId} className="font-slab font-bold text-subhead break-words">
                {title}
              </h2>
            </div>
            <button onClick={onClose} aria-label="Close" className="size-11 -mr-2 rounded-full hover:bg-tint text-subhead leading-none shrink-0">
              ×
            </button>
          </div>
          <div className="overflow-y-auto px-5 py-4">{children}</div>
          {footer && <div className="shrink-0 border-t border-line px-5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}

/** Actions pinned to the bottom of the screen, within thumb reach. */
export function BottomBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-20 mt-auto bg-surface/95 border-t border-line shadow-bar">
      <div className="max-w-3xl mx-auto px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] flex flex-wrap gap-2 [&>*]:min-w-36">
        {children}
      </div>
    </div>
  );
}

/** Two or three mutually exclusive views, like Dinners and Groceries. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex p-1 rounded-xl bg-line/70">
      {options.map(option => (
        <button
          key={option.id}
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
          className={`flex-1 min-h-11 rounded-lg text-meta font-semibold transition-colors ${
            value === option.id ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
