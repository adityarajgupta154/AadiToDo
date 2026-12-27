// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-X7FD6VQVLF
import { useRef, useState } from 'react';
import { playUiBounceChime } from '@/lib/audio';
import { useHaptics, useTilt } from '@/motion/hooks';
import { lazyWithRetry } from '@/utils/lazyWithRetry';
import { HeroLogoFallback3D } from './Fallbacks3D';
import { LazyThreeGate } from './webglSupport';

const LazyHeroLogo3DScene = lazyWithRetry(() => import('./scenes/HeroLogo3DScene'));

export interface HeroLogo3DProps {
  size?: number;
  label?: string;
  onTap?: () => void;
  className?: string;
}

/**
 * Floating 3D extruded red-gold "A" emblem with pointer/gyro tilt and tap bounce (haptic + sound),
 * falling back seamlessly to SVG/CSS in Lite/Off or non-WebGL environments.
 */
export function HeroLogo3D({
  size = 86,
  label = '3D AI Roadmap Emblem — tap to bounce',
  onTap,
  className = '',
}: HeroLogo3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { vibrate } = useHaptics();
  const { tilt, permissionState, requestOrientationPermission } = useTilt(containerRef, {
    maxTilt: 14,
    enableDeviceOrientation: true,
  });
  const [bounceToken, setBounceToken] = useState(0);

  const handleTap = () => {
    setBounceToken((k) => k + 1);
    vibrate('bounce');
    playUiBounceChime();
    if (permissionState === 'prompt') {
      void requestOrientationPermission();
    }
    onTap?.();
  };

  return (
    <div ref={containerRef} className={`relative inline-flex shrink-0 ${className}`}>
      <LazyThreeGate
        fallback={<HeroLogoFallback3D size={size} onClick={handleTap} label={label} />}
      >
        {({ active, isMobile, maxDpr }) => (
          <button
            type="button"
            onClick={handleTap}
            aria-label={label}
            style={{ width: size, height: size }}
            className="relative flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
          >
            <LazyHeroLogo3DScene
              active={active}
              isMobile={isMobile}
              maxDpr={maxDpr}
              tiltX={tilt.rotateX}
              tiltY={tilt.rotateY}
              bounceToken={bounceToken}
            />
          </button>
        )}
      </LazyThreeGate>
    </div>
  );
}
