import React from 'react'
import { Sparkles, FlaskConical, AlertTriangle } from 'lucide-react'

export function AiModeBadge({ mode = 'demo' }) {
  if (mode === 'live') {
    return (
      <span className="badge-success" title="Connected to live LLM provider via backend API key">
        <Sparkles className="h-3 w-3" />
        Live AI Active
      </span>
    )
  }
  return (
    <span
      className="badge-warning"
      title="No AI_API_KEY configured in backend/.env — using transparent local heuristic analysis."
    >
      <FlaskConical className="h-3 w-3" />
      Demo Mode
    </span>
  )
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#20213A]/35 p-4 backdrop-blur-sm animate-fade-in">
      <div className="card w-full max-w-md p-6 animate-fade-up">
        <div className="flex items-start gap-3">
          {danger && (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-cv-error">
              <AlertTriangle className="h-5 w-5" />
            </div>
          )}
          <div>
            <h3 className="text-lg font-bold text-cv-text">{title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-cv-text-secondary">{message}</p>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={onCancel} disabled={loading} className="btn-secondary">
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={danger ? 'btn-danger' : 'btn-primary'}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

export function LoadingState({ message = 'Loading...' }) {
  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 text-cv-text-secondary">
      <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-cv-secondary border-t-cv-purple" />
      <p className="text-sm font-medium">{message}</p>
    </div>
  )
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="skeleton h-28 w-full rounded-2xl" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="skeleton h-28 w-full rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="skeleton h-72 rounded-2xl lg:col-span-7" />
        <div className="skeleton h-72 rounded-2xl lg:col-span-5" />
      </div>
    </div>
  )
}
