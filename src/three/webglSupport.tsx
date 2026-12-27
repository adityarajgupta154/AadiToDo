// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-22J4ZJDATP
import {
  Component,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ErrorInfo,
  type ReactNode,
} from 'react';
import { useIsMobile } from '@/hooks/useResponsive';
import { useInView } from '@/motion/hooks';
import { useMotion } from '@/motion/useMotion';
import { detectWebGLSupport } from './detectWebGL';

export class ThreeErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(err: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.warn('[ThreeErrorBoundary] WebGL fallback triggered:', err.message, info.componentStack);
    }
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export interface LazyThreeGateProps {
  /** Fallback rendered immediately in Lite/Off/reduced-motion/no-WebGL or on WebGL error */
  fallback: ReactNode;
  /** Children rendered ONLY when Fun Level is 'full', WebGL is supported, and not reduced */
  children: (ctx: {
    active: boolean;
    isMobile: boolean;
    maxDpr: number;
  }) => ReactNode;
  className?: string;
}

/**
 * Ensures Three.js / @react-three/fiber bundles are ONLY loaded when:
 * - Fun Level is 'full' (not 'lite' or 'off')
 * - prefers-reduced-motion is false
 * - Browser supports WebGL
 * Also pauses rendering when off-screen or tab is hidden and caps DPR on mobile.
 */
export function LazyThreeGate({ fallback, children, className = '' }: LazyThreeGateProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const { level, reduced, isTabHidden } = useMotion();
  const isMobile = useIsMobile();
  const { isInView } = useInView(wrapRef, { rootMargin: '120px 0px' });
  const canAttempt3D = level === 'full' && !reduced;
  const [webglSupported, setWebglSupported] = useState<boolean>(false);
  const [idleReady, setIdleReady] = useState(false);

  const canMount3D = canAttempt3D && webglSupported;
  const active = canMount3D && isInView && !isTabHidden;
  const maxDpr = isMobile ? 1.5 : 2;

  // Never block first paint / LCP with WebGL probing or Three.js initialization
  useEffect(() => {
    if (!canAttempt3D || !isInView || idleReady || typeof window === 'undefined') return;
    let cancelled = false;
    const ready = () => {
      if (cancelled) return;
      setWebglSupported(detectWebGLSupport());
      setIdleReady(true);
    };
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(ready, { timeout: 1100 });
      return () => {
        cancelled = true;
        window.cancelIdleCallback(id);
      };
    }
    const timer = globalThis.setTimeout(ready, 750);
    return () => {
      cancelled = true;
      globalThis.clearTimeout(timer);
    };
  }, [canAttempt3D, idleReady, isInView]);

  if (!canAttempt3D) {
    return <div className={className}>{fallback}</div>;
  }

  return (
    <div ref={wrapRef} className={`min-w-0 max-w-full overflow-hidden ${className}`}>
      {isInView && idleReady && canMount3D ? (
        <ThreeErrorBoundary fallback={fallback}>
          <Suspense fallback={fallback}>{children({ active, isMobile, maxDpr })}</Suspense>
        </ThreeErrorBoundary>
      ) : (
        fallback
      )}
    </div>
  );
}
