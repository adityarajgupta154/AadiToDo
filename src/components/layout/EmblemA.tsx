interface EmblemAProps {
  size?: number;
  variant?: 'on-red' | 'on-light';
  className?: string;
}

export function EmblemA({ size = 28, variant = 'on-red', className = '' }: EmblemAProps) {
  const stroke = variant === 'on-red' ? '#FFFFFF' : '#B3122A';
  const ringBg = variant === 'on-red' ? 'rgba(255,255,255,0.16)' : '#FDECEE';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <circle cx="18" cy="18" r="16" fill={ringBg} stroke={stroke} strokeWidth="2.2" />
      <path
        d="M18 7.5L10.5 27H14.5L16.2 22.2H21.8L23.5 27H27.5L18 7.5Z"
        stroke={stroke}
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path d="M13 19.5H24.5" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
}
