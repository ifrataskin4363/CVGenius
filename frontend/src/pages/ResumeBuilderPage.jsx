import React, { useEffect, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Download,
  FileText,
  Loader2,
  Plus,
  Save,
  Trash2,
  Wand2,
} from 'lucide-react'
import api, { getApiError } from '../services/api'
import { useToast } from '../context/ToastContext'
import { useAuth } from '../context/AuthContext'

const DEFAULT_ORDER = [
  'summary',
  'education',
  'skills',
  'experience',
  'internships',
  'projects',
  'certifications',
  'achievements',
]

const SECTION_LABELS = {
  summary: 'Professional Summary',
  education: 'Education',
  skills: 'Technical & Soft Skills',
  experience: 'Work Experience',
  internships: 'Internships',
  projects: 'Projects',
  certifications: 'Certifications',
  achievements: 'Achievements',
}

const TEMPLATES = [
  { id: 'modern', name: 'Modern', desc: 'Purple & pink accent rules' },
  { id: 'executive', name: 'Executive', desc: 'Centered classic header' },
  { id: 'minimal', name: 'Minimal', desc: 'Clean, subtle hierarchy' },
]

function emptyContent(user) {
  return {
    personal: {
      full_name: user?.full_name || '',
      headline: user?.headline || '',
      email: user?.email || '',
      phone: '',
      location: '',
      linkedin: '',
      github: '',
      website: '',
    },
    summary: '',
    education: [{ degree: '', institution: '', start_date: '', end_date: '', gpa: '', location: '' }],
    skills: { technical: '', tools: '', soft: '' },
    experience: [],
    internships: [],
    projects: [{ name: '', technologies: '', link: '', description: '' }],
    certifications: [],
    achievements: [''],
  }
}

export function ResumeBuilderPage() {
  const { user, settings } = useAuth()
  const toast = useToast()

  const [drafts, setDrafts] = useState([])
  const [draftId, setDraftId] = useState(null)
  const [title, setTitle] = useState('My Professional Resume')
  const [template, setTemplate] = useState(settings?.default_template || 'modern')
  const [sectionOrder, setSectionOrder] = useState(DEFAULT_ORDER)
  const [content, setContent] = useState(() => emptyContent(user))
  const [saving, setSaving] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [polishing, setPolishing] = useState('')
  const [activeTab, setActiveTab] = useState('edit')

  const loadDrafts = async () => {
    try {
      const { data } = await api.get('/builder/resumes')
      setDrafts(data.saved_resumes || [])
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadDrafts()
  }, [])

  const updatePersonal = (key, val) =>
    setContent((prev) => ({ ...prev, personal: { ...prev.personal, [key]: val } }))

  const updateSkills = (key, val) =>
    setContent((prev) => ({ ...prev, skills: { ...prev.skills, [key]: val } }))

  const updateListItem = (section, idx, field, val) =>
    setContent((prev) => {
      const next = [...(prev[section] || [])]
      next[idx] = { ...next[idx], [field]: val }
      return { ...prev, [section]: next }
    })

  const addListItem = (section, blankObj) =>
    setContent((prev) => ({ ...prev, [section]: [...(prev[section] || []), blankObj] }))

  const removeListItem = (section, idx) =>
    setContent((prev) => ({
      ...prev,
      [section]: (prev[section] || []).filter((_, i) => i !== idx),
    }))

  const moveSection = (sec, dir) => {
    const idx = sectionOrder.indexOf(sec)
    const target = idx + dir
    if (idx < 0 || target < 0 || target >= sectionOrder.length) return
    const next = [...sectionOrder]
    ;[next[idx], next[target]] = [next[target], next[idx]]
    setSectionOrder(next)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const payload = { title: title.trim() || 'Untitled Resume', template, section_order: sectionOrder, content }
      if (draftId) {
        const { data } = await api.put(`/builder/resumes/${draftId}`, payload)
        setDraftId(data.saved_resume.id)
      } else {
        const { data } = await api.post('/builder/resumes', payload)
        setDraftId(data.saved_resume.id)
      }
      toast.success('Resume draft saved to your account!')
      loadDrafts()
    } catch (err) {
      toast.error(getApiError(err, 'Could not save resume draft.'))
    } finally {
      setSaving(false)
    }
  }

  const handleLoadDraft = (d) => {
    setDraftId(d.id)
    setTitle(d.title)
    setTemplate(d.template || 'modern')
    setSectionOrder(d.section_order?.length ? d.section_order : DEFAULT_ORDER)
    setContent({ ...emptyContent(user), ...(d.content || {}) })
    toast.info(`Loaded "${d.title}"`)
  }

  const handleDeleteDraft = async (id) => {
    try {
      await api.delete(`/builder/resumes/${id}`)
      if (draftId === id) {
        setDraftId(null)
        setTitle('My Professional Resume')
        setContent(emptyContent(user))
      }
      toast.success('Draft deleted.')
      loadDrafts()
    } catch (err) {
      toast.error(getApiError(err, 'Could not delete draft.'))
    }
  }

  const handleExportPdf = async () => {
    setExporting(true)
    try {
      const res = await api.post(
        '/builder/export-pdf',
        { title, template, section_order: sectionOrder, content },
        { responseType: 'blob' }
      )
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
      const link = document.createElement('a')
      link.href = url
      const cleanName = (title || 'CVGenius_Resume').replace(/[^a-zA-Z0-9_-]/g, '_')
      link.download = `${cleanName}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
      toast.success('PDF exported successfully!')
    } catch (err) {
      toast.error(getApiError(err, 'Failed to export PDF.'))
    } finally {
      setExporting(false)
    }
  }

  const polishSummary = async () => {
    if (!content.summary.trim()) {
      toast.info('Write a short draft summary first.')
      return
    }
    setPolishing('summary')
    try {
      const { data } = await api.post('/assistant/improve', {
        text: content.summary,
        section: 'professional summary',
      })
      setContent((prev) => ({ ...prev, summary: data.improved_text }))
      toast.success('Summary polished!')
    } catch (err) {
      toast.error(getApiError(err, 'Could not polish text.'))
    } finally {
      setPolishing('')
    }
  }

  const previewAccent =
    template === 'modern' ? '#7654E8' : template === 'executive' ? '#20213A' : '#374151'
  const previewSubAccent = template === 'modern' ? '#D94AAE' : '#475569'

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Toolbar */}
      <div className="card flex flex-col justify-between gap-3 p-3.5 sm:gap-4 sm:p-4 lg:flex-row lg:items-center">
        <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:flex-1 sm:flex-wrap sm:items-center sm:gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Resume Title"
            className="input-field w-full py-2 text-sm font-semibold sm:max-w-xs"
          />
          <select
            value={template}
            onChange={(e) => setTemplate(e.target.value)}
            className="input-field w-full py-2 text-xs sm:w-44"
            aria-label="Choose resume template"
          >
            {TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>{t.name} Template</option>
            ))}
          </select>
          {drafts.length > 0 && (
            <select
              value={draftId || ''}
              onChange={(e) => {
                const found = drafts.find((d) => String(d.id) === e.target.value)
                if (found) handleLoadDraft(found)
              }}
              className="input-field w-full py-2 text-xs sm:w-48"
              aria-label="Load saved draft"
            >
              <option value="">Load Saved Draft...</option>
              {drafts.map((d) => (
                <option key={d.id} value={d.id}>{d.title}</option>
              ))}
            </select>
          )}
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:gap-2.5">
          {draftId && (
            <button onClick={() => handleDeleteDraft(draftId)} className="btn-danger flex-1 py-2 text-xs sm:flex-none">
              <Trash2 className="h-3.5 w-3.5" />
              Delete Draft
            </button>
          )}
          <button onClick={handleSave} disabled={saving} className="btn-secondary flex-1 py-2 text-xs sm:flex-none">
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            {saving ? 'Saving...' : 'Save Draft'}
          </button>
          <button onClick={handleExportPdf} disabled={exporting} className="btn-primary flex-1 py-2 text-xs sm:flex-none">
            {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            {exporting ? 'Exporting...' : 'Export PDF'}
          </button>
        </div>
      </div>

      {/* Mobile Toggle */}
      <div className="flex gap-2 lg:hidden">
        <button
          onClick={() => setActiveTab('edit')}
          className={`flex-1 rounded-xl py-2.5 text-xs font-semibold transition ${
            activeTab === 'edit' ? 'brand-gradient text-white shadow-sm' : 'border border-cv-border bg-white text-cv-text-secondary'
          }`}
        >
          Edit Sections
        </button>
        <button
          onClick={() => setActiveTab('preview')}
          className={`flex-1 rounded-xl py-2.5 text-xs font-semibold transition ${
            activeTab === 'preview' ? 'brand-gradient text-white shadow-sm' : 'border border-cv-border bg-white text-cv-text-secondary'
          }`}
        >
          Live Preview
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Editor Column */}
        <div className={`space-y-4 lg:col-span-6 ${activeTab === 'preview' ? 'hidden lg:block' : ''}`}>
          <div className="card p-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-cv-text">
              <FileText className="h-4 w-4 text-cv-purple" />
              Personal Information
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ['full_name', 'Full Name', 'Jane Doe'],
                ['headline', 'Target Headline', 'Software Engineer'],
                ['email', 'Email', 'jane@example.com'],
                ['phone', 'Phone', '+1 555-0100'],
                ['location', 'Location', 'City, Country'],
                ['linkedin', 'LinkedIn URL', 'linkedin.com/in/janedoe'],
                ['github', 'GitHub URL', 'github.com/janedoe'],
                ['website', 'Portfolio', 'janedoe.dev'],
              ].map(([key, label, ph]) => (
                <div key={key}>
                  <label className="label-text text-[10px]">{label}</label>
                  <input
                    type="text"
                    value={content.personal[key] || ''}
                    onChange={(e) => updatePersonal(key, e.target.value)}
                    placeholder={ph}
                    className="input-field py-2 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>

          {sectionOrder.map((sec, sIdx) => (
            <div key={sec} className="card p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-cv-text">{SECTION_LABELS[sec]}</h3>
                <div className="flex items-center gap-1">
                  {sec === 'summary' && (
                    <button
                      onClick={polishSummary}
                      disabled={polishing === 'summary'}
                      className="btn-ghost mr-1 px-2 py-1 text-[11px] text-cv-purple"
                    >
                      {polishing === 'summary' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Wand2 className="h-3.5 w-3.5" />
                      )}
                      Polish
                    </button>
                  )}
                  <button
                    onClick={() => moveSection(sec, -1)}
                    disabled={sIdx === 0}
                    className="rounded-lg p-1 text-cv-muted hover:bg-cv-secondary hover:text-cv-purple disabled:opacity-30"
                    title="Move section up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => moveSection(sec, 1)}
                    disabled={sIdx === sectionOrder.length - 1}
                    className="rounded-lg p-1 text-cv-muted hover:bg-cv-secondary hover:text-cv-purple disabled:opacity-30"
                    title="Move section down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {sec === 'summary' && (
                <textarea
                  rows={3}
                  value={content.summary}
                  onChange={(e) => setContent((prev) => ({ ...prev, summary: e.target.value }))}
                  placeholder="Write a focused 2–3 line professional summary..."
                  className="input-field text-xs"
                />
              )}

              {sec === 'skills' && (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={content.skills.technical}
                    onChange={(e) => updateSkills('technical', e.target.value)}
                    placeholder="Technical Skills (e.g., Python, React, SQL, Flask)"
                    className="input-field py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={content.skills.tools}
                    onChange={(e) => updateSkills('tools', e.target.value)}
                    placeholder="Tools & Platforms (e.g., Git, Docker, Postman)"
                    className="input-field py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={content.skills.soft}
                    onChange={(e) => updateSkills('soft', e.target.value)}
                    placeholder="Soft Skills (e.g., Collaboration, Problem Solving)"
                    className="input-field py-2 text-xs"
                  />
                </div>
              )}

              {sec === 'education' && (
                <div className="space-y-3">
                  {(content.education || []).map((e, i) => (
                    <div key={i} className="space-y-2 rounded-xl border border-cv-border bg-cv-bg p-3">
                      <div className="flex justify-end">
                        <button onClick={() => removeListItem('education', i)} className="text-xs font-medium text-cv-muted hover:text-rose-700">Remove</button>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input value={e.degree || ''} onChange={(ev) => updateListItem('education', i, 'degree', ev.target.value)} placeholder="Degree / Major" className="input-field py-1.5 text-xs" />
                        <input value={e.institution || ''} onChange={(ev) => updateListItem('education', i, 'institution', ev.target.value)} placeholder="University / School" className="input-field py-1.5 text-xs" />
                        <input value={e.start_date || ''} onChange={(ev) => updateListItem('education', i, 'start_date', ev.target.value)} placeholder="Start (e.g., 2022)" className="input-field py-1.5 text-xs" />
                        <input value={e.end_date || ''} onChange={(ev) => updateListItem('education', i, 'end_date', ev.target.value)} placeholder="End (e.g., 2026)" className="input-field py-1.5 text-xs" />
                        <input value={e.gpa || ''} onChange={(ev) => updateListItem('education', i, 'gpa', ev.target.value)} placeholder="GPA (optional)" className="input-field py-1.5 text-xs" />
                        <input value={e.location || ''} onChange={(ev) => updateListItem('education', i, 'location', ev.target.value)} placeholder="Location (optional)" className="input-field py-1.5 text-xs" />
                      </div>
                    </div>
                  ))}
                  <button
                    onClick={() => addListItem('education', { degree: '', institution: '', start_date: '', end_date: '', gpa: '', location: '' })}
                    className="btn-secondary w-full py-1.5 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Education
                  </button>
                </div>
              )}

              {(sec === 'experience' || sec === 'internships') && (
                <div className="space-y-3">
                  {(content[sec] || []).map((x, i) => (
                    <div key={i} className="space-y-2 rounded-xl border border-cv-border bg-cv-bg p-3">
                      <div className="flex justify-end">
                        <button onClick={() => removeListItem(sec, i)} className="text-xs font-medium text-cv-muted hover:text-rose-700">Remove</button>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input value={x.role || ''} onChange={(ev) => updateListItem(sec, i, 'role', ev.target.value)} placeholder="Role Title" className="input-field py-1.5 text-xs" />
                        <input value={x.company || ''} onChange={(ev) => updateListItem(sec, i, 'company', ev.target.value)} placeholder="Company / Organization" className="input-field py-1.5 text-xs" />
                        <input value={x.start_date || ''} onChange={(ev) => updateListItem(sec, i, 'start_date', ev.target.value)} placeholder="Start Date" className="input-field py-1.5 text-xs" />
                        <input value={x.end_date || ''} onChange={(ev) => updateListItem(sec, i, 'end_date', ev.target.value)} placeholder="End Date / Present" className="input-field py-1.5 text-xs" />
                      </div>
                      <textarea rows={3} value={x.description || ''} onChange={(ev) => updateListItem(sec, i, 'description', ev.target.value)} placeholder="Key contributions (one bullet per line)..." className="input-field text-xs" />
                    </div>
                  ))}
                  <button
                    onClick={() => addListItem(sec, { role: '', company: '', start_date: '', end_date: '', description: '' })}
                    className="btn-secondary w-full py-1.5 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add {sec === 'experience' ? 'Experience' : 'Internship'}
                  </button>
                </div>
              )}

              {sec === 'projects' && (
                <div className="space-y-3">
                  {(content.projects || []).map((p, i) => (
                    <div key={i} className="space-y-2 rounded-xl border border-cv-border bg-cv-bg p-3">
                      <div className="flex justify-end">
                        <button onClick={() => removeListItem('projects', i)} className="text-xs font-medium text-cv-muted hover:text-rose-700">Remove</button>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input value={p.name || ''} onChange={(ev) => updateListItem('projects', i, 'name', ev.target.value)} placeholder="Project Name" className="input-field py-1.5 text-xs" />
                        <input value={p.technologies || ''} onChange={(ev) => updateListItem('projects', i, 'technologies', ev.target.value)} placeholder="Tech Stack (e.g., React, Flask)" className="input-field py-1.5 text-xs" />
                      </div>
                      <input value={p.link || ''} onChange={(ev) => updateListItem('projects', i, 'link', ev.target.value)} placeholder="GitHub / Live URL (optional)" className="input-field py-1.5 text-xs" />
                      <textarea rows={3} value={p.description || ''} onChange={(ev) => updateListItem('projects', i, 'description', ev.target.value)} placeholder="What you built and results (one bullet per line)..." className="input-field text-xs" />
                    </div>
                  ))}
                  <button
                    onClick={() => addListItem('projects', { name: '', technologies: '', link: '', description: '' })}
                    className="btn-secondary w-full py-1.5 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Project
                  </button>
                </div>
              )}

              {sec === 'certifications' && (
                <div className="space-y-3">
                  {(content.certifications || []).map((c, i) => (
                    <div key={i} className="grid gap-2 rounded-xl border border-cv-border bg-cv-bg p-3 sm:grid-cols-3">
                      <input value={c.name || ''} onChange={(ev) => updateListItem('certifications', i, 'name', ev.target.value)} placeholder="Certificate Name" className="input-field py-1.5 text-xs" />
                      <input value={c.issuer || ''} onChange={(ev) => updateListItem('certifications', i, 'issuer', ev.target.value)} placeholder="Issuer" className="input-field py-1.5 text-xs" />
                      <div className="flex gap-1.5">
                        <input value={c.date || ''} onChange={(ev) => updateListItem('certifications', i, 'date', ev.target.value)} placeholder="Year" className="input-field py-1.5 text-xs" />
                        <button onClick={() => removeListItem('certifications', i)} className="px-2 text-cv-muted hover:text-rose-700">×</button>
                      </div>
                    </div>
                  ))}
                  <button
                    onClick={() => addListItem('certifications', { name: '', issuer: '', date: '' })}
                    className="btn-secondary w-full py-1.5 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Certification
                  </button>
                </div>
              )}

              {sec === 'achievements' && (
                <div className="space-y-2">
                  {(content.achievements || []).map((a, i) => (
                    <div key={i} className="flex gap-2">
                      <input
                        value={a}
                        onChange={(ev) => {
                          const next = [...content.achievements]
                          next[i] = ev.target.value
                          setContent((prev) => ({ ...prev, achievements: next }))
                        }}
                        placeholder="e.g., Finalist at National Hackathon 2025"
                        className="input-field py-1.5 text-xs"
                      />
                      <button
                        onClick={() =>
                          setContent((prev) => ({
                            ...prev,
                            achievements: prev.achievements.filter((_, idx) => idx !== i),
                          }))
                        }
                        className="px-2 text-cv-muted hover:text-rose-700"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={() => setContent((prev) => ({ ...prev, achievements: [...prev.achievements, ''] }))}
                    className="btn-secondary w-full py-1.5 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Achievement
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Live Paper Preview */}
        <div className={`lg:col-span-6 ${activeTab === 'edit' ? 'hidden lg:block' : ''}`}>
          <div className="sticky top-20 card bg-cv-secondary p-3 sm:p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-1 text-xs text-cv-text-secondary">
              <span className="font-bold text-cv-text capitalize">Live PDF Preview ({template})</span>
              <span>Matches exported PDF layout</span>
            </div>

            <div className="max-h-[75vh] overflow-auto rounded-xl border border-cv-border bg-white p-4 text-[11px] leading-relaxed text-[#20213A] break-words shadow-card sm:p-7">
              <div className={template === 'executive' ? 'text-center' : 'text-left'}>
                <h2 className="text-xl font-extrabold tracking-tight" style={{ color: previewAccent }}>
                  {content.personal.full_name || 'Your Name'}
                </h2>
                {content.personal.headline && (
                  <p className="text-xs font-semibold" style={{ color: previewSubAccent }}>
                    {content.personal.headline}
                  </p>
                )}
                <p className="mt-1 text-[10px] text-[#73738B]">
                  {[
                    content.personal.email,
                    content.personal.phone,
                    content.personal.location,
                    content.personal.linkedin,
                    content.personal.github,
                  ]
                    .filter(Boolean)
                    .join('  •  ') || 'email@example.com  •  +1 555-0100'}
                </p>
              </div>

              <div className="my-3 h-[2px] w-full" style={{ backgroundColor: previewSubAccent }} />

              {sectionOrder.map((sec) => {
                if (sec === 'summary' && content.summary?.trim()) {
                  return (
                    <div key={sec} className="mb-3.5">
                      <h4 className="border-b border-gray-200 pb-0.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: previewAccent }}>
                        Professional Summary
                      </h4>
                      <p className="mt-1.5 text-[10.5px]">{content.summary}</p>
                    </div>
                  )
                }
                if (sec === 'skills' && (content.skills.technical || content.skills.tools || content.skills.soft)) {
                  return (
                    <div key={sec} className="mb-3.5">
                      <h4 className="border-b border-gray-200 pb-0.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: previewAccent }}>
                        Skills
                      </h4>
                      <div className="mt-1.5 space-y-0.5 text-[10.5px]">
                        {content.skills.technical && <p><strong>Technical:</strong> {content.skills.technical}</p>}
                        {content.skills.tools && <p><strong>Tools:</strong> {content.skills.tools}</p>}
                        {content.skills.soft && <p><strong>Soft Skills:</strong> {content.skills.soft}</p>}
                      </div>
                    </div>
                  )
                }
                if (sec === 'education') {
                  const items = (content.education || []).filter((e) => e.degree || e.institution)
                  if (!items.length) return null
                  return (
                    <div key={sec} className="mb-3.5">
                      <h4 className="border-b border-gray-200 pb-0.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: previewAccent }}>
                        Education
                      </h4>
                      {items.map((e, i) => (
                        <div key={i} className="mt-1.5">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-2 font-bold">
                            <span>{[e.degree, e.institution].filter(Boolean).join(' — ')}</span>
                            <span className="font-normal italic text-gray-500">
                              {[e.start_date, e.end_date].filter(Boolean).join(' – ')}
                            </span>
                          </div>
                          {(e.location || e.gpa) && (
                            <p className="text-[10px] italic text-gray-500">
                              {[e.location, e.gpa ? `GPA: ${e.gpa}` : ''].filter(Boolean).join(' | ')}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )
                }
                if (sec === 'experience' || sec === 'internships') {
                  const items = (content[sec] || []).filter((x) => x.role || x.company || x.description)
                  if (!items.length) return null
                  return (
                    <div key={sec} className="mb-3.5">
                      <h4 className="border-b border-gray-200 pb-0.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: previewAccent }}>
                        {sec === 'experience' ? 'Work Experience' : 'Internships'}
                      </h4>
                      {items.map((x, i) => (
                        <div key={i} className="mt-1.5">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-2 font-bold">
                            <span>{[x.role, x.company].filter(Boolean).join(' — ')}</span>
                            <span className="font-normal italic text-gray-500">
                              {[x.start_date, x.end_date].filter(Boolean).join(' – ')}
                            </span>
                          </div>
                          {x.description && (
                            <ul className="mt-0.5 list-disc space-y-0.5 pl-4 text-[10px]">
                              {x.description.split('\n').filter(Boolean).map((ln, j) => (
                                <li key={j}>{ln.replace(/^[•\-*]\s*/, '')}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  )
                }
                if (sec === 'projects') {
                  const items = (content.projects || []).filter((p) => p.name || p.description)
                  if (!items.length) return null
                  return (
                    <div key={sec} className="mb-3.5">
                      <h4 className="border-b border-gray-200 pb-0.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: previewAccent }}>
                        Projects
                      </h4>
                      {items.map((p, i) => (
                        <div key={i} className="mt-1.5">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-2 font-bold">
                            <span>{p.name}</span>
                            <span className="font-normal italic text-gray-500">{p.technologies}</span>
                          </div>
                          {p.link && <p className="text-[9.5px] text-gray-500">{p.link}</p>}
                          {p.description && (
                            <ul className="mt-0.5 list-disc space-y-0.5 pl-4 text-[10px]">
                              {p.description.split('\n').filter(Boolean).map((ln, j) => (
                                <li key={j}>{ln.replace(/^[•\-*]\s*/, '')}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  )
                }
                if (sec === 'certifications') {
                  const items = (content.certifications || []).filter((c) => c.name)
                  if (!items.length) return null
                  return (
                    <div key={sec} className="mb-3.5">
                      <h4 className="border-b border-gray-200 pb-0.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: previewAccent }}>
                        Certifications
                      </h4>
                      {items.map((c, i) => (
                        <div key={i} className="mt-1 flex flex-wrap items-baseline justify-between gap-x-2 text-[10px]">
                          <span><strong>{c.name}</strong>{c.issuer ? ` — ${c.issuer}` : ''}</span>
                          <span className="italic text-gray-500">{c.date}</span>
                        </div>
                      ))}
                    </div>
                  )
                }
                if (sec === 'achievements') {
                  const items = (content.achievements || []).filter((a) => a.trim())
                  if (!items.length) return null
                  return (
                    <div key={sec} className="mb-2">
                      <h4 className="border-b border-gray-200 pb-0.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: previewAccent }}>
                        Achievements
                      </h4>
                      <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[10px]">
                        {items.map((a, i) => <li key={i}>{a}</li>)}
                      </ul>
                    </div>
                  )
                }
                return null
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
