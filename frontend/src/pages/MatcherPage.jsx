import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Sparkles,
  Target,
  Trash2,
  XCircle,
} from 'lucide-react'
import api, { getApiError } from '../services/api'
import { useToast } from '../context/ToastContext'
import { ScoreCircle } from '../components/ScoreCircle'
import { AiModeBadge, LoadingState } from '../components/UiBits'
import { formatDate } from '../utils/format'

export function MatcherPage() {
  const toast = useToast()
  const [resumes, setResumes] = useState([])
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [comparing, setComparing] = useState(false)

  const [resumeId, setResumeId] = useState('')
  const [jobTitle, setJobTitle] = useState('')
  const [company, setCompany] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  const loadData = async () => {
    try {
      const [rRes, hRes] = await Promise.all([
        api.get('/resumes'),
        api.get('/matcher/history'),
      ])
      const rList = rRes.data.resumes || []
      setResumes(rList)
      if (rList.length > 0 && !resumeId) setResumeId(String(rList[0].id))
      setHistory(hRes.data.matches || [])
    } catch (err) {
      setError(getApiError(err, 'Failed to load resumes.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleCompare = async (e) => {
    e.preventDefault()
    setError('')
    if (!resumeId) {
      setError('Please upload and select a resume first.')
      return
    }
    if (!jobTitle.trim()) {
      setError('Please enter the target job title.')
      return
    }
    if (jobDescription.trim().length < 40) {
      setError('Please paste a job description of at least 40 characters.')
      return
    }

    setComparing(true)
    try {
      const { data } = await api.post('/matcher/compare', {
        resume_id: Number(resumeId),
        job_title: jobTitle.trim(),
        company: company.trim(),
        job_description: jobDescription.trim(),
      })
      setResult(data.match)
      toast.success('Job description comparison saved!')
      loadData()
    } catch (err) {
      setError(getApiError(err, 'Comparison failed. Please try again.'))
    } finally {
      setComparing(false)
    }
  }

  const handleDelete = async (id) => {
    try {
      await api.delete(`/matcher/${id}`)
      setHistory((prev) => prev.filter((m) => m.id !== id))
      if (result?.id === id) setResult(null)
      toast.success('Comparison deleted.')
    } catch (err) {
      toast.error(getApiError(err, 'Could not delete comparison.'))
    }
  }

  if (loading) return <LoadingState message="Loading job matcher..." />

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h2 className="text-2xl font-extrabold text-cv-text">Job Description Matching</h2>
        <p className="mt-1 text-sm text-cv-text-secondary">
          Compare your resume honestly against a target job posting to discover matching skills, missing keywords, and tailoring tips.
        </p>
      </div>

      {resumes.length === 0 ? (
        <div className="card border-dashed border-cv-purple/35 p-6 text-center sm:p-10">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cv-secondary text-cv-purple">
            <Target className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-lg font-bold text-cv-text">Upload a resume first</h3>
          <p className="mt-1 text-sm text-cv-text-secondary">
            To compare against a job description, upload at least one PDF or DOCX resume.
          </p>
          <Link to="/dashboard/analyzer" className="btn-primary mt-5 inline-flex">
            Go to Resume Analysis
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Input Form */}
          <form onSubmit={handleCompare} className="card space-y-4 p-6 lg:col-span-5">
            <h3 className="text-base font-bold text-cv-text">Comparison Input</h3>
            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="label-text">Select Resume</label>
              <select
                value={resumeId}
                onChange={(e) => setResumeId(e.target.value)}
                className="input-field"
                required
              >
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title} ({r.file_type.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-text">Target Job Title</label>
              <input
                type="text"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="e.g., Full-Stack Software Engineer Intern"
                className="input-field"
                required
              />
            </div>

            <div>
              <label className="label-text">Company (Optional)</label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g., Acme Tech"
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text">Job Description</label>
              <textarea
                rows={8}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the full job responsibilities and required skills here..."
                className="input-field resize-y"
                required
              />
            </div>

            <button type="submit" disabled={comparing} className="btn-primary w-full py-3">
              {comparing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Comparing skills...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Compare Resume &amp; Job
                </>
              )}
            </button>
          </form>

          {/* Results Area */}
          <div className="space-y-6 lg:col-span-7">
            {result ? (
              <>
                <div className="card p-6">
                  <div className="flex flex-col items-center gap-6 sm:flex-row">
                    <ScoreCircle score={result.match_percentage} size={146} label="Match %" />
                    <div className="flex-1 text-center sm:text-left">
                      <div className="mb-2 flex flex-wrap justify-center gap-2 sm:justify-start">
                        <AiModeBadge mode={result.ai_mode} />
                        <span className="badge-purple">{result.resume_title}</span>
                      </div>
                      <h3 className="text-xl font-extrabold text-cv-text">{result.job_title}</h3>
                      {result.company && (
                        <p className="text-xs font-medium text-cv-muted">{result.company}</p>
                      )}
                      <p className="mt-2 text-sm leading-relaxed text-cv-text-secondary">
                        {result.overall_verdict}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 3-Column Skill Comparison */}
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="card p-4">
                    <h4 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#0E7A64]">
                      <CheckCircle2 className="h-3.5 w-3.5 text-cv-success" />
                      Matching ({result.matching_skills?.length || 0})
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {result.matching_skills?.length ? (
                        result.matching_skills.map((s) => (
                          <span key={s} className="badge-success text-[11px]">{s}</span>
                        ))
                      ) : (
                        <span className="text-xs text-cv-muted">No exact matches found</span>
                      )}
                    </div>
                  </div>

                  <div className="card p-4">
                    <h4 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-rose-700">
                      <XCircle className="h-3.5 w-3.5" />
                      Missing ({result.missing_skills?.length || 0})
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {result.missing_skills?.length ? (
                        result.missing_skills.map((s) => (
                          <span key={s} className="badge-error text-[11px]">{s}</span>
                        ))
                      ) : (
                        <span className="text-xs text-cv-muted">No major skill gaps spotted</span>
                      )}
                    </div>
                  </div>

                  <div className="card p-4">
                    <h4 className="mb-3 text-xs font-bold uppercase tracking-wide text-cv-purple">
                      Required ({result.required_skills?.length || 0})
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {result.required_skills?.length ? (
                        result.required_skills.map((s) => (
                          <span key={s} className="badge-purple text-[11px]">{s}</span>
                        ))
                      ) : (
                        <span className="text-xs text-cv-muted">No catalog skills detected</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Details */}
                <div className="card space-y-5 p-6">
                  {result.present_skills?.length > 0 && (
                    <div>
                      <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-cv-text-secondary">
                        Skills Present in Your Resume
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {result.present_skills.map((s) => (
                          <span
                            key={s}
                            className="rounded-lg border border-cv-border bg-cv-bg px-2.5 py-1 text-xs font-medium text-cv-text-secondary"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {result.relevant_projects?.length > 0 && (
                    <div>
                      <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-cv-text-secondary">
                        Relevant Projects
                      </h4>
                      <ul className="space-y-1.5 text-xs text-cv-text-secondary">
                        {result.relevant_projects.map((p, i) => (
                          <li key={i} className="rounded-lg border border-cv-border bg-cv-bg p-2.5">{p}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {result.relevant_experience?.length > 0 && (
                    <div>
                      <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-cv-text-secondary">
                        Relevant Experience
                      </h4>
                      <ul className="space-y-1.5 text-xs text-cv-text-secondary">
                        {result.relevant_experience.map((p, i) => (
                          <li key={i} className="rounded-lg border border-cv-border bg-cv-bg p-2.5">{p}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {result.suggestions?.length > 0 && (
                    <div>
                      <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-cv-warning">
                        Tailoring Recommendations
                      </h4>
                      <ul className="space-y-2 text-xs text-cv-text-secondary">
                        {result.suggestions.map((s, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cv-pink" />
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="card flex min-h-[280px] flex-col items-center justify-center p-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cv-secondary text-cv-purple">
                  <Target className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-base font-bold text-cv-text">Ready to compare</h3>
                <p className="mt-1 max-w-sm text-xs text-cv-text-secondary">
                  Select a resume, paste a job description on the left, and click Compare to see your skill match breakdown.
                </p>
              </div>
            )}

            {/* Saved Comparison Reports */}
            {history.length > 0 && (
              <div className="card p-5">
                <h3 className="mb-3 text-sm font-bold text-cv-text">Saved Comparisons</h3>
                <div className="space-y-2">
                  {history.map((m) => (
                    <div
                      key={m.id}
                      className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-cv-border bg-cv-bg px-3.5 py-3 transition hover:border-cv-purple/30 sm:flex-nowrap sm:gap-3 sm:px-4"
                    >
                      <button
                        onClick={() => setResult(m)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate text-sm font-semibold text-cv-text hover:text-cv-purple">
                          {m.job_title}
                        </p>
                        <p className="text-[11px] text-cv-text-secondary">
                          {m.resume_title} • {formatDate(m.created_at)}
                        </p>
                      </button>
                      <span className="badge-purple shrink-0">{m.match_percentage}%</span>
                      <button
                        onClick={() => handleDelete(m.id)}
                        className="rounded-lg p-1.5 text-cv-muted hover:bg-rose-50 hover:text-rose-700"
                        aria-label="Delete comparison"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
