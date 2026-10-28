import { BellRing } from 'lucide-react'
import { useEffect, useState } from 'react'
import InterventionCard from '../components/InterventionCard'
import { Card, EmptyState, LoadingBlock, PageHeader, cx } from '../components/ui'
import { api } from '../lib/api'

const FILTERS = [
  { id: '', label: 'All' },
  { id: 'pending', label: 'Needs response' },
  { id: 'responded', label: 'Responded' },
]
const KINDS = { suspicious_url: 'Suspicious URL', phishing_warning: 'Phishing', weak_password: 'Weak password', unsafe_download: 'Unsafe download', public_wifi: 'Public Wi-Fi' }

export default function Interventions() {
  const [filter, setFilter] = useState('')
  const [kind, setKind] = useState('')
  const [items, setItems] = useState(null)

  useEffect(() => {
    api(`/interventions${filter ? `?status=${filter}` : ''}`).then(setItems)
  }, [filter])

  const shown = (items || []).filter((i) => !kind || i.kind === kind)
  return (
    <>
      <PageHeader icon={BellRing} title="Intervention History"
        subtitle="Just-in-time warnings raised by the Context-Aware Intervention Engine. Your responses train the Behavioral Learning Module." />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/60 p-1">
          {FILTERS.map((f) => (
            <button key={f.id} onClick={() => { if (f.id !== filter) { setItems(null); setFilter(f.id) } }}
              className={cx('rounded-lg px-3 py-1.5 text-sm whitespace-nowrap', filter === f.id ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white')}>
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {['', ...Object.keys(KINDS)].map((k) => (
            <button key={k} onClick={() => setKind(k)}
              className={cx('rounded-full px-3 py-1 text-xs whitespace-nowrap ring-1', kind === k ? 'bg-cyan-500/15 text-cyan-300 ring-cyan-500/40' : 'text-slate-400 ring-slate-700 hover:text-white')}>
              {k ? KINDS[k] : 'All types'}
            </button>
          ))}
        </div>
      </div>
      {!items ? (
        <LoadingBlock />
      ) : shown.length ? (
        <div className="space-y-4">{shown.map((i) => <InterventionCard key={i.id} intervention={i} />)}</div>
      ) : (
        <Card><EmptyState icon={BellRing} title="Nothing here">Interventions are raised automatically when an analysis detects risk.</EmptyState></Card>
      )}
    </>
  )
}
