import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught application error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0A0A0C] text-[#F4F4F5] flex items-center justify-center px-6">
          <div className="max-w-md w-full bg-[#141418] border border-white/10 rounded-xl p-8 text-center">
            <h1 className="font-display text-2xl font-semibold mb-3">Something went wrong</h1>
            <p className="text-sm text-zinc-400 mb-6">
              We hit an unexpected issue while rendering Reelvault. Refreshing usually clears it.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#F4F4F5] text-[#0A0A0C] hover:bg-white transition-colors"
            >
              Reload Reelvault
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
