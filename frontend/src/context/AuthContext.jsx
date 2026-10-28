import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, getToken, setToken } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(!!getToken())

  useEffect(() => {
    if (getToken()) {
      api('/auth/me')
        .then(setUser)
        .catch(() => setToken(null))
        .finally(() => setLoading(false))
    }
    const onLogout = () => setUser(null)
    window.addEventListener('c4a:logout', onLogout)
    return () => window.removeEventListener('c4a:logout', onLogout)
  }, [])

  const authenticate = useCallback(async (path, body) => {
    const data = await api(path, { method: 'POST', body })
    setToken(data.access_token)
    setUser(data.user)
    return data.user
  }, [])

  const value = {
    user,
    loading,
    login: (email, password) => authenticate('/auth/login', { email, password }),
    register: (full_name, email, password) => authenticate('/auth/register', { full_name, email, password }),
    logout: () => {
      setToken(null)
      setUser(null)
    },
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)
