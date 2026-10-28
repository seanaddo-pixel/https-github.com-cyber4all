import { Activity, AlertTriangle, ArrowRight, BellRing, ClipboardCheck, Download, KeyRound, LayoutDashboard, Link2, Mail, ScanSearch, ShieldAlert, Wifi } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import InterventionCard from '../components/InterventionCard'
import { Card, EmptyState, ErrorNote, Gauge, LevelBadge, LoadingBlock, PageHeader, ProgressBar, VerdictBadge, timeAgo, tooltipStyle } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'

const TYPE_META = {
  url: { label: 'URLs', icon: Link2, to: '/url' },
  email: { label: 'Emails', icon: Mail, to: '/phishing' },
  password: { label: 'Passwords', icon: KeyRound, to: '/password' },
  download: { label: 'Downloads', icon: Download, to: '/context' },
  wifi: { label: 'Wi-Fi', icon: Wifi, to: '/context' },
}
const VERDICT_COLORS = { safe: '#10b981', suspicious: '#f59e0b', dangerous: '#f43f5e' }

export default function Dashboard() {
  const { user } = useAuth()
  const [d, setD] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api('/dashboard').then(setD).catch((e) => setError(e.message))
  }, [])

  if (error) return <ErrorNote error={error} />
  if (!d) return <LoadingBlock />

  const pie = Object.entries(d.verdicts).filter(([, v]) => v).map(([k, v]) => ({ name: k, value: v }))
  const bars = Object.entries(d.scans_by_type).map(([k, v]) => ({ name: TYPE_META[k].label, value: v }))

  return (
    <>
      <PageHeader icon={LayoutDashboard} title={`Hi, ${user.full_name.split(' ')[0]}`} subtitle="Your cybersecurity risk overview for the last 30 days." />

      {!d.posture && (
        <Link to="/posture" className="mb-6 flex items-center gap-4 rounded-2xl border border-cyan-500/30 bg-gradient-to-r from-cyan-500/10 to-emerald-500/10 p-4 transition hover:border-cyan-400/60">
          <ClipboardCheck className="size-8 shrink-0 text-cyan-400" />
          <div className="flex-1">
            <p className="font-semibold text-white">Start your Security Posture Assessment</p>
            <p className="text-sm text-slate-400">13 quick questions to personalise your protection.</p>
          </div>
          <ArrowRight className="size-5 text-cyan-400" />
        </Link>
      )}

      <div className="grid gap-4 sm:gap-6 md:grid-cols-3">
        <Card className="flex flex-col items-center justify-center gap-2">
          <Gauge value={d.overall_risk} sublabel="overall risk" size={160} />
          <LevelBadge level={d.overall_level} />
          <p className="text-center text-xs text-slate-500">Combines posture, exposure & behaviour</p>
        </Card>
        <Card className="space-y-5">
          <ScoreRow icon={ClipboardCheck} label="Posture score" value={d.posture?.score} to="/posture" />
          <ScoreRow icon={Activity} label="Safe behaviour score" value={d.behavior_score} to="/insights" />
          <div className="grid grid-cols-2 gap-3 pt-1">
            <MiniStat icon={ScanSearch} label="Checks run" value={d.totals.scans} />
            <MiniStat icon={AlertTriangle} label="Threats found" value={d.totals.threats_detected} tone="text-amber-300" />
            <MiniStat icon={ShieldAlert} label="Dangerous" value={d.totals.dangerous} tone="text-rose-300" />
            <MiniStat icon={BellRing} label="Pending alerts" value={d.totals.pending_interventions} tone="text-cyan-300" />
          </div>
        </Card>
        <Card>
          <h3 className="mb-2 font-semibold text-white">Threat verdicts</h3>
          {pie.length ? (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie isAnimationActive={false} data={pie} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="85%" paddingAngle={3} stroke="none">
                    {pie.map((p) => <Cell key={p.name} fill={VERDICT_COLORS[p.name]} />)}
                  </Pie>
                  <Tooltip {...tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState icon={ScanSearch} title="No checks yet">Run your first analysis below.</EmptyState>
          )}
          <div className="flex justify-center gap-4 text-xs">
            {Object.entries(d.verdicts).map(([k, v]) => (
              <span key={k} className="flex items-center gap-1.5 text-slate-400 capitalize"><span className="size-2 rounded-full" style={{ background: VERDICT_COLORS[k] }} />{k} {v}</span>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {Object.entries(TYPE_META).map(([k, m]) => (
          <Link key={k} to={m.to} className="group flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-3.5 transition hover:border-cyan-500/40">
            <m.icon className="size-5 text-cyan-400" />
            <div>
              <p className="text-sm font-medium text-slate-200 group-hover:text-white">Check {m.label.toLowerCase()}</p>
              <p className="text-xs text-slate-500">{d.scans_by_type[k]} this month</p>
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold text-white">Recent interventions</h3>
            <Link to="/interventions" className="text-sm text-cyan-400 hover:text-cyan-300">View all</Link>
          </div>
          {d.recent_interventions.length ? (
            <div className="space-y-3">{d.recent_interventions.map((i) => <InterventionCard key={i.id} intervention={i} compact />)}</div>
          ) : (
            <EmptyState icon={BellRing} title="No interventions yet">Warnings appear here when Cyber4All detects risk.</EmptyState>
          )}
        </Card>
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <h3 className="mb-3 font-semibold text-white">Top recommendations</h3>
            <ul className="space-y-3">
              {d.recommendations.map((r, i) => (
                <li key={i} className="flex gap-3">
                  <span className={`mt-1.5 size-2 shrink-0 rounded-full ${r.priority === 'high' ? 'bg-rose-400' : 'bg-amber-400'}`} />
                  <p className="text-sm text-slate-300">{r.text}</p>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <h3 className="mb-2 font-semibold text-white">Checks by type</h3>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bars}>
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <Tooltip {...tooltipStyle} />
                  <Bar isAnimationActive={false} dataKey="value" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </div>

      {d.recent_scans.length > 0 && (
        <Card className="mt-6">
          <h3 className="mb-3 font-semibold text-white">Latest activity</h3>
          <ul className="divide-y divide-slate-800">
            {d.recent_scans.map((s) => {
              const M = TYPE_META[s.scan_type]
              return (
                <li key={s.id} className="flex items-center gap-3 py-2.5">
                  <M.icon className="size-4 shrink-0 text-slate-500" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-sm text-slate-200">{s.target.split('\n')[0]}</p>
                    <p className="text-xs text-slate-500">{timeAgo(s.created_at)}</p>
                  </div>
                  <VerdictBadge verdict={s.verdict} />
                </li>
              )
            })}
          </ul>
        </Card>
      )}
    </>
  )
}

function ScoreRow({ icon: Icon, label, value, to }) {
  return (
    <Link to={to} className="block">
      <div className="mb-1.5 flex items-center justify-between text-sm">
        <span className="flex items-center gap-2 text-slate-300"><Icon className="size-4 text-slate-500" />{label}</span>
        <span className="font-semibold text-white">{value ?? '—'}{value != null && <span className="text-slate-500">/100</span>}</span>
      </div>
      <ProgressBar value={value ?? 0} invert />
    </Link>
  )
}

function MiniStat({ icon: Icon, label, value, tone = 'text-white' }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-2.5">
      <p className="flex items-center gap-1.5 text-[11px] text-slate-500"><Icon className="size-3.5" />{label}</p>
      <p className={`text-xl font-bold ${tone}`}>{value}</p>
    </div>
  )
}
