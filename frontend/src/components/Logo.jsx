import React, { useId } from 'react'

/**
 * Custom geometric CVGenius monogram SVG (transparent background):
 * - Bold geometric "C" outer arc representing CVGenius
 * - Subtle angled "V" facet integrated inside the negative space
 * - Connected AI neural nodes + crisp futuristic diamond spark on the open right arc
 */
export function LogoIcon({
  size = 36,
  theme = 'light',
  className = '',
  title = 'CVGenius logo',
}) {
  const uid = useId().replace(/:/g, '')
  const cGradId = `cvg-c-${uid}`
  const vGradId = `cvg-v-${uid}`
  const nodeGradId = `cvg-n-${uid}`

  const isDark = theme === 'dark'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      role="img"
      aria-label={title}
    >
      <defs>
        {/* Outer C gradient: Electric Violet -> Soft Purple -> Magenta */}
        <linearGradient id={cGradId} x1="6" y1="6" x2="39" y2="41" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isDark ? '#A78BFA' : '#6D28D9'} />
          <stop offset="52%" stopColor={isDark ? '#C084FC' : '#9333EA'} />
          <stop offset="100%" stopColor={isDark ? '#F472B6' : '#D946A8'} />
        </linearGradient>

        {/* Inner geometric V facet gradient */}
        <linearGradient id={vGradId} x1="15" y1="19" x2="31" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isDark ? '#DDD6FE' : '#7654E8'} />
          <stop offset="100%" stopColor={isDark ? '#F9A8D4' : '#D946A8'} />
        </linearGradient>

        {/* Subtle neural link gradient */}
        <linearGradient id={nodeGradId} x1="29" y1="19" x2="43" y2="9" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isDark ? '#C4B5FD' : '#A855F7'} />
          <stop offset="100%" stopColor={isDark ? '#F472B6' : '#D946A8'} />
        </linearGradient>
      </defs>

      {/* Bold Geometric "C" Monogram */}
      <path
        d="M 33.4 13.8 A 14.8 14.8 0 1 0 33.4 34.2"
        stroke={`url(#${cGradId})`}
        strokeWidth="5.4"
        strokeLinecap="round"
      />

      {/* Subtle inner "V" facet forming the CV monogram */}
      <path
        d="M 16.4 20.8 L 22.8 29 L 29.8 19.6"
        stroke={`url(#${vGradId})`}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Connected AI Intelligence Edges */}
      <path
        d="M 29.8 19.6 L 38.6 10.6 M 38.6 10.6 L 41.8 22.2 M 29.8 19.6 L 41.8 22.2"
        stroke={`url(#${nodeGradId})`}
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeOpacity={isDark ? '0.78' : '0.68'}
      />

      {/* Neural Node Anchor (Inner V Tip) */}
      <circle
        cx="29.8"
        cy="19.6"
        r="2.0"
        fill={isDark ? '#FFFFFF' : '#7654E8'}
      />

      {/* Primary AI Node (Upper Right) */}
      <circle
        cx="38.6"
        cy="10.6"
        r="3.0"
        fill={isDark ? '#F472B6' : '#D946A8'}
      />
      <circle
        cx="38.6"
        cy="10.6"
        r="1.15"
        fill="#FFFFFF"
        fillOpacity="0.92"
      />

      {/* Futuristic Geometric 4-Point Diamond Spark (Right Opening) */}
      <path
        d="M 41.8 18.6 L 42.9 21.1 L 45.4 22.2 L 42.9 23.3 L 41.8 25.8 L 40.7 23.3 L 38.2 22.2 L 40.7 21.1 Z"
        fill={isDark ? '#C4B5FD' : '#9333EA'}
      />
    </svg>
  )
}

/**
 * CVGenius Brand Logo Component
 * Variations:
 * - Main horizontal logo: <Logo />
 * - Icon-only logo: <Logo variant="icon" /> or <LogoIcon />
 * - Compact mobile logo: <Logo compact />
 * - Dark background version: <Logo theme="dark" />
 * - Collapsed sidebar icon: <Logo collapsed />
 */
export function Logo({
  size = 'md',
  showTagline = false,
  collapsed = false,
  compact = false,
  theme = 'light',
  variant = 'horizontal',
  className = '',
}) {
  const sizes = {
    sm: { icon: 30, text: 'text-[17px]', gap: 'gap-2', tagline: 'text-[10px]' },
    md: {
      icon: compact ? 32 : 36,
      text: compact ? 'text-[18px] sm:text-[20px]' : 'text-[20px]',
      gap: compact ? 'gap-2 sm:gap-2.5' : 'gap-2.5',
      tagline: 'text-[11px]',
    },
    lg: { icon: 44, text: 'text-[25px]', gap: 'gap-3', tagline: 'text-[12px]' },
    xl: { icon: 52, text: 'text-[30px]', gap: 'gap-3.5', tagline: 'text-[13px]' },
  }

  const cfg = sizes[size] || sizes.md
  const isDark = theme === 'dark'
  const iconOnly = collapsed || variant === 'icon'

  return (
    <span className={`inline-flex items-center ${iconOnly ? '' : cfg.gap} select-none ${className}`}>
      <LogoIcon size={cfg.icon} theme={theme} />

      {!iconOnly && (
        <span className="flex flex-col leading-none">
          <span
            className={`${cfg.text} font-extrabold tracking-[-0.03em] font-sans`}
            style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
          >
            <span className={isDark ? 'text-white' : 'text-[#25233A]'}>CV</span>
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage: isDark
                  ? 'linear-gradient(110deg, #C4B5FD 0%, #D8B4FE 52%, #F472B6 100%)'
                  : 'linear-gradient(110deg, #6D28D9 0%, #9333EA 50%, #D946A8 100%)',
              }}
            >
              Genius
            </span>
          </span>

          {showTagline && (
            <span
              className={`mt-1 ${cfg.tagline} font-medium tracking-[0.01em] ${
                isDark ? 'text-[#C4C1DA]' : 'text-[#77758A]'
              }`}
            >
              Your Resume. Smarter. Stronger.
            </span>
          )}
        </span>
      )}
    </span>
  )
}
