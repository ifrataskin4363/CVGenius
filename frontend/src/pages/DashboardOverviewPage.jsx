import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bot,
  Briefcase,
  Compass,
  Download,
  FileSearch,
  FileText,
  FolderOpen,
  Lightbulb,
  Rocket,
  Settings,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  UploadCloud,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useAuth } from '../context/AuthContext'
import api, { getApiError } from '../services/api'
import { AiModeBadge, DashboardSkeleton } from '../components/UiBits'
import { ScoreCircle } from '../components/ScoreCircle'
import { formatDate, formatDateTime, prettySectionName, scoreColor, scoreLabel } from '../utils/format'

const ACTIVITY_META = {
  upload: { icon: UploadCloud, tint: 'bg-[#F1EEFF] text-cv-purple' },
  analysis: { icon: FileSearch, tint: 'bg-[#FDF0F9] text-cv-pink' },
  match: { icon: Target, tint: 'bg-amber-50 text-cv-warning' },
  builder: { icon: FileText, tint: 'bg-emerald-50 text-cv-success' },
  export: { icon: Download, tint: 'bg-[#F1EEFF] text-cv-purple' },
  settings: { icon: Settings, tint: 'bg-slate-100 text-slate-600' },
  security: { icon: ShieldCheck, tint: 'bg-emerald-50 text-cv-success' },
  account: { icon: Sparkles, tint: 'bg-[#FDF0F9] text-cv-pink' },
  edit: { icon: FileText, tint: 'bg-[#F1EEFF] text-cv-purple' },
  delete: { icon: FolderOpen, tint: 'bg-rose-50 text-rose-600' },
}

const REC_ICONS = {
  skill: Lightbulb,
  project: Rocket,
  resume: FileText,
  career: Briefcase,
}

export function DashboardOverviewPage() {
  const { user, isDemo } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api
      .get('/dashboard/overview')
      .then((res) => {
        if (active) setData(res.data)
      })
      .catch((err) => {
        if (active) setError(getApiError(err, 'Failed to load dashboard overview.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  if (loading) return <DashboardSkeleton />

  if (error) {
    return (
      <div className="card border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        {error}
      </div>
    )
  }

  const stats = data?.stats || {}
  const firstName = (user?.full_name || 'there').split(' ')[0]
  const latest = data?.latest_analysis
  const trend = data?.score_trend || []
  const activity = data?.recent_activity || []
  const skillSuggestions = data?.skill_suggestions || []
  const careerInsights = data?.career_insights || []

  // Real extracted skills, missing skills from latest Job Match, keywords & role paths (zero fake values)
  const detectedSkills = latest?.parsed_data?.technical_skills || []
  const softSkills = latest?.parsed_data?.soft_skills || []
  const missingFromMatch = data?.latest_match_missing_skills || []
  const recommendedKeywords = latest?.keywords || []
  const roleRecs = data?.role_recommendations || []
  const recentMatches = data?.recent_matches || []
  const recentAnalyses = data?.recent_analyses || []
  const sectionEntries = Object.entries(latest?.section_scores || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
  const skillChartData = [
    { name: 'Technical', count: detectedSkills.length },
    { name: 'Soft', count: softSkills.length },
    { name: 'Missing', count: missingFromMatch.length },
    { name: 'Recommended', count: recommendedKeywords.length },
  ]
  const improvementText =
    stats.score_delta !== null && stats.score_delta !== undefined
      ? stats.score_delta > 0
        ? `+${stats.score_delta} pts improved`
        : stats.score_delta < 0
        ? `${stats.score_delta} pts change`
        : 'No change vs previous'
      : latest
      ? 'Baseline report'
      : 'Awaiting first report'

  const statCards = [
    {
      label: 'Total Resumes',
      value: stats.total_resumes ?? 0,
      icon: FolderOpen,
      hint: stats.total_resumes === 1 ? '1 uploaded file' : `${stats.total_resumes ?? 0} uploaded files`,
      cta: 'Manage library',
      tint: 'bg-gradient-to-br from-[#F1EEFF] to-[#E6DFFF] text-cv-purple ring-1 ring-cv-purple/15',
      bar: 'from-[#7654E8] to-[#9B55E8]',
      to: '/dashboard/resumes',
    },
    {
      label: 'Completed Analyses',
      value: stats.completed_analyses ?? 0,
      icon: FileSearch,
      hint: stats.completed_analyses === 1 ? '1 saved report' : `${stats.completed_analyses ?? 0} saved reports`,
      cta: 'View history',
      tint: 'bg-gradient-to-br from-[#FDF0F9] to-[#F9DCF0] text-cv-pink ring-1 ring-cv-pink/20',
      bar: 'from-[#9B55E8] to-[#D94AAE]',
      to: '/dashboard/history',
    },
    {
      label: 'Latest Resume Score',
      value:
        stats.latest_score !== null && stats.latest_score !== undefined
          ? `${stats.latest_score}`
          : '—',
      suffix:
        stats.latest_score !== null && stats.latest_score !== undefined ? '/100' : '',
      icon: TrendingUp,
      hint:
        stats.latest_score !== null && stats.latest_score !== undefined
          ? scoreLabel(stats.latest_score)
          : 'Not analyzed yet',
      cta: latest ? 'Open full report' : 'Analyze now',
      tint: 'bg-gradient-to-br from-emerald-50 to-teal-100/80 text-cv-success ring-1 ring-emerald-200',
      bar: 'from-[#16A085] to-[#2DD4BF]',
      to: latest ? `/dashboard/analyzer?report=${latest.id}` : '/dashboard/analyzer',
    },
    {
      label: 'Avg. Job Match',
      value:
        stats.average_match_score !== null && stats.average_match_score !== undefined
          ? `${stats.average_match_score}`
          : '—',
      suffix:
        stats.average_match_score !== null && stats.average_match_score !== undefined ? '%' : '',
      icon: Target,
      hint: stats.total_job_matches
        ? `Across ${stats.total_job_matches} match(es)`
        : 'No job matches yet',
      cta: 'Match a job',
      tint: 'bg-gradient-to-br from-amber-50 to-orange-100/80 text-cv-warning ring-1 ring-amber-200',
      bar: 'from-[#F59E0B] to-[#D97706]',
      to: '/dashboard/matcher',
    },
  ]

  return (
    <div className="space-y-6">
      {/* 1. Refined Lavender-Pink Welcome Banner */}
      <section className="banner-lavender-pink relative overflow-hidden rounded-3xl border border-cv-purple/20 p-5 sm:p-7 lg:p-8 animate-fade-up">
        <div className="bg-soft-grid pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_top_right,black_30%,transparent_75%)]" />
        <div
          className="animate-float-slow pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full opacity-45 blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(217,74,174,0.38) 0%, transparent 70%)' }}
        />
        <div
          className="animate-float-slower pointer-events-none absolute -bottom-20 left-1/3 h-52 w-52 rounded-full opacity-35 blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(118,84,232,0.35) 0%, transparent 70%)' }}
        />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="min-w-0 max-w-2xl">
            <div className="mb-3 flex flex-wrap items-center gap-2.5">
              {isDemo && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cv-pink/30 bg-[#FDF0F9] px-3 py-0.5 text-[11px] font-bold text-[#B92E8C]">
                  <Sparkles className="h-3 w-3" />
                  Demo Account • Sample Data
                </span>
              )}
              <AiModeBadge mode={data?.ai_mode || 'demo'} />
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/75 px-3 py-0.5 text-[11px] font-semibold text-cv-text-secondary backdrop-blur-sm">
                <Sparkles className="h-3 w-3 text-cv-purple" />
                {isDemo ? 'Demo User Profile' : 'CVGenius Workspace'}
              </span>
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight text-cv-text sm:text-3xl lg:text-[34px]">
              {isDemo ? (
                <>
                  Welcome to <span className="brand-gradient-text">CVGenius Demo!</span>
                </>
              ) : (
                <>
                  Welcome back, <span className="brand-gradient-text">{firstName}!</span>
                </>
              )}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-cv-text-secondary sm:text-[15px]">
              {isDemo
                ? 'Explore AI-powered career intelligence using realistic sample data for Alex Johnson.'
                : 'Track your real resume quality, sharpen high-impact skills, and tailor your next application with clarity.'}
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-cv-text">
              <span className="rounded-xl border border-white/90 bg-white/80 px-3 py-1.5 shadow-sm">
                {stats.total_resumes ?? 0} Resume{stats.total_resumes === 1 ? '' : 's'}
              </span>
              <span className="rounded-xl border border-white/90 bg-white/80 px-3 py-1.5 shadow-sm">
                {stats.completed_analyses ?? 0} Report{stats.completed_analyses === 1 ? '' : 's'}
              </span>
              <span className="rounded-xl border border-white/90 bg-white/80 px-3 py-1.5 shadow-sm">
                {stats.total_job_matches ?? 0} Job Match{stats.total_job_matches === 1 ? '' : 'es'}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col xl:flex-row">
            <Link to="/dashboard/analyzer" className="btn-primary w-full px-6 py-3 shadow-glow sm:w-auto">
              <UploadCloud className="h-4 w-4" />
              Upload Resume
            </Link>
            <Link to="/dashboard/builder" className="btn-secondary w-full border-white/90 bg-white/90 px-5 py-3 shadow-sm sm:w-auto">
              <FileText className="h-4 w-4" />
              Build Resume
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Redesigned Four Real-Data Statistics Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map(({ label, value, suffix, icon: Icon, hint, cta, tint, bar, to }, idx) => (
          <Link
            key={label}
            to={to}
            className={`stat-card group animate-fade-up stagger-${idx + 1}`}
          >
            <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r opacity-85 transition-opacity group-hover:opacity-100 ${bar}`} />
            <div>
              <div className="flex items-start justify-between gap-3 pt-1">
                <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-cv-text-secondary">
                  {label}
                </span>
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-110 ${tint}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-0.5 tabular-nums">
                <span className="text-[32px] font-extrabold leading-none tracking-tight text-cv-text">
                  {value}
                </span>
                {suffix && (
                  <span className="text-sm font-bold text-cv-muted">{suffix}</span>
                )}
              </div>
              <p className="mt-1.5 text-xs font-medium text-cv-text-secondary">{hint}</p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-cv-border/70 pt-3 text-xs font-semibold text-cv-purple">
              <span>{cta}</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
            </div>
          </Link>
        ))}
      </section>

      {/* Onboarding Banner (shown only when user has 0 resumes) */}
      {data?.is_new_user && (
        <section className="card border-dashed border-cv-purple/40 bg-gradient-to-r from-white via-cv-bg to-[#FDF5FA] p-6 animate-fade-up">
          <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
            <div className="flex items-start gap-4">
              <div className="brand-gradient flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-glow">
                <Rocket className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-cv-text">Your career journey starts here.</h3>
                <p className="mt-1 text-sm text-cv-text-secondary">
                  Upload a readable PDF or DOCX resume to replace the empty placeholders below with your real scores, skills, and recommendations.
                </p>
              </div>
            </div>
            <Link to="/dashboard/analyzer" className="btn-primary w-full shrink-0 md:w-auto">
              <UploadCloud className="h-4 w-4" />
              Upload First Resume
            </Link>
          </div>
        </section>
      )}

      {/* 3. Resume Score Overview + Latest Analysis */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="card p-5 sm:p-6 lg:col-span-7 animate-fade-up">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold text-cv-text">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-cv-secondary text-cv-purple">
                  <BarChart3 className="h-4 w-4" />
                </span>
                Resume Score Overview
              </h3>
              <p className="mt-1 text-xs text-cv-text-secondary">
                {trend.length > 1
                  ? `Score progression across ${trend.length} completed analyses`
                  : latest
                  ? 'Real section breakdown from your latest saved analysis'
                  : 'Score history and section breakdowns appear after your first analysis'}
              </p>
            </div>
            <Link
              to="/dashboard/history"
              className="rounded-lg bg-cv-secondary px-3 py-1.5 text-xs font-semibold text-cv-purple transition hover:bg-cv-purple hover:text-white"
            >
              Full History →
            </Link>
          </div>

          {latest ? (
            <div className="space-y-5">
              {/* Real ScoreCircle + Top Section Bars (always informative even with 1 analysis!) */}
              <div className="grid items-center gap-5 rounded-2xl border border-cv-border bg-cv-bg p-4 sm:grid-cols-12 sm:p-5">
                <div className="flex flex-col items-center sm:col-span-5">
                  <ScoreCircle score={latest.overall_score} size={142} strokeWidth={11} label="Quality Score" />
                  <span
                    className="mt-2.5 rounded-full bg-white px-3 py-0.5 text-[11px] font-bold shadow-sm"
                    style={{ color: scoreColor(latest.overall_score) }}
                  >
                    {scoreLabel(latest.overall_score)}
                  </span>
                  <div className="mt-3 grid w-full grid-cols-2 gap-2 text-center text-[10px]">
                    <div className="rounded-lg border border-cv-border bg-white px-2 py-1.5">
                      <p className="text-cv-muted">Previous</p>
                      <p className="font-extrabold text-cv-text">
                        {stats.previous_score !== null && stats.previous_score !== undefined
                          ? `${stats.previous_score}/100`
                          : '—'}
                      </p>
                    </div>
                    <div className="rounded-lg border border-cv-border bg-white px-2 py-1.5">
                      <p className="text-cv-muted">Status</p>
                      <p className="truncate font-extrabold text-cv-purple">{improvementText}</p>
                    </div>
                  </div>
                </div>
                <div className="space-y-2.5 sm:col-span-7">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-cv-text-secondary">
                    Evaluated Categories ({sectionEntries.length})
                  </p>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {sectionEntries.map(([key, val]) => (
                      <div key={key}>
                        <div className="mb-1 flex items-center justify-between gap-1 text-[11px]">
                          <span className="truncate font-semibold text-cv-text">{prettySectionName(key)}</span>
                          <span className="shrink-0 font-extrabold tabular-nums" style={{ color: scoreColor(val) }}>
                            {val}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white ring-1 ring-cv-border">
                          <div
                            className="brand-gradient h-full rounded-full transition-all duration-700"
                            style={{ width: `${val}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Trend Chart when 2+ analyses exist */}
              {trend.length >= 2 && (
                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-cv-text-secondary">
                    Score Trend Over Time
                  </p>
                  <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={trend} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                        <defs>
                          <linearGradient id="scoreAreaGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#7654E8" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#D94AAE" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke="#E9E5F5" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="date" stroke="#73738B" fontSize={11} tickLine={false} axisLine={false} />
                        <YAxis domain={[0, 100]} stroke="#73738B" fontSize={11} tickLine={false} axisLine={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#FFFFFF',
                            borderColor: '#E9E5F5',
                            borderRadius: '12px',
                            color: '#20213A',
                            fontSize: '12px',
                            boxShadow: '0 12px 28px -8px rgba(118,84,232,0.2)',
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="score"
                          name="Score"
                          stroke="#7654E8"
                          strokeWidth={2.5}
                          fill="url(#scoreAreaGrad)"
                          dot={{ fill: '#D94AAE', strokeWidth: 2, stroke: '#fff', r: 4 }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-cv-border bg-cv-bg p-6 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-cv-muted shadow-sm">
                <BarChart3 className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-bold text-cv-text">No analysis score available yet</p>
              <p className="mt-1 max-w-xs text-xs text-cv-text-secondary">
                Upload and analyze a resume to see your real score ring, section breakdown, and trend chart.
              </p>
              <Link to="/dashboard/analyzer" className="btn-primary mt-4 py-2 text-xs">
                Open Resume Analysis
              </Link>
            </div>
          )}
        </div>

        {/* Latest Report Card + Quick Actions */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          <div className="card flex flex-1 flex-col justify-between p-5 sm:p-6 animate-fade-up">
            <div>
              <div className="mb-4 flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-cv-text">Latest Resume Analysis</h3>
                {latest && <AiModeBadge mode={latest.ai_mode} />}
              </div>
              {latest ? (
                <>
                  <div className="flex items-center gap-4 rounded-2xl border border-cv-border bg-gradient-to-r from-[#F8F7FF] to-[#FDF5FA] p-4">
                    <div
                      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-cv-border bg-white text-2xl font-extrabold tabular-nums shadow-sm"
                      style={{ color: scoreColor(latest.overall_score) }}
                    >
                      {latest.overall_score}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-cv-text">{latest.resume_title}</p>
                      <p className="text-xs font-semibold" style={{ color: scoreColor(latest.overall_score) }}>
                        {scoreLabel(latest.overall_score)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-cv-text-secondary">
                        Analyzed {formatDate(latest.created_at)}
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 line-clamp-4 text-sm leading-relaxed text-cv-text-secondary">
                    {latest.summary_assessment}
                  </p>
                </>
              ) : (
                <div className="rounded-2xl border border-dashed border-cv-border bg-cv-bg p-5 text-center">
                  <p className="text-xs font-semibold text-cv-text">No report generated yet</p>
                  <p className="mt-1 text-[11px] text-cv-text-secondary">
                    Once you analyze a resume, a summary and direct link appear here.
                  </p>
                </div>
              )}
            </div>

            <Link
              to={latest ? `/dashboard/analyzer?report=${latest.id}` : '/dashboard/analyzer'}
              className="btn-primary mt-5 w-full"
            >
              {latest ? 'View Detailed Report' : 'Analyze My Resume'}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Compact Quick Actions Grid */}
          <div className="card p-5 animate-fade-up">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-cv-text-secondary">
              Quick Actions
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { to: '/dashboard/analyzer', icon: UploadCloud, label: 'Analyze Resume' },
                { to: '/dashboard/matcher', icon: Target, label: 'Job Matcher' },
                { to: '/dashboard/builder', icon: FileText, label: 'Resume Builder' },
                { to: '/dashboard/assistant', icon: Bot, label: 'AI Assistant' },
              ].map(({ to, icon: Icon, label }) => (
                <Link
                  key={label}
                  to={to}
                  className="group flex items-center gap-2.5 rounded-xl border border-cv-border bg-cv-bg px-3 py-2.5 text-xs font-bold text-cv-text transition hover:-translate-y-0.5 hover:border-cv-purple/40 hover:bg-cv-secondary hover:text-cv-purple"
                >
                  <Icon className="h-4 w-4 shrink-0 text-cv-purple transition-transform group-hover:scale-110" />
                  <span className="truncate">{label}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Skill Insights + Recent Activity + Career Recommendations */}
      <section className="grid gap-6 lg:grid-cols-3">
        {/* Skill Insights */}
        <div className="card flex flex-col p-5 sm:p-6 animate-fade-up">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-cv-text">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-cv-warning">
                <Lightbulb className="h-4 w-4" />
              </span>
              Skill Insights
            </h3>
            {detectedSkills.length > 0 && (
              <span className="badge-purple py-0.5 text-[10px]">{detectedSkills.length} detected</span>
            )}
          </div>

          {detectedSkills.length > 0 || softSkills.length > 0 || skillSuggestions.length > 0 ? (
            <div className="space-y-4">
              {/* Compact Skill Category Bar Chart */}
              <div className="h-32 w-full rounded-xl border border-cv-border bg-cv-bg p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={skillChartData} margin={{ top: 6, right: 6, left: -28, bottom: 0 }}>
                    <XAxis dataKey="name" fontSize={10} stroke="#77758A" tickLine={false} axisLine={false} />
                    <YAxis allowDecimals={false} fontSize={10} stroke="#77758A" tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#EEEAF7',
                        borderRadius: '10px',
                        fontSize: '11px',
                      }}
                    />
                    <Bar dataKey="count" name="Skills" fill="#7654E8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {detectedSkills.length > 0 && (
                <div>
                  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-cv-muted">
                    Technical Skills Detected
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {detectedSkills.slice(0, 10).map((s) => (
                      <span key={s} className="badge-success py-0.5 text-[10px]">{s}</span>
                    ))}
                  </div>
                </div>
              )}

              {softSkills.length > 0 && (
                <div>
                  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-cv-muted">
                    Soft Skills Detected
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {softSkills.slice(0, 6).map((s) => (
                      <span key={s} className="badge-purple py-0.5 text-[10px]">{s}</span>
                    ))}
                  </div>
                </div>
              )}

              {missingFromMatch.length > 0 ? (
                <div>
                  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-cv-muted">
                    Missing Skills (Latest Job Match)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {missingFromMatch.slice(0, 6).map((s) => (
                      <span key={s} className="badge-error py-0.5 text-[10px]">{s}</span>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-cv-muted">
                  Compare a resume in <Link to="/dashboard/matcher" className="font-semibold text-cv-purple hover:underline">Job Matching</Link> to identify missing job-specific skills.
                </p>
              )}

              {recommendedKeywords.length > 0 && (
                <div>
                  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-cv-muted">
                    Recommended Keywords
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {recommendedKeywords.slice(0, 6).map((s) => (
                      <span key={s} className="badge-pink py-0.5 text-[10px]">+ {s}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-cv-border bg-cv-bg p-5 text-center">
              <p className="text-xs font-semibold text-cv-text">No skill insights yet</p>
              <p className="mt-1 text-[11px] text-cv-text-secondary">
                Skills extracted strictly from your resume will appear here after analysis.
              </p>
            </div>
          )}
        </div>

        {/* Recent Activity Timeline */}
        <div className="card flex flex-col p-5 sm:p-6 animate-fade-up">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-cv-text">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-cv-secondary text-cv-purple">
                <Activity className="h-4 w-4" />
              </span>
              Recent Activity
            </h3>
            <span className="text-[11px] font-medium text-cv-muted">Live log</span>
          </div>

          {activity.length > 0 ? (
            <ul className="relative space-y-3.5 before:absolute before:bottom-3 before:left-[15px] before:top-3 before:w-px before:bg-cv-border">
              {activity.slice(0, 6).map((item) => {
                const meta = ACTIVITY_META[item.action_type] || ACTIVITY_META.account
                const Icon = meta.icon
                return (
                  <li key={item.id} className="relative flex items-start gap-3">
                    <div className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ring-4 ring-white ${meta.tint}`}>
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0 flex-1 pt-0.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-xs font-bold text-cv-text">{item.title}</p>
                        <span className="shrink-0 text-[10px] font-medium text-cv-muted">
                          {formatDate(item.created_at)}
                        </span>
                      </div>
                      <p className="truncate text-[11px] text-cv-text-secondary">
                        {item.description}
                      </p>
                      <p className="text-[10px] text-cv-muted">{formatDateTime(item.created_at)}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-cv-border bg-cv-bg p-5 text-center">
              <p className="text-xs font-semibold text-cv-text">No recent activity yet</p>
              <p className="mt-1 text-[11px] text-cv-text-secondary">
                Your uploads, analyses, matches, and PDF exports are recorded here automatically.
              </p>
            </div>
          )}
        </div>

        {/* Career Recommendations */}
        <div className="card flex flex-col p-5 sm:p-6 animate-fade-up">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-cv-text">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-cv-success">
                <Compass className="h-4 w-4" />
              </span>
              Career Recommendations
            </h3>
          </div>

          {careerInsights.length > 0 || roleRecs.length > 0 ? (
            <div className="flex flex-1 flex-col justify-between gap-4">
              <div className="space-y-3">
                {roleRecs.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-cv-muted">
                        Suggested Career Paths
                      </p>
                      <span className="rounded-full bg-cv-secondary px-2 py-0.5 text-[9px] font-bold text-cv-purple">
                        AI Guidance
                      </span>
                    </div>
                    {roleRecs.slice(0, 2).map((role) => (
                      <div
                        key={role.title}
                        className="rounded-xl border border-cv-border bg-cv-bg p-3.5 transition hover:border-cv-purple/35 hover:bg-white"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-cv-text">{role.title}</p>
                          <span className="badge-purple shrink-0 py-0.5 text-[10px]">
                            {role.match_percentage}% fit
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-cv-text-secondary">{role.description}</p>
                        {role.matching_skills?.length > 0 && (
                          <p className="mt-1.5 text-[10px] text-[#0E7A64]">
                            <strong>Matches:</strong> {role.matching_skills.slice(0, 4).join(', ')}
                          </p>
                        )}
                        {role.missing_skills?.length > 0 && (
                          <p className="mt-0.5 text-[10px] text-amber-800">
                            <strong>To build:</strong> {role.missing_skills.slice(0, 3).join(', ')}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {careerInsights.slice(0, 2).map((item) => {
                  const Icon = REC_ICONS[item.category] || Compass
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-cv-border bg-cv-bg p-3 transition hover:border-cv-purple/35 hover:bg-white"
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-cv-purple shadow-sm">
                          <Icon className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-cv-text">{item.title}</p>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-cv-text-secondary">
                            {item.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  )
                })}
                <p className="text-[10px] text-cv-muted">
                  AI career guidance based on extracted skills — not verified job vacancies.
                </p>
              </div>
              <Link to="/dashboard/assistant" className="btn-secondary w-full py-2 text-xs">
                <Bot className="h-4 w-4 text-cv-purple" />
                Explore With AI Assistant
              </Link>
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-cv-border bg-cv-bg p-5 text-center">
              <p className="text-xs font-semibold text-cv-text">No recommendations yet</p>
              <p className="mt-1 text-[11px] text-cv-text-secondary">
                Run a resume analysis or chat with our AI Career Assistant for personalized next steps.
              </p>
              <Link to="/dashboard/assistant" className="btn-secondary mt-4 py-2 text-xs">
                <Bot className="h-4 w-4 text-cv-purple" />
                Ask AI Assistant
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 5. Job Matching Overview + 6. Resume Analysis History */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* Job Matching Overview */}
        <div className="card flex flex-col p-5 sm:p-6 lg:col-span-5 animate-fade-up">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-cv-text">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-cv-warning">
                <Target className="h-4 w-4" />
              </span>
              Job Matching Overview
            </h3>
            <Link to="/dashboard/matcher" className="text-xs font-semibold text-cv-purple hover:text-cv-pink">
              Open Matcher →
            </Link>
          </div>

          {recentMatches.length > 0 ? (
            <div className="space-y-3">
              {recentMatches.map((m) => (
                <Link
                  key={m.id}
                  to="/dashboard/matcher"
                  className="block rounded-xl border border-cv-border bg-cv-bg p-3.5 transition hover:border-cv-purple/35 hover:bg-white"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-cv-text">{m.job_title}</p>
                      <p className="truncate text-[11px] text-cv-text-secondary">
                        {m.company || m.resume_title}
                      </p>
                    </div>
                    <span className="badge-purple shrink-0 py-0.5 text-[11px] tabular-nums">
                      {m.match_percentage}%
                    </span>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white ring-1 ring-cv-border">
                    <div
                      className="brand-gradient h-full rounded-full"
                      style={{ width: `${m.match_percentage}%` }}
                    />
                  </div>
                  {m.missing_skills?.length > 0 && (
                    <p className="mt-2 truncate text-[10px] text-amber-800">
                      <strong>Missing:</strong> {m.missing_skills.slice(0, 3).join(', ')}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-cv-border bg-cv-bg p-5 text-center">
              <p className="text-xs font-semibold text-cv-text">No job matches yet</p>
              <p className="mt-1 text-[11px] text-cv-text-secondary">
                Compare any resume against a job description to see match percentages here.
              </p>
              <Link to="/dashboard/matcher" className="btn-secondary mt-3 py-1.5 text-xs">
                Match a Job
              </Link>
            </div>
          )}
        </div>

        {/* Resume Analysis History */}
        <div className="card flex flex-col p-5 sm:p-6 lg:col-span-7 animate-fade-up">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-cv-text">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FDF0F9] text-cv-pink">
                <FileSearch className="h-4 w-4" />
              </span>
              Resume Analysis History
            </h3>
            <Link to="/dashboard/history" className="text-xs font-semibold text-cv-purple hover:text-cv-pink">
              All Reports →
            </Link>
          </div>

          {recentAnalyses.length > 0 ? (
            <div className="space-y-2.5">
              {recentAnalyses.map((rep) => (
                <Link
                  key={rep.id}
                  to={`/dashboard/analyzer?report=${rep.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cv-border bg-cv-bg px-4 py-3 transition hover:border-cv-purple/35 hover:bg-white sm:flex-nowrap"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-cv-text">{rep.resume_title}</p>
                    <p className="text-[11px] text-cv-text-secondary">
                      {formatDateTime(rep.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <AiModeBadge mode={rep.ai_mode} />
                    <span
                      className="min-w-[54px] text-right text-sm font-extrabold tabular-nums"
                      style={{ color: scoreColor(rep.overall_score) }}
                    >
                      {rep.overall_score}/100
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-cv-muted" />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-cv-border bg-cv-bg p-5 text-center">
              <p className="text-xs font-semibold text-cv-text">No analysis reports yet</p>
              <p className="mt-1 text-[11px] text-cv-text-secondary">
                Completed resume analyses appear here for quick access.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
