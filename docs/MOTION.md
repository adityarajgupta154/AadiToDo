# Motion Engine & Signature Animations (`docs/MOTION.md`)

Unified animation architecture powering both the public landing page and installed PWA screens via `src/motion/`, combining Framer Motion, lazy-loaded GSAP + ScrollTrigger (plus Lenis on desktop Full mode), and hardware/reduced-motion awareness.

> **Personal Engineering Notebook Update (D0–D7):** Production routes now follow the lightweight **Notebook** motion rules (`DESIGN.md` Section 9): `150–250ms` `ease-out` `transform`/`opacity` transitions, handwritten `.animate-ink-draw` check stamps, floating `+XP` hints, flat ink progress bars, and `html[data-handwritten='false']` font swaps. Heavy decorative components (`OrbitText`, `WaterfillLogo` flame/drop, `PourScroll` glass tubes, `MonthTower3D`, `TrophyShelf3D`, and glossy 3D button pressables) are **retired from production routes** and remain only in the DEV-only `/motion-lab` sandbox.

---

## 1. Fun Level System (`MotionProvider` & `useMotion`)

Users can pick **`auto`**, **`full`**, **`lite`**, or **`off`** under **Settings -> Animation level** (synced locally and to Firestore `users/{uid}`).

| Mode | Trigger Condition | Behavior |
| :--- | :--- | :--- |
| **`off`** | User choice OR `prefers-reduced-motion: reduce` | Static states, zero waves/bubbles/orbit spin, zero scroll pins/scrub, instant transitions (`duration: 0`). |
| **`lite`** | User choice OR `hardwareConcurrency <= 4` OR `deviceMemory <= 4` OR `Save-Data` OR 1s probe `< 40 FPS` | Crisp single-layer feedback, `30 FPS` animation loop cap, single wave (no bubbles), slower single-ring orbit, sticky decks flatten into normal grids/carousels, zero backdrop blur. |
| **`full`** | Default when hardware & FPS probe are healthy | All 4 signature components at full fidelity (`60 FPS`), dual waves + bubbles, pointer/gyro slosh, GSAP ScrollTrigger scrub & 3D push decks. |

Global guards built into `MotionProvider` & `src/styles/depth.css`:
- Animates GPU-composited `transform` and `opacity` (plus sparse SVG paths) only.
- Pauses looping CSS/canvas/rAF work automatically when the tab is hidden (`html.motion-paused`) or off-screen (`IntersectionObserver`).
- Press **`Shift + F`** in DEV builds or open **`/motion-lab`** to inspect the live FPS meter overlay and test every primitive.

---

## 2. Four Signature Animation Components

### 1) `<PushStack>` & `<PushStackRouteTransition>`
Source: [`src/motion/PushStack.tsx`](../src/motion/PushStack.tsx)

Sections/cards stack like layered pages: as the next card slides up, the previous card scales to `~0.94`, dims slightly, and tilts in 3D while the incoming card overlaps with a rounded top edge and elevation shadow.

- **Props (`mode="scroll-deck"`):**
  - `stickyTop?: number` — sticky top offset in pixels (default `76`)
  - `liteFallback?: ReactNode` — normal list/carousel rendered in `Lite` / `Off`
  - `disableStackInLite?: boolean` (default `true`)
  - `onActiveIndexChange?: (index: number, sectionProgress: number) => void`
- **Props (`mode="step-deck"`):**
  - `steps: Array<{ id: string; label: string; content: ReactNode }>`
  - `activeIndex: number`, `onChangeIndex: (nextIndex: number) => void`
  - `enableSwipe?: boolean`, `onComplete?: () => void`, `completeLabel?: string`
- **`<PushStackRouteTransition>`:** Tracks route hierarchy depth (`Dashboard -> Roadmap -> Month -> Week`), pushes deeper pages from the right and reverses back navigation, and adds a mobile left-edge swipe-back gesture (`x <= 28px`).

**Usage Example:**
```tsx
import { PushStack } from '@/motion';

<PushStack mode="scroll-deck" stickyTop={76} liteFallback={<ClassicMonthGrid />}>
  {months.map((m) => (
    <MonthCard key={m.month} month={m} />
  ))}
</PushStack>
```

---

### 2) `<OrbitText>`
Source: [`src/motion/OrbitText.tsx`](../src/motion/OrbitText.tsx)

Crisp SVG `<textPath>` rotating continuously around a center slot, with an optional reverse multi-speed second ring. Pauses off-screen and on hidden tabs. Degrades to a slower single ring in `Lite` and a static ring in `Off`.

- **Props:**
  - `text: string`
  - `radius?: number` (default `64`)
  - `speed?: number` — seconds per revolution (default `18`)
  - `direction?: 'cw' | 'ccw'`
  - `fontSize?: number` (default `10`)
  - `colour?: string` (default `'#D7263D'`)
  - `startAngle?: number`
  - `secondaryRing?: OrbitTextRingConfig`
  - `ariaLabel?: string` — plain-text description on outer wrapper; decorative SVG stays `aria-hidden="true"`

**Usage Example:**
```tsx
import { OrbitText, WaterfillLogo } from '@/motion';

<OrbitText
  text="LEARN • BUILD • INNOVATE • GET PLACED"
  radius={52}
  speed={16}
  colour="#D7263D"
  secondaryRing={{ text: '6 MONTHS • 24 WEEKS • AI', radius: 38, direction: 'ccw', colour: '#D97706' }}
>
  <WaterfillLogo progress={0.65} size={42} />
</OrbitText>
```

---

### 3) `<WaterfillLogo>`
Source: [`src/motion/WaterfillLogo.tsx`](../src/motion/WaterfillLogo.tsx)

Animated liquid-filled vector silhouette (`'logo'` `"A"`, `'flame'`, `'drop'`, or `'month'`) enclosed in a bold comic outline with glossy top-left glass reflection, dual layered sine-wave `clipPath` drift, rising bubbles, `10%` milestone splash droplets, month theme palettes, and liquid slosh driven by pointer tilt / mobile `DeviceOrientation` (permission requested **only** when the user directly taps the logo). Degrades to a single wave without bubbles in `Lite`, and a static fill rect in `Off`.

- **Props:**
  - `progress: number` (`0..1`)
  - `size?: number` (default `76`)
  - `shape?: 'logo' | 'flame' | 'drop' | 'month'`
  - `month?: 1 | 2 | 3 | 4 | 5 | 6`
  - `monthGlyph?: string`
  - `colour?: string`, `accentColour?: string`
  - `enableTilt?: boolean` (default `true`)
  - `interactive?: boolean` — shows speech bubble on tap
  - `speechText?: string`
  - `onMilestoneSplash?: (milestonePercent: number) => void`

**Usage Example:**
```tsx
import { WaterfillLogo } from '@/motion';

<WaterfillLogo
  progress={overall.percent / 100}
  month={currentMonth}
  size={66}
  interactive
  speechText={`${overall.percent}% complete · Next milestone at 80%`}
/>
```

---

### 4) `<PourScroll>`
Source: [`src/motion/PourScroll.tsx`](../src/motion/PourScroll.tsx)

Scroll-scrubbed or live-progress liquid pour system supporting four visual variants, with lazy-loaded GSAP ScrollTrigger scrub and static fallbacks in `Lite`/`Off`:

- `'career-glass'`: Tall 3D comic beaker with falling stream, wave fill, and 6 Month markers (`M1` bottom -> `M6` top) lighting up on scroll.
- `'roadmap-tube'`: Fixed left-edge vertical 24-week tube transitioning colour per month (`Done` solid, active week pulsing/bubbling, `Upcoming` empty).
- `'mini-glass'`: Sticky checklist cup that rises as tasks are ticked and drops a liquid pour pulse each time `pourPulseKey` increments, overflowing at `100%`.
- `'section-wipe'`: Wavy-edged section backdrop blending smoothly between adjacent month theme colours.

**Usage Example:**
```tsx
import { PourScroll } from '@/motion';

<PourScroll
  variant="mini-glass"
  progress={doneCount / totalCount}
  pourPulseKey={pulseCount}
  colour="#E53950"
  title="W1 Cup"
/>
```

---

## 3. Placement Inventory

| Surface | PushStack | OrbitText | WaterfillLogo | PourScroll |
| :--- | :--- | :--- | :--- | :--- |
| **Landing Hero** | Stack layer 1 | `"LEARN • BUILD • INNOVATE • GET PLACED"` | Scroll-scrubbed fill (`22% -> 100%`) | Seamless lead-in below |
| **Landing Sections** | Hero -> Why -> Roadmap -> Features -> CTA | — | — | Pinned `"Fill Your Career Glass"` (`M1..M6`) |
| **Splash / Empty States** | — | Orbiting loading / hint rings | `0 -> 100%` boot fill & splash | — |
| **Dashboard** | 6-Month sticky push deck (`Full`) | ProgressRing live telemetry, XP badge, Streak ring | Hero % logo (tap bubble) + Streak hours flame | Month-to-month wavy section background pour |
| **Daily Briefing** | Step deck (`Goal -> Tasks -> DSA -> Streak`) | Streak step ring | Streak step flame hours fill | — |
| **App Routes (`AppShell`)** | Deeper route push + left-edge swipe back | — | — | — |
| **Roadmap Page** | Route deck | — | — | Left-edge 24-week vertical liquid tube |
| **Month Page** | Route deck | — | Month emoji/shield liquid fill (`shape="month"`) | — |
| **Week Page** | Route deck | `"WEEK X DONE"` 100% celebration ring | Header mini waterfill logo | Sticky task checklist mini-glass + drop pulse |

---

## 4. Lightweight 3D Architecture (`src/three/` + CSS 3D)

Three.js (`three`, `@react-three/fiber`, `@react-three/drei`) is isolated into the lazy `three-vendor` chunk in `vite.config.ts` (`modulePreload` excluded; never loaded on `/login` or in `Lite`/`Off`/non-WebGL environments).

- **`LazyThreeGate` & `ThreeErrorBoundary`** ([`src/three/webglSupport.tsx`](../src/three/webglSupport.tsx), [`src/three/detectWebGL.ts`](../src/three/detectWebGL.ts)): Checks WebGL support once without context leaks, enforces `frameloop="demand"`, pauses when off-screen or tab-hidden, caps DPR to `1.5` on mobile, disables MSAA/shadows on mobile, and catches WebGL runtime errors cleanly.
- **`HeroLogo3D`** ([`src/three/HeroLogo3D.tsx`](../src/three/HeroLogo3D.tsx)): Procedural red-gold extruded `"A"` emblem (`LandingHero` + Dashboard `HeroPoster`) with cursor/gyroscope tilt and tap bounce (`useHaptics` + Web Audio chime). Falls back to `<HeroLogoFallback3D />`.
- **`MonthTower3D`** ([`src/three/MonthTower3D.tsx`](../src/three/MonthTower3D.tsx)): Six procedural rounded blocks (Dashboard collapsible card + `RoadmapPage` header): completed months glow solid, active month pulses, future months are translucent; clicking a block opens that month. Falls back to `<MonthTowerFallback3D />`.
- **`TrophyShelf3D`** ([`src/three/TrophyShelf3D.tsx`](../src/three/TrophyShelf3D.tsx)): Draggable 3D achievement shelf (`AchievementsSection`) with gold medals, greyed locked silhouettes, and `Points` sparkle bursts on newly earned badges. Falls back to `<TrophyShelfFallback3D />`.
- **`FlipCard3D` & `TiltCard`** ([`src/components/ui/FlipCard3D.tsx`](../src/components/ui/FlipCard3D.tsx), [`src/components/ui/Card.tsx`](../src/components/ui/Card.tsx)): CSS 3D Y-axis card flips for Practice Finder & DSA Revisit flashcards, plus pointer/gyro perspective tilt + radial specular glare across Month cards, Achievement badges, and the XP Level bar.
- **`Mascot` 2.5D & XP Particles** ([`src/components/ui/Mascot.tsx`](../src/components/ui/Mascot.tsx), [`src/utils/confetti.ts`](../src/utils/confetti.ts), [`src/components/gamification/GamificationEffectsLayer.tsx`](../src/components/gamification/GamificationEffectsLayer.tsx)): Multi-layer depth parallax (`cape`, `arms`, `body`, `head`, `eyes`, `mouth`), 3D-feel `canvas-confetti`, and radial starburst XP gain particles.

---

## 5. Audio, Haptics & Battery/Memory Guarantees (Tasks U5–U6)

- **Web Audio & Ambient Loops (`src/lib/soundPack.ts`):** 100% procedural Web Audio API synthesis (`tick`, `pop`, `pour`, `levelUp`, `error` SFX plus `rain`, `lofi`, `white-noise` focus loops). Audio playback stays gated until a user gesture (`pointerdown` / `keydown` / tap) and suspends automatically on `visibilitychange === 'hidden'` when no focus loop is active.
- **Screen Wake Lock & Timers:** `FocusModeModal` acquires `navigator.wakeLock.request('screen')` while active and releases it on pause, close, unmount, or hidden visibility, persisting `endTimestamp` in `localStorage` so timers survive page reloads without active intervals while backgrounded.
- **Zero-Leak Navigation:** `getActiveRoadmapListenerCount()` and `getLoadedScrollTrigger()` verify that unmounting routes reverts all GSAP `ScrollTrigger` instances (`0` leaked triggers) and tears down every Firestore listener cleanly.
- **Screen Reader & Reduced Motion Parity:** `WaterfillLogo` exposes exact `{pct}%` progress labels; `OrbitText` exposes wrapper `aria-label` with `aria-hidden="true"` SVG tracks; `DailyQuestsCard` and `ToastContainer` expose `aria-live="polite"`; and `prefers-reduced-motion: reduce` disables WebGL, pinning, keyframe loops (`html.motion-paused`), and transforms immediately.


