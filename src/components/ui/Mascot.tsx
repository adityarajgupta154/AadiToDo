import type { HTMLAttributes } from 'react';

export type MascotMood =
  | 'happy'
  | 'cheering'
  | 'sleepy'
  | 'worried'
  | 'celebrating'
  | 'thinking';

export type MascotSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number;

const SIZE_MAP: Record<Exclude<MascotSize, number>, number> = {
  xs: 34,
  sm: 48,
  md: 68,
  lg: 92,
  xl: 120,
};

export interface MascotProps extends HTMLAttributes<HTMLDivElement> {
  mood?: MascotMood;
  size?: MascotSize;
  speech?: string;
  speechPlacement?: 'top' | 'right';
  animate?: boolean;
}

/**
 * "Byte" — original friendly AI hero robot buddy with a fluttering red cape.
 * Supports 6 expressions, subtle idle blink/bob animations (respects prefers-reduced-motion),
 * and an optional comic speech-bubble callout.
 */
export function Mascot({
  mood = 'happy',
  size = 'md',
  speech,
  speechPlacement = 'right',
  animate = true,
  className = '',
  ...props
}: MascotProps) {
  const px = typeof size === 'number' ? size : SIZE_MAP[size];
  const isAnimated = animate && mood !== 'sleepy';
  const showSparkles = mood === 'celebrating' || mood === 'cheering';

  return (
    <div
      className={`inline-flex max-w-full ${
        speechPlacement === 'top' ? 'flex-col items-center gap-2' : 'items-center gap-2.5'
      } ${className}`}
      {...props}
    >
      {speech && speechPlacement === 'top' && (
        <div className="comic-speech relative rounded-2xl bg-white px-3 py-1.5 text-center text-xs font-extrabold text-ink dark:bg-[#1a2234] dark:text-amber-100">
          {speech}
          <span
            aria-hidden="true"
            className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-[#1F2430] bg-white dark:border-[#F5B301] dark:bg-[#1a2234]"
          />
        </div>
      )}

      <svg
        width={px}
        height={px}
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={`AI Buddy mascot (${mood})`}
        className={`shrink-0 select-none ${isAnimated ? 'mascot-bob' : ''}`}
      >
        {/* Ground shadow */}
        <ellipse cx="60" cy="110" rx="28" ry="5" fill="#1F2430" opacity="0.16" />

        {/* Red Hero Cape behind torso */}
        <path
          d={
            mood === 'cheering' || mood === 'celebrating'
              ? 'M32 62 C16 74, 14 95, 22 104 L46 95 L74 95 L98 104 C106 95, 104 74, 88 62 Z'
              : 'M34 64 C22 76, 20 94, 28 102 L48 94 L72 94 L92 102 C100 94, 98 76, 86 64 Z'
          }
          fill="#D7263D"
          stroke="#1F2430"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Cape inner highlight */}
        <path d="M35 72 L29 94" stroke="#FF7A8B" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
        <path d="M85 72 L91 94" stroke="#B3122A" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />

        {/* Left & Right Arms (raised when cheering/celebrating) */}
        {mood === 'cheering' || mood === 'celebrating' ? (
          <>
            <path
              d="M34 72 C24 62, 22 50, 26 42"
              stroke="#1F2430"
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            <path
              d="M34 72 C24 62, 22 50, 26 42"
              stroke="#E2E8F0"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="26" cy="40" r="6" fill="#F5B301" stroke="#1F2430" strokeWidth="2.5" />

            <path
              d="M86 72 C96 62, 98 50, 94 42"
              stroke="#1F2430"
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            <path
              d="M86 72 C96 62, 98 50, 94 42"
              stroke="#E2E8F0"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="94" cy="40" r="6" fill="#F5B301" stroke="#1F2430" strokeWidth="2.5" />
          </>
        ) : (
          <>
            <path
              d="M34 73 C25 77, 24 85, 29 89"
              stroke="#1F2430"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <circle cx="29" cy="89" r="5" fill="#F5B301" stroke="#1F2430" strokeWidth="2.5" />

            {mood === 'thinking' ? (
              <>
                <path
                  d="M85 73 C95 66, 92 55, 80 54"
                  stroke="#1F2430"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <circle cx="79" cy="54" r="5" fill="#F5B301" stroke="#1F2430" strokeWidth="2.5" />
              </>
            ) : (
              <>
                <path
                  d="M86 73 C95 77, 96 85, 91 89"
                  stroke="#1F2430"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <circle cx="91" cy="89" r="5" fill="#F5B301" stroke="#1F2430" strokeWidth="2.5" />
              </>
            )}
          </>
        )}

        {/* Little Hero Boots */}
        <rect x="43" y="92" width="12" height="12" rx="5" fill="#D7263D" stroke="#1F2430" strokeWidth="2.5" />
        <rect x="65" y="92" width="12" height="12" rx="5" fill="#D7263D" stroke="#1F2430" strokeWidth="2.5" />

        {/* Torso */}
        <rect x="37" y="65" width="46" height="30" rx="12" fill="#FFFDF5" stroke="#1F2430" strokeWidth="3" />
        {/* Chest Golden Core Starburst Badge */}
        <circle cx="60" cy="80" r="9.5" fill="#F5B301" stroke="#1F2430" strokeWidth="2.3" />
        <path
          d="M60 74 L62 78.5 L66 80 L62 81.5 L60 86 L58 81.5 L54 80 L58 78.5 Z"
          fill="#FFFFFF"
          stroke="#1F2430"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />

        {/* Antenna */}
        <line x1="60" y1="22" x2="60" y2="11" stroke="#1F2430" strokeWidth="3" strokeLinecap="round" />
        <circle
          cx="60"
          cy="10"
          r="5"
          fill={mood === 'worried' ? '#EF4444' : '#F5B301'}
          stroke="#1F2430"
          strokeWidth="2.5"
        />

        {/* Ear Pods */}
        <rect x="22" y="37" width="8" height="16" rx="4" fill="#D7263D" stroke="#1F2430" strokeWidth="2.5" />
        <rect x="90" y="37" width="8" height="16" rx="4" fill="#D7263D" stroke="#1F2430" strokeWidth="2.5" />

        {/* Rounded Robot Head */}
        <rect x="28" y="21" width="64" height="46" rx="19" fill="#FFFDF5" stroke="#1F2430" strokeWidth="3" />
        {/* Forehead comic red trim */}
        <path d="M46 21 H74" stroke="#D7263D" strokeWidth="4" strokeLinecap="round" />

        {/* Dark Navy Visor Screen */}
        <rect x="35" y="30" width="50" height="30" rx="12" fill="#1F2430" />

        {/* Cheek Blush */}
        <circle cx="40" cy="52" r="2.7" fill="#FF7A8B" opacity={mood === 'worried' ? '0.4' : '0.85'} />
        <circle cx="80" cy="52" r="2.7" fill="#FF7A8B" opacity={mood === 'worried' ? '0.4' : '0.85'} />

        {/* Expressions inside visor */}
        <g className={isAnimated && mood !== 'worried' ? 'mascot-blink' : ''}>
          {mood === 'happy' && (
            <>
              <circle cx="48" cy="43" r="4.5" fill="#7DD3E8" />
              <circle cx="49.5" cy="41.5" r="1.5" fill="#FFFFFF" />
              <circle cx="72" cy="43" r="4.5" fill="#7DD3E8" />
              <circle cx="73.5" cy="41.5" r="1.5" fill="#FFFFFF" />
              <path d="M53 50 Q60 55 67 50" stroke="#F5B301" strokeWidth="2.6" strokeLinecap="round" />
            </>
          )}

          {(mood === 'cheering' || mood === 'celebrating') && (
            <>
              <path d="M43 44 Q48 37 53 44" stroke="#7DD3E8" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M67 44 Q72 37 77 44" stroke="#7DD3E8" strokeWidth="3.2" strokeLinecap="round" />
              <path
                d="M52 49 Q60 56 68 49 Z"
                fill="#F5B301"
                stroke="#F5B301"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </>
          )}

          {mood === 'sleepy' && (
            <>
              <path d="M43 44 Q48 47 53 44" stroke="#7DD3E8" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M67 44 Q72 47 77 44" stroke="#7DD3E8" strokeWidth="2.8" strokeLinecap="round" />
              <circle cx="60" cy="52" r="2.3" fill="#F5B301" />
            </>
          )}

          {mood === 'worried' && (
            <>
              <path d="M43 37 L53 40" stroke="#F5B301" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M77 37 L67 40" stroke="#F5B301" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="48" cy="45" r="3.6" fill="#FF8FA3" />
              <circle cx="72" cy="45" r="3.6" fill="#FF8FA3" />
              <path d="M54 53 Q60 49 66 53" stroke="#F5B301" strokeWidth="2.5" strokeLinecap="round" />
            </>
          )}

          {mood === 'thinking' && (
            <>
              <circle cx="48" cy="44" r="4" fill="#7DD3E8" />
              <circle cx="49.5" cy="42.5" r="1.4" fill="#FFFFFF" />
              <path d="M67 43 L76 42" stroke="#7DD3E8" strokeWidth="3" strokeLinecap="round" />
              <path d="M55 51 H65" stroke="#F5B301" strokeWidth="2.6" strokeLinecap="round" />
            </>
          )}
        </g>

        {/* Mood accessories outside visor */}
        {mood === 'sleepy' && (
          <g fill="#7C3AED" stroke="#1F2430" strokeWidth="1.2" fontWeight="900" fontSize="11">
            <text x="90" y="25">z</text>
            <text x="98" y="16" fontSize="14">Z</text>
          </g>
        )}

        {mood === 'thinking' && (
          <g>
            <circle cx="97" cy="20" r="10" fill="#FFFFFF" stroke="#1F2430" strokeWidth="2.2" />
            <text
              x="97"
              y="24"
              textAnchor="middle"
              fill="#D7263D"
              fontSize="13"
              fontWeight="900"
            >
              ?
            </text>
          </g>
        )}

        {mood === 'worried' && (
          <path
            d="M94 25 C94 25, 99 31, 99 34 C99 36.8 96.8 39 94 39 C91.2 39 89 36.8 89 34 C89 31 94 25 94 25 Z"
            fill="#38BDF8"
            stroke="#1F2430"
            strokeWidth="2"
          />
        )}

        {showSparkles && (
          <>
            <path
              d="M14 24 L16 29 L21 31 L16 33 L14 38 L12 33 L7 31 L12 29 Z"
              fill="#F5B301"
              stroke="#1F2430"
              strokeWidth="1.5"
            />
            <path
              d="M105 20 L106.5 24 L110.5 25.5 L106.5 27 L105 31 L103.5 27 L99.5 25.5 L103.5 24 Z"
              fill="#D7263D"
              stroke="#1F2430"
              strokeWidth="1.5"
            />
          </>
        )}
      </svg>

      {speech && speechPlacement === 'right' && (
        <div className="comic-speech relative rounded-2xl bg-white px-3.5 py-2 text-left text-xs font-extrabold leading-snug text-ink dark:bg-[#1a2234] dark:text-amber-100">
          {speech}
          <span
            aria-hidden="true"
            className="absolute -left-1.5 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rotate-45 border-b-2 border-l-2 border-[#1F2430] bg-white dark:border-[#F5B301] dark:bg-[#1a2234]"
          />
        </div>
      )}
    </div>
  );
}
