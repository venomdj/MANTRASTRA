interface BrandProps {
  inverted?: boolean;
  compact?: boolean;
  className?: string;
}

/**
 * CHAYAN geometric typographic wordmark.
 * Restrained custom C monogram with a precision selection notch, paired with
 * optically spaced uppercase letterforms. Zero generic icons.
 */
export function ChayanWordmark({ inverted = false, compact = false, className = '' }: BrandProps) {
  const stroke = inverted ? 'var(--sidebar-ink)' : 'var(--ink)';
  const notch = inverted ? 'var(--accent-soft)' : 'var(--accent)';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap ${className}`}>
      <svg
        width={compact ? 26 : 24}
        height={compact ? 26 : 24}
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M20.8 8.3A9.5 9.5 0 1 0 20.8 19.7"
          stroke={stroke}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <rect x="19" y="12.2" width="5.5" height="3.6" rx="1.2" fill={notch} />
      </svg>
      {!compact ? (
        <span
          className={`text-[15px] font-semibold tracking-[0.18em] leading-none ${
            inverted ? 'text-[var(--sidebar-ink)]' : 'text-[var(--ink)]'
          }`}
        >
          CHAYAN
        </span>
      ) : null}
    </span>
  );
}
