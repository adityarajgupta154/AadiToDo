import { useEffect, useState, type FocusEvent, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Code2,
  Eye,
  EyeOff,
  Flame,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Volume2,
} from 'lucide-react';
import { AppSplashScreen } from '@/components/layout/AppSplashScreen';
import { FooterBanner } from '@/components/layout/FooterBanner';
import {
  PosterBackground,
  TaglineMarks,
  TitleEyebrow,
} from '@/components/layout/HeaderDecorators';
import { EmblemA } from '@/components/layout/EmblemA';
import { Badge, Button, Card, ToastContainer } from '@/components/ui';
import { HEADER_TEXTS } from '@/data/roadmap';
import { useAppMode } from '@/hooks/useAppMode';
import { preloadSignInSound, unlockAuthSounds } from '@/lib/audio';
import { useAuth } from './useAuth';

const HIGHLIGHTS = [
  {
    Icon: CheckCircle2,
    title: '24 Weeks · 170+ Tasks',
    desc: 'Java, JS, DSA, Python, React, ML, RAG & AI Agents roadmap',
  },
  {
    Icon: Code2,
    title: '273+ Curated LeetCode',
    desc: 'Topic-based Practice Finder + Revisit Queue sync',
  },
  {
    Icon: Flame,
    title: 'Streaks & Smart Briefings',
    desc: 'Daily focus timer, 24-week heatmap & voice reminders',
  },
];

export function LoginPage() {
  const reduced = useReducedMotion();
  const isAppMode = useAppMode();
  const { user, loading, signingIn, isConfigured, signInWithEmail, resetPassword } =
    useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [showcaseOpen, setShowcaseOpen] = useState(false);
  const [shakeForm, setShakeForm] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  const location = useLocation();
  const fallbackRoute = isAppMode ? '/app' : '/';
  const redirectTo =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? fallbackRoute;

  useEffect(() => {
    preloadSignInSound();
  }, []);

  if (loading) {
    return <AppSplashScreen label="Checking authentication..." />;
  }

  if (user) {
    return <Navigate to={redirectTo} replace />;
  }

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      window.localStorage.setItem('ai-roadmap-theme', next ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setShakeForm(true);
      window.setTimeout(() => setShakeForm(false), 400);
      return;
    }
    unlockAuthSounds();
    void signInWithEmail(email, password);
  };

  const handleFieldFocus = (e: FocusEvent<HTMLInputElement>) => {
    const field = e.currentTarget;
    const behavior: ScrollBehavior = reduced ? 'auto' : 'smooth';
    window.setTimeout(() => {
      field.scrollIntoView({ behavior, block: 'center' });
      const submitBtn = field.form?.querySelector('button[type="submit"]');
      submitBtn?.scrollIntoView({ behavior, block: 'nearest' });
    }, 150);
  };

  const handleResetPassword = async () => {
    if (!isConfigured || sendingReset) return;
    setSendingReset(true);
    try {
      const ok = await resetPassword(email);
      if (ok) setResetSent(true);
    } finally {
      setSendingReset(false);
    }
  };

  return (
    <div className="min-h-[100dvh] relative flex flex-col pt-safe-top pb-safe-bottom pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
      <PosterBackground />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-between px-4 py-3 sm:px-6 sm:py-8">
        {/* Top Utility Strip (hides browser landing link in installed app mode) */}
        <div className="flex items-center justify-between gap-3">
          {isAppMode ? (
            <div className="flex items-center gap-2">
              <EmblemA size={28} variant="on-light" />
              <span className="font-display text-sm font-black italic text-ink">
                <span className="text-brand-red">AI</span> Roadmap
              </span>
            </div>
          ) : (
            <Link
              to="/"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-poster-border bg-white/90 px-3.5 py-2 text-xs font-bold text-ink shadow-sm transition-colors hover:border-brand-red hover:text-brand-red focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to overview</span>
            </Link>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-poster-border bg-white/90 p-2 text-ink shadow-sm transition-colors hover:bg-month-1-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
          >
            {isDark ? <Sun className="h-4 w-4 text-brand-gold" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        {/* Center Hero + Split Login Card */}
        <div className="my-auto py-2 sm:py-6">
          <div className="mb-2.5 text-center md:hidden">
            <h1 className="font-display text-xl font-black italic tracking-tight text-ink">
              <span className="text-brand-red">{HEADER_TEXTS.titlePrefix}</span>{' '}
              {HEADER_TEXTS.titleRest}
            </h1>
          </div>

          <motion.div
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0.1 : 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="hidden flex-col items-center text-center md:flex"
          >
            <TitleEyebrow>{HEADER_TEXTS.eyebrow}</TitleEyebrow>

            <h1 className="mt-2 font-display text-3xl font-black italic tracking-tight text-ink sm:text-5xl">
              <span className="text-brand-red">{HEADER_TEXTS.titlePrefix}</span>{' '}
              {HEADER_TEXTS.titleRest}
            </h1>

            <TaglineMarks className="mt-2.5">{HEADER_TEXTS.tagline}</TaglineMarks>
          </motion.div>

          <motion.div
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              duration: reduced ? 0.1 : 0.42,
              delay: reduced ? 0 : 0.08,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="mx-auto max-w-4xl md:mt-7"
          >
            <Card
              padding="none"
              accent="red"
              radius="lg"
              className="grid grid-cols-1 overflow-hidden border-2 border-poster-border bg-white/95 shadow-poster md:grid-cols-12"
            >
              {/* Crimson Avengers Showcase Panel (compact & collapsible below form on mobile, left column on md+) */}
              <div className="order-2 relative flex flex-col justify-between overflow-hidden bg-ribbon-red p-4 text-white sm:p-7 md:order-1 md:col-span-5">
                {/* Decorative glowing orb & diagonal sheen */}
                <motion.div
                  aria-hidden="true"
                  animate={reduced ? undefined : { scale: [1, 1.12, 1], opacity: [0.22, 0.35, 0.22] }}
                  transition={{ repeat: Infinity, duration: 4.5, ease: 'easeInOut' }}
                  className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-[#F5B301]/35 blur-2xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-16 -left-16 h-40 w-40 rounded-full bg-white/15 blur-2xl"
                />

                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm sm:h-10 sm:w-10">
                        <EmblemA size={24} variant="on-red" />
                      </span>
                      <div>
                        <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#FFE484]">
                          Mission Control
                        </span>
                        <span className="font-display text-xs font-extrabold sm:text-sm">
                          6 Months · 24 Weeks
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowcaseOpen((open) => !open)}
                      aria-expanded={showcaseOpen}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-white/25 bg-white/10 px-3 text-xs font-bold text-white transition-colors hover:bg-white/20 md:hidden"
                    >
                      <span>What is this?</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${showcaseOpen ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <div className={`${showcaseOpen ? 'block' : 'hidden'} md:block`}>
                    <p className="mt-4 -rotate-1 font-script text-2xl font-bold leading-snug text-[#FFE484]">
                      {HEADER_TEXTS.quote.join(' ')}
                    </p>

                    <ul className="mt-4 space-y-2.5 sm:mt-5">
                      {HIGHLIGHTS.map(({ Icon, title, desc }, idx) => (
                        <motion.li
                          key={title}
                          initial={reduced ? false : { opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: reduced ? 0 : 0.16 + idx * 0.08, duration: 0.3 }}
                          className="flex items-start gap-2.5 rounded-xl bg-black/15 px-3 py-2 backdrop-blur-sm"
                        >
                          <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#FFE484]" aria-hidden="true" />
                          <div className="min-w-0">
                            <div className="font-display text-xs font-extrabold leading-tight">
                              {title}
                            </div>
                            <div className="mt-0.5 text-[11px] leading-tight text-white/80">
                              {desc}
                            </div>
                          </div>
                        </motion.li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div
                  className={`${
                    showcaseOpen ? 'mt-4 flex' : 'hidden'
                  } relative z-10 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-[11px] font-semibold text-white/95 backdrop-blur-sm md:mt-5 md:flex`}
                >
                  <Volume2 className="h-3.5 w-3.5 shrink-0 text-[#FFE484]" aria-hidden="true" />
                  <span>Audio feedback on sign in &amp; wrong password</span>
                </div>
              </div>

              {/* Sign-In Form Panel (first / above the fold on mobile, right column on md+) */}
              <div className="order-1 flex flex-col justify-center p-4 sm:p-7 md:order-2 md:col-span-7 md:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="gold">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>Private Workspace</span>
                  </Badge>
                </div>

                <h2 className="mt-2 font-display text-xl font-black tracking-tight text-ink sm:mt-3 sm:text-2xl">
                  Sign in to your roadmap
                </h2>
                <p className="mt-0.5 hidden text-xs text-ink-muted sm:block">
                  Sync your daily checklist, LeetCode progress, and study streak across devices.
                </p>

                {!isConfigured && (
                  <div className="mt-3 rounded-xl border border-poster-border bg-month-1-tint px-4 py-3 text-xs font-medium text-brand-red-deep">
                    Sign-in service is currently unavailable. Please verify your app configuration
                    and try again.
                  </div>
                )}

                <form
                  onSubmit={handleSubmit}
                  className={`mt-3 space-y-2.5 sm:mt-6 sm:space-y-4 ${
                    shakeForm ? 'animate-shake' : ''
                  }`}
                >
                  <div>
                    <label
                      htmlFor="login-email"
                      className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-muted"
                    >
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                        aria-hidden="true"
                      />
                      <input
                        id="login-email"
                        type="email"
                        required
                        autoComplete="email"
                        inputMode="email"
                        enterKeyHint="next"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        onFocus={handleFieldFocus}
                        placeholder="you@example.com"
                        className="min-h-[46px] w-full rounded-xl border border-poster-border bg-white py-2.5 pl-9 pr-3 text-base font-medium text-ink transition-shadow focus:border-brand-red focus:outline-none focus:ring-2 focus:ring-brand-red/20"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-0.5 flex items-center justify-between gap-2">
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-bold uppercase tracking-wider text-ink-muted"
                      >
                        Password
                      </label>
                      <button
                        type="button"
                        disabled={!isConfigured || sendingReset || !email}
                        onClick={() => void handleResetPassword()}
                        className="inline-flex min-h-[44px] items-center rounded-lg px-2 text-xs font-bold text-brand-red-deep hover:bg-month-1-tint hover:underline disabled:opacity-50"
                      >
                        {sendingReset ? 'Sending reset link...' : 'Forgot password?'}
                      </button>
                    </div>
                    <div className="relative">
                      <Lock
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                        aria-hidden="true"
                      />
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        enterKeyHint="go"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        onFocus={handleFieldFocus}
                        placeholder="Enter your password"
                        className="min-h-[46px] w-full rounded-xl border border-poster-border bg-white py-2.5 pl-9 pr-12 text-base font-medium text-ink transition-shadow focus:border-brand-red focus:outline-none focus:ring-2 focus:ring-brand-red/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-0.5 top-1/2 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-xl text-ink-muted hover:text-ink"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    loading={signingIn || loading}
                    disabled={!isConfigured || !email || !password}
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                    className="min-h-[48px] w-full shadow-md"
                  >
                    Sign In
                  </Button>

                  {resetSent && (
                    <div
                      role="status"
                      className="rounded-xl border border-[#B7E4BC] bg-month-5-tint px-3.5 py-2.5 text-xs font-semibold text-[#153620]"
                    >
                      Password reset email sent to <span className="font-bold">{email}</span>. Open
                      the link in your inbox, set your new password, then sign in above.
                    </div>
                  )}
                </form>

                <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-ink-muted">
                  <ShieldCheck className="h-3.5 w-3.5 text-brand-red" aria-hidden="true" />
                  <span>Private workspace · Encrypted cloud sync</span>
                </div>
              </div>
            </Card>
          </motion.div>
        </div>

        <FooterBanner line1={HEADER_TEXTS.footerLine1} line2={HEADER_TEXTS.footerLine2} />
      </main>
      <ToastContainer />
    </div>
  );
}
