import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Loader2, Sparkles, UserPlus } from 'lucide-react'
import { AuthShell } from '../components/AuthShell'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { getApiError } from '../services/api'

export function SignupPage() {
  const { register, loginDemo } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    confirm_password: '',
  })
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

  const update = (k, v) => setForm((prev) => ({ ...prev, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.full_name.trim().length < 2) {
      setError('Please enter your full name.')
      return
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }
    if (!/\d/.test(form.password) || !/[A-Za-z]/.test(form.password)) {
      setError('Password must contain at least one letter and one number.')
      return
    }
    if (form.password !== form.confirm_password) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    try {
      await register(form)
      toast.success('Account created! Let’s build your career profile.')
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(getApiError(err, 'Could not create account. Please try again.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Create your free account"
      subtitle="Start analyzing resumes and uncovering career insights in minutes."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="full_name" className="label-text">Full Name</label>
          <input
            id="full_name"
            type="text"
            autoComplete="name"
            value={form.full_name}
            onChange={(e) => update('full_name', e.target.value)}
            placeholder="Alex Johnson"
            className="input-field"
            required
          />
        </div>

        <div>
          <label htmlFor="email" className="label-text">Email Address</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(e) => update('email', e.target.value)}
            placeholder="alex@example.com"
            className="input-field"
            required
          />
        </div>

        <div>
          <label htmlFor="password" className="label-text">Password</label>
          <div className="relative">
            <input
              id="password"
              type={showPw ? 'text' : 'password'}
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => update('password', e.target.value)}
              placeholder="Min. 8 characters with letters & numbers"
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

        <div>
          <label htmlFor="confirm_password" className="label-text">Confirm Password</label>
          <input
            id="confirm_password"
            type={showPw ? 'text' : 'password'}
            autoComplete="new-password"
            value={form.confirm_password}
            onChange={(e) => update('confirm_password', e.target.value)}
            placeholder="Re-enter your password"
            className="input-field"
            required
          />
        </div>

        <button type="submit" disabled={loading || demoLoading} className="btn-primary w-full py-3">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
          {loading ? 'Creating account...' : 'Create Account'}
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

        <p className="pt-2 text-center text-sm text-cv-text-secondary">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-cv-purple hover:text-cv-pink">
            Log in
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}
