import { useId, useState } from 'react';
import { AnimatePresence, m as motion, useReducedMotion } from 'framer-motion';
import { MONTH_THEMES, type MonthNumber } from './monthThemes';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  month?: MonthNumber;
  size?: 'md' | 'lg';
  label?: string;
  description?: string;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}

export function Checkbox({
  checked,
  onChange,
  month = 1,
  size = 'md',
  label,
  description,
  disabled = false,
  ariaLabel,
  className = '',
}: CheckboxProps) {
  const id = useId();
  const reduced = useReducedMotion();
  const accentColor = MONTH_THEMES[month].accentHex;
  const [rippleKey, setRippleKey] = useState(0);
  const isLarge = size === 'lg';

  const handleChange = (next: boolean) => {
    if (next && !reduced) {
      setRippleKey((k) => k + 1);
    }
    onChange(next);
  };

  return (
    <label
      htmlFor={id}
      className={`group inline-flex ${isLarge ? 'min-h-[48px] items-center gap-3' : 'min-h-[44px] min-w-[44px] items-center gap-2.5 sm:min-h-[28px] sm:min-w-0 sm:items-start'} ${
        disabled ? 'cursor-not-allowed opacity-55' : 'cursor-pointer'
      } ${className}`}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        aria-label={ariaLabel ?? label ?? 'Toggle task'}
        onChange={(e) => handleChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        className={`relative flex shrink-0 items-center justify-center rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-brand-red/60 peer-focus-visible:ring-offset-2 ${
          isLarge ? 'h-7 w-7' : 'mt-0.5 h-5 w-5'
        }`}
      >
        <AnimatePresence>
          {rippleKey > 0 && checked && !reduced && (
            <>
              <motion.span
                key={`r-${rippleKey}`}
                initial={{ scale: 0.7, opacity: 0.65 }}
                animate={{ scale: 2.15, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.42, ease: 'easeOut' }}
                style={{ borderColor: accentColor }}
                className="pointer-events-none absolute inset-0 rounded-full border-2"
                aria-hidden="true"
              />
              {[
                { x: -13, y: -11, c: '#F5B301' },
                { x: 14, y: -10, c: '#D7263D' },
                { x: -12, y: 12, c: '#3B82F6' },
                { x: 13, y: 12, c: '#34A853' },
              ].map((sp, idx) => (
                <motion.span
                  key={`sp-${rippleKey}-${idx}`}
                  initial={{ x: 0, y: 0, scale: 0.6, opacity: 1 }}
                  animate={{ x: sp.x, y: sp.y, scale: 0, opacity: 0 }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                  style={{ backgroundColor: sp.c }}
                  className="pointer-events-none absolute h-1.5 w-1.5 rounded-full"
                  aria-hidden="true"
                />
              ))}
            </>
          )}
        </AnimatePresence>

        <motion.span
          animate={
            reduced
              ? undefined
              : checked
                ? { scale: [0.85, 1.25, 0.94, 1.05, 1] }
                : { scale: 1 }
          }
          transition={{ duration: 0.3, ease: 'easeOut' }}
          style={{
            backgroundColor: checked ? accentColor : '#FFFFFF',
            borderColor: checked ? '#1F2430' : `${accentColor}CC`,
            boxShadow: checked
              ? 'inset 0 1.5px 0 rgba(255,255,255,0.55), 0 2.5px 0 #1F2430'
              : 'inset 0 2px 0 rgba(31,36,48,0.08), 0 2px 0 rgba(31,36,48,0.16)',
          }}
          className={`relative flex items-center justify-center rounded-full border-2 transition-colors duration-150 ${
            isLarge ? 'h-7 w-7' : 'h-5 w-5'
          }`}
        >
          <svg
            viewBox="0 0 16 16"
            className={`${isLarge ? 'h-4 w-4' : 'h-3 w-3'} ${checked ? 'text-white' : 'text-transparent'}`}
            fill="none"
            stroke="currentColor"
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <motion.path
              d="M3.5 8.2 L6.5 11.2 L12.5 4.8"
              strokeDasharray={20}
              initial={false}
              animate={{
                strokeDashoffset: checked ? 0 : 20,
                opacity: checked ? 1 : 0,
              }}
              transition={{ duration: reduced ? 0 : 0.2, ease: 'easeOut' }}
            />
          </svg>
        </motion.span>
      </span>
      {(label || description) && (
        <span className="flex min-w-0 flex-1 flex-col">
          {label && (
            <span
              className={`min-w-0 break-words [overflow-wrap:anywhere] text-sm font-semibold leading-snug transition-[color,opacity,transform] duration-200 ${
                checked ? 'translate-x-0.5 text-ink-muted line-through opacity-75' : 'text-ink'
              }`}
            >
              {label}
            </span>
          )}
          {description && (
            <span className="min-w-0 break-words [overflow-wrap:anywhere] text-xs leading-tight text-ink-muted">
              {description}
            </span>
          )}
        </span>
      )}
    </label>
  );
}
