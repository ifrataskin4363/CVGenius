import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Edit3,
  Eye,
  FileSearch,
  FileText,
  FolderOpen,
  Search,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react'
import api, { getApiError } from '../services/api'
import { useToast } from '../context/ToastContext'
import { ConfirmModal, LoadingState } from '../components/UiBits'
import { formatDate, formatFileSize, scoreColor } from '../utils/format'

export function MyResumesPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()

  const [resumes, setResumes] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState(params.get('q') || '')
  const [viewing, setViewing] = useState(null)
  const [renamingId, setRenamingId] = useState(null)
  const [renameVal, setRenameVal] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const loadResumes = async () => {
    try {
      const { data } = await api.get('/resumes')
      setResumes(data.resumes || [])
    } catch (err) {
      toast.error(getApiError(err, 'Failed to load resumes.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadResumes()
  }, [])

  const handleView = async (id) => {
    try {
      const { data } = await api.get(`/resumes/${id}`)
      setViewing(data.resume)
    } catch (err) {
      toast.error(getApiError(err, 'Could not load resume details.'))
    }
  }

  const handleRenameSubmit = async (id) => {
    if (!renameVal.trim()) return
    try {
      const { data } = await api.patch(`/resumes/${id}`, { title: renameVal.trim() })
      setResumes((prev) => prev.map((r) => (r.id === id ? data.resume : r)))
      setRenamingId(null)
      toast.success('Resume renamed.')
    } catch (err) {
      toast.error(getApiError(err, 'Rename failed.'))
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api.delete(`/resumes/${deleteTarget.id}`)
      setResumes((prev) => prev.filter((r) => r.id !== deleteTarget.id))
      setDeleteTarget(null)
      toast.success('Resume permanently deleted.')
    } catch (err) {
      toast.error(getApiError(err, 'Could not delete resume.'))
    } finally {
      setDeleting(false)
    }
  }

  const filtered = resumes.filter(
    (r) =>
      r.title.toLowerCase().includes(query.trim().toLowerCase()) ||
      r.original_filename.toLowerCase().includes(query.trim().toLowerCase())
  )

  if (loading) return <LoadingState message="Loading your resumes..." />

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-extrabold text-cv-text">My Resumes</h2>
          <p className="mt-1 text-sm text-cv-text-secondary">
            Manage your uploaded documents, run fresh analyses, or delete files permanently.
          </p>
        </div>
        <Link to="/dashboard/analyzer" className="btn-primary py-2.5">
          <UploadCloud className="h-4 w-4" />
          Upload Resume
        </Link>
      </div>

      {resumes.length > 0 && (
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cv-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search resumes..."
            className="input-field pl-9"
          />
        </div>
      )}

      {resumes.length === 0 ? (
        <div className="card border-dashed border-cv-purple/35 p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cv-secondary text-cv-purple">
            <FolderOpen className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-xl font-bold text-cv-text">No resumes uploaded yet</h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-cv-text-secondary">
            Upload your first PDF or DOCX resume to store it securely and analyze it with AI.
          </p>
          <Link to="/dashboard/analyzer" className="btn-primary mt-6 inline-flex">
            <UploadCloud className="h-4 w-4" />
            Upload Your First Resume
          </Link>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-8 text-center text-sm text-cv-text-secondary">
          No resumes match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {filtered.map((r) => (
              <div key={r.id} className="card space-y-3 p-4">
                {renamingId === r.id ? (
                  <div className="flex flex-col gap-2">
                    <input
                      autoFocus
                      value={renameVal}
                      onChange={(e) => setRenameVal(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleRenameSubmit(r.id)}
                      className="input-field py-2 text-xs"
                    />
                    <div className="flex gap-2">
                      <button onClick={() => handleRenameSubmit(r.id)} className="btn-primary flex-1 py-1.5 text-xs">Save</button>
                      <button onClick={() => setRenamingId(null)} className="btn-secondary flex-1 py-1.5 text-xs">Cancel</button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cv-secondary text-cv-purple">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-cv-text">{r.title}</p>
                      <p className="truncate text-[11px] text-cv-text-secondary">
                        {r.original_filename} • {formatFileSize(r.file_size)}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <span className="rounded-md border border-cv-border bg-cv-bg px-2 py-0.5 text-[10px] font-semibold uppercase text-cv-text-secondary">
                          {r.file_type}
                        </span>
                        {r.latest_score !== null && r.latest_score !== undefined ? (
                          <span className="text-[11px] font-bold" style={{ color: scoreColor(r.latest_score) }}>
                            {r.latest_score}/100
                          </span>
                        ) : (
                          <span className="text-[11px] text-cv-muted">Not analyzed</span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-cv-border pt-3">
                  <span className="text-[11px] text-cv-muted">Updated {formatDate(r.updated_at)}</span>
                  <div className="flex items-center gap-1">
                    <button onClick={() => handleView(r.id)} className="rounded-lg p-2 text-cv-text-secondary hover:bg-cv-secondary" title="View"><Eye className="h-4 w-4" /></button>
                    <button onClick={() => navigate(`/dashboard/analyzer?resume=${r.id}`)} className="rounded-lg p-2 text-cv-purple hover:bg-cv-secondary" title="Analyze"><FileSearch className="h-4 w-4" /></button>
                    <button onClick={() => { setRenamingId(r.id); setRenameVal(r.title) }} className="rounded-lg p-2 text-cv-text-secondary hover:bg-cv-secondary" title="Rename"><Edit3 className="h-4 w-4" /></button>
                    <button onClick={() => setDeleteTarget(r)} className="rounded-lg p-2 text-cv-muted hover:bg-rose-50 hover:text-rose-700" title="Delete"><Trash2 className="h-4 w-4" /></button>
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
                    <th className="px-5 py-3.5 font-semibold">Resume</th>
                    <th className="px-4 py-3.5 font-semibold">Type</th>
                    <th className="px-4 py-3.5 font-semibold">Status</th>
                    <th className="px-4 py-3.5 font-semibold">Uploaded</th>
                    <th className="px-4 py-3.5 font-semibold">Modified</th>
                    <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cv-border/70">
                  {filtered.map((r) => (
                    <tr key={r.id} className="transition hover:bg-cv-hover/70">
                      <td className="px-5 py-4">
                        {renamingId === r.id ? (
                          <div className="flex items-center gap-2">
                            <input
                              autoFocus
                              value={renameVal}
                              onChange={(e) => setRenameVal(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && handleRenameSubmit(r.id)}
                              className="input-field py-1 text-xs"
                            />
                            <button onClick={() => handleRenameSubmit(r.id)} className="btn-primary px-3 py-1 text-xs">
                              Save
                            </button>
                            <button onClick={() => setRenamingId(null)} className="text-xs text-cv-muted hover:text-cv-text">
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cv-secondary text-cv-purple">
                              <FileText className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-cv-text">{r.title}</p>
                              <p className="truncate text-[11px] text-cv-text-secondary">
                                {r.original_filename} • {formatFileSize(r.file_size)}
                              </p>
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <span className="rounded-md border border-cv-border bg-cv-bg px-2 py-0.5 text-[11px] font-semibold uppercase text-cv-text-secondary">
                          {r.file_type}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        {r.latest_score !== null && r.latest_score !== undefined ? (
                          <span className="text-xs font-bold" style={{ color: scoreColor(r.latest_score) }}>
                            Analyzed • {r.latest_score}/100
                          </span>
                        ) : (
                          <span className="text-xs text-cv-muted">Not analyzed yet</span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-xs text-cv-text-secondary">{formatDate(r.created_at)}</td>
                      <td className="px-4 py-4 text-xs text-cv-text-secondary">{formatDate(r.updated_at)}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button onClick={() => handleView(r.id)} className="rounded-lg p-1.5 text-cv-text-secondary hover:bg-cv-secondary hover:text-cv-purple" title="View extracted text"><Eye className="h-4 w-4" /></button>
                          <button onClick={() => navigate(`/dashboard/analyzer?resume=${r.id}`)} className="rounded-lg p-1.5 text-cv-purple hover:bg-cv-secondary" title="Analyze resume"><FileSearch className="h-4 w-4" /></button>
                          <button onClick={() => { setRenamingId(r.id); setRenameVal(r.title) }} className="rounded-lg p-1.5 text-cv-text-secondary hover:bg-cv-secondary hover:text-cv-text" title="Rename"><Edit3 className="h-4 w-4" /></button>
                          <button onClick={() => setDeleteTarget(r)} className="rounded-lg p-1.5 text-cv-muted hover:bg-rose-50 hover:text-rose-700" title="Delete permanently"><Trash2 className="h-4 w-4" /></button>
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

      {/* View Modal */}
      {viewing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#20213A]/35 p-4 backdrop-blur-sm animate-fade-in"
          onClick={() => setViewing(null)}
        >
          <div className="card flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden animate-fade-up" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-cv-border px-6 py-4">
              <div>
                <h3 className="font-bold text-cv-text">{viewing.title}</h3>
                <p className="text-xs text-cv-text-secondary">{viewing.original_filename} • {viewing.word_count} words</p>
              </div>
              <button onClick={() => setViewing(null)} className="rounded-lg p-1.5 text-cv-muted hover:bg-cv-secondary hover:text-cv-text">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-6">
              <pre className="whitespace-pre-wrap rounded-xl border border-cv-border bg-cv-bg p-4 font-sans text-xs leading-relaxed text-cv-text-secondary">
                {viewing.extracted_text || 'No extracted text available.'}
              </pre>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete resume permanently?"
        message={`This will permanently remove "${deleteTarget?.title}" and all of its analysis reports from your account and server storage.`}
        confirmLabel="Delete Resume"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
