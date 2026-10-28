import { Activity, Brain, Gauge as GaugeIcon, Lightbulb, MessageSquareWarning } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card, EmptyState, Gauge, LoadingBlock, PageHeader, tooltipStyle } from '../components/ui'
import { api } from '../lib/api'

const TONE = { standard: 'Standard', firm: 'Firm (frequent risk-taking detected)', brief: 'Brief (you consistently act safely)' }

export default function Insights() {
  const [d, setD] = useState(null)
  useEffect(() => {
    api('/insights').then(setD)
  }, [])
  if (!d) return <LoadingBlock />

  const rs = d.response_stats
  const responses = [
    { name: 'Followed', value: rs.followed, fill: '#10b981' },
    { name: 'Proceeded', value: rs.proceeded, fill: '#f43f5e' },
    { name: 'Dismissed', value: rs.dismissed, fill: '#64748b' },
    { name: 'Pending', value: rs.pending, fill: '#22d3ee' },
  ]
  const activity = d.activity.map((a) => ({ ...a, label: a.date.slice(5) }))

  return (
    <>
      <PageHeader icon={Activity} title="Behavioral Insights" subtitle="The Behavioral Learning Module adapts your protection based on how you respond to risk." />
      <div className="grid gap-6 md:grid-cols-3">
        <Card className="flex flex-col items-center justify-center gap-2">
          <Gauge value={d.safety_behavior_score} invert sublabel="/ 100" size={160} />
          <p className="text-sm text-slate-300">Safe behaviour score</p>
        </Card>
        <Card className="space-y-4 md:col-span-2">
          <h3 className="flex items-center gap-2 font-semibold text-white"><Brain className="size-4 text-violet-400" /> Adaptive engine state</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat icon={GaugeIcon} label="Intervention threshold" value={`Risk ≥ ${d.adaptive_threshold}`} hint="Lower = more sensitive" />
            <Stat icon={MessageSquareWarning} label="Warning tone" value={TONE[d.intervention_tone].split(' (')[0]} hint={TONE[d.intervention_tone].split(' (')[1]?.replace(')', '')} />
            <Stat icon={Activity} label="Compliance rate" value={rs.compliance_rate != null ? `${rs.compliance_rate}%` : '—'} hint={`${rs.total} interventions (90 days)`} />
          </div>
          <div className="space-y-2">
            {d.observations.map((o) => (
              <p key={o} className="flex gap-2 rounded-xl bg-slate-950/50 px-3 py-2.5 text-sm text-slate-300"><Lightbulb className="mt-0.5 size-4 shrink-0 text-amber-300" />{o}</p>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <h3 className="mb-3 font-semibold text-white">Activity (30 days)</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activity}>
                <defs>
                  <linearGradient id="gScans" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#22d3ee" stopOpacity={0.4} /><stop offset="100%" stopColor="#22d3ee" stopOpacity={0} /></linearGradient>
                  <linearGradient id="gThreats" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#f43f5e" stopOpacity={0.4} /><stop offset="100%" stopColor="#f43f5e" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid stroke="#1e293b" vertical={false} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} interval={6} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} width={28} />
                <Tooltip {...tooltipStyle} />
                <Area isAnimationActive={false} type="monotone" dataKey="scans" name="Checks" stroke="#22d3ee" fill="url(#gScans)" strokeWidth={2} />
                <Area isAnimationActive={false} type="monotone" dataKey="threats" name="Threats" stroke="#f43f5e" fill="url(#gThreats)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <h3 className="mb-3 font-semibold text-white">How you respond to warnings</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={responses} layout="vertical" margin={{ left: 10 }}>
                <XAxis type="number" allowDecimals={false} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" axisLine={false} tickLine={false} width={80} />
                <Tooltip {...tooltipStyle} />
                <Bar isAnimationActive={false} dataKey="value" radius={[0, 6, 6, 0]}>
                  {responses.map((r) => <Cell key={r.name} fill={r.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <h3 className="mb-3 font-semibold text-white">Most common threat patterns</h3>
          {d.top_threat_patterns.length ? (
            <ul className="space-y-2.5">
              {d.top_threat_patterns.map((p) => (
                <li key={p.pattern} className="flex items-center gap-3">
                  <div className="flex-1">
                    <div className="mb-1 flex justify-between text-sm"><span className="text-slate-300">{p.pattern}</span><span className="text-slate-500">{p.count}</span></div>
                    <div className="h-1.5 rounded-full bg-slate-800"><div className="h-full rounded-full bg-rose-400" style={{ width: `${(p.count / d.top_threat_patterns[0].count) * 100}%` }} /></div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No threats detected yet" />
          )}
        </Card>
        <Card>
          <h3 className="mb-3 font-semibold text-white">Risk by activity type</h3>
          {Object.keys(d.scans_by_type).length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-xs text-slate-500"><th className="pb-2">Type</th><th className="pb-2">Checks</th><th className="pb-2">Risky</th><th className="pb-2">Avg risk</th></tr></thead>
                <tbody className="divide-y divide-slate-800">
                  {Object.entries(d.scans_by_type).map(([k, v]) => (
                    <tr key={k} className="text-slate-300"><td className="py-2 capitalize">{k}</td><td>{v.total}</td><td>{v.risky}</td><td>{v.avg_risk}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="No activity yet" />
          )}
        </Card>
      </div>
    </>
  )
}

function Stat({ icon: Icon, label, value, hint }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3">
      <p className="flex items-center gap-1.5 text-xs text-slate-500"><Icon className="size-3.5" />{label}</p>
      <p className="mt-1 font-semibold text-white">{value}</p>
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  )
}
