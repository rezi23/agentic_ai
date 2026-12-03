import React from 'react';

interface VdeLogoProps {
  className?: string;
  variant?: 'dark-on-cream' | 'cream-on-dark' | 'raw-bars';
  showImageFallback?: boolean;
}

/**
 * Official VDE Corpora / Mesin Proposal Geometric 3-Pillar Slash Logo
 * Faithfully reproduces the 3 vertical pillars (Left medium-tall, Center tallest, Right medium)
 * intersected by a clean diagonal negative-space slash from top-left to bottom-right.
 */
export const VdeLogo: React.FC<VdeLogoProps> = ({
  className = 'w-10 h-10',
  variant = 'cream-on-dark',
}) => {
  const bgFill =
    variant === 'dark-on-cream'
      ? '#EFECE6'
      : variant === 'cream-on-dark'
      ? '#1A1918'
      : 'transparent';

  const barFill =
    variant === 'dark-on-cream'
      ? '#1A1918'
      : variant === 'cream-on-dark'
      ? '#EFECE6'
      : 'currentColor';

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Logo Resmi Mesin Proposal by VDE Corpora"
    >
      {variant !== 'raw-bars' && (
        <rect width="100" height="100" rx="18" fill={bgFill} />
      )}

      {/*
        Geometry of the 3 vertical bars (x ranges):
        - Left Bar   : x = 23..40 (top y = 31, bottom y = 78)
        - Center Bar : x = 44..61 (top y = 21, bottom y = 78)
        - Right Bar  : x = 65..82 (top y = 36, bottom y = 78)
        Diagonal negative-space slash (width ~4.6 units):
        - Upper slash boundary: y = 0.62 * x + 19.5
        - Lower slash boundary: y = 0.62 * x + 24.3
      */}

      {/* LEFT BAR (x: 23..40, y: 31..78) */}
      {/* Upper piece above slash */}
      <polygon points="23,31 40,31 40,44.3 23,33.8" fill={barFill} />
      {/* Lower piece below slash */}
      <polygon points="23,38.6 40,49.1 40,78 23,78" fill={barFill} />

      {/* CENTER BAR (x: 44..61, y: 21..78) */}
      {/* Upper piece above slash */}
      <polygon points="44,21 61,21 61,57.3 44,46.8" fill={barFill} />
      {/* Lower piece below slash */}
      <polygon points="44,51.6 61,62.1 61,78 44,78" fill={barFill} />

      {/* RIGHT BAR (x: 65..82, y: 36..78) */}
      {/* Upper piece above slash */}
      <polygon points="65,36 82,36 82,70.3 65,59.8" fill={barFill} />
      {/* Lower piece below slash */}
      <polygon points="65,64.6 82,75.1 82,78 65,78" fill={barFill} />
    </svg>
  );
};
