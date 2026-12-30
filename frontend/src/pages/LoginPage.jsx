import React, { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Eye, EyeOff, Loader2, LogIn, Sparkles } from 'lucide-react'
import { AuthShell } from '../components/AuthShell'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { getApiError } from '../services/api'

export function LoginPage() {
  const { login, loginDemo } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/dashboard'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(true)
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [demoLoading, setDemoLoading] = useState(false)

  const handleDemo = async () => {
    setError('')
    setDemoLoading(true)
    try {
      await loginDemo()
      toast.success('Welcome to CVGenius Demo! Exploring Alex Johnson’s sample profile.')
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(getApiError(err, 'Could not start demo session right now.'))
    } finally {
      setDemoLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!email.trim() || !password) {
      setError('Please enter both your email and password.')
      return
    }
    setLoading(true)
    try {
      await login(email.trim(), password, rememberMe)
      toast.success('Welcome back to CVGenius!')
      navigate(from, { replace: true })
    } catch (err) {
      setError(getApiError(err, 'Invalid email or password.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Log in to CVGenius"
      subtitle="Welcome back! Access your resumes, analyses, and career tools."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="email" className="label-text">Email Address</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="input-field"
            required
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="password"
              className="text-xs font-semibold uppercase tracking-wide text-cv-text-secondary"
            >
              Password
            </label>
            <Link to="/forgot-password" className="text-xs font-semibold text-cv-purple hover:text-cv-pink">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="password"
              type={showPw ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="input-field pr-11"
              required
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-cv-muted hover:text-cv-text"
              aria-label={showPw ? 'Hide password' : 'Show password'}
            >
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-cv-text-secondary select-none">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 rounded border-cv-border accent-cv-purple"
          />
          <span>Remember me on this device</span>
        </label>

        <button type="submit" disabled={loading || demoLoading} className="btn-primary w-full py-3">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
          {loading ? 'Signing in...' : 'Log In'}
        </button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-cv-border" />
          <span className="mx-3 text-[11px] font-semibold uppercase tracking-wider text-cv-muted">or</span>
          <div className="flex-grow border-t border-cv-border" />
        </div>

        <button
          type="button"
          onClick={handleDemo}
          disabled={loading || demoLoading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-cv-purple/30 bg-cv-secondary px-5 py-3 text-sm font-bold text-cv-purple transition hover:border-cv-purple/50 hover:bg-[#E9E3FF] disabled:opacity-60"
        >
          {demoLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-cv-pink" />}
          {demoLoading ? 'Starting Demo...' : 'Try Demo Account'}
        </button>
        <p className="text-center text-[11px] text-cv-muted">
          Explore instantly with sample data (Alex Johnson • read-only demo)
        </p>

        <p className="pt-2 text-center text-sm text-cv-text-secondary">
          Don&apos;t have an account?{' '}
          <Link to="/signup" className="font-semibold text-cv-pink hover:text-cv-purple">
            Sign up free
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}
