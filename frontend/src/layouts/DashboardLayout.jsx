import React, { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  Bot,
  ChevronLeft,
  ChevronRight,
  FileSearch,
  FileText,
  FolderOpen,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  Sparkles,
  Target,
  X,
} from 'lucide-react'
import { Logo } from '../components/Logo'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

const NAV_GROUPS = [
  {
    label: 'Workspace',
    items: [
      { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/dashboard/analyzer', label: 'Resume Analysis', icon: FileSearch },
      { to: '/dashboard/matcher', label: 'Job Matching', icon: Target },
      { to: '/dashboard/builder', label: 'Resume Builder', icon: FileText },
      { to: '/dashboard/assistant', label: 'AI Career Assistant', icon: Bot },
    ],
  },
  {
    label: 'Library & Account',
    items: [
      { to: '/dashboard/resumes', label: 'My Resumes', icon: FolderOpen },
      { to: '/dashboard/history', label: 'Analysis History', icon: History },
      { to: '/dashboard/settings', label: 'Settings', icon: Settings },
    ],
  },
]

const NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items)

function getPageTitle(pathname) {
  if (pathname === '/dashboard') return 'Dashboard Overview'
  if (pathname.startsWith('/dashboard/analyzer')) return 'Resume Analysis'
  if (pathname.startsWith('/dashboard/matcher')) return 'Job Matching'
  if (pathname.startsWith('/dashboard/builder')) return 'Resume Builder'
  if (pathname.startsWith('/dashboard/assistant')) return 'AI Career Assistant'
  if (pathname.startsWith('/dashboard/resumes')) return 'My Resumes'
  if (pathname.startsWith('/dashboard/history')) return 'Analysis History'
  if (pathname.startsWith('/dashboard/settings')) return 'Settings'
  return 'CVGenius'
}

export function DashboardLayout() {
  const { user, isDemo, logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [quickQuery, setQuickQuery] = useState('')

  const handleLogout = async () => {
    await logout()
    toast.info('You have been logged out.')
    navigate('/', { replace: true })
  }

  const handleQuickJump = (e) => {
    e.preventDefault()
    const q = quickQuery.trim().toLowerCase()
    if (!q) return
    const match = NAV_ITEMS.find((item) => item.label.toLowerCase().includes(q))
    if (match) {
      navigate(match.to)
      setQuickQuery('')
    } else {
      navigate(`/dashboard/resumes?q=${encodeURIComponent(quickQuery.trim())}`)
      setQuickQuery('')
    }
  }

  const renderNavLinks = (isMobile = false) => (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
      {NAV_GROUPS.map((group) => (
        <div key={group.label} className="space-y-1">
          {(!collapsed || isMobile) && (
            <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-cv-muted">
              {group.label}
            </p>
          )}
          {group.items.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => isMobile && setMobileOpen(false)}
              title={collapsed && !isMobile ? label : undefined}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'brand-gradient text-white shadow-glow'
                    : 'text-cv-text-secondary hover:bg-cv-secondary hover:text-cv-purple'
                } ${collapsed && !isMobile ? 'justify-center px-2' : ''}`
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0 transition-transform duration-150 group-hover:scale-105" />
              {(!collapsed || isMobile) && <span className="truncate">{label}</span>}
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  )

  return (
    <div className="flex min-h-screen bg-cv-bg text-cv-text">
      {/* Desktop White Sidebar */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-cv-border bg-white transition-all duration-200 lg:flex ${
          collapsed ? 'w-[76px]' : 'w-[254px]'
        }`}
      >
        <div
          className={`flex h-16 items-center border-b border-cv-border px-4 ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <NavLink to="/dashboard">
            <Logo size="md" collapsed={collapsed} />
          </NavLink>
          {!collapsed && (
            <button
              onClick={() => setCollapsed(true)}
              className="rounded-lg p-1.5 text-cv-muted transition hover:bg-cv-secondary hover:text-cv-purple"
              aria-label="Collapse sidebar"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        {renderNavLinks(false)}

        <div className="border-t border-cv-border p-3">
          {!collapsed && user && (
            <div className="mb-2.5 flex items-center gap-2.5 rounded-xl border border-cv-border bg-cv-bg p-2.5">
              <div className="brand-gradient flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white shadow-sm">
                {user.initials || 'U'}
              </div>
              <div className="min-w-0 leading-tight">
                <p className="truncate text-xs font-bold text-cv-text">{user.full_name}</p>
                <p className="truncate text-[10px] text-cv-muted">{user.email}</p>
              </div>
            </div>
          )}
          {collapsed && (
            <button
              onClick={() => setCollapsed(false)}
              className="mb-2 flex w-full items-center justify-center rounded-xl p-2 text-cv-muted hover:bg-cv-secondary hover:text-cv-purple"
              aria-label="Expand sidebar"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={handleLogout}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-cv-text-secondary transition hover:bg-rose-50 hover:text-rose-700 ${
              collapsed ? 'justify-center px-2' : ''
            }`}
            title={collapsed ? 'Logout' : undefined}
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#20213A]/35 backdrop-blur-sm animate-fade-in"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative flex w-[min(82vw,17rem)] max-w-full flex-col border-r border-cv-border bg-white shadow-card-hover">
            <div className="flex h-16 items-center justify-between border-b border-cv-border px-4">
              <Logo size="md" compact />
              <button
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-cv-muted hover:bg-cv-secondary hover:text-cv-text"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(true)}
            <div className="border-t border-cv-border p-3">
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-cv-text-secondary hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="h-[18px] w-[18px]" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top White Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-cv-border bg-white/95 px-3 shadow-nav backdrop-blur-md sm:gap-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-cv-text-secondary hover:bg-cv-secondary hover:text-cv-purple lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0 leading-tight">
              <h1 className="truncate text-base font-bold text-cv-text sm:text-lg">
                {getPageTitle(location.pathname)}
              </h1>
              <p className="hidden truncate text-[11px] font-medium text-cv-muted sm:block">
                CVGenius Career Workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {isDemo && (
              <span className="hidden items-center gap-1.5 rounded-full border border-cv-pink/25 bg-[#FDF0F9] px-3 py-1 text-[11px] font-bold text-[#B92E8C] sm:inline-flex">
                <Sparkles className="h-3 w-3" />
                Demo Account
              </span>
            )}
            <form onSubmit={handleQuickJump} className="relative hidden md:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cv-muted" />
              <input
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Jump to tool or resume..."
                className="w-44 rounded-xl border border-cv-border bg-cv-bg py-1.5 pl-9 pr-3 text-xs text-cv-text placeholder-cv-muted transition focus:border-cv-purple focus:bg-white focus:outline-none focus:ring-4 focus:ring-cv-purple/10 lg:w-64"
              />
            </form>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((v) => !v)
                  setUserMenuOpen(false)
                }}
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-cv-border bg-white text-cv-text-secondary transition hover:border-cv-purple/40 hover:bg-cv-secondary hover:text-cv-purple"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
              </button>
              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setNotifOpen(false)} />
                  <div className="card fixed left-4 right-4 top-[4.5rem] z-20 p-4 animate-fade-up sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-72">
                    <p className="text-xs font-bold uppercase tracking-wider text-cv-text">
                      Notifications
                    </p>
                    <p className="mt-2.5 text-sm text-cv-text-secondary">
                      Your recent uploads, completed analyses, and saved reports appear inside Overview and Analysis History.
                    </p>
                    <button
                      onClick={() => {
                        setNotifOpen(false)
                        navigate('/dashboard/history')
                      }}
                      className="btn-secondary mt-3 w-full py-1.5 text-xs"
                    >
                      View Analysis History
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* User Menu */}
            <div className="relative">
              <button
                onClick={() => {
                  setUserMenuOpen((v) => !v)
                  setNotifOpen(false)
                }}
                className="flex items-center gap-2.5 rounded-xl border border-cv-border bg-white px-2 py-1.5 transition hover:border-cv-purple/40 hover:bg-cv-bg"
              >
                <div className="brand-gradient flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold text-white">
                  {user?.initials || 'U'}
                </div>
                <span className="hidden max-w-[120px] truncate text-xs font-semibold text-cv-text sm:block">
                  {user?.full_name || 'User'}
                </span>
              </button>
              {userMenuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setUserMenuOpen(false)} />
                  <div className="card fixed left-4 right-4 top-[4.5rem] z-20 p-2 animate-fade-up sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-56">
                    <div className="border-b border-cv-border px-3 py-2">
                      <p className="truncate text-sm font-bold text-cv-text">{user?.full_name}</p>
                      <p className="truncate text-xs text-cv-text-secondary">{user?.email}</p>
                    </div>
                    <button
                      onClick={() => {
                        setUserMenuOpen(false)
                        navigate('/dashboard/settings')
                      }}
                      className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-cv-text-secondary hover:bg-cv-secondary hover:text-cv-purple"
                    >
                      <Settings className="h-4 w-4" />
                      Settings
                    </button>
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-rose-700 hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8 animate-fade-in">
          {isDemo && (
            <div className="mb-5 flex flex-col justify-between gap-3 rounded-2xl border border-cv-purple/25 bg-gradient-to-r from-[#F1EEFF] via-white to-[#FDF0F9] px-4 py-3 text-xs shadow-sm sm:flex-row sm:items-center sm:px-5">
              <div className="flex items-start gap-2.5 sm:items-center">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-cv-pink shadow-sm">
                  <Sparkles className="h-4 w-4" />
                </span>
                <p className="leading-relaxed text-cv-text-secondary">
                  <strong className="font-bold text-cv-text">Demo Account (Alex Johnson • demo@cvgenius.com):</strong>{' '}
                  You are exploring clearly labelled sample data. Editing/uploading is restricted in demo mode.
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await logout()
                  navigate('/signup', { replace: true })
                }}
                className="btn-primary shrink-0 py-1.5 px-4 text-xs"
              >
                Create Free Account
              </button>
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  )
}
