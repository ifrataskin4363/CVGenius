import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, KeyRound, Loader2, Save, ShieldAlert, ShieldCheck, Trash2, User } from 'lucide-react'
import api, { getApiError } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { LoadingState } from '../components/UiBits'

export function SettingsPage() {
  const { updateUserState, clearSession } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [pwSaving, setPwSaving] = useState(false)

  const [profile, setProfile] = useState({ full_name: '', email: '', headline: '' })
  const [prefs, setPrefs] = useState({
    email_notifications: true,
    analysis_alerts: true,
    career_tips: true,
    allow_ai_context: true,
    default_template: 'modern',
  })

  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '', confirm_password: '' })
  const [deleteConfirm, setDeleteConfirm] = useState('')
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    api
      .get('/settings')
      .then(({ data }) => {
        setProfile({
          full_name: data.user.full_name || '',
          email: data.user.email || '',
          headline: data.user.headline || '',
        })
        setPrefs({
          email_notifications: Boolean(data.settings?.email_notifications),
          analysis_alerts: Boolean(data.settings?.analysis_alerts),
          career_tips: Boolean(data.settings?.career_tips),
          allow_ai_context: Boolean(data.settings?.allow_ai_context),
          default_template: data.settings?.default_template || 'modern',
        })
      })
      .catch((err) => toast.error(getApiError(err, 'Failed to load settings.')))
      .finally(() => setLoading(false))
  }, [])

  const handleSaveSettings = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const { data } = await api.put('/settings', {
        full_name: profile.full_name,
        headline: profile.headline,
        ...prefs,
      })
      updateUserState(data.user, data.settings)
      toast.success('Settings saved!')
    } catch (err) {
      toast.error(getApiError(err, 'Could not save settings.'))
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    if (pwForm.new_password !== pwForm.confirm_password) {
      toast.error('New passwords do not match.')
      return
    }
    setPwSaving(true)
    try {
      await api.post('/auth/change-password', pwForm)
      setPwForm({ current_password: '', new_password: '', confirm_password: '' })
      toast.success('Password updated successfully.')
    } catch (err) {
      toast.error(getApiError(err, 'Could not change password.'))
    } finally {
      setPwSaving(false)
    }
  }

  const handleDeleteAccount = async () => {
    if (deleteConfirm.trim().toUpperCase() !== 'DELETE') {
      toast.error('Please type DELETE to confirm permanent account deletion.')
      return
    }
    setDeleting(true)
    try {
      await api.delete('/settings/account', { data: { confirmation: 'DELETE' } })
      clearSession()
      toast.info('Your account and all resumes have been permanently deleted.')
      navigate('/', { replace: true })
    } catch (err) {
      toast.error(getApiError(err, 'Could not delete account.'))
      setDeleting(false)
    }
  }

  if (loading) return <LoadingState message="Loading account settings..." />

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-up">
      <div>
        <h2 className="text-2xl font-extrabold text-cv-text">Account Settings</h2>
        <p className="mt-1 text-sm text-cv-text-secondary">
          Manage your profile, preferences, privacy controls, password, and account deletion.
        </p>
      </div>

      {/* Profile & Preferences */}
      <form onSubmit={handleSaveSettings} className="space-y-6">
        <div className="card p-4 sm:p-6">
          <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-cv-text">
            <User className="h-4 w-4 text-cv-purple" />
            Profile Information
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Full Name</label>
              <input
                value={profile.full_name}
                onChange={(e) => setProfile((p) => ({ ...p, full_name: e.target.value }))}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label-text">Email Address</label>
              <input value={profile.email} disabled className="input-field cursor-not-allowed opacity-70" />
            </div>
            <div className="sm:col-span-2">
              <label className="label-text">Professional Headline</label>
              <input
                value={profile.headline}
                onChange={(e) => setProfile((p) => ({ ...p, headline: e.target.value }))}
                placeholder="e.g., Computer Science Graduate | Full-Stack Developer"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Default Resume Template</label>
              <select
                value={prefs.default_template}
                onChange={(e) => setPrefs((p) => ({ ...p, default_template: e.target.value }))}
                className="input-field"
              >
                <option value="modern">Modern</option>
                <option value="executive">Executive</option>
                <option value="minimal">Minimal</option>
              </select>
            </div>
          </div>
        </div>

        <div className="card p-4 sm:p-6">
          <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-cv-text">
            <Bell className="h-4 w-4 text-cv-pink" />
            Notifications &amp; Privacy
          </h3>
          <div className="space-y-3">
            {[
              ['email_notifications', 'Email Notifications', 'Receive account and security notifications.'],
              ['analysis_alerts', 'Analysis Alerts', 'Show highlights when resume reports finish.'],
              ['career_tips', 'Career Improvement Tips', 'Surface tailored career recommendations on your dashboard.'],
              ['allow_ai_context', 'Allow AI Context Sharing', 'Let the AI Career Assistant reference your latest resume analysis when answering questions.'],
            ].map(([key, label, desc]) => (
              <label
                key={key}
                className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-cv-border bg-cv-bg p-4 transition hover:border-cv-purple/30"
              >
                <div>
                  <p className="text-sm font-semibold text-cv-text">{label}</p>
                  <p className="text-xs text-cv-text-secondary">{desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs[key]}
                  onChange={(e) => setPrefs((p) => ({ ...p, [key]: e.target.checked }))}
                  className="h-4 w-4 accent-cv-purple"
                />
              </label>
            ))}
          </div>

          <div className="mt-5 flex justify-end">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </div>
      </form>

      {/* Password Management */}
      <form onSubmit={handlePasswordChange} className="card p-4 sm:p-6">
        <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-cv-text">
          <KeyRound className="h-4 w-4 text-cv-success" />
          Password Management
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="label-text">Current Password</label>
            <input
              type="password"
              value={pwForm.current_password}
              onChange={(e) => setPwForm((p) => ({ ...p, current_password: e.target.value }))}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="label-text">New Password</label>
            <input
              type="password"
              value={pwForm.new_password}
              onChange={(e) => setPwForm((p) => ({ ...p, new_password: e.target.value }))}
              placeholder="Min. 8 chars + number"
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="label-text">Confirm New</label>
            <input
              type="password"
              value={pwForm.confirm_password}
              onChange={(e) => setPwForm((p) => ({ ...p, confirm_password: e.target.value }))}
              className="input-field"
              required
            />
          </div>
        </div>
        <div className="mt-5 flex justify-end">
          <button type="submit" disabled={pwSaving} className="btn-secondary">
            {pwSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            {pwSaving ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>

      {/* Danger Zone */}
      <div className="card border-rose-200 bg-rose-50/70 p-4 sm:p-6">
        <h3 className="flex items-center gap-2 text-base font-bold text-rose-700">
          <ShieldAlert className="h-5 w-5" />
          Danger Zone — Delete Account
        </h3>
        <p className="mt-2 text-xs leading-relaxed text-cv-text-secondary">
          Permanently deleting your account will immediately erase your user profile, all uploaded PDF/DOCX files on disk,
          all analysis reports, job matches, saved drafts, and chat history. This action cannot be undone.
        </p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="text"
            value={deleteConfirm}
            onChange={(e) => setDeleteConfirm(e.target.value)}
            placeholder='Type "DELETE" to confirm'
            className="input-field w-full border-rose-200 sm:max-w-xs"
          />
          <button
            type="button"
            onClick={handleDeleteAccount}
            disabled={deleting || deleteConfirm.trim().toUpperCase() !== 'DELETE'}
            className="btn-danger w-full sm:w-auto"
          >
            {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            {deleting ? 'Deleting...' : 'Permanently Delete Account'}
          </button>
        </div>
      </div>
    </div>
  )
}
