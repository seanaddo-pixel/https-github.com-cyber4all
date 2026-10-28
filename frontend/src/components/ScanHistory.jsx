import { History } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { Card, EmptyState, VerdictBadge, timeAgo } from './ui'

export default function ScanHistory({ type, refreshKey, title = 'Recent checks' }) {
  const [items, setItems] = useState(null)

  useEffect(() => {
    api(`/analyze/history?scan_type=${type}&limit=8`).then(setItems).catch(() => setItems([]))
  }, [type, refreshKey])

  return (
    <Card>
      <h3 className="mb-3 flex items-center gap-2 font-semibold text-white"><History className="size-4 text-slate-400" /> {title}</h3>
      {items && !items.length ? (
        <EmptyState title="No checks yet" />
      ) : (
        <ul className="divide-y divide-slate-800">
          {(items || []).map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate font-mono text-sm text-slate-200">{s.target.split('\n')[0]}</p>
                <p className="text-xs text-slate-500">{timeAgo(s.created_at)} · risk {s.risk_score}</p>
              </div>
              <VerdictBadge verdict={s.verdict} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
