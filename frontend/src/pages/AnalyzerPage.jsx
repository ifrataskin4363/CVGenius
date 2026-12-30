import React, { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileText,
  Info,
  Loader2,
  Sparkles,
  Target,
  Trash2,
  UploadCloud,
  Wand2,
} from 'lucide-react'
import api, { getApiError } from '../services/api'
import { useToast } from '../context/ToastContext'
import { AiModeBadge, LoadingState } from '../components/UiBits'
import { ScoreCircle } from '../components/ScoreCircle'
import { formatDate, formatFileSize, prettySectionName, scoreColor, scoreLabel } from '../utils/format'

const MAX_MB = 5

export function AnalyzerPage() {
  const [params, setParams] = useSearchParams()
  const toast = useToast()
  const fileInputRef = useRef(null)

  const [resumes, setResumes] = useState([])
  const [selectedFile, setSelectedFile] = useState(null)
  const [dragActive, setDragActive] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploading, setUploading] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [uploadedResume, setUploadedResume] = useState(null)
  const [report, setReport] = useState(null)
  const [loadingReport, setLoadingReport] = useState(false)
  const [downloadingPdf, setDownloadingPdf] = useState(false)
  const [error, setError] = useState('')

  const loadResumes = async () => {
    try {
      const { data } = await api.get('/resumes')
      setResumes(data.resumes || [])
    } catch {
      // ignore silently
    }
  }

  useEffect(() => {
    loadResumes()
  }, [])

  useEffect(() => {
    const reportId = params.get('report')
    const resumeId = params.get('resume')
    if (reportId) {
      setLoadingReport(true)
      api
        .get(`/resumes/analyses/${reportId}`)
        .then(({ data }) => setReport(data.analysis))
        .catch((err) => setError(getApiError(err, 'Could not load that analysis report.')))
        .finally(() => setLoadingReport(false))
    } else if (resumeId) {
      api
        .get(`/resumes/${resumeId}`)
        .then(({ data }) => setUploadedResume(data.resume))
        .catch(() => {})
    }
  }, [params])

  const validateAndSelectFile = (file) => {
    setError('')
    if (!file) return
    const ext = (file.name.split('.').pop() || '').toLowerCase()
    if (!['pdf', 'docx'].includes(ext)) {
      setError('Unsupported file format. Please select a PDF or DOCX resume.')
      return
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setError(`File exceeds the ${MAX_MB} MB limit. Please upload a smaller document.`)
      return
    }
    setSelectedFile(file)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSelectFile(e.dataTransfer.files[0])
    }
  }

  const handleUploadAndAnalyze = async () => {
    setError('')
    let resumeObj = uploadedResume

    if (selectedFile) {
      setUploading(true)
      setUploadProgress(0)
      try {
        const formData = new FormData()
        formData.append('file', selectedFile)
        const { data } = await api.post('/resumes/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (evt) => {
            if (evt.total) setUploadProgress(Math.round((evt.loaded * 100) / evt.total))
          },
        })
        resumeObj = data.resume
        setUploadedResume(resumeObj)
        setSelectedFile(null)
        toast.success('Resume uploaded and text extracted!')
        loadResumes()
      } catch (err) {
        setError(getApiError(err, 'Failed to upload resume.'))
        setUploading(false)
        return
      } finally {
        setUploading(false)
      }
    }

    if (!resumeObj?.id) {
      setError('Please upload a resume file or pick an existing resume below.')
      return
    }

    setAnalyzing(true)
    try {
      const { data } = await api.post(`/resumes/${resumeObj.id}/analyze`)
      setReport(data.analysis)
      setParams({ report: String(data.analysis.id) }, { replace: true })
      toast.success(`Analysis complete! Score: ${data.analysis.overall_score}/100`)
      loadResumes()
    } catch (err) {
      setError(getApiError(err, 'Analysis failed. Please try again.'))
    } finally {
      setAnalyzing(false)
    }
  }

  const handlePickExisting = async (resumeId) => {
    if (!resumeId) return
    setError('')
    setSelectedFile(null)
    try {
      const { data } = await api.get(`/resumes/${resumeId}`)
      setUploadedResume(data.resume)
    } catch (err) {
      setError(getApiError(err, 'Could not load selected resume.'))
    }
  }

  const resetToUpload = () => {
    setReport(null)
    setUploadedResume(null)
    setSelectedFile(null)
    setError('')
    setParams({}, { replace: true })
  }

  const handleDownloadReportPdf = async () => {
    if (!report?.id) return
    setDownloadingPdf(true)
    try {
      const res = await api.get(`/resumes/analyses/${report.id}/export-pdf`, {
        responseType: 'blob',
      })
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
      const link = document.createElement('a')
      link.href = url
      const cleanName = (report.resume_title || 'Resume').replace(/[^a-zA-Z0-9_-]/g, '_')
      link.download = `CVGenius_Report_${cleanName}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
      toast.success('Analysis report PDF downloaded!')
    } catch (err) {
      toast.error(getApiError(err, 'Failed to download analysis report PDF.'))
    } finally {
      setDownloadingPdf(false)
    }
  }

  if (loadingReport) return <LoadingState message="Loading analysis report..." />

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-extrabold text-cv-text">
            {report ? 'Resume Analysis Report' : "Let's Understand Your Resume."}
          </h2>
          <p className="mt-1 text-sm text-cv-text-secondary">
            {report
              ? `Detailed evaluation for ${report.resume_title} (${formatDate(report.created_at)})`
              : 'Upload your resume and receive honest, structured feedback to improve your profile.'}
          </p>
        </div>
        {report && (
          <div className="flex flex-wrap items-center gap-2.5">
            <AiModeBadge mode={report.ai_mode} />
            <button
              onClick={handleDownloadReportPdf}
              disabled={downloadingPdf}
              className="btn-primary py-2 text-xs"
            >
              {downloadingPdf ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {downloadingPdf ? 'Generating...' : 'Download Report PDF'}
            </button>
            <button onClick={resetToUpload} className="btn-secondary py-2 text-xs">
              <UploadCloud className="h-4 w-4" />
              Analyze Another Resume
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Upload / Selection Mode */}
      {!report && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="card p-6 lg:col-span-7">
            <div
              onDragEnter={(e) => {
                e.preventDefault()
                setDragActive(true)
              }}
              onDragOver={(e) => {
                e.preventDefault()
                setDragActive(true)
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-all duration-200 sm:p-10 ${
                dragActive
                  ? 'border-cv-pink bg-[#FDF0F9]'
                  : 'border-cv-border bg-cv-bg hover:border-cv-purple/60 hover:bg-cv-secondary/60'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.[0]) validateAndSelectFile(e.target.files[0])
                }}
              />
              <div className="brand-gradient flex h-14 w-14 items-center justify-center rounded-2xl shadow-glow">
                <UploadCloud className="h-7 w-7 text-white" />
              </div>
              <p className="mt-4 text-base font-bold text-cv-text">
                Drag &amp; drop your resume here
              </p>
              <p className="mt-1 text-xs text-cv-text-secondary">
                or click to browse from your computer
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2 text-[11px] font-semibold text-cv-text-secondary">
                <span className="rounded-lg border border-cv-border bg-white px-2.5 py-1 shadow-sm">PDF</span>
                <span className="rounded-lg border border-cv-border bg-white px-2.5 py-1 shadow-sm">DOCX</span>
                <span className="rounded-lg border border-cv-border bg-white px-2.5 py-1 shadow-sm">Max {MAX_MB} MB</span>
              </div>
            </div>

            {selectedFile && (
              <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-cv-purple/30 bg-cv-secondary/60 p-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-cv-purple shadow-sm">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-cv-text">{selectedFile.name}</p>
                    <p className="text-xs text-cv-text-secondary">{formatFileSize(selectedFile.size)} • Ready to upload</p>
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setSelectedFile(null)
                    if (fileInputRef.current) fileInputRef.current.value = ''
                  }}
                  className="rounded-lg p-1.5 text-cv-muted hover:bg-rose-50 hover:text-rose-700"
                  aria-label="Remove selected file"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )}

            {!selectedFile && uploadedResume && (
              <div className="mt-4 space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-cv-success" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-cv-text">{uploadedResume.title}</p>
                      <p className="text-xs text-cv-text-secondary">
                        {uploadedResume.file_type.toUpperCase()} • {uploadedResume.word_count || 0} words extracted
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setUploadedResume(null)}
                    className="text-xs font-medium text-cv-text-secondary hover:text-cv-text"
                  >
                    Clear
                  </button>
                </div>
                {uploadedResume.extracted_text && (
                  <pre className="max-h-36 overflow-y-auto whitespace-pre-wrap rounded-lg border border-emerald-100 bg-white p-3 font-sans text-[11px] leading-relaxed text-cv-text-secondary">
                    {uploadedResume.extracted_text.slice(0, 700)}
                    {uploadedResume.extracted_text.length > 700 ? '…' : ''}
                  </pre>
                )}
              </div>
            )}

            {uploading && (
              <div className="mt-4">
                <div className="mb-1 flex justify-between text-xs text-cv-text-secondary">
                  <span>Uploading &amp; extracting text...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-cv-secondary">
                  <div
                    className="brand-gradient h-full transition-all duration-150"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            <button
              onClick={handleUploadAndAnalyze}
              disabled={uploading || analyzing || (!selectedFile && !uploadedResume)}
              className="btn-primary mt-5 w-full py-3"
            >
              {uploading || analyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {uploading ? 'Extracting text...' : 'Analyzing your resume...'}
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  {selectedFile ? 'Upload & Analyze Resume' : 'Run AI Resume Analysis'}
                </>
              )}
            </button>
          </div>

          <div className="space-y-5 lg:col-span-5">
            <div className="card p-5">
              <h3 className="text-sm font-bold text-cv-text">Or select an existing resume</h3>
              <p className="mt-1 text-xs text-cv-text-secondary">
                Re-analyze any document already stored in your library.
              </p>
              {resumes.length > 0 ? (
                <select
                  value={uploadedResume?.id || ''}
                  onChange={(e) => handlePickExisting(e.target.value)}
                  className="input-field mt-3"
                >
                  <option value="">Choose a saved resume...</option>
                  {resumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title} ({r.file_type.toUpperCase()})
                    </option>
                  ))}
                </select>
              ) : (
                <p className="mt-3 text-xs text-cv-muted">No resumes uploaded yet.</p>
              )}
            </div>

            <div className="card p-5">
              <h3 className="flex items-center gap-2 text-sm font-bold text-cv-text">
                <Info className="h-4 w-4 text-cv-purple" />
                What CVGenius Evaluates
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-cv-text-secondary">
                {[
                  'Contact details, profile links & document structure',
                  'Professional summary clarity and focus',
                  'Technical & soft skills strictly extracted from text',
                  'Projects, internships, work experience & education',
                  'Action verbs, measurable impact & readability',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cv-success" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 rounded-xl border border-cv-border bg-cv-bg p-3 text-[11px] leading-relaxed text-cv-text-secondary">
                Transparency note: Scores are a practical improvement guide — never a guarantee of ATS pass rates, interviews, or hiring.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Analysis Report View */}
      {report && (
        <div className="space-y-6">
          <div className="card grid gap-6 p-6 lg:grid-cols-12">
            <div className="flex flex-col items-center justify-center border-b border-cv-border pb-6 lg:col-span-4 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-6">
              <ScoreCircle score={report.overall_score} size={172} label="Overall Score" />
              <p className="mt-3 text-base font-bold" style={{ color: scoreColor(report.overall_score) }}>
                {scoreLabel(report.overall_score)}
              </p>
              <p className="mt-1 text-[11px] text-cv-muted">Model: {report.ai_model}</p>
            </div>

            <div className="flex flex-col justify-between gap-4 lg:col-span-8">
              <div>
                <h3 className="text-lg font-bold text-cv-text">Overall Assessment</h3>
                <p className="mt-2 text-sm leading-relaxed text-cv-text-secondary">
                  {report.summary_assessment}
                </p>
              </div>

              {report.parsed_data?.technical_skills?.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-cv-text-secondary">
                    Skills Detected
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {report.parsed_data.technical_skills.slice(0, 18).map((skill) => (
                      <span key={skill} className="badge-purple py-1 text-xs">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-1">
                <Link to="/dashboard/matcher" className="btn-primary py-2 text-xs">
                  <Target className="h-4 w-4" />
                  Compare Against a Job
                </Link>
                <Link to="/dashboard/assistant" className="btn-secondary py-2 text-xs">
                  <Wand2 className="h-4 w-4" />
                  Ask AI How to Improve
                </Link>
              </div>
            </div>
          </div>

          <div className="card p-4 sm:p-6">
            <h3 className="mb-4 text-base font-bold text-cv-text">Section-Wise Feedback</h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
              {Object.entries(report.section_scores || {}).map(([key, val]) => (
                <div key={key} className="rounded-xl border border-cv-border bg-cv-bg p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xl font-extrabold" style={{ color: scoreColor(val) }}>
                      {val}
                    </span>
                    <span className="text-[10px] text-cv-muted">/100</span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-cv-text">
                    {prettySectionName(key)}
                  </p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-cv-border">
                    <div
                      className="brand-gradient h-full rounded-full"
                      style={{ width: `${val}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {report.score_breakdown?.length > 0 && (
            <div className="card overflow-hidden p-4 sm:p-6">
              <h3 className="mb-4 text-base font-bold text-cv-text">Transparent Scoring Methodology</h3>
              {/* Mobile stacked cards */}
              <div className="space-y-3 md:hidden">
                {report.score_breakdown.map((row, idx) => (
                  <div key={idx} className="rounded-xl border border-cv-border bg-cv-bg p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-cv-text">{row.criterion}</span>
                      <span className="font-extrabold shrink-0" style={{ color: scoreColor(row.score) }}>
                        {row.score}/100
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] font-medium text-cv-muted">Weight: {row.weight}%</p>
                    <p className="mt-1.5 leading-relaxed text-cv-text-secondary">{row.reason}</p>
                  </div>
                ))}
              </div>
              {/* Desktop table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-cv-border text-xs uppercase tracking-wider text-cv-text-secondary">
                      <th className="pb-3 font-semibold">Criterion</th>
                      <th className="pb-3 font-semibold">Weight</th>
                      <th className="pb-3 font-semibold">Score</th>
                      <th className="pb-3 font-semibold">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cv-border/70 text-xs">
                    {report.score_breakdown.map((row, idx) => (
                      <tr key={idx}>
                        <td className="py-3 pr-4 font-semibold text-cv-text">{row.criterion}</td>
                        <td className="py-3 pr-4 text-cv-text-secondary">{row.weight}%</td>
                        <td className="py-3 pr-4 font-bold" style={{ color: scoreColor(row.score) }}>
                          {row.score}/100
                        </td>
                        <td className="py-3 text-cv-text-secondary">{row.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="card p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#0E7A64]">
                <CheckCircle2 className="h-4 w-4 text-cv-success" />
                Strengths
              </h3>
              <ul className="space-y-2.5">
                {(report.strengths || []).map((s, i) => (
                  <li key={i} className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs leading-relaxed text-cv-text">
                    {s}
                  </li>
                ))}
              </ul>
            </div>

            <div className="card p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-amber-800">
                <AlertCircle className="h-4 w-4 text-amber-600" />
                Improvement Areas
              </h3>
              <ul className="space-y-2.5">
                {(report.weaknesses || []).map((w, i) => (
                  <li key={i} className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs leading-relaxed text-cv-text">
                    {w}
                  </li>
                ))}
              </ul>
            </div>

            <div className="card p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#B92E8C]">
                <Info className="h-4 w-4 text-cv-pink" />
                Missing Keywords &amp; Info
              </h3>
              {report.missing_info?.length > 0 && (
                <ul className="mb-4 space-y-1.5 text-xs text-cv-text-secondary">
                  {report.missing_info.map((m, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
                      <span>{m}</span>
                    </li>
                  ))}
                </ul>
              )}
              {report.keywords?.length > 0 && (
                <div>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-cv-text-secondary">
                    Missing Keywords to Review
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {report.keywords.map((kw) => (
                      <span key={kw} className="badge-pink text-[11px]">
                        + {kw}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="card p-6 lg:col-span-7">
              <h3 className="mb-4 text-base font-bold text-cv-text">Improvement Suggestions</h3>
              <div className="space-y-3">
                {(report.suggestions || []).map((item, idx) => (
                  <div key={idx} className="rounded-xl border border-cv-border bg-cv-bg p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-cv-text">{item.section}</span>
                      <span
                        className={
                          item.priority === 'high'
                            ? 'badge-error'
                            : item.priority === 'medium'
                            ? 'badge-warning'
                            : 'badge-purple'
                        }
                      >
                        {item.priority || 'medium'} priority
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-cv-text-secondary">Issue: {item.issue}</p>
                    <p className="mt-1 text-xs leading-relaxed text-cv-text">
                      <strong className="text-cv-purple">Fix: </strong>
                      {item.recommendation}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="card p-6 lg:col-span-5">
              <h3 className="mb-4 text-base font-bold text-cv-text">Recommended Next Steps</h3>
              <ol className="space-y-3">
                {(report.next_steps || []).map((step, i) => (
                  <li key={i} className="flex items-start gap-3 rounded-xl border border-cv-border bg-cv-bg p-3.5 text-xs leading-relaxed text-cv-text-secondary">
                    <span className="brand-gradient flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
