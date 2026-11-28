import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, clearToken, getToken, setToken } from '../api/client'

const AuthCtx = createContext(null)
export const useAuth = () => useContext(AuthCtx)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [dashboard, setDashboard] = useState(null)
  const [booting, setBooting] = useState(!!getToken())

  useEffect(() => {
    if (!getToken()) {
      setBooting(false)
      return
    }

    api.get('/auth/me')
      .then((data) => {
        setUser(data.user)
        setDashboard(data.dashboard)
      })
      .catch(() => {
        clearToken()
        setUser(null)
        setDashboard(null)
      })
      .finally(() => setBooting(false))
  }, [])

  useEffect(() => {
    const handleAuthExpired = () => {
      clearToken()
      setUser(null)
      setDashboard(null)
    }
    window.addEventListener('auth:expired', handleAuthExpired)
    return () => window.removeEventListener('auth:expired', handleAuthExpired)
  }, [])

  const login = useCallback(async (email, password, organizationCode = '', remember = true) => {
    const cleanEmail = String(email || '').trim().toLowerCase()
    const cleanPassword = String(password || '')
    const cleanOrganizationCode = String(organizationCode || '').trim()

    if (!cleanEmail || !cleanPassword) throw new Error('Email and password are required')

    const data = await api.post('/auth/login', {
      body: { email: cleanEmail, password: cleanPassword, organizationCode: cleanOrganizationCode }
    })

    if (!data?.token || !data?.user) throw new Error('Invalid login response from server')

    setToken(data.token, remember)
    setUser(data.user)
    setDashboard(data.dashboard || null)
    return data.user
  }, [])

  const logout = useCallback(() => {
    clearToken()
    setUser(null)
    setDashboard(null)
  }, [])

  return <AuthCtx.Provider value={{ user, dashboard, booting, login, logout }}>{children}</AuthCtx.Provider>
}
