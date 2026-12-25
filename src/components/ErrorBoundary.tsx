import React from 'react';
import { RefreshCw } from 'lucide-react';
import { GlassButton, LiquidGlassPanel } from './ui/glass';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering issue occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('[ErrorBoundary]', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-[calc(100vh-56px)] flex items-center justify-center p-6">
          <LiquidGlassPanel accent="blue" className="max-w-md w-full p-7 space-y-4 text-center">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {this.props.fallbackTitle || 'View hit an unexpected error'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {this.state.message}
            </p>
            <div className="flex items-center justify-center gap-3 pt-1">
              <GlassButton
                variant="primary"
                size="sm"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  this.props.onReset?.();
                }}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Return to setup
              </GlassButton>
            </div>
          </LiquidGlassPanel>
        </div>
      );
    }
    return this.props.children;
  }
}
