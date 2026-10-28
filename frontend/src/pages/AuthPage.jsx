import { BrainCircuit, Radar, ShieldCheck, Zap } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Logo } from '../components/Layout'
import { Button, Card, ErrorNote, Field, Input } from '../components/ui'
import { useAuth } from '../context/AuthContext'

const FEATURES = [
  { icon: Radar, title: 'Context-aware interventions', text: 'Just-in-time warnings at the exact moment risk occurs.' },
  { icon: BrainCircuit, title: 'AI threat analysis', text: 'Analyse links, emails, passwords, downloads and Wi-Fi.' },
  { icon: Zap, title: 'Adaptive learning', text: 'Guidance that adapts to your security posture and habits.' },
]

export default function AuthPage({ mode }) {
  const isLogin = mode === 'login'
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ full_name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (isLogin) await login(form.email, form.password)
      else await register(form.full_name, form.email, form.password)
      navigate(isLogin ? location.state?.from || '/' : '/posture', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between border-r border-slate-800 bg-slate-950/50 p-12 lg:flex">
        <Logo />
        <div>
          <h1 className="text-4xl leading-tight font-bold text-white">
            Safer decisions,<br />
            <span className="bg-gradient-to-r from-cyan-400 to-emerald-400 bg-clip-text text-transparent">right when it matters.</span>
          </h1>
          <p className="mt-4 max-w-md text-slate-400">
            Cyber4All Agent is an AI-powered decision support system that provides preventive and detective cybersecurity guidance during your everyday digital activities.
          </p>
          <div className="mt-10 space-y-5">
            {FEATURES.map((f) => (
              <div key={f.title} className="flex gap-4">
                <div className="h-fit rounded-xl bg-cyan-500/10 p-2.5 text-cyan-400 ring-1 ring-cyan-500/20"><f.icon className="size-5" /></div>
                <div>
                  <p className="font-medium text-white">{f.title}</p>
                  <p className="text-sm text-slate-400">{f.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <p className="text-xs text-slate-600">Human-centered cybersecurity · MSc Capstone</p>
      </div>

      <div className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex justify-center lg:hidden"><Logo /></div>
          <Card className="p-6 sm:p-8">
            <div className="mb-6 flex items-center gap-3">
              <ShieldCheck className="size-7 text-cyan-400" />
              <div>
                <h2 className="text-xl font-semibold text-white">{isLogin ? 'Welcome back' : 'Create your account'}</h2>
                <p className="text-sm text-slate-400">{isLogin ? 'Sign in to your security dashboard' : 'Start with a free security posture assessment'}</p>
              </div>
            </div>
            <form onSubmit={submit} className="space-y-4">
              {!isLogin && (
                <Field label="Full name">
                  <Input required value={form.full_name} onChange={set('full_name')} placeholder="Ada Lovelace" autoComplete="name" />
                </Field>
              )}
              <Field label="Email">
                <Input required type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" autoComplete="email" />
              </Field>
              <Field label="Password" hint={!isLogin ? 'At least 8 characters. Use a unique passphrase.' : undefined}>
                <Input required type="password" minLength={isLogin ? undefined : 8} value={form.password} onChange={set('password')}
                  placeholder="••••••••" autoComplete={isLogin ? 'current-password' : 'new-password'} />
              </Field>
              <ErrorNote error={error} />
              <Button type="submit" loading={loading} className="w-full">{isLogin ? 'Sign in' : 'Create account'}</Button>
            </form>
            <p className="mt-6 text-center text-sm text-slate-400">
              {isLogin ? "Don't have an account? " : 'Already have an account? '}
              <Link to={isLogin ? '/register' : '/login'} className="font-medium text-cyan-400 hover:text-cyan-300">
                {isLogin ? 'Create one' : 'Sign in'}
              </Link>
            </p>
          </Card>
        </div>
      </div>
    </div>
  )
}
