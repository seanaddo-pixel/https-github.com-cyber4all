import InterventionCard from './InterventionCard'
import { AiSummary, Card, Findings, Gauge, VerdictBadge } from './ui'

export default function AnalysisResult({ data, title, children }) {
  if (!data) return null
  const { result, intervention, ai_summary } = data
  return (
    <div className="space-y-4">
      {intervention && <InterventionCard key={intervention.id} intervention={intervention} />}
      <Card>
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          <Gauge value={result.risk_score} sublabel="risk score" />
          <div className="w-full min-w-0 flex-1 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-white">{title || 'Analysis result'}</h2>
              <VerdictBadge verdict={result.verdict} />
            </div>
            {children}
            <AiSummary text={ai_summary} />
            <div>
              <p className="mb-2 text-xs font-semibold tracking-wider text-slate-500 uppercase">Risk indicators</p>
              <Findings findings={result.findings} />
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}
