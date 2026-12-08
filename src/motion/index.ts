export {
  ANIMATION_PREF_KEY,
  DURATIONS,
  EASINGS,
  FPS_LOW_THRESHOLD,
  FULL_LOOP_FPS,
  LITE_LOOP_FPS,
  SPRINGS,
  detectAutoFunLevel,
  readBrowserHardwareSignals,
  readCachedFpsProbe,
  readStoredFunPreference,
  runFirstLaunchFpsProbe,
  writeStoredFunPreference,
  type AnimationLevel,
  type FunLevel,
  type FunLevelPreference,
  type HardwareMotionSignals,
} from './tokens';
export {
  fadeUp,
  pushIn,
  pushOut,
  resolveVariantsForLevel,
  scaleIn,
  stagger,
  stampSlam,
  type MotionPresetName,
} from './variants';
export { MotionProvider } from './MotionProvider';
export { useMotion, type MotionContextValue } from './useMotion';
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
