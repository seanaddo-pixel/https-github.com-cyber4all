import { AlertTriangle, CheckCircle2, Loader2, ShieldAlert, ShieldCheck, Sparkles, XCircle } from 'lucide-react'

export const cx = (...c) => c.filter(Boolean).join(' ')

export function Card({ className, children, ...props }) {
  return (
    <div className={cx('rounded-2xl border border-slate-800 bg-slate-900/60 p-4 shadow-xl shadow-black/20 backdrop-blur sm:p-6', className)} {...props}>
      {children}
    </div>
  )
}

export function PageHeader({ icon: Icon, title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-start gap-3">
        {Icon && (
          <div className="rounded-xl bg-cyan-500/10 p-2.5 text-cyan-400 ring-1 ring-cyan-500/20">
            <Icon className="size-6" />
          </div>
        )}
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-400">{subtitle}</p>}
        </div>
      </div>
      {children}
    </div>
  )
}

export function Button({ variant = 'primary', loading, className, children, disabled, ...props }) {
  const styles = {
    primary: 'bg-cyan-500 text-slate-950 hover:bg-cyan-400 focus-visible:ring-cyan-400',
    secondary: 'bg-slate-800 text-slate-100 hover:bg-slate-700 ring-1 ring-slate-700 focus-visible:ring-slate-500',
    danger: 'bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30 hover:bg-rose-500/25',
    success: 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30 hover:bg-emerald-500/25',
    ghost: 'text-slate-300 hover:bg-slate-800 hover:text-white',
  }
  return (
    <button
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition focus:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50',
        styles[variant],
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  )
}

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-300">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  )
}

const inputCls =
  'w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-slate-100 placeholder-slate-500 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20'

export const Input = ({ className, ...p }) => <input className={cx(inputCls, className)} {...p} />
export const Textarea = ({ className, ...p }) => <textarea className={cx(inputCls, 'resize-y', className)} {...p} />
export const Select = ({ className, children, ...p }) => (
  <select className={cx(inputCls, 'appearance-none', className)} {...p}>
    {children}
  </select>
)

export const Spinner = ({ className }) => <Loader2 className={cx('size-6 animate-spin text-cyan-400', className)} />

export function LoadingBlock() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <Spinner className="size-8" />
    </div>
  )
}

export function ErrorNote({ error }) {
  if (!error) return null
  return (
    <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200">
      <XCircle className="mt-0.5 size-4 shrink-0" />
      <span>{error}</span>
    </div>
  )
}

const VERDICT = {
  safe: { cls: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30', icon: ShieldCheck, label: 'Safe' },
  suspicious: { cls: 'bg-amber-500/15 text-amber-300 ring-amber-500/30', icon: AlertTriangle, label: 'Suspicious' },
  dangerous: { cls: 'bg-rose-500/15 text-rose-300 ring-rose-500/30', icon: ShieldAlert, label: 'Dangerous' },
}
const LEVEL = {
  low: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  moderate: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
  medium: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
  high: 'bg-orange-500/15 text-orange-300 ring-orange-500/30',
  critical: 'bg-rose-500/15 text-rose-300 ring-rose-500/30',
}

export function Badge({ children, className }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1', className)}>{children}</span>
}

export function VerdictBadge({ verdict }) {
  const v = VERDICT[verdict] || VERDICT.suspicious
  return (
    <Badge className={v.cls}>
      <v.icon className="size-3.5" /> {v.label}
    </Badge>
  )
}

export const LevelBadge = ({ level }) => <Badge className={LEVEL[level] || LEVEL.moderate}>{level}</Badge>

export const riskColor = (score) => (score >= 60 ? '#f43f5e' : score >= 30 ? '#f59e0b' : '#10b981')
export const goodColor = (score) => riskColor(100 - score)

export function Gauge({ value, label, sublabel, invert = false, size = 140 }) {
  const color = invert ? goodColor(value) : riskColor(value)
  const r = 52
  const c = 2 * Math.PI * r
  const arc = c * 0.75
  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox="0 0 120 120" className="size-full rotate-[135deg]">
          <circle cx="60" cy="60" r={r} fill="none" stroke="rgb(30 41 59)" strokeWidth="10" strokeDasharray={`${arc} ${c}`} strokeLinecap="round" />
          <circle
            cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
            strokeDasharray={`${(arc * Math.max(0, Math.min(100, value))) / 100} ${c}`}
            style={{ transition: 'stroke-dasharray 0.8s ease', filter: `drop-shadow(0 0 6px ${color}66)` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold text-white">{value ?? '–'}</span>
          {sublabel && <span className="text-xs text-slate-400">{sublabel}</span>}
        </div>
      </div>
      {label && <span className="-mt-3 text-sm font-medium text-slate-300">{label}</span>}
    </div>
  )
}

export function ProgressBar({ value, invert = false }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${value}%`, background: invert ? goodColor(value) : riskColor(value) }} />
    </div>
  )
}

export function Findings({ findings = [] }) {
  if (!findings.length)
    return (
      <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 px-3.5 py-3 text-sm text-emerald-300">
        <CheckCircle2 className="size-4" /> No risk indicators detected.
      </div>
    )
  return (
    <ul className="space-y-2">
      {findings.map((f, i) => (
        <li key={i} className="flex gap-3 rounded-xl border border-slate-800 bg-slate-950/50 p-3">
          <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: f.weight ? riskColor(f.weight * 2) : '#10b981' }} />
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-100">{f.title}</p>
            <p className="text-sm break-words text-slate-400">{f.detail}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function AiSummary({ text }) {
  if (!text) return null
  return (
    <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-4">
      <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-violet-300 uppercase">
        <Sparkles className="size-3.5" /> AI analysis
      </p>
      <p className="text-sm whitespace-pre-line text-slate-200">{text}</p>
    </div>
  )
}

export function EmptyState({ icon: Icon, title, children }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
      {Icon && <Icon className="mb-3 size-10 text-slate-600" />}
      <p className="font-medium text-slate-300">{title}</p>
      {children && <div className="mt-1 text-sm text-slate-500">{children}</div>}
    </div>
  )
}

export const tooltipStyle = {
  contentStyle: { background: '#0f172a', border: '1px solid #334155', borderRadius: 12, color: '#e2e8f0' },
  itemStyle: { color: '#e2e8f0' },
  cursor: { fill: 'rgb(51 65 85 / 0.3)' },
}

export const timeAgo = (iso) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}
