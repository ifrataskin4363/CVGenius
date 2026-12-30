import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import api, { clearStoredSession, getStoredToken } from '../services/api'

const AuthContext = createContext(null)

function readStoredUser() {
  try {
    const saved =
      localStorage.getItem('cvgenius_user') || sessionStorage.getItem('cvgenius_user')
    return saved ? JSON.parse(saved) : null
  } catch {
    return null
  }
}

function writeSession(accessToken, userObj, rememberMe = true) {
  clearStoredSession()
  const store = rememberMe ? localStorage : sessionStorage
  store.setItem('cvgenius_token', accessToken)
  store.setItem('cvgenius_user', JSON.stringify(userObj))
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)
  const [settings, setSettings] = useState(null)
  const [token, setToken] = useState(getStoredToken)
  const [loading, setLoading] = useState(true)

  const clearSession = useCallback(() => {
    clearStoredSession()
    setToken(null)
    setUser(null)
    setSettings(null)
  }, [])

  const fetchMe = useCallback(async () => {
    const savedToken = getStoredToken()
    if (!savedToken) {
      setLoading(false)
      return
    }
    try {
      const { data } = await api.get('/auth/me')
      setUser(data.user)
      setSettings(data.settings || {})
      const store = localStorage.getItem('cvgenius_token') ? localStorage : sessionStorage
      store.setItem('cvgenius_user', JSON.stringify(data.user))
    } catch {
      clearSession()
    } finally {
      setLoading(false)
    }
  }, [clearSession])

  useEffect(() => {
    fetchMe()
  }, [fetchMe])

  useEffect(() => {
    const onUnauthorized = () => clearSession()
    window.addEventListener('cvgenius:unauthorized', onUnauthorized)
    return () => window.removeEventListener('cvgenius:unauthorized', onUnauthorized)
  }, [clearSession])

  const login = async (email, password, rememberMe = true) => {
    const { data } = await api.post('/auth/login', { email, password })
    writeSession(data.access_token, data.user, rememberMe)
    setToken(data.access_token)
    setUser(data.user)
    setSettings(data.settings || {})
    return data
  }

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload)
    writeSession(data.access_token, data.user, true)
    setToken(data.access_token)
    setUser(data.user)
    setSettings(data.settings || {})
    return data
  }

  const loginDemo = async () => {
    const { data } = await api.post('/auth/demo', {})
    if (!data?.access_token || !data?.user) {
      throw new Error('Demo server did not return a valid session token.')
    }
    // sessionStorage survives page refreshes while expiring cleanly when the tab closes
    writeSession(data.access_token, data.user, false)
    setToken(data.access_token)
    setUser(data.user)
    setSettings(data.settings || {})
    setLoading(false)
    return data
  }

  const logout = async () => {
    try {
      if (token) await api.post('/auth/logout')
    } catch {
      // Ignore network errors on logout
    } finally {
      clearSession()
    }
  }

  const updateUserState = (nextUser, nextSettings) => {
    if (nextUser) {
      setUser(nextUser)
      const store = localStorage.getItem('cvgenius_token') ? localStorage : sessionStorage
      store.setItem('cvgenius_user', JSON.stringify(nextUser))
    }
    if (nextSettings) setSettings(nextSettings)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        settings,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        isDemo: user?.role === 'demo',
        login,
        loginDemo,
        register,
        logout,
        refreshUser: fetchMe,
        updateUserState,
        clearSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
