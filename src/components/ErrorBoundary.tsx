import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = { error: null, errorInfo: null };

  public static getDerivedStateFromError(error: Error): State {
    return { error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
    this.setState({ error, errorInfo });
  }

  public render() {
    if (!this.state.error) return this.props.children;

    return (
      <main className="min-h-screen py-8 px-4">
        <div className="max-w-2xl mx-auto bg-surface border border-line rounded-2xl p-6 sm:p-8 text-ink">
          <h1 className="font-slab font-bold text-headline mb-4">Something went wrong</h1>
          <p className="mb-2">The app hit an unexpected error. Reloading usually fixes it, and your last meal plan is saved in this browser.</p>
          <p className="mb-6 text-muted">
            If it keeps happening, it may be the browser (use Chrome or Edge 113+, or Safari 18+) or the device running short of memory.
          </p>

          <button
            onClick={() => window.location.reload()}
            className="inline-flex items-center justify-center min-h-12 rounded-xl bg-ink hover:bg-ink-hover text-white font-semibold px-6 py-3"
          >
            Reload the page
          </button>

          <details className="mt-6 p-4 rounded-xl bg-tint">
            <summary className="cursor-pointer font-bold">Error details</summary>
            <pre className="mt-2 text-xs whitespace-pre-wrap break-words">
              {this.state.error.toString()}
              {this.state.errorInfo?.componentStack}
            </pre>
          </details>
        </div>
      </main>
    );
  }
}
