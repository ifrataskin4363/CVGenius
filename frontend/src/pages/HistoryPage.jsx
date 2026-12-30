import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, History, Search, Trash2 } from 'lucide-react'
import api, { getApiError } from '../services/api'
import { useToast } from '../context/ToastContext'
import { AiModeBadge, ConfirmModal, LoadingState } from '../components/UiBits'
import { formatDate, scoreColor, scoreLabel } from '../utils/format'

export function HistoryPage() {
  const toast = useToast()
  const [analyses, setAnalyses] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const [minScore, setMinScore] = useState('all')
  const [deleteId, setDeleteId] = useState(null)

  const load = async () => {
    try {
      const { data } = await api.get('/resumes/analyses')
      setAnalyses(data.analyses || [])
    } catch (err) {
      toast.error(getApiError(err, 'Failed to load analysis history.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleDelete = async () => {
    if (!deleteId) return
    try {
      await api.delete(`/resumes/analyses/${deleteId}`)
      setAnalyses((prev) => prev.filter((a) => a.id !== deleteId))
      setDeleteId(null)
      toast.success('Analysis report deleted.')
    } catch (err) {
      toast.error(getApiError(err, 'Could not delete report.'))
    }
  }

  const filtered = analyses
    .filter((a) => (a.resume_title || '').toLowerCase().includes(search.trim().toLowerCase()))
    .filter((a) => {
      if (minScore === '80') return a.overall_score >= 80
      if (minScore === '60') return a.overall_score >= 60
      return true
    })
    .sort((a, b) => {
      if (sortBy === 'score_desc') return b.overall_score - a.overall_score
      if (sortBy === 'score_asc') return a.overall_score - b.overall_score
      if (sortBy === 'oldest') return new Date(a.created_at) - new Date(b.created_at)
      return new Date(b.created_at) - new Date(a.created_at)
    })

  if (loading) return <LoadingState message="Loading analysis history..." />

  const latestReport = analyses[0] || null
  const previousReport = analyses[1] || null
  const highestScore = analyses.length ? Math.max(...analyses.map((a) => a.overall_score)) : null
  const delta =
    latestReport && previousReport
      ? latestReport.overall_score - previousReport.overall_score
      : null

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h2 className="text-2xl font-extrabold text-cv-text">Analysis History</h2>
        <p className="mt-1 text-sm text-cv-text-secondary">
          Revisit every saved resume quality report and compare how your scores evolve over time.
        </p>
      </div>

      {/* Real Score Comparison Summary */}
      {analyses.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <div className="card p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-cv-muted">Total Reports</p>
            <p className="mt-1 text-2xl font-extrabold text-cv-text">{analyses.length}</p>
          </div>
          <div className="card p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-cv-muted">Latest Score</p>
            <p className="mt-1 text-2xl font-extrabold" style={{ color: scoreColor(latestReport?.overall_score) }}>
              {latestReport?.overall_score}/100
            </p>
          </div>
          <div className="card p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-cv-muted">Previous Score</p>
            <p className="mt-1 text-2xl font-extrabold text-cv-text">
              {previousReport ? `${previousReport.overall_score}/100` : '—'}
            </p>
          </div>
          <div className="card p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-cv-muted">Highest / Change</p>
            <p className="mt-1 text-2xl font-extrabold text-cv-purple">
              {highestScore}/100
              {delta !== null && (
                <span className={`ml-1.5 text-xs font-bold ${delta >= 0 ? 'text-cv-success' : 'text-rose-600'}`}>
                  ({delta >= 0 ? `+${delta}` : delta})
                </span>
              )}
            </p>
          </div>
        </div>
      )}

      {analyses.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full sm:min-w-[200px] sm:max-w-sm sm:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cv-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by resume name..."
              className="input-field pl-9"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:gap-3">
            <select value={minScore} onChange={(e) => setMinScore(e.target.value)} className="input-field w-full sm:w-40">
              <option value="all">All Scores</option>
              <option value="80">80+ Strong</option>
              <option value="60">60+ Good+</option>
            </select>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="input-field w-full sm:w-44">
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="score_desc">Highest Score</option>
              <option value="score_asc">Lowest Score</option>
            </select>
          </div>
        </div>
      )}

      {analyses.length === 0 ? (
        <div className="card border-dashed border-cv-purple/35 p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cv-secondary text-cv-purple">
            <History className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-xl font-bold text-cv-text">No analysis reports yet</h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-cv-text-secondary">
            Upload and analyze a resume to build your personal report history.
          </p>
          <Link to="/dashboard/analyzer" className="btn-primary mt-6 inline-flex">
            Open Resume Analysis
          </Link>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-8 text-center text-sm text-cv-text-secondary">
          No reports match your current filters.
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {filtered.map((a) => (
              <div key={a.id} className="card space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-cv-text">{a.resume_title}</p>
                    <p className="text-[11px] text-cv-text-secondary">{formatDate(a.created_at)}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-base font-extrabold" style={{ color: scoreColor(a.overall_score) }}>
                      {a.overall_score}/100
                    </p>
                    <p className="text-[10px] text-cv-text-secondary">{scoreLabel(a.overall_score)}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-cv-border pt-3">
                  <AiModeBadge mode={a.ai_mode} />
                  <div className="flex items-center gap-2">
                    <Link to={`/dashboard/analyzer?report=${a.id}`} className="btn-secondary py-1.5 px-3 text-xs">
                      View Report
                    </Link>
                    <button onClick={() => setDeleteId(a.id)} className="rounded-lg p-2 text-cv-muted hover:bg-rose-50 hover:text-rose-700" title="Delete report">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="card hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-cv-border bg-cv-bg text-xs uppercase tracking-wider text-cv-text-secondary">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Resume Name</th>
                    <th className="px-4 py-3.5 font-semibold">Date</th>
                    <th className="px-4 py-3.5 font-semibold">Score</th>
                    <th className="px-4 py-3.5 font-semibold">Mode</th>
                    <th className="px-4 py-3.5 font-semibold">Status</th>
                    <th className="px-5 py-3.5 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cv-border/70">
                  {filtered.map((a) => (
                    <tr key={a.id} className="transition hover:bg-cv-hover/70">
                      <td className="px-5 py-4 font-semibold text-cv-text">{a.resume_title}</td>
                      <td className="px-4 py-4 text-xs text-cv-text-secondary">{formatDate(a.created_at)}</td>
                      <td className="px-4 py-4">
                        <span className="text-sm font-extrabold" style={{ color: scoreColor(a.overall_score) }}>
                          {a.overall_score}/100
                        </span>
                        <span className="ml-2 text-[11px] text-cv-text-secondary">{scoreLabel(a.overall_score)}</span>
                      </td>
                      <td className="px-4 py-4">
                        <AiModeBadge mode={a.ai_mode} />
                      </td>
                      <td className="px-4 py-4">
                        <span className="badge-success capitalize">{a.status}</span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <Link to={`/dashboard/analyzer?report=${a.id}`} className="btn-secondary py-1.5 text-xs">
                            View Report
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                          <button onClick={() => setDeleteId(a.id)} className="rounded-lg p-1.5 text-cv-muted hover:bg-rose-50 hover:text-rose-700" title="Delete report">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <ConfirmModal
        open={Boolean(deleteId)}
        title="Delete analysis report?"
        message="This report will be permanently removed. Your uploaded resume file will remain untouched."
        confirmLabel="Delete Report"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  )
}
