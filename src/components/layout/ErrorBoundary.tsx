// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-CEPAP4FS7L
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button, Card } from '@/components/ui';
import { clearChunkCaches } from '@/utils/lazyWithRetry';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Unexpected rendering error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error('App ErrorBoundary caught:', error, info);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-poster-bg p-4">
          <Card accent="red" className="w-full max-w-md text-center">
            <h1 className="font-display text-lg font-extrabold text-brand-red-deep">
              Something went wrong
            </h1>
            <p className="mt-2 break-words text-xs text-ink-muted">{this.state.message}</p>
            <div className="mt-4 flex justify-center gap-2">
              <Button
                variant="primary"
                onClick={() => {
                  void clearChunkCaches().finally(() => {
                    window.location.reload();
                  });
                }}
              >
                Reload App
              </Button>
            </div>
          </Card>
        </div>
      );
    }
    return this.props.children;
  }
}
