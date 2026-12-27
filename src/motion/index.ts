// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-AV5M3EZWU7
export {
  ANIMATION_PREF_KEY,
  DURATIONS,
  EASINGS,
  FPS_LOW_THRESHOLD,
  FULL_LOOP_FPS,
  LITE_LOOP_FPS,
  NOTEBOOK_DURATIONS,
  NOTEBOOK_EASINGS,
  PAGE_FLIP_SOUND_KEY,
  SPRINGS,
  detectAutoFunLevel,
  readBrowserHardwareSignals,
  readCachedFpsProbe,
  readPageFlipSoundEnabled,
  readStoredFunPreference,
  runFirstLaunchFpsProbe,
  writePageFlipSoundEnabled,
  writeStoredFunPreference,
  type AnimationLevel,
  type FunLevel,
  type FunLevelPreference,
  type HardwareMotionSignals,
} from './tokens';
export {
  fadeUp,
  inkFill,
  pageIn,
  pageOut,
  pushIn,
  pushOut,
  resolveVariantsForLevel,
  scaleIn,
  stagger,
  stampPop,
  stampSlam,
  stickyDrop,
  tabSwap,
  type MotionPresetName,
} from './variants';
export { MotionProvider } from './MotionProvider';
export { useMotion, useMotionLevel, type MotionContextValue } from './useMotion';
export { PageTransition, type PageTransitionKind, type PageTransitionProps } from './PageTransition';
export { PageFlip, type PageFlipProps } from './PageFlip';
export {
  PAGE_FLIP_CONFIG,
  computeFlipDirection,
  resolveNavIndex,
  resolveRouteDepth,
  resolveRouteTitle,
  type FlipDirection,
  type FlipMetricsSnapshot,
} from './pageFlipMeta';
export {
  CheckStampAnimated,
  CountUpNumber,
  DrawArrow,
  DrawCircle,
  DrawUnderline,
  InkFillBar,
  InkFillRing,
  LineBoil,
  MascotReactions,
  PaperLift,
  SketchLoader,
  StickyDrop,
  XpPop,
} from './sketchbook';
export { toggleFpsMeterOverlay } from './tokens';
export { Reveal, type RevealProps } from './Reveal';
export { Stagger, StaggerItem, type StaggerProps } from './Stagger';
export { ScrollScene, type ScrollSceneProps } from './ScrollScene';
export { bindScrollTriggerMediaRefresh, loadGsapMotion, type LoadedGsap } from './gsapLoader';
export {
  useAnimationLoop,
  useHaptics,
  useInView,
  useMagnetic,
  useScrollProgress,
  useTilt,
  type MotionHapticKind,
  type OrientationPermissionState,
  type UseInViewOptions,
  type UseMagneticOptions,
  type UseTiltOptions,
} from './hooks';
export {
  PushStack,
  PushStackRouteTransition,
  type PushStackProps,
  type PushStackRouteTransitionProps,
  type PushStackScrollProps,
  type PushStackStep,
  type PushStackStepProps,
} from './PushStack';
export {
  OrbitText,
  type OrbitTextProps,
  type OrbitTextRingConfig,
} from './OrbitText';
export {
  WaterfillLogo,
  type WaterfillLogoProps,
  type WaterfillShape,
} from './WaterfillLogo';
export {
  PourScroll,
  type PourMarker,
  type PourScrollProps,
  type PourScrollVariant,
} from './PourScroll';
