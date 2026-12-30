import React, { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  BarChart3,
  Bot,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Compass,
  FileSearch,
  FileText,
  Gauge,
  GraduationCap,
  HelpCircle,
  Layers,
  LayoutTemplate,
  Lock,
  Menu,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  UploadCloud,
  Wand2,
  X,
} from 'lucide-react'
import { Logo } from '../components/Logo'
import { ScoreCircle } from '../components/ScoreCircle'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { getApiError } from '../services/api'

function Reveal({ children, className = '' }) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.12 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} className={`reveal ${visible ? 'is-visible' : ''} ${className}`}>
      {children}
    </div>
  )
}

const STEPS = [
  {
    num: '01',
    icon: UploadCloud,
    title: 'Upload Your Resume',
    desc: 'Drop a readable PDF or DOCX resume. We validate file signatures and extract structured content safely.',
  },
  {
    num: '02',
    icon: Sparkles,
    title: 'Let AI Analyze It',
    desc: 'CVGenius evaluates structure, technical skills, clarity, action verbs, and impact across 10 criteria.',
  },
  {
    num: '03',
    icon: TrendingUp,
    title: 'Discover Your Insights',
    desc: 'Review your transparent score breakdown, keyword alignment, strengths, and honest improvement areas.',
  },
  {
    num: '04',
    icon: Award,
    title: 'Improve Your Resume',
    desc: 'Apply concrete suggestions, chat with the AI Career Assistant, and export a clean PDF anytime.',
  },
]

const FEATURES = [
  {
    icon: FileSearch,
    title: 'AI Resume Analysis',
    desc: 'Deep structural review of contact info, summary, education, projects, experience, and clarity.',
    tint: 'bg-[#F1EEFF] text-[#7654E8]',
  },
  {
    icon: Gauge,
    title: 'Resume Quality Score',
    desc: 'Transparent 0–100 score across 10 weighted criteria with clear explanations for every point.',
    tint: 'bg-[#FDF0F9] text-[#D946A8]',
  },
  {
    icon: Target,
    title: 'Job Description Matching',
    desc: 'Compare your resume against target roles to spot matching skills and missing keywords.',
    tint: 'bg-emerald-50 text-[#16A085]',
  },
  {
    icon: Layers,
    title: 'Skill Gap Detection',
    desc: 'Clearly separate skills you already demonstrate from skills requested by target descriptions.',
    tint: 'bg-[#F5F0FF] text-[#7654E8]',
  },
  {
    icon: Wand2,
    title: 'AI Writing Suggestions',
    desc: 'Practical, action-verb-led phrasing improvements that never fabricate fake qualifications.',
    tint: 'bg-[#FDF0F9] text-[#B92E8C]',
  },
  {
    icon: FileText,
    title: 'Professional Resume Builder',
    desc: 'Edit sections, reorder layout, preview live across 3 templates, and export crisp PDFs.',
    tint: 'bg-[#F1EEFF] text-[#7654E8]',
  },
  {
    icon: Bot,
    title: 'AI Career Assistant',
    desc: 'Interactive career mentor for summaries, projects, internship prep, and learning roadmaps.',
    tint: 'bg-[#FDF0F9] text-[#D946A8]',
  },
  {
    icon: BarChart3,
    title: 'Resume Performance Tracking',
    desc: 'Save every analysis report, compare previous vs latest scores, and track progress over time.',
    tint: 'bg-emerald-50 text-[#16A085]',
  },
]

const WHY_CHOOSE = [
  {
    icon: Gauge,
    title: 'Transparent AI scoring',
    desc: 'Every score displays its exact weight and reason — no mysterious black-box numbers.',
  },
  {
    icon: Sparkles,
    title: 'Beginner-friendly guidance',
    desc: 'Plain-language recommendations designed for students and first-time applicants.',
  },
  {
    icon: Compass,
    title: 'Smart career recommendations',
    desc: 'Actionable role paths and next steps grounded strictly in your extracted skills.',
  },
  {
    icon: LayoutTemplate,
    title: 'Professional resume templates',
    desc: 'Clean Modern, Executive, and Minimal templates exported directly to crisp PDF.',
  },
  {
    icon: Lock,
    title: 'Secure user data',
    desc: 'Private UUID file storage, password hashing, JWT auth, and full account deletion.',
  },
  {
    icon: Wand2,
    title: 'Personalized improvement suggestions',
    desc: 'Targeted section fixes prioritized by impact so you know what to polish first.',
  },
]

const AUDIENCES = [
  {
    icon: GraduationCap,
    badge: 'Students',
    title: 'For College Students',
    accent: 'from-[#7654E8] to-[#A78BFA]',
    points: [
      'Highlight academic projects clearly.',
      'Improve first resumes with guided feedback.',
      'Discover in-demand industry skills early.',
    ],
  },
  {
    icon: Sparkles,
    badge: 'Graduates',
    title: 'For Fresh Graduates',
    accent: 'from-[#9B55E8] to-[#D946A8]',
    points: [
      'Improve job readiness before applying.',
      'Identify skill gaps against target roles.',
      'Prepare clean, professional PDF resumes.',
    ],
  },
  {
    icon: Briefcase,
    badge: 'Professionals',
    title: 'For Job Seekers',
    accent: 'from-[#16A085] to-[#7654E8]',
    points: [
      'Tailor resumes for specific job descriptions.',
      'Improve keyword alignment honestly.',
      'Track resume score performance over time.',
    ],
  },
]

const FAQS = [
  {
    q: 'How does CVGenius work?',
    a: 'Create a free account, upload a text-based PDF or DOCX resume, and CVGenius extracts your sections and evaluates structure, skills, clarity, and impact. You can also match job descriptions, chat with the AI Career Assistant, and build or export polished PDF resumes.',
  },
  {
    q: 'Which file formats are supported?',
    a: 'CVGenius supports readable PDF and DOCX files up to 5 MB. We validate both file extensions and document signatures (magic bytes). If a PDF is image-only or scanned without extractable text, we show a clear message asking for a readable document.',
  },
  {
    q: 'How does resume analysis work?',
    a: 'We evaluate 10 transparent weighted criteria including technical skills, projects, experience, education, contact structure, summary, readability, and measurable impact. When an LLM API key is set on the backend, live AI performs the review; otherwise CVGenius runs clearly labelled Demo Mode heuristic analysis.',
  },
  {
    q: 'Is my resume data secure?',
    a: 'Yes. Passwords are hashed via Werkzeug, resumes are stored privately under randomized UUID filenames outside static web folders, API routes enforce JWT auth and strict per-user isolation, and resume text is never written to server logs. You can permanently delete your account and files anytime.',
  },
  {
    q: 'Can I build a resume?',
    a: 'Yes! Our built-in Professional Resume Builder lets you add, edit, delete, and reorder sections, preview changes live across three templates (Modern, Executive, Minimal), save drafts to your account, and export print-ready PDFs.',
  },
  {
    q: 'Does CVGenius provide career recommendations?',
    a: 'Yes. Based strictly on your extracted resume skills, projects, and education, CVGenius suggests relevant career paths, skill-building priorities, and learning roadmaps — clearly marked as AI guidance rather than live job vacancies.',
  },
]

const INFO_MODALS = {
  about: {
    title: 'About CVGenius',
    body: 'CVGenius is an AI-powered resume intelligence and career development platform built to help college students, fresh graduates, and job seekers craft clearer, stronger, honest resumes.',
  },
  privacy: {
    title: 'Privacy Policy',
    body: 'Your resumes belong exclusively to you. Files are stored privately under random identifiers, never exposed publicly, and never logged in server output. You control AI context sharing inside Settings and can permanently delete all data anytime.',
  },
  terms: {
    title: 'Terms of Use',
    body: 'CVGenius scores, job match percentages, and career recommendations are educational improvement guides and never guarantee ATS pass rates, interviews, or employment.',
  },
  contact: {
    title: 'Contact Information',
    body: 'No external contact email is currently configured in this local installation. Refer to README.md and docs/API.md in the project repository for documentation.',
  },
}

function HeroProductPreview() {
  const [tab, setTab] = useState('overview')

  return (
    <div className="relative mx-auto w-full max-w-[560px]">
      {/* Angled soft violet-pink backing frame */}
      <div className="pointer-events-none absolute -inset-3 hidden rounded-[30px] bg-gradient-to-br from-[#7654E8]/18 via-[#A78BFA]/12 to-[#D946A8]/20 sm:block sm:rotate-[2deg]" />

      {/* Main SaaS Application Window */}
      <div className="relative overflow-hidden rounded-3xl border border-[#E7E0FA] bg-white shadow-[0_28px_70px_-24px_rgba(118,84,232,0.28),0_10px_24px_-12px_rgba(37,35,58,0.08)]">
        {/* Window top gradient accent */}
        <div className="brand-gradient h-1.5 w-full" />

        {/* Window Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cv-border bg-[#FCFBFF] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-300" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </div>
            <div className="flex items-center gap-1.5 truncate rounded-lg border border-cv-border bg-white px-2.5 py-1 text-[11px] font-semibold text-cv-text-secondary">
              <FileText className="h-3 w-3 shrink-0 text-cv-purple" />
              <span className="truncate">alex_resume_2026.pdf</span>
            </div>
          </div>
          <span className="rounded-full border border-[#F5C6E6] bg-[#FDF0F9] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#B92E8C]">
            Sample Data
          </span>
        </div>

        {/* Interactive Tab Switcher */}
        <div className="border-b border-cv-border bg-white px-4 py-2.5 sm:px-5">
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#F3F0FF] p-1">
            {[
              { id: 'overview', short: 'Score', full: 'Score & Skills' },
              { id: 'keywords', short: 'Keywords', full: 'Keyword Match' },
              { id: 'match', short: 'Job Fit', full: 'Job Match' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-all duration-150 sm:text-xs ${
                  tab === item.id
                    ? 'bg-white text-cv-purple shadow-sm'
                    : 'text-cv-text-secondary hover:text-cv-text'
                }`}
              >
                <span className="sm:hidden">{item.short}</span>
                <span className="hidden sm:inline">{item.full}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Window Body */}
        <div className="p-4 sm:p-5">
          {tab === 'overview' && (
            <div className="space-y-4 animate-fade-in">
              <div className="grid items-center gap-4 sm:grid-cols-12">
                <div className="flex flex-col items-center rounded-2xl border border-cv-border bg-[#FAF9FF] p-4 sm:col-span-5">
                  <ScoreCircle score={84} size={126} strokeWidth={10} label="Sample Score" />
                  <p className="mt-2 text-xs font-extrabold text-[#16A085]">Strong Foundation</p>
                </div>

                <div className="space-y-3 rounded-2xl border border-cv-border bg-[#FAF9FF] p-4 sm:col-span-7">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-cv-text">Skill Analysis</span>
                    <span className="font-semibold text-cv-purple">Top Areas</span>
                  </div>
                  {[
                    { name: 'Technical Skills', pct: 88 },
                    { name: 'Project Impact', pct: 82 },
                    { name: 'Keyword Alignment', pct: 76 },
                    { name: 'Formatting & Clarity', pct: 91 },
                  ].map((bar) => (
                    <div key={bar.name}>
                      <div className="mb-1 flex justify-between text-[11px]">
                        <span className="font-medium text-cv-text-secondary">{bar.name}</span>
                        <span className="font-bold text-cv-text tabular-nums">{bar.pct}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ECE7FB]">
                        <div
                          className="brand-gradient h-full rounded-full"
                          style={{ width: `${bar.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                  <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-[#0E7A64]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Strengths Found
                  </p>
                  <p className="text-[11px] leading-relaxed text-cv-text-secondary">
                    Clean section headers, Python &amp; React projects, and readable contact links.
                  </p>
                </div>
                <div className="rounded-2xl border border-[#F5C6E6] bg-[#FDF0F9]/80 p-3.5">
                  <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-[#B92E8C]">
                    <Wand2 className="h-3.5 w-3.5" />
                    Improvement Tip
                  </p>
                  <p className="text-[11px] leading-relaxed text-cv-text-secondary">
                    Quantify project outcomes with honest metrics to boost bullet impact.
                  </p>
                </div>
              </div>
            </div>
          )}

          {tab === 'keywords' && (
            <div className="space-y-4 animate-fade-in">
              <div className="rounded-2xl border border-cv-border bg-[#FAF9FF] p-4">
                <p className="mb-2.5 text-xs font-bold text-cv-text">Detected Technical Skills (Sample)</p>
                <div className="flex flex-wrap gap-1.5">
                  {['Python', 'React', 'JavaScript', 'SQL', 'PostgreSQL', 'Flask', 'Git', 'REST API'].map((k) => (
                    <span key={k} className="badge-success py-0.5 text-[11px]">{k}</span>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl border border-cv-border bg-[#FAF9FF] p-4">
                <p className="mb-2.5 text-xs font-bold text-cv-text">Keywords to Strengthen</p>
                <div className="flex flex-wrap gap-1.5">
                  {['TypeScript', 'Docker', 'Unit Testing', 'CI/CD'].map((k) => (
                    <span key={k} className="badge-pink py-0.5 text-[11px]">+ {k}</span>
                  ))}
                </div>
                <p className="mt-3 text-[11px] text-cv-text-secondary">
                  Only add technologies you genuinely know and can discuss confidently.
                </p>
              </div>
            </div>
          )}

          {tab === 'match' && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-cv-border bg-gradient-to-r from-[#F3F0FF] to-[#FDF0F9] p-4">
                <div>
                  <p className="text-sm font-bold text-cv-text">Full-Stack Developer Intern</p>
                  <p className="text-[11px] text-cv-text-secondary">Sample Job Description Comparison</p>
                </div>
                <span className="brand-gradient rounded-2xl px-3.5 py-2 text-lg font-extrabold text-white shadow-sm tabular-nums">
                  78%
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                  <p className="mb-2 text-[11px] font-bold text-[#0E7A64]">Matching Skills</p>
                  <div className="flex flex-wrap gap-1.5">
                    {['React', 'Python', 'SQL', 'REST API'].map((s) => (
                      <span key={s} className="rounded-lg bg-white px-2 py-0.5 text-[10px] font-bold text-[#0E7A64] shadow-sm">
                        {s} ✓
                      </span>
                    ))}
                  </div>
                </div>
                <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5">
                  <p className="mb-2 text-[11px] font-bold text-amber-800">Missing in Sample</p>
                  <div className="flex flex-wrap gap-1.5">
                    {['Docker', 'TypeScript'].map((s) => (
                      <span key={s} className="rounded-lg bg-white px-2 py-0.5 text-[10px] font-bold text-amber-800 shadow-sm">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          <p className="mt-3.5 text-center text-[10px] font-medium text-cv-muted">
            Interactive preview using Sample Data — upload your resume for a real personalized analysis.
          </p>
        </div>
      </div>

      {/* Floating Micro-Card Top Right */}
      <div className="animate-float-slow pointer-events-none absolute -right-4 -top-5 hidden items-center gap-2.5 rounded-2xl border border-[#E7E0FA] bg-white/95 px-3.5 py-2.5 shadow-card-hover backdrop-blur-sm xl:flex">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FDF0F9] text-cv-pink">
          <Target className="h-4 w-4" />
        </div>
        <div className="leading-tight">
          <p className="text-[10px] font-bold uppercase tracking-wider text-cv-muted">Job Match • Sample</p>
          <p className="text-xs font-extrabold text-cv-text">78% Skill Alignment</p>
        </div>
      </div>

      {/* Floating Micro-Card Bottom Left */}
      <div className="animate-float-slower pointer-events-none absolute -bottom-5 -left-5 hidden items-center gap-2.5 rounded-2xl border border-emerald-200 bg-white/95 px-3.5 py-2.5 shadow-card-hover backdrop-blur-sm xl:flex">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-cv-success">
          <ShieldCheck className="h-4 w-4" />
        </div>
        <div className="leading-tight">
          <p className="text-[11px] font-extrabold text-cv-text">10 Criteria Analyzed</p>
          <p className="text-[10px] text-cv-text-secondary">Transparent breakdown</p>
        </div>
      </div>
    </div>
  )
}

export function LandingPage() {
  const { isAuthenticated, loginDemo } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [openFaq, setOpenFaq] = useState(0)
  const [infoKey, setInfoKey] = useState(null)
  const [demoLoading, setDemoLoading] = useState(false)
  const [demoError, setDemoError] = useState('')

  const ctaTarget = isAuthenticated ? '/dashboard' : '/signup'

  const handleTryDemo = async () => {
    setDemoError('')
    setDemoLoading(true)
    try {
      await loginDemo()
      toast.success('Welcome to CVGenius Demo! Viewing sample data for Alex Johnson.')
      navigate('/dashboard')
    } catch (err) {
      const msg = getApiError(err, 'Could not start demo session right now.')
      setDemoError(msg)
      toast.error(msg)
    } finally {
      setDemoLoading(false)
    }
  }

  return (
    <div id="home" className="min-h-screen bg-[#FAF9FF] text-[#25233A]">
      {/* Sticky Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-cv-border/90 bg-white/90 shadow-nav backdrop-blur-md">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <a href="#home" aria-label="CVGenius home">
            <Logo size="md" compact />
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#77758A] md:flex">
            {[
              ['#home', 'Home'],
              ['#how-it-works', 'How It Works'],
              ['#features', 'Features'],
              ['#benefits', 'Benefits'],
              ['#faq', 'FAQ'],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="relative py-1 transition-colors hover:text-[#7654E8] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:scale-x-0 after:rounded-full after:bg-brand-gradient after:transition-transform after:duration-200 hover:after:scale-x-100"
              >
                {label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn-primary py-2.5">
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-ghost font-semibold text-[#25233A]">
                  Login
                </Link>
                <Link to="/signup" className="btn-primary py-2.5">
                  Get Started Free
                </Link>
              </>
            )}
          </div>

          <button
            className="rounded-xl border border-cv-border bg-white p-2 text-[#77758A] shadow-sm transition hover:border-cv-purple/40 hover:text-cv-purple md:hidden"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-cv-border bg-white px-4 py-4 shadow-card md:hidden animate-fade-in">
            <div className="flex flex-col gap-1 text-sm font-medium text-[#77758A]">
              {[
                ['#home', 'Home'],
                ['#how-it-works', 'How It Works'],
                ['#features', 'Features'],
                ['#benefits', 'Benefits'],
                ['#faq', 'FAQ'],
              ].map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 hover:bg-cv-secondary hover:text-cv-purple"
                >
                  {label}
                </a>
              ))}
              <div className="mt-3 flex flex-col gap-2.5 border-t border-cv-border pt-3">
                {isAuthenticated ? (
                  <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)} className="btn-primary w-full py-2.5">
                    Open Dashboard
                  </Link>
                ) : (
                  <>
                    <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="btn-secondary w-full py-2.5">
                      Login
                    </Link>
                    <Link to="/signup" onClick={() => setMobileMenuOpen(false)} className="btn-primary w-full py-2.5">
                      Get Started Free
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-cv-border bg-gradient-to-br from-[#F0ECFF]/80 via-[#FAF9FF] to-[#FDECF7]/80">
        <div className="bg-soft-grid pointer-events-none absolute inset-0 opacity-65 [mask-image:radial-gradient(ellipse_at_center,black_38%,transparent_82%)]" />
        <div
          className="animate-float-slow pointer-events-none absolute -top-24 right-[-60px] h-[480px] w-[480px] rounded-full opacity-45 blur-[110px]"
          style={{ background: 'radial-gradient(circle, rgba(118,84,232,0.38) 0%, transparent 70%)' }}
        />
        <div
          className="animate-float-slower pointer-events-none absolute -bottom-24 left-[-60px] h-[420px] w-[420px] rounded-full opacity-40 blur-[110px]"
          style={{ background: 'radial-gradient(circle, rgba(217,70,168,0.30) 0%, transparent 70%)' }}
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-24">
          {/* Left Copy */}
          <div className="min-w-0 text-center lg:col-span-6 lg:text-left animate-fade-up">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#DFD6FA] bg-white px-4 py-1.5 text-xs font-bold text-[#7654E8] shadow-sm">
              <span className="flex h-2 w-2 rounded-full bg-[#D946A8]" />
              AI-Powered Career Intelligence
            </div>

            <h1 className="text-[34px] font-extrabold leading-[1.1] tracking-tight text-[#25233A] sm:text-5xl lg:text-[56px]">
              Build a Resume That{' '}
              <span className="relative inline-block">
                <span className="brand-gradient-text">Opens Doors.</span>
                <svg
                  className="pointer-events-none absolute -bottom-1.5 left-0 w-full opacity-70"
                  viewBox="0 0 260 12"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3 9C70 2 190 2 257 9"
                    stroke="url(#cvgUnderline)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient id="cvgUnderline" x1="0" y1="0" x2="260" y2="0" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#7654E8" />
                      <stop offset="0.55" stopColor="#A78BFA" />
                      <stop offset="1" stopColor="#D946A8" />
                    </linearGradient>
                  </defs>
                </svg>
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-xl text-sm leading-relaxed text-[#77758A] sm:text-lg lg:mx-0">
              Turn your resume into your biggest career advantage. Discover your strengths, improve
              your skills and unlock better opportunities with intelligent AI-powered insights.
            </p>

            <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center sm:gap-3.5 lg:justify-start">
              <Link to={ctaTarget} className="btn-primary w-full px-6 py-3.5 text-sm shadow-glow sm:w-auto sm:text-base">
                Analyze My Resume
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={handleTryDemo}
                disabled={demoLoading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#DFD6FA] bg-[#F3F0FF] px-6 py-3.5 text-sm font-bold text-[#7654E8] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#7654E8]/40 hover:bg-white hover:shadow-card disabled:opacity-60 sm:w-auto sm:text-base"
              >
                <Sparkles className="h-4 w-4 text-[#D946A8]" />
                {demoLoading ? 'Opening Demo...' : 'Try Demo Account'}
              </button>
              <a href="#features" className="btn-ghost w-full px-4 py-3 text-sm font-semibold text-[#25233A] sm:w-auto">
                Explore Features
              </a>
            </div>

            {demoError && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-left text-xs font-medium text-rose-700 lg:max-w-lg">
                {demoError}
              </div>
            )}

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-xs font-semibold text-[#77758A] lg:justify-start">
              {[
                'Smart AI Analysis',
                'Secure Resume Processing',
                'Actionable Career Insights',
              ].map((label) => (
                <span key={label} className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A085]" />
                  {label}
                </span>
              ))}
            </div>
          </div>

          {/* Right Product Preview */}
          <div className="lg:col-span-6 animate-fade-up">
            <HeroProductPreview />
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <span className="badge-purple mb-3">How It Works</span>
            <h2 className="text-2xl font-extrabold tracking-tight text-[#25233A] sm:text-4xl">
              From Upload to Stronger Resume in{' '}
              <span className="brand-gradient-text">4 Simple Steps</span>
            </h2>
            <p className="mt-3 text-sm text-[#77758A] sm:text-base">
              Built so students, fresh graduates, and busy professionals can improve every application effortlessly.
            </p>
          </div>

          <div className="relative mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="pointer-events-none absolute left-[12%] right-[12%] top-12 hidden h-0.5 bg-gradient-to-r from-[#7654E8]/20 via-[#D946A8]/35 to-[#7654E8]/20 lg:block" />
            {STEPS.map(({ num, icon: Icon, title, desc }) => (
              <div
                key={num}
                className="card-hover group relative overflow-hidden p-6"
              >
                <div className="brand-gradient absolute inset-x-0 top-0 h-[3px] opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F1EEFF] text-sm font-extrabold text-[#7654E8] transition-all duration-200 group-hover:bg-brand-gradient group-hover:text-white group-hover:shadow-sm">
                    {num}
                  </span>
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FDF0F9] text-[#D946A8] transition-transform duration-200 group-hover:scale-110">
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
                <h3 className="mt-5 text-base font-bold text-[#25233A]">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#77758A]">{desc}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* Platform Features (8-Card Grid) */}
      <section id="features" className="border-y border-cv-border bg-gradient-to-b from-[#F4F1FF]/70 via-[#FAF9FF] to-[#FDF2F8]/50 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <span className="badge-pink mb-3">Platform Features</span>
              <h2 className="text-2xl font-extrabold tracking-tight text-[#25233A] sm:text-4xl">
                Everything You Need to Stand Out{' '}
                <span className="brand-gradient-text">In One Place</span>
              </h2>
              <p className="mt-3 text-sm text-[#77758A] sm:text-base">
                Real document parsing, transparent scoring, job matching, AI mentoring, and PDF building.
              </p>
            </div>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map(({ icon: Icon, title, desc, tint }) => (
                <div
                  key={title}
                  className="card-hover group relative flex h-full flex-col overflow-hidden p-5 sm:p-6"
                >
                  <div className="brand-gradient absolute inset-x-0 top-0 h-[3px] opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
                  <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:scale-105 ${tint}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-[#25233A] transition-colors group-hover:text-[#7654E8]">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#77758A]">{desc}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Why Choose CVGenius (Distinct Split Layout) */}
      <section id="benefits" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <Reveal>
          <div className="grid items-center gap-10 lg:grid-cols-12">
            {/* Left Editorial Card */}
            <div className="rounded-3xl border border-[#DFD6FA] bg-gradient-to-br from-[#F1EEFF] via-white to-[#FDF0F9] p-7 shadow-card sm:p-9 lg:col-span-5">
              <span className="badge-purple mb-4 bg-white shadow-sm">Why Choose CVGenius</span>
              <h2 className="text-2xl font-extrabold leading-tight tracking-tight text-[#25233A] sm:text-3xl">
                Honest Resume Intelligence You Can Actually{' '}
                <span className="brand-gradient-text">Trust.</span>
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#77758A]">
                Unlike black-box graders or generic templates, CVGenius explains every point, respects your privacy, and never invents fake credentials.
              </p>
              <div className="mt-6 space-y-2.5">
                {[
                  'No fabricated skills or fake work history',
                  'Works immediately in transparent Demo Mode',
                  'Ready for live LLM providers via backend env',
                ].map((line) => (
                  <div key={line} className="flex items-center gap-2.5 rounded-xl bg-white/80 px-3.5 py-2.5 text-xs font-semibold text-[#25233A] shadow-sm">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A085]" />
                    <span>{line}</span>
                  </div>
                ))}
              </div>
              <Link to={ctaTarget} className="btn-primary mt-7 w-full sm:w-auto">
                Start Analyzing Free
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {/* Right 2x3 Highlight Tiles */}
            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              {WHY_CHOOSE.map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="card-hover flex items-start gap-3.5 p-5"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F1EEFF] text-[#7654E8]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#25233A]">{title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#77758A]">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      {/* Career Audience Section */}
      <section className="border-t border-cv-border bg-[#F4F1FF]/55 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <span className="badge-purple mb-3">Who It&apos;s For</span>
              <h2 className="text-2xl font-extrabold tracking-tight text-[#25233A] sm:text-4xl">
                Crafted for Every Stage of Your{' '}
                <span className="brand-gradient-text">Career Journey</span>
              </h2>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {AUDIENCES.map(({ icon: Icon, badge, title, accent, points }) => (
                <div key={title} className="card-hover flex flex-col overflow-hidden">
                  <div className={`h-1.5 w-full bg-gradient-to-r ${accent}`} />
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="mb-4 flex items-center justify-between">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F1EEFF] text-[#7654E8]">
                          <Icon className="h-6 w-6" />
                        </div>
                        <span className="badge-purple py-0.5 text-[11px]">{badge}</span>
                      </div>
                      <h3 className="text-lg font-bold text-[#25233A]">{title}</h3>
                      <ul className="mt-4 space-y-2.5 text-sm text-[#77758A]">
                        {points.map((pt) => (
                          <li key={pt} className="flex items-start gap-2.5">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A085]" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <Link
                      to={ctaTarget}
                      className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-[#7654E8] transition hover:text-[#D946A8]"
                    >
                      Get started
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <Reveal>
          <div className="text-center">
            <span className="badge-pink mb-3">FAQ</span>
            <h2 className="text-2xl font-extrabold tracking-tight text-[#25233A] sm:text-4xl">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-sm text-[#77758A]">
              Quick answers about features, formats, privacy, and how CVGenius works.
            </p>
          </div>

          <div className="mt-10 space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx
              return (
                <div
                  key={item.q}
                  className={`card overflow-hidden transition-all duration-200 ${
                    isOpen ? 'border-[#7654E8]/35 bg-[#FCFBFF]' : ''
                  }`}
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-[#F6F3FF]"
                    aria-expanded={isOpen}
                  >
                    <span className="flex items-center gap-3 text-sm font-semibold text-[#25233A] sm:text-base">
                      <HelpCircle
                        className={`h-4 w-4 shrink-0 transition-colors ${
                          isOpen ? 'text-[#D946A8]' : 'text-[#7654E8]'
                        }`}
                      />
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#77758A] transition-transform duration-300 ${
                        isOpen ? 'rotate-180 text-[#7654E8]' : ''
                      }`}
                    />
                  </button>
                  <div className="accordion-panel" data-open={isOpen}>
                    <div>
                      <div className="border-t border-cv-border px-5 py-4 text-sm leading-relaxed text-[#77758A]">
                        {item.a}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </Reveal>
      </section>

      {/* Final Full-Width Gradient CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#7654E8] via-[#9B55E8] to-[#D946A8] px-6 py-14 text-center text-white shadow-[0_24px_60px_-20px_rgba(118,84,232,0.5)] sm:px-12 sm:py-16">
            <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-white/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -right-20 h-72 w-72 rounded-full bg-white/15 blur-3xl" />
            <div className="relative mx-auto max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-4 py-1 text-xs font-bold text-white backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5" />
                Free Account • No Credit Card Needed
              </span>
              <h2 className="mt-5 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                Your Next Career Opportunity Starts Here.
              </h2>
              <p className="mt-3 text-sm text-white/90 sm:text-base">
                Take the next step towards a stronger professional future.
              </p>
              <div className="mt-8 flex justify-center">
                <Link
                  to={ctaTarget}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-8 py-3.5 text-sm font-extrabold text-[#7654E8] shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FAF9FF] hover:shadow-xl sm:text-base"
                >
                  Get Started with CVGenius
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Footer */}
      <footer className="border-t border-cv-border bg-white py-12 sm:py-14">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-5 lg:px-8">
          <div className="sm:col-span-2">
            <Logo size="md" showTagline />
            <p className="mt-3.5 max-w-sm text-sm leading-relaxed text-[#77758A]">
              AI-powered resume intelligence and career development platform built for students, graduates, and job seekers.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-cv-border bg-[#FAF9FF] px-3 py-1 text-[11px] font-semibold text-[#77758A]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#16A085]" />
              Secure &amp; private user storage
            </div>
          </div>
          <div>
            <h4 className="mb-3.5 text-xs font-bold uppercase tracking-wider text-[#25233A]">
              Quick Links
            </h4>
            <ul className="space-y-2.5 text-sm text-[#77758A]">
              <li><a href="#home" className="transition hover:text-[#7654E8]">Home</a></li>
              <li><a href="#how-it-works" className="transition hover:text-[#7654E8]">How It Works</a></li>
              <li><a href="#benefits" className="transition hover:text-[#7654E8]">Benefits</a></li>
              <li><a href="#faq" className="transition hover:text-[#7654E8]">FAQ</a></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-3.5 text-xs font-bold uppercase tracking-wider text-[#25233A]">
              Platform Features
            </h4>
            <ul className="space-y-2.5 text-sm text-[#77758A]">
              <li><Link to="/dashboard/analyzer" className="transition hover:text-[#7654E8]">Resume Analysis</Link></li>
              <li><Link to="/dashboard/matcher" className="transition hover:text-[#7654E8]">Job Matching</Link></li>
              <li><Link to="/dashboard/builder" className="transition hover:text-[#7654E8]">Resume Builder</Link></li>
              <li><Link to="/dashboard/assistant" className="transition hover:text-[#7654E8]">AI Career Assistant</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-3.5 text-xs font-bold uppercase tracking-wider text-[#25233A]">
              Resources
            </h4>
            <ul className="space-y-2.5 text-sm text-[#77758A]">
              <li><button onClick={() => setInfoKey('about')} className="transition hover:text-[#7654E8]">About</button></li>
              <li><button onClick={() => setInfoKey('privacy')} className="transition hover:text-[#7654E8]">Privacy Policy</button></li>
              <li><button onClick={() => setInfoKey('terms')} className="transition hover:text-[#7654E8]">Terms</button></li>
              <li><button onClick={() => setInfoKey('contact')} className="transition hover:text-[#7654E8]">Contact</button></li>
            </ul>
          </div>
        </div>
        <div className="mx-auto mt-10 flex max-w-7xl flex-col items-center justify-between gap-2 border-t border-cv-border px-4 pt-6 text-xs text-[#77758A] sm:flex-row sm:px-6 lg:px-8">
          <span>© {new Date().getFullYear()} CVGenius. All rights reserved.</span>
          <span className="font-medium">Your Resume. Smarter. Stronger.</span>
        </div>
      </footer>

      {/* Info Modal */}
      {infoKey && INFO_MODALS[infoKey] && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#25233A]/35 p-4 backdrop-blur-sm animate-fade-in"
          onClick={() => setInfoKey(null)}
        >
          <div className="card w-full max-w-lg p-6 animate-fade-up" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#25233A]">{INFO_MODALS[infoKey].title}</h3>
              <button
                onClick={() => setInfoKey(null)}
                className="rounded-lg p-1 text-cv-muted hover:bg-cv-secondary hover:text-[#25233A]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#77758A]">
              {INFO_MODALS[infoKey].body}
            </p>
            <div className="mt-6 flex justify-end">
              <button onClick={() => setInfoKey(null)} className="btn-primary py-2">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
