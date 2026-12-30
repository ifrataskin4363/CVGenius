import React, { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Loader2, ShieldCheck } from 'lucide-react'
import { AuthShell } from '../components/AuthShell'
import { useToast } from '../context/ToastContext'
import api, { getApiError } from '../services/api'

export function ResetPasswordPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()

  const [token, setToken] = useState(params.get('token') || '')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!token.trim()) {
      setError('Reset token is required.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    setLoading(true)
    try {
      await api.post('/auth/reset-password', {
        token: token.trim(),
        password,
        confirm_password: confirm,
      })
      toast.success('Password updated! Please log in with your new password.')
      navigate('/login', { replace: true })
    } catch (err) {
      setError(getApiError(err, 'Could not reset password.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Set a new password"
      subtitle="Enter your reset token and choose a strong new password."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}
        <div>
          <label htmlFor="token" className="label-text">Reset Token</label>
          <input
            id="token"
            type="text"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Paste reset token"
            className="input-field font-mono text-xs"
            required
          />
        </div>
        <div>
          <label htmlFor="new_password" className="label-text">New Password</label>
          <input
            id="new_password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Min. 8 chars with letters & numbers"
            className="input-field"
            required
          />
        </div>
        <div>
          <label htmlFor="confirm_password" className="label-text">Confirm New Password</label>
          <input
            id="confirm_password"
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Re-enter new password"
            className="input-field"
            required
          />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full py-3">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
          {loading ? 'Updating...' : 'Reset Password'}
        </button>
        <p className="text-center text-sm text-cv-text-secondary">
          <Link to="/login" className="font-semibold text-cv-purple hover:text-cv-pink">
            Back to login
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}
