import type { ReactNode } from 'react';

type NoticeKind = 'info' | 'warn' | 'error' | 'success';

const noticeStyles: Record<NoticeKind, string> = {
  info: 'bg-sage/40 border-teal',
  warn: 'bg-mustard/30 border-mustard',
  error: 'bg-danger-tint border-danger',
  success: 'bg-sage/40 border-action',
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
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={`rounded-2xl border-2 p-4 text-ink ${noticeStyles[kind]} ${className}`}
    >
      {title && <p className="font-bold mb-1">{kind === 'error' ? `Problem: ${title}` : title}</p>}
      <div className="text-base leading-relaxed">{children}</div>
      {actions && <div className="mt-3 flex flex-wrap gap-3">{actions}</div>}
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
