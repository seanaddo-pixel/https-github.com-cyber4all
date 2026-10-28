import { AlertOctagon, Download, KeyRound, Link2, Mail, Wifi } from 'lucide-react'
import { useState } from 'react'
import { api } from '../lib/api'
import { Button, LevelBadge, cx, timeAgo } from './ui'

const ICONS = { suspicious_url: Link2, phishing_warning: Mail, weak_password: KeyRound, unsafe_download: Download, public_wifi: Wifi }
const BORDER = {
  critical: 'border-rose-500/40 bg-rose-500/5',
  high: 'border-orange-500/40 bg-orange-500/5',
  medium: 'border-amber-500/40 bg-amber-500/5',
  low: 'border-slate-700',
}
const RESPONSE_LABEL = { followed: 'You took the safe action', proceeded: 'You proceeded anyway', dismissed: 'Dismissed' }

export default function InterventionCard({ intervention, onUpdate, compact = false }) {
  const [item, setItem] = useState(intervention)
  const [busy, setBusy] = useState(null)
  const Icon = ICONS[item.kind] || AlertOctagon

  const respond = async (response) => {
    setBusy(response)
    try {
      const updated = await api(`/interventions/${item.id}/respond`, { method: 'POST', body: { response } })
      setItem(updated)
      onUpdate?.(updated)
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className={cx('rounded-2xl border p-4', BORDER[item.severity] || BORDER.low)}>
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-slate-900 p-2 ring-1 ring-slate-700">
          <Icon className="size-5 text-amber-300" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-white">{item.title}</h3>
            <LevelBadge level={item.severity} />
            <span className="text-xs text-slate-500">{timeAgo(item.created_at)}</span>
          </div>
          {item.context?.target && <p className="mt-0.5 truncate font-mono text-xs text-slate-500">{item.context.target}</p>}
          <p className={cx('mt-2 text-sm text-slate-300', compact && 'line-clamp-2')}>{item.message}</p>
          {!compact && (
            <ul className="mt-3 space-y-1.5">
              {item.actions.map((a) => (
                <li key={a} className="flex gap-2 text-sm text-slate-300">
                  <span className="text-cyan-400">→</span> {a}
                </li>
              ))}
            </ul>
          )}
          {item.user_response ? (
            <p className={cx('mt-3 text-xs font-medium', item.user_response === 'followed' ? 'text-emerald-400' : item.user_response === 'proceeded' ? 'text-rose-400' : 'text-slate-500')}>
              {RESPONSE_LABEL[item.user_response]}
            </p>
          ) : (
            !compact && (
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <Button variant="success" loading={busy === 'followed'} onClick={() => respond('followed')}>I'll stay safe</Button>
                <Button variant="danger" loading={busy === 'proceeded'} onClick={() => respond('proceeded')}>Proceed anyway</Button>
                <Button variant="ghost" loading={busy === 'dismissed'} onClick={() => respond('dismissed')}>Dismiss</Button>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  )
}
