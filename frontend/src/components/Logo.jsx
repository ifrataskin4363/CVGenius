import React from 'react'
import { Sparkles } from 'lucide-react'

export function Logo({ size = 'md', showTagline = false, collapsed = false }) {
  const iconBox = {
    sm: 'h-8 w-8 rounded-lg',
    md: 'h-9 w-9 rounded-xl',
    lg: 'h-11 w-11 rounded-xl',
  }[size]
  const textSize = {
    sm: 'text-base',
    md: 'text-lg',
    lg: 'text-2xl',
  }[size]

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className={`${iconBox} brand-gradient flex shrink-0 items-center justify-center shadow-glow`}>
        <Sparkles className="h-4 w-4 text-white" strokeWidth={2.4} />
      </div>
      {!collapsed && (
        <div className="leading-tight">
          <div className={`${textSize} font-extrabold tracking-tight text-cv-text`}>
            CV<span className="brand-gradient-text">Genius</span>
          </div>
          {showTagline && (
            <p className="text-[11px] font-medium text-cv-text-secondary">
              Your Resume. Smarter. Stronger.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
