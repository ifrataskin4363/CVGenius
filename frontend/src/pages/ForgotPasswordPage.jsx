import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, KeyRound, Loader2 } from 'lucide-react'
import { AuthShell } from '../components/AuthShell'
import api, { getApiError } from '../services/api'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await api.post('/auth/forgot-password', { email: email.trim() })
      setResult(data)
    } catch (err) {
      setError(getApiError(err, 'Could not process your request.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Enter your account email and we’ll generate a secure password reset token."
    >
      {result ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-cv-text">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cv-success" />
              <div>
                <p className="font-semibold text-[#0E7A64]">Request processed</p>
                <p className="mt-1 text-cv-text-secondary">{result.message}</p>
              </div>
            </div>
          </div>

          {result.reset_token && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs">
              <p className="font-semibold text-amber-800">Development Mode Token</p>
              <p className="mt-1 text-cv-text-secondary">{result.dev_note}</p>
              <code className="mt-2 block break-all rounded-lg border border-amber-200 bg-white p-2.5 text-[11px] text-cv-text">
                {result.reset_token}
              </code>
              <Link
                to={`/reset-password?token=${encodeURIComponent(result.reset_token)}`}
                className="btn-primary mt-3 w-full py-2 text-xs"
              >
                Continue to Reset Password
              </Link>
            </div>
          )}

          <p className="text-center text-sm text-cv-text-secondary">
            <Link to="/login" className="font-semibold text-cv-purple hover:text-cv-pink">
              Return to login
            </Link>
          </p>
        </div>
      ) : (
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
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-field"
              required
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
            {loading ? 'Generating link...' : 'Send Reset Link'}
          </button>
          <p className="text-center text-sm text-cv-text-secondary">
            Remembered your password?{' '}
            <Link to="/login" className="font-semibold text-cv-purple hover:text-cv-pink">
              Log in
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  )
}
