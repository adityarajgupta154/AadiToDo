// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-JTV5PAW3IN
import { useId } from 'react';

export interface SwitchProps {
  id?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
  ariaLabel?: string;
  className?: string;
}

/**
 * Flat notebook ink-outlined toggle switch matching PaperToggle.
 */
export function Switch({
  id,
  checked,
  onChange,
  disabled = false,
  label,
  ariaLabel,
  className = '',
}: SwitchProps) {
  const autoId = useId();
  const controlId = id ?? autoId;

  return (
    <button
      id={controlId}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel ?? label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-[1.25px] border-nb-ink/80 p-0.5 transition-colors duration-150 after:absolute after:-inset-y-2.5 after:inset-x-0 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nb-red/60 disabled:cursor-not-allowed disabled:opacity-50 ${
        checked ? 'bg-nb-red' : 'bg-nb-paper-2'
      } ${className}`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full border border-nb-ink/75 bg-nb-paper transition-transform duration-150 ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}
