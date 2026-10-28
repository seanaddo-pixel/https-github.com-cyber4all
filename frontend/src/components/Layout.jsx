import {
  Activity, BellRing, Bot, ClipboardCheck, KeyRound, LayoutDashboard, Link2, LogOut, Mail, Menu, Radar, ShieldCheck, X,
} from 'lucide-react'
import { Suspense, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { LoadingBlock, cx } from './ui'

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/posture', label: 'Security Posture', icon: ClipboardCheck },
  { section: 'Threat Analysis' },
  { to: '/url', label: 'URL Analyzer', icon: Link2 },
  { to: '/phishing', label: 'Phishing Detector', icon: Mail },
  { to: '/password', label: 'Password Analyzer', icon: KeyRound },
  { to: '/context', label: 'Context Checks', icon: Radar },
  { section: 'Guidance' },
  { to: '/interventions', label: 'Interventions', icon: BellRing },
  { to: '/insights', label: 'Behavioral Insights', icon: Activity },
  { to: '/assistant', label: 'Security Assistant', icon: Bot },
]

const MOBILE_TABS = [['/', 'Home'], ['/url', 'URL'], ['/interventions', 'Alerts'], ['/assistant', 'Assistant'], ['/posture', 'Posture']]
  .map(([to, short]) => ({ ...NAV.find((n) => n.to === to), short }))

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="rounded-xl bg-gradient-to-br from-cyan-400 to-emerald-400 p-1.5 shadow-lg shadow-cyan-500/20">
        <ShieldCheck className="size-5 text-slate-950" strokeWidth={2.5} />
      </div>
      <div className="leading-tight">
        <p className="font-semibold text-white">Cyber4All</p>
        <p className="text-[10px] font-medium tracking-[0.2em] text-cyan-400 uppercase">Agent</p>
      </div>
    </div>
  )
}

function NavItems({ onNavigate }) {
  return (
    <nav className="space-y-1">
      {NAV.map((item) =>
        item.section ? (
          <p key={item.section} className="px-3 pt-5 pb-1 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">{item.section}</p>
        ) : (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cx('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                isActive ? 'bg-cyan-500/10 text-cyan-300 ring-1 ring-cyan-500/20' : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100')
            }
          >
            <item.icon className="size-[18px]" />
            {item.label}
          </NavLink>
        ),
      )}
    </nav>
  )
}

function UserBox() {
  const { user, logout } = useAuth()
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500/30 to-emerald-500/30 font-semibold text-cyan-200">
        {user?.full_name?.[0]?.toUpperCase()}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-white">{user?.full_name}</p>
        <p className="truncate text-xs text-slate-500">{user?.email}</p>
      </div>
      <button onClick={logout} title="Sign out" className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-rose-300">
        <LogOut className="size-4" />
      </button>
    </div>
  )
}

export default function Layout() {
  const [open, setOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  return (
    <div className="min-h-screen lg:pl-72">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-72 flex-col border-r border-slate-800/80 bg-slate-950/80 p-5 backdrop-blur lg:flex">
        <Logo />
        <div className="mt-4 flex-1 overflow-y-auto"><NavItems /></div>
        <UserBox />
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800/80 bg-slate-950/85 px-4 py-3 backdrop-blur lg:hidden">
        <Logo />
        <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-slate-300 hover:bg-slate-800" aria-label="Open menu">
          <Menu className="size-6" />
        </button>
      </header>

      {/* Mobile drawer */}
      <div className={cx('fixed inset-0 z-40 lg:hidden', open ? 'pointer-events-auto' : 'pointer-events-none')}>
        <div className={cx('absolute inset-0 bg-black/60 transition-opacity', open ? 'opacity-100' : 'opacity-0')} onClick={() => setOpen(false)} />
        <aside className={cx('absolute inset-y-0 right-0 flex w-[85%] max-w-xs flex-col border-l border-slate-800 bg-slate-950 p-5 transition-transform', open ? 'translate-x-0' : 'translate-x-full')}>
          <div className="flex items-center justify-between">
            <Logo />
            <button onClick={() => setOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-800" aria-label="Close menu">
              <X className="size-5" />
            </button>
          </div>
          <div className="mt-2 flex-1 overflow-y-auto"><NavItems onNavigate={() => setOpen(false)} /></div>
          <UserBox />
        </aside>
      </div>

      <main className="mx-auto max-w-6xl px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pt-10 lg:pb-12">
        <Suspense fallback={<LoadingBlock />}>
          <Outlet />
        </Suspense>
      </main>

      {/* Mobile bottom tabs */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-800 bg-slate-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {MOBILE_TABS.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end}
            className={({ isActive }) => cx('flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium', isActive ? 'text-cyan-300' : 'text-slate-500')}>
            <t.icon className="size-5" />
            {t.short}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
