import { Download, Radar, Wifi } from 'lucide-react'
import { useState } from 'react'
import AnalysisResult from '../components/AnalysisResult'
import ScanHistory from '../components/ScanHistory'
import { Button, Card, ErrorNote, Field, Input, PageHeader, Select, cx } from '../components/ui'
import { api } from '../lib/api'

const TABS = [
  { id: 'download', label: 'Download check', icon: Download, desc: 'About to open a file? Check it for malware red flags first.' },
  { id: 'wifi', label: 'Wi-Fi check', icon: Wifi, desc: 'Joining a network? Get advice based on what you plan to do.' },
]

export default function ContextChecks() {
  const [tab, setTab] = useState('download')
  const [download, setDownload] = useState({ filename: '', source_url: '', source_type: '' })
  const [wifi, setWifi] = useState({ ssid: '', security: 'open', network_type: 'public', activity: 'browsing', vpn: false })
  const [results, setResults] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data = await api(`/analyze/${tab}`, { method: 'POST', body: tab === 'download' ? download : wifi })
      setResults({ ...results, [tab]: data })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const current = TABS.find((t) => t.id === tab)
  return (
    <>
      <PageHeader icon={Radar} title="Context Checks" subtitle="Context-aware guidance for everyday moments of risk: downloading files and connecting to Wi-Fi." />
      <div className="mb-6 grid grid-cols-2 gap-2 rounded-2xl border border-slate-800 bg-slate-900/60 p-1.5 sm:inline-grid">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => { setTab(t.id); setError('') }}
            className={cx('flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition', tab === t.id ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white')}>
            <t.icon className="size-4" /> {t.label}
          </button>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <p className="mb-4 text-sm text-slate-400">{current.desc}</p>
            <form onSubmit={submit} className="space-y-4">
              {tab === 'download' ? (
                <>
                  <Field label="File name"><Input required value={download.filename} onChange={(e) => setDownload({ ...download, filename: e.target.value })} placeholder="e.g. invoice_march.pdf.exe" className="font-mono" /></Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Where did it come from?">
                      <Select value={download.source_type} onChange={(e) => setDownload({ ...download, source_type: e.target.value })}>
                        <option value="">Not sure</option>
                        {['website', 'email attachment', 'messaging app', 'official vendor site', 'app store', 'company portal', 'usb'].map((o) => <option key={o} value={o}>{o[0].toUpperCase() + o.slice(1)}</option>)}
                      </Select>
                    </Field>
                    <Field label="Source URL (optional)"><Input value={download.source_url} onChange={(e) => setDownload({ ...download, source_url: e.target.value })} placeholder="https://..." className="font-mono" /></Field>
                  </div>
                </>
              ) : (
                <>
                  <Field label="Network name (SSID)"><Input required value={wifi.ssid} onChange={(e) => setWifi({ ...wifi, ssid: e.target.value })} placeholder="e.g. Airport_Free_WiFi" /></Field>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <Field label="Security">
                      <Select value={wifi.security} onChange={(e) => setWifi({ ...wifi, security: e.target.value })}>
                        {[['open', 'Open (no password)'], ['wep', 'WEP'], ['wpa', 'WPA'], ['wpa2', 'WPA2'], ['wpa3', 'WPA3'], ['unknown', 'Not sure']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                      </Select>
                    </Field>
                    <Field label="Network type">
                      <Select value={wifi.network_type} onChange={(e) => setWifi({ ...wifi, network_type: e.target.value })}>
                        {[['public', 'Public (café, airport, hotel)'], ['work', 'Work / school'], ['home', 'Home'], ['unknown', 'Not sure']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                      </Select>
                    </Field>
                    <Field label="What will you do?">
                      <Select value={wifi.activity} onChange={(e) => setWifi({ ...wifi, activity: e.target.value })}>
                        {['browsing', 'streaming', 'social', 'email', 'shopping', 'banking', 'work'].map((a) => <option key={a} value={a}>{a[0].toUpperCase() + a.slice(1)}</option>)}
                      </Select>
                    </Field>
                  </div>
                  <label className="flex items-center gap-2 text-sm text-slate-300">
                    <input type="checkbox" checked={wifi.vpn} onChange={(e) => setWifi({ ...wifi, vpn: e.target.checked })} className="accent-cyan-500" />
                    I'm using a trusted VPN
                  </label>
                </>
              )}
              <ErrorNote error={error} />
              <Button type="submit" loading={loading}><current.icon className="size-4" /> Check {tab === 'download' ? 'file' : 'network'}</Button>
            </form>
          </Card>
          <AnalysisResult data={results[tab]} title={tab === 'download' ? results.download?.result?.filename : results.wifi?.result?.ssid} />
        </div>
        <ScanHistory key={tab} type={tab} refreshKey={results[tab]?.scan?.id} />
      </div>
    </>
  )
}
