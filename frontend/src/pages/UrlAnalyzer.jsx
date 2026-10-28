import { Globe, Link2, Search } from 'lucide-react'
import { useState } from 'react'
import AnalysisResult from '../components/AnalysisResult'
import ScanHistory from '../components/ScanHistory'
import { Button, Card, ErrorNote, Input, PageHeader } from '../components/ui'
import { api } from '../lib/api'

const EXAMPLES = ['https://github.com', 'http://paypa1-secure.verify-account.xyz/login', 'bit.ly/3xYz123', 'http://192.168.4.20/office365/signin.php']

export default function UrlAnalyzer() {
  const [url, setUrl] = useState('')
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const analyze = async (e, value = url) => {
    e?.preventDefault()
    if (!value.trim()) return
    setUrl(value)
    setError('')
    setLoading(true)
    try {
      setData(await api('/analyze/url', { method: 'POST', body: { url: value.trim() } }))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const vt = data?.result?.virustotal
  return (
    <>
      <PageHeader icon={Link2} title="URL Analyzer" subtitle="Check any link before you click it. Detects phishing, impersonation, and malicious patterns." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <form onSubmit={analyze} className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Globe className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-500" />
                <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Paste a link, e.g. https://example.com/login" className="pl-10 font-mono" />
              </div>
              <Button type="submit" loading={loading}><Search className="size-4" /> Analyze</Button>
            </form>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="text-xs text-slate-500">Try:</span>
              {EXAMPLES.map((ex) => (
                <button key={ex} onClick={() => analyze(null, ex)} className="max-w-full truncate rounded-lg bg-slate-800/70 px-2 py-0.5 font-mono text-xs text-slate-400 hover:text-cyan-300">
                  {ex}
                </button>
              ))}
            </div>
            <div className="mt-3"><ErrorNote error={error} /></div>
          </Card>
          <AnalysisResult data={data} title={data?.result?.host}>
            <p className="font-mono text-xs break-all text-slate-500">{data?.result?.normalized_url}</p>
            {vt && (
              <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3 text-sm">
                <p className="font-medium text-slate-200">VirusTotal threat intelligence</p>
                {vt.found ? (
                  <p className="text-slate-400">
                    <span className="text-rose-300">{vt.malicious} malicious</span> · <span className="text-amber-300">{vt.suspicious} suspicious</span> · {vt.harmless} harmless · {vt.undetected} undetected
                  </p>
                ) : (
                  <p className="text-slate-400">{vt.message}</p>
                )}
              </div>
            )}
          </AnalysisResult>
        </div>
        <ScanHistory type="url" refreshKey={data?.scan?.id} />
      </div>
    </>
  )
}
