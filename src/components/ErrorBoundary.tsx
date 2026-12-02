import React from 'react';
import { AlertTriangle, Compass, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  resetKey?: string;
  onResetHome?: () => void;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMessage: null });
    }
  }

  componentDidCatch(error: Error) {
    console.error('[Aeiloria Atlas] Viewport render error:', error);
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex-1 flex items-center justify-center min-h-[calc(100vh-61px)] bg-[#F8F9FA] p-6 text-[#144338]">
          <div className="max-w-md w-full rounded-md border border-[#d4af37] bg-[#FFFFFF] p-6 shadow-md text-center space-y-4">
            <div className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#faf4e1] border border-[#d4af37]/60 text-[#8a6c16]">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#7c6318]">
                felix.null · Harmonic Recovery
              </p>
              <h2 className="font-serif text-2xl font-semibold text-[#144338]">
                Viewport Interrupted
              </h2>
              <p className="text-xs text-[#3d5950] leading-relaxed">
                {this.state.errorMessage}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={this.handleRetry}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#145244] text-[#F8F9FA] text-xs font-medium hover:bg-[#1a6655] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#d4af37]" />
                <span>Reload Viewport</span>
              </button>
              {this.props.onResetHome && (
                <button
                  type="button"
                  onClick={() => {
                    this.handleRetry();
                    this.props.onResetHome?.();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded border border-[#dce5e1] bg-[#F8F9FA] text-[#144338] text-xs font-medium hover:border-[#145244] transition-colors cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5 text-[#7c6318]" />
                  <span>Open 3D Galaxy</span>
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
