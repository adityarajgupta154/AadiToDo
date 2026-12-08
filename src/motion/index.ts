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
