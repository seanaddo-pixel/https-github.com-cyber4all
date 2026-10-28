import { Bot, Send, Sparkles, Trash2, User } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import Markdown from '../components/Markdown'
import { Badge, Button, PageHeader, Spinner, Textarea, cx } from '../components/ui'
import { api } from '../lib/api'

const STARTERS = [
  'How can I tell if an email is phishing?',
  'What should I do if my account was hacked?',
  'Is it safe to use public Wi-Fi for banking?',
  'How do I create a strong password I can remember?',
]
const PROVIDER = { openai: 'OpenAI', ollama: 'Ollama', 'built-in': 'Built-in coach' }

export default function Assistant() {
  const [messages, setMessages] = useState(null)
  const [provider, setProvider] = useState('')
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const endRef = useRef(null)

  useEffect(() => {
    api('/chat').then(setMessages)
    api('/chat/provider').then((p) => setProvider(p.provider))
  }, [])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, sending])

  const send = async (text = input) => {
    const content = text.trim()
    if (!content || sending) return
    setInput('')
    setSending(true)
    const temp = { id: `t${Date.now()}`, role: 'user', content }
    setMessages((m) => [...m, temp])
    try {
      const [userMsg, reply] = await api('/chat', { method: 'POST', body: { message: content } })
      setMessages((m) => [...m.filter((x) => x.id !== temp.id), userMsg, reply])
    } catch (err) {
      setMessages((m) => [...m, { id: `e${Date.now()}`, role: 'assistant', content: `Sorry, something went wrong: ${err.message}` }])
    } finally {
      setSending(false)
    }
  }

  const clear = async () => {
    await api('/chat', { method: 'DELETE' })
    setMessages([])
  }

  return (
    <div className="flex h-[calc(100dvh-11rem)] flex-col lg:h-[calc(100dvh-5rem)]">
      <PageHeader icon={Bot} title="Security Assistant" subtitle="Your AI security coach, personalised to your posture profile.">
        <div className="flex items-center gap-2">
          {provider && <Badge className="bg-violet-500/15 text-violet-300 ring-violet-500/30"><Sparkles className="size-3" /> {PROVIDER[provider]}</Badge>}
          {messages?.length > 0 && <Button variant="ghost" onClick={clear} className="px-2.5"><Trash2 className="size-4" /> Clear</Button>}
        </div>
      </PageHeader>

      <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-slate-800 bg-slate-900/60">
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
          {!messages ? (
            <div className="flex h-full items-center justify-center"><Spinner /></div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-4 rounded-2xl bg-cyan-500/10 p-4 ring-1 ring-cyan-500/20"><Bot className="size-8 text-cyan-400" /></div>
              <p className="font-semibold text-white">Ask me anything about staying safe online</p>
              <p className="mt-1 max-w-md text-sm text-slate-400">I tailor advice to your security posture and recent activity.</p>
              <div className="mt-6 grid w-full max-w-xl gap-2 sm:grid-cols-2">
                {STARTERS.map((s) => (
                  <button key={s} onClick={() => send(s)} className="rounded-xl border border-slate-700 bg-slate-950/50 px-3 py-2.5 text-left text-sm text-slate-300 transition hover:border-cyan-500/50 hover:text-white">{s}</button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className={cx('flex gap-3', m.role === 'user' && 'flex-row-reverse')}>
                <div className={cx('flex size-8 shrink-0 items-center justify-center rounded-full', m.role === 'user' ? 'bg-slate-700' : 'bg-cyan-500/15 ring-1 ring-cyan-500/30')}>
                  {m.role === 'user' ? <User className="size-4 text-slate-200" /> : <Bot className="size-4 text-cyan-300" />}
                </div>
                <div className={cx('max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[75%]', m.role === 'user' ? 'bg-cyan-500 text-slate-950' : 'border border-slate-800 bg-slate-950/60')}>
                  {m.role === 'user' ? <p className="text-sm whitespace-pre-wrap">{m.content}</p> : <Markdown text={m.content} />}
                </div>
              </div>
            ))
          )}
          {sending && (
            <div className="flex gap-3">
              <div className="flex size-8 items-center justify-center rounded-full bg-cyan-500/15 ring-1 ring-cyan-500/30"><Bot className="size-4 text-cyan-300" /></div>
              <div className="flex items-center gap-1 rounded-2xl border border-slate-800 bg-slate-950/60 px-4 py-3">
                {[0, 150, 300].map((d) => <span key={d} className="size-2 animate-bounce rounded-full bg-slate-500" style={{ animationDelay: `${d}ms` }} />)}
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send() }} className="flex items-end gap-2 border-t border-slate-800 p-3">
          <Textarea rows={1} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask a security question..."
            className="max-h-32 min-h-[44px] resize-none"
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }} />
          <Button type="submit" disabled={!input.trim()} loading={sending} className="h-[44px] shrink-0 px-3.5" aria-label="Send">
            {!sending && <Send className="size-4" />}
          </Button>
        </form>
      </div>
    </div>
  )
}
