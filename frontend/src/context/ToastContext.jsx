import React, { createContext, useContext, useState, useCallback } from 'react'
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const remove = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const show = useCallback(
    (message, type = 'info', duration = 4200) => {
      const id = Date.now() + Math.random()
      setToasts((prev) => [...prev.slice(-3), { id, message, type }])
      if (duration > 0) {
        setTimeout(() => remove(id), duration)
      }
    },
    [remove]
  )

  const toast = {
    success: (msg) => show(msg, 'success'),
    error: (msg) => show(msg, 'error', 5500),
    info: (msg) => show(msg, 'info'),
  }

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed bottom-4 left-4 right-4 z-[100] flex flex-col gap-2.5 sm:bottom-5 sm:left-auto sm:right-5 sm:max-w-sm">
        {toasts.map((t) => {
          const styles = {
            success: 'border-emerald-200 bg-white text-cv-text',
            error: 'border-rose-200 bg-white text-cv-text',
            info: 'border-cv-purple/25 bg-white text-cv-text',
          }[t.type]
          const Icon = {
            success: CheckCircle2,
            error: AlertCircle,
            info: Info,
          }[t.type]
          const iconColor = {
            success: 'text-cv-success',
            error: 'text-cv-error',
            info: 'text-cv-purple',
          }[t.type]
          return (
            <div
              key={t.id}
              className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-card-hover animate-fade-up ${styles}`}
              role="status"
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
              <span className="flex-1 leading-snug">{t.message}</span>
              <button
                onClick={() => remove(t.id)}
                className="text-cv-muted transition hover:text-cv-text"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  return ctx
}
