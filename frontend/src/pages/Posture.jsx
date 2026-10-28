import { ArrowLeft, ArrowRight, CheckCircle2, ClipboardCheck, RotateCcw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer } from 'recharts'
import { Button, Card, ErrorNote, Gauge, LevelBadge, LoadingBlock, PageHeader, ProgressBar, cx } from '../components/ui'
import { api } from '../lib/api'

export default function Posture() {
  const [questions, setQuestions] = useState(null)
  const [latest, setLatest] = useState(undefined)
  const [taking, setTaking] = useState(false)
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([api('/posture/questions'), api('/posture/latest')]).then(([q, l]) => {
      setQuestions(q)
      setLatest(l)
      setTaking(!l)
    })
  }, [])

  if (!questions || latest === undefined) return <LoadingBlock />

  const q = questions[step]
  const choose = (value) => {
    setAnswers({ ...answers, [q.id]: value })
    if (step < questions.length - 1) setTimeout(() => setStep((s) => s + 1), 180)
  }

  const submit = async () => {
    setSaving(true)
    setError('')
    try {
      setLatest(await api('/posture/assessments', { method: 'POST', body: { answers } }))
      setTaking(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const retake = () => {
    setAnswers(latest?.answers || {})
    setStep(0)
    setTaking(true)
  }

  return (
    <>
      <PageHeader icon={ClipboardCheck} title="Security Posture Profiler" subtitle="Assess your security habits across 5 areas. Your profile personalises every intervention.">
        {!taking && <Button variant="secondary" onClick={retake}><RotateCcw className="size-4" /> Retake assessment</Button>}
      </PageHeader>

      {taking ? (
        <Card className="mx-auto max-w-2xl">
          <div className="mb-6">
            <div className="mb-2 flex justify-between text-xs text-slate-400">
              <span className="font-medium text-cyan-400">{q.category}</span>
              <span>Question {step + 1} of {questions.length}</span>
            </div>
            <ProgressBar value={((step + 1) / questions.length) * 100} invert />
          </div>
          <h2 className="mb-5 text-lg font-semibold text-white sm:text-xl">{q.question}</h2>
          <div className="space-y-2.5">
            {q.options.map((o) => (
              <button key={o.value} onClick={() => choose(o.value)}
                className={cx('flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-sm transition',
                  answers[q.id] === o.value ? 'border-cyan-500 bg-cyan-500/10 text-white' : 'border-slate-700 bg-slate-950/40 text-slate-300 hover:border-slate-500')}>
                <span className={cx('flex size-5 shrink-0 items-center justify-center rounded-full border', answers[q.id] === o.value ? 'border-cyan-400 bg-cyan-400' : 'border-slate-600')}>
                  {answers[q.id] === o.value && <CheckCircle2 className="size-4 text-slate-950" />}
                </span>
                {o.label}
              </button>
            ))}
          </div>
          <div className="mt-6"><ErrorNote error={error} /></div>
          <div className="mt-4 flex items-center justify-between gap-2">
            <Button variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}><ArrowLeft className="size-4" /> Back</Button>
            {step === questions.length - 1 ? (
              <Button onClick={submit} loading={saving} disabled={Object.keys(answers).length < questions.length}>See my results</Button>
            ) : (
              <Button variant="secondary" disabled={!answers[q.id]} onClick={() => setStep(step + 1)}>Next <ArrowRight className="size-4" /></Button>
            )}
          </div>
          {latest && <button onClick={() => setTaking(false)} className="mt-4 w-full text-center text-sm text-slate-500 hover:text-slate-300">Cancel</button>}
        </Card>
      ) : (
        <Results a={latest} />
      )}
    </>
  )
}

function Results({ a }) {
  const radar = Object.entries(a.category_scores).map(([k, v]) => ({ category: k.replace(' Security', '').replace('Threat ', ''), score: v }))
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="flex flex-col items-center justify-center gap-3">
        <Gauge value={a.score} invert sublabel="/ 100" size={170} />
        <p className="text-sm text-slate-400">Posture score</p>
        <LevelBadge level={a.risk_level} />
        <p className="text-xs text-slate-500">Assessed {new Date(a.created_at).toLocaleDateString()}</p>
      </Card>
      <Card className="lg:col-span-2">
        <h3 className="mb-2 font-semibold text-white">Category breakdown</h3>
        <div className="grid items-center gap-4 sm:grid-cols-2">
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radar} outerRadius="70%">
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey="category" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                <Radar isAnimationActive={false} dataKey="score" stroke="#22d3ee" fill="#22d3ee" fillOpacity={0.25} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-3">
            {Object.entries(a.category_scores).map(([k, v]) => (
              <div key={k}>
                <div className="mb-1 flex justify-between text-sm"><span className="text-slate-300">{k}</span><span className="text-slate-400">{v}%</span></div>
                <ProgressBar value={v} invert />
              </div>
            ))}
          </div>
        </div>
      </Card>
      <Card className="lg:col-span-3">
        <h3 className="mb-4 font-semibold text-white">Personalised recommendations</h3>
        {a.recommendations.length === 0 ? (
          <p className="flex items-center gap-2 text-emerald-300"><CheckCircle2 className="size-5" /> Excellent - no gaps found. Keep it up!</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {a.recommendations.map((r) => (
              <div key={r.question_id} className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                <div className="mb-1.5 flex items-center gap-2">
                  <LevelBadge level={r.priority} />
                  <span className="text-xs text-slate-500">{r.category}</span>
                </div>
                <p className="text-sm text-slate-300">{r.text}</p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
