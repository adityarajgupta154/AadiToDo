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
 * Chunky 3D toy toggle switch with recessed groove track and raised glossy thumb cap.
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
      className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border-2 border-[#1F2430] p-0.5 shadow-toy-inset transition-colors duration-150 after:absolute after:-inset-y-2.5 after:inset-x-0 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#384977] ${
        checked
          ? 'bg-gradient-to-b from-[#E53950] to-[#C21833]'
          : 'bg-gray-200 dark:bg-[#141B30]'
      } ${className}`}
    >
      <span
        className={`pointer-events-none inline-flex h-6 w-6 transform items-center justify-center rounded-full border-2 border-[#1F2430] bg-gradient-to-b from-white to-slate-100 shadow-[inset_0_1.5px_0_#fff,0_2.5px_0_#1F2430] transition-transform duration-150 dark:border-[#F5B301] ${
          checked ? 'translate-x-6' : 'translate-x-0'
        }`}
      >
        <span
          className={`h-2 w-2 rounded-full transition-colors ${
            checked ? 'bg-brand-gold' : 'bg-gray-300 dark:bg-slate-600'
          }`}
        />
      </span>
    </button>
  );
}
