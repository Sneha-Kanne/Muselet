import React from 'react';
import { Button } from '@/src/components/ui/Button';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('[ErrorBoundary] Uncaught render error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-screen flex flex-col items-center justify-center p-6 sm:p-8 text-center bg-[var(--bg-primary)] text-[var(--text-primary)]"
        >
          <p className="text-xs text-[var(--text-muted)] mb-2">Muselet</p>
          <h1 className="font-display text-3xl mb-3">
            Something went wrong
          </h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mb-6 leading-relaxed">
            An unexpected error interrupted this view. Reload the app to restore your workspace safely.
          </p>
          <Button
            variant="primary"
            onClick={() => window.location.reload()}
          >
            Reload App
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
