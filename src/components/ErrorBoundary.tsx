import React from 'react';
import { AlertTriangle, Check, Copy, Home, RefreshCw, ShieldAlert } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  scope?: 'app' | 'tab';
  tabName?: string;
  onResetToDashboard?: () => void;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
  copied: boolean;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  declare props: ErrorBoundaryProps;
  declare state: ErrorBoundaryState;
  declare setState: (
    partial:
      | Partial<ErrorBoundaryState>
      | ((prevState: ErrorBoundaryState) => Partial<ErrorBoundaryState>)
  ) => void;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      copied: false,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error(
      `[ErrorBoundary:${this.props.scope || 'app'}${
        this.props.tabName ? `:${this.props.tabName}` : ''
      }] Caught render exception:`,
      error,
      errorInfo
    );
    this.setState({ errorInfo });
    try {
      this.props.onError?.(error, errorInfo);
    } catch {
      // Prevent observer callback failure from cascading
    }
  }

  private handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      copied: false,
    });
  };

  private handleCopyDiagnostics = () => {
    const diagnosticPayload = [
      `Scope: ${this.props.scope || 'app'}${this.props.tabName ? ` (${this.props.tabName})` : ''}`,
      `Timestamp: ${new Date().toISOString()}`,
      `Error: ${this.state.error?.name || 'Error'}: ${this.state.error?.message || 'Unknown error'}`,
      this.state.errorInfo?.componentStack
        ? `Component Stack:\n${this.state.errorInfo.componentStack.slice(0, 1200)}`
        : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    navigator.clipboard
      ?.writeText(diagnosticPayload)
      .then(() => {
        this.setState({ copied: true });
        setTimeout(() => this.setState({ copied: false }), 2500);
      })
      .catch(() => {});
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isAppScope = (this.props.scope || 'app') === 'app';
    const title = isAppScope
      ? 'Application Recovery Guard Triggered'
      : `Module Recovery Guard (${this.props.tabName || 'Active View'})`;

    return (
      <div
        role="alert"
        className={`${
          isAppScope
            ? 'min-h-screen bg-[#050505] text-white flex items-center justify-center p-6'
            : 'p-6 my-4'
        }`}
      >
        <div className="max-w-2xl w-full mx-auto rounded-2xl bg-[#0d111a] border border-red-500/40 p-6 sm:p-8 shadow-2xl space-y-5 font-mono">
          <div className="flex items-start gap-3 border-b border-red-500/20 pb-4">
            <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <div className="text-[11px] uppercase tracking-wider text-red-400 font-bold">
                Exception Intercepted Safely
              </div>
              <h2 className="text-lg font-bold text-white">{title}</h2>
              <p className="text-xs text-slate-300 font-sans leading-relaxed">
                An unexpected rendering error occurred in this view. Your session and saved data remain intact. You can retry loading this module or return to the main dashboard.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-black/50 border border-white/10 text-xs text-red-200 space-y-1.5">
            <div className="flex items-center gap-2 text-red-400 font-semibold">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>Diagnostic Summary</span>
            </div>
            <p className="break-words text-slate-200">
              {this.state.error?.message || 'Unexpected UI exception.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry View</span>
            </button>

            {!isAppScope && this.props.onResetToDashboard && (
              <button
                type="button"
                onClick={() => {
                  this.handleReset();
                  this.props.onResetToDashboard?.();
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/15 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Return to Dashboard</span>
              </button>
            )}

            {isAppScope && (
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/15 text-xs font-semibold transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reload Application</span>
              </button>
            )}

            <button
              type="button"
              onClick={this.handleCopyDiagnostics}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 text-xs transition-colors cursor-pointer"
            >
              {this.state.copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied Details</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Diagnostics</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
