// Minimal, safe markdown renderer (no HTML injection): headings, lists, bold, italics, inline code, code blocks.
function inline(text, keyBase) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g)
  return parts.map((p, i) => {
    const k = `${keyBase}-${i}`
    if (/^\*\*.+\*\*$/.test(p)) return <strong key={k} className="font-semibold text-white">{p.slice(2, -2)}</strong>
    if (/^`.+`$/.test(p)) return <code key={k} className="rounded bg-slate-800 px-1 py-0.5 font-mono text-[0.85em] text-cyan-200">{p.slice(1, -1)}</code>
    if (/^(\*.+\*|_.+_)$/.test(p)) return <em key={k} className="text-slate-400">{p.slice(1, -1)}</em>
    return p
  })
}

export default function Markdown({ text }) {
  const blocks = []
  const lines = text.split('\n')
  let list = null
  let code = null

  const flushList = () => {
    if (list) blocks.push(list)
    list = null
  }

  lines.forEach((line, i) => {
    if (line.trim().startsWith('```')) {
      if (code) {
        blocks.push(<pre key={`c${i}`} className="overflow-x-auto rounded-lg bg-slate-950 p-3 font-mono text-xs text-slate-300">{code.join('\n')}</pre>)
        code = null
      } else {
        flushList()
        code = []
      }
      return
    }
    if (code) return code.push(line)

    const ul = line.match(/^\s*[-*•]\s+(.*)/)
    const ol = line.match(/^\s*\d+[.)]\s+(.*)/)
    if (ul || ol) {
      const type = ul ? 'ul' : 'ol'
      if (!list || list.type !== type) {
        flushList()
        list = { type, items: [], key: `l${i}` }
      }
      list.items.push(inline((ul || ol)[1], `li${i}`))
      return
    }
    flushList()
    const h = line.match(/^#{1,4}\s+(.*)/)
    if (h) blocks.push(<p key={i} className="font-semibold text-white">{inline(h[1], `h${i}`)}</p>)
    else if (line.trim()) blocks.push(<p key={i}>{inline(line, `p${i}`)}</p>)
  })
  flushList()
  if (code) blocks.push(<pre key="cend" className="overflow-x-auto rounded-lg bg-slate-950 p-3 font-mono text-xs">{code.join('\n')}</pre>)

  return (
    <div className="space-y-2 text-sm leading-relaxed text-slate-200">
      {blocks.map((b) =>
        b.type === 'ul' || b.type === 'ol' ? (
          <b.type key={b.key} className={`space-y-1 pl-5 ${b.type === 'ul' ? 'list-disc' : 'list-decimal'} marker:text-cyan-400`}>
            {b.items.map((it, j) => <li key={j}>{it}</li>)}
          </b.type>
        ) : (
          b
        ),
      )}
    </div>
  )
}
