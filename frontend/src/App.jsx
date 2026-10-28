import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import { LoadingBlock } from './components/ui'
import { useAuth } from './context/AuthContext'
import AuthPage from './pages/AuthPage'

const Assistant = lazy(() => import('./pages/Assistant'))
const ContextChecks = lazy(() => import('./pages/ContextChecks'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Insights = lazy(() => import('./pages/Insights'))
const Interventions = lazy(() => import('./pages/Interventions'))
const PasswordAnalyzer = lazy(() => import('./pages/PasswordAnalyzer'))
const PhishingDetector = lazy(() => import('./pages/PhishingDetector'))
const Posture = lazy(() => import('./pages/Posture'))
const UrlAnalyzer = lazy(() => import('./pages/UrlAnalyzer'))

function RequireAuth({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <LoadingBlock />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return children
}

export default function App() {
  const { user } = useAuth()
  return (
    <Suspense fallback={<LoadingBlock />}>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" replace /> : <AuthPage mode="login" />} />
        <Route path="/register" element={user ? <Navigate to="/" replace /> : <AuthPage mode="register" />} />
        <Route element={<RequireAuth><Layout /></RequireAuth>}>
          <Route index element={<Dashboard />} />
          <Route path="posture" element={<Posture />} />
          <Route path="url" element={<UrlAnalyzer />} />
          <Route path="phishing" element={<PhishingDetector />} />
          <Route path="password" element={<PasswordAnalyzer />} />
          <Route path="context" element={<ContextChecks />} />
          <Route path="interventions" element={<Interventions />} />
          <Route path="insights" element={<Insights />} />
          <Route path="assistant" element={<Assistant />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
