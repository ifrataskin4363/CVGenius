import React from 'react'

export function ScoreCircle({ score = 0, size = 160, strokeWidth = 12, label = 'Quality Score' }) {
  const clamped = Math.max(0, Math.min(100, Number(score) || 0))
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (clamped / 100) * circumference
  const gradId = `cvg-grad-${size}-${label.replace(/[^a-zA-Z0-9]/g, '')}`

  const valueClass =
    size < 130 ? 'text-2xl' : size < 160 ? 'text-3xl' : 'text-4xl'

  return (
    <div
      className="relative inline-flex max-w-full shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90 max-w-full h-auto">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7654E8" />
            <stop offset="55%" stopColor="#9B55E8" />
            <stop offset="100%" stopColor="#D94AAE" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#F1EEFF"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center px-2 text-center">
        <span className={`${valueClass} font-extrabold tracking-tight text-cv-text`}>
          {clamped}
        </span>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-cv-text-secondary sm:text-[11px]">
          {label}
        </span>
      </div>
    </div>
  )
}
