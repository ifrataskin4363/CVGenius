import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react'
import { Logo } from '../components/Logo'

export function AuthShell({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen bg-cv-bg text-cv-text">
      {/* Left Brand Panel (desktop) */}
      <div className="relative hidden w-[44%] flex-col justify-between overflow-hidden border-r border-cv-border bg-cv-secondary p-10 lg:flex">
        <div
          className="pointer-events-none absolute -left-20 -top-20 h-80 w-80 rounded-full opacity-35 blur-[90px]"
          style={{ background: 'radial-gradient(circle, #7654E8 0%, transparent 70%)' }}
        />
        <div
          className="pointer-events-none absolute -bottom-24 right-0 h-80 w-80 rounded-full opacity-25 blur-[100px]"
          style={{ background: 'radial-gradient(circle, #D94AAE 0%, transparent 70%)' }}
        />

        <div className="relative">
          <Link to="/">
            <Logo size="lg" showTagline />
          </Link>
        </div>

        <div className="relative space-y-6">
          <div className="badge-purple bg-white shadow-sm">
            <Sparkles className="h-3.5 w-3.5" />
            Career Intelligence Workspace
          </div>
          <h2 className="text-3xl font-extrabold leading-tight text-cv-text">
            Turn every draft into a{' '}
            <span className="brand-gradient-text">stronger opportunity.</span>
          </h2>
          <ul className="space-y-3.5 text-sm text-cv-text-secondary">
            <li className="flex items-center gap-3">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-cv-success">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              Real PDF &amp; DOCX text extraction with transparent scoring
            </li>
            <li className="flex items-center gap-3">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-cv-success">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              Job description comparison &amp; honest skill gap reports
            </li>
            <li className="flex items-center gap-3">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-cv-success">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              Multi-template Resume Builder with clean PDF export
            </li>
            <li className="flex items-center gap-3">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-cv-purple shadow-sm">
                <ShieldCheck className="h-4 w-4" />
              </div>
              Private, user-isolated data you can delete anytime
            </li>
          </ul>
        </div>

        <div className="relative text-xs text-cv-text-secondary">
          © {new Date().getFullYear()} CVGenius — Your Resume. Smarter. Stronger.
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-1 flex-col justify-center px-4 py-6 sm:px-8 sm:py-10">
        <div className="mx-auto w-full max-w-md animate-fade-up">
          <div className="mb-5 flex items-center justify-between gap-2 sm:mb-8">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-cv-text-secondary transition hover:text-cv-purple"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to home
            </Link>
            <div className="lg:hidden">
              <Logo size="sm" />
            </div>
          </div>

          <div className="card p-5 sm:p-8">
            <h1 className="text-xl font-extrabold text-cv-text sm:text-2xl">{title}</h1>
            <p className="mt-1.5 text-sm text-cv-text-secondary">{subtitle}</p>
            <div className="mt-5 sm:mt-6">{children}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
