import { Mail, ScanSearch } from 'lucide-react'
import { useState } from 'react'
import AnalysisResult from '../components/AnalysisResult'
import ScanHistory from '../components/ScanHistory'
import { Button, Card, ErrorNote, Field, Input, PageHeader, Textarea, VerdictBadge } from '../components/ui'
import { api } from '../lib/api'

const SAMPLE = {
  sender: 'security@paypal-account-alerts.com',
  subject: 'URGENT: Your account has been suspended',
  body: `Dear Customer,

We detected unusual activity on your account. Your account will be closed within 24 hours unless you verify your account immediately.

Click here to confirm your identity: http://paypal.com.secure-verify.xyz/login

Please also review the attached invoice.zip.

PayPal Security Team`,
}

export default function PhishingDetector() {
  const [form, setForm] = useState({ sender: '', subject: '', body: '' })
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      setData(await api('/analyze/email', { method: 'POST', body: form }))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <PageHeader icon={Mail} title="Phishing Detector" subtitle="Paste a suspicious email or message to detect social engineering, spoofing and malicious links." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <form onSubmit={submit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Sender (optional)"><Input value={form.sender} onChange={set('sender')} placeholder="name@domain.com" /></Field>
                <Field label="Subject (optional)"><Input value={form.subject} onChange={set('subject')} placeholder="Subject line" /></Field>
              </div>
              <Field label="Message body">
                <Textarea required rows={8} value={form.body} onChange={set('body')} placeholder="Paste the full message, including any links..." />
              </Field>
              <ErrorNote error={error} />
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button type="submit" loading={loading}><ScanSearch className="size-4" /> Analyze message</Button>
                <Button type="button" variant="secondary" onClick={() => setForm(SAMPLE)}>Load phishing sample</Button>
              </div>
            </form>
          </Card>
          <AnalysisResult data={data} title={data?.result?.verdict === 'safe' ? 'Looks legitimate' : 'Possible phishing'}>
            {data?.result?.links?.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold tracking-wider text-slate-500 uppercase">Links found</p>
                <ul className="space-y-1.5">
                  {data.result.links.map((l) => (
                    <li key={l.url} className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/50 px-3 py-2">
                      <span className="truncate font-mono text-xs text-slate-300">{l.url}</span>
                      <VerdictBadge verdict={l.verdict} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </AnalysisResult>
        </div>
        <ScanHistory type="email" refreshKey={data?.scan?.id} />
      </div>
    </>
  )
}
