import { AlertTriangle, Check, Copy, Eye, EyeOff, KeyRound, Lock, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import InterventionCard from '../components/InterventionCard'
import ScanHistory from '../components/ScanHistory'
import { Button, Card, ErrorNote, Gauge, Input, PageHeader, ProgressBar } from '../components/ui'
import { api } from '../lib/api'

const WORDS = 'amber anchor apple arrow atlas badge bamboo beacon birch blossom canyon carbon cedar cobalt comet copper coral cosmos crystal delta ember falcon fern forest galaxy garnet glacier granite harbor hazel horizon indigo iris jade jasmine juniper kayak lagoon lantern lemon lotus maple marble meadow meteor mint nebula nectar oasis ocean olive onyx orbit orchid otter pebble pepper phoenix pine planet prism quartz quill raven reef ripple river ruby saffron sage sapphire shadow sierra silver spruce summit sunset tango thunder tiger topaz tulip tundra valley velvet violet walnut willow zephyr'.split(' ')

function generatePassphrase() {
  const rnd = new Uint32Array(6)
  crypto.getRandomValues(rnd)
  const words = Array.from(rnd.slice(0, 4), (n) => WORDS[n % WORDS.length])
  words[rnd[4] % 4] = words[rnd[4] % 4].replace(/^./, (c) => c.toUpperCase())
  return `${words.join('-')}-${rnd[5] % 90 + 10}`
}

export default function PasswordAnalyzer() {
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [breaches, setBreaches] = useState(true)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [suggestion, setSuggestion] = useState('')
  const [copied, setCopied] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!password) return
    setError('')
    setLoading(true)
    try {
      setData(await api('/analyze/password', { method: 'POST', body: { password, check_breaches: breaches } }))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const copy = async () => {
    await navigator.clipboard.writeText(suggestion)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const r = data?.result
  return (
    <>
      <PageHeader icon={KeyRound} title="Password Analyzer" subtitle="Measure password strength, estimate crack time and check known breaches privately." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <form onSubmit={submit} className="space-y-4">
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-500" />
                <Input type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter a password to test"
                  className="pr-11 pl-10 font-mono" autoComplete="off" spellCheck={false} />
                <button type="button" onClick={() => setShow(!show)} className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:text-white" aria-label="Toggle visibility">
                  {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              <label className="flex items-start gap-2 text-sm text-slate-400">
                <input type="checkbox" checked={breaches} onChange={(e) => setBreaches(e.target.checked)} className="mt-0.5 accent-cyan-500" />
                <span>Check against known data breaches (Have I Been Pwned, k-anonymity: your password is never sent or stored)</span>
              </label>
              <ErrorNote error={error} />
              <Button type="submit" loading={loading}>Analyze password</Button>
            </form>
          </Card>

          {data?.intervention && <InterventionCard key={data.intervention.id} intervention={data.intervention} />}

          {r && (
            <Card>
              <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
                <Gauge value={r.strength_score} invert sublabel="strength" />
                <div className="w-full flex-1 space-y-5">
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <h2 className="text-lg font-semibold text-white capitalize">{r.label}</h2>
                      <span className="text-sm text-slate-400">{r.entropy_bits} bits entropy</span>
                    </div>
                    <ProgressBar value={r.strength_score} invert />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <Stat label="Time to crack" value={r.crack_time} />
                    <Stat label="Length" value={`${r.length} chars`} />
                    <Stat label="Breaches"
                      value={r.breach_count == null ? 'Not checked' : r.breach_count ? r.breach_count.toLocaleString() : 'None found'}
                      tone={r.breach_count ? 'text-rose-300' : r.breach_count === 0 ? 'text-emerald-300' : ''} />
                  </div>
                  {r.issues.length > 0 && (
                    <div>
                      <p className="mb-2 text-xs font-semibold tracking-wider text-slate-500 uppercase">Weaknesses</p>
                      <ul className="space-y-1.5">
                        {r.issues.map((i) => (
                          <li key={i} className="flex gap-2 text-sm text-rose-200"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-rose-400" /> {i}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div>
                    <p className="mb-2 text-xs font-semibold tracking-wider text-slate-500 uppercase">Suggestions</p>
                    <ul className="space-y-1.5">
                      {r.suggestions.map((s) => (
                        <li key={s} className="flex gap-2 text-sm text-slate-300"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-400" /> {s}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <h3 className="flex items-center gap-2 font-semibold text-white"><ShieldAlert className="size-4 text-cyan-400" /> Passphrase generator</h3>
            <p className="mt-1 text-sm text-slate-400">Random words are easy to remember and hard to crack. Generated locally in your browser.</p>
            <div className="mt-4 flex min-h-12 items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2">
              <span className="font-mono text-sm break-all text-cyan-200">{suggestion || '—'}</span>
              {suggestion && (
                <button onClick={copy} className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:text-white" aria-label="Copy">
                  {copied ? <Check className="size-4 text-emerald-400" /> : <Copy className="size-4" />}
                </button>
              )}
            </div>
            <div className="mt-3 flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => setSuggestion(generatePassphrase())}><RefreshCw className="size-4" /> Generate</Button>
              {suggestion && <Button variant="ghost" onClick={() => setPassword(suggestion)}>Test it</Button>}
            </div>
          </Card>
          <ScanHistory type="password" refreshKey={data?.scan?.id} />
        </div>
      </div>
    </>
  )
}

function Stat({ label, value, tone = '' }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`mt-0.5 font-semibold text-slate-100 ${tone}`}>{value}</p>
    </div>
  )
}
