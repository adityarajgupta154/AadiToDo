import { Share2 } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { HeroQuote, TaglineMarks, TitleEyebrow } from '@/components/layout';
import { Mascot, useToast, type MonthNumber } from '@/components/ui';
import { useGamificationStats } from '@/components/gamification/useGamificationStats';
import { HEADER_TEXTS } from '@/data/roadmap';
import { useAuth } from '@/features/auth/useAuth';
import { useLeetCode, useRoadmapMetrics, useWeeks } from '@/hooks/useRoadmapData';
import { useIsMobile } from '@/hooks/useResponsive';
import { WaterfillLogo } from '@/motion';
import { HeroLogo3D } from '@/three';
import { shareOrDownloadCardPng } from '@/utils/shareCardPng';

/**
 * Faint armoured hero watermark backdrop (scaled down behind mobile hero text so it never overlaps).
 */
function HeroSilhouette() {
  return (
    <div
      className="pointer-events-none absolute -right-4 -top-2 select-none md:-right-2 md:-top-4"
      aria-hidden="true"
    >
      <div className="relative h-28 w-28 sm:h-36 sm:w-36 md:h-44 md:w-44 lg:h-52 lg:w-52">
        <div
          className="absolute inset-2 rounded-full blur-xl"
          style={{
            background:
              'radial-gradient(circle, rgba(215,38,61,0.16) 0%, rgba(245,179,1,0.09) 45%, transparent 72%)',
          }}
        />
        <svg
          viewBox="0 0 220 220"
          className="relative h-full w-full opacity-[0.09] md:opacity-20"
          fill="none"
        >
          <defs>
            <linearGradient id="armorGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#B3122A" />
              <stop offset="55%" stopColor="#D7263D" />
              <stop offset="100%" stopColor="#F5B301" />
            </linearGradient>
          </defs>
          <path
            d="M115 20L152 34L164 78L150 132L115 156L80 132L66 78L78 34L115 20Z"
            fill="url(#armorGrad)"
          />
          <path
            d="M92 38L106 72L124 72L138 38"
            stroke="#FFF5F5"
            strokeWidth="2.5"
            opacity="0.7"
          />
          <path d="M84 82L107 88L104 95L82 89Z" fill="#FFFDF5" />
          <path d="M146 82L123 88L126 95L148 89Z" fill="#FFFDF5" />
          <path
            d="M52 162L92 145L115 164L138 145L178 162L194 214H36L52 162Z"
            fill="url(#armorGrad)"
            opacity="0.82"
          />
          <circle cx="115" cy="184" r="12" fill="#FFFDF5" opacity="0.85" />
          <circle cx="115" cy="184" r="6" fill="#7DD3E8" />
        </svg>
      </div>
    </div>
  );
}

export function HeroPoster() {
  const reduced = useReducedMotion();
  const isMobile = useIsMobile();
  const toast = useToast();
  const { profile } = useAuth();
  const { xp } = useGamificationStats();
  const { overall, currentWeekIndex, streaks } = useRoadmapMetrics();
  const { questions } = useLeetCode();
  const { weeks } = useWeeks();

  const handleSharePng = async () => {
    try {
      const outcome = await shareOrDownloadCardPng({
        displayName: profile?.displayName ?? 'AI Builder',
        level: xp.level,
        levelName: xp.levelName,
        totalXp: xp.totalXp,
        streakDays: streaks.currentStreak,
        overallPercent: overall.percent,
        currentWeekIndex,
        tasksDone: overall.done,
        tasksTotal: overall.total,
        dsaSolved: questions.filter((q) => q.status === 'Solved').length,
      });
      if (outcome !== 'cancelled') {
        toast.success(outcome === 'shared' ? 'Shared Hero Card!' : 'Hero Card PNG downloaded!');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to generate Share Card PNG.');
    }
  };
  const currentWeek = weeks.find((w) => w.index === currentWeekIndex);
  const currentMonth = (currentWeek?.month ?? 1) as MonthNumber;
  const nextMilestone = Math.min(100, (Math.floor(overall.percent / 10) + 1) * 10);
  const speechText =
    overall.percent >= 100
      ? '100% Complete! Overflow splash! 🎉'
      : `${overall.percent}% overall · Next splash at ${nextMilestone}%`;

  return (
    <motion.section
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0.1 : 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-poster-lg px-2 pb-4 pt-2 sm:px-4"
    >
      <HeroSilhouette />

      <div className="relative z-10 flex flex-col items-center text-center md:px-44 lg:px-52">
        <div className="mb-1.5 self-center md:absolute md:left-0 md:top-1 md:mb-0">
          <HeroQuote lines={HEADER_TEXTS.quote} />
        </div>

        <TitleEyebrow>{HEADER_TEXTS.eyebrow}</TitleEyebrow>

        <h1 className="fluid-h1 mt-2 font-display font-black italic leading-tight tracking-tight text-ink">
          <span className="text-brand-red">{HEADER_TEXTS.titlePrefix}</span>{' '}
          {HEADER_TEXTS.titleRest}
        </h1>

        <TaglineMarks className="mt-2 max-w-[260px] sm:max-w-none">
          {HEADER_TEXTS.tagline}
        </TaglineMarks>

        <button
          type="button"
          onClick={() => void handleSharePng()}
          data-testid="hero-share-png-btn"
          className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border-2 border-[#1F2430]/20 bg-white/90 px-3 py-1 text-[11px] font-extrabold text-ink shadow-[0_2px_0_rgba(31,36,48,0.12)] transition hover:border-brand-red hover:text-brand-red dark:border-white/20 dark:bg-[#141B30]"
        >
          <Share2 className="h-3 w-3 text-brand-red" />
          Share Progress Card
        </button>

        <div className="mt-3 flex items-center justify-center gap-3 md:hidden">
          {isMobile && <HeroLogo3D size={50} label="Interactive 3D Dashboard Emblem" />}
          <WaterfillLogo
            progress={overall.percent / 100}
            size={50}
            shape="logo"
            month={currentMonth}
            interactive
            speechText={speechText}
            label={`Overall roadmap progress ${overall.percent}%. Tap for next milestone`}
          />
          <Mascot mood="cheering" size="sm" speech="Chalo Hero! ⚡" />
        </div>
      </div>

      <div className="pointer-events-auto absolute bottom-2 left-3 z-20 hidden items-end gap-2 md:flex">
        {!isMobile && <HeroLogo3D size={62} label="Interactive 3D Dashboard Emblem" />}
        <WaterfillLogo
          progress={overall.percent / 100}
          size={60}
          shape="logo"
          month={currentMonth}
          interactive
          speechText={speechText}
          label={`Overall roadmap progress ${overall.percent}%. Tap for next milestone`}
        />
      </div>

      <div className="pointer-events-none absolute bottom-2 right-3 hidden md:block">
        <Mascot mood="cheering" size="md" />
      </div>
    </motion.section>
  );
}
