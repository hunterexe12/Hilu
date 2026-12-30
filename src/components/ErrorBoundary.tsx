import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Something unexpected happened.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--surface-canvas)] px-6">
          <div className="max-w-md w-full rounded-3xl bg-[var(--surface-card)] p-8 shadow-sm border border-[var(--surface-border)] text-center">
            <h1 className="font-display text-3xl text-[var(--text-primary)] mb-3">
              A gentle pause
            </h1>
            <p className="text-sm text-[var(--text-secondary)] mb-6 leading-relaxed">
              We ran into a brief interruption while displaying your private space. Your saved records are safe.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 rounded-full bg-plum-700 text-white text-sm font-medium hover:bg-plum-800 transition-colors"
            >
              Refresh space
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
