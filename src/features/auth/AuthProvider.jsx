import { useCallback, useEffect, useMemo, useState } from 'react'
import { login as loginRequest, logout as logoutRequest } from './auth.api'
import {
  AUTH_SESSION_UPDATED_EVENT,
  clearSession,
  getRefreshToken,
  getSession,
  saveSession,
} from './auth.session'
import { AuthContext } from './Auth.context'
import { refreshAccessToken } from '../../api/authRefresh'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(getSession)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    function syncSession() {
      setSession(getSession())
    }

    window.addEventListener(AUTH_SESSION_UPDATED_EVENT, syncSession)
    return () => window.removeEventListener(AUTH_SESSION_UPDATED_EVENT, syncSession)
  }, [])

  useEffect(() => {
    if (!session?.refresh_token || !session?.access_token_expires_at) return undefined
    let timer
    let cancelled = false
    const refreshBeforeExpiry = async () => {
      const delay = Math.max(1000, session.access_token_expires_at - Date.now() - 60_000)
      timer = window.setTimeout(async () => {
        try {
          await refreshAccessToken(getSession())
        } catch {
          if (!cancelled) {
            clearSession()
            setSession(null)
          }
        }
      }, delay)
    }
    refreshBeforeExpiry()
    return () => { cancelled = true; window.clearTimeout(timer) }
  }, [session?.access_token, session?.access_token_expires_at, session?.refresh_token])

  const login = useCallback(async (credentials) => {
    setIsLoading(true)
    setError(null)

    try {
      const newSession = await loginRequest(credentials)
      saveSession(newSession)
      const savedSession = getSession()
      setSession(savedSession)
      return savedSession
    } catch (loginError) {
      setError(loginError)
      throw loginError
    } finally {
      setIsLoading(false)
    }
  }, [])

  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken()
    setError(null)

    try {
      if (refreshToken) {
        await logoutRequest(refreshToken)
      }
    } catch (logoutError) {
      setError(logoutError)
      throw logoutError
    } finally {
      clearSession()
      setSession(null)
    }
  }, [])

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      isAuthenticated: Boolean(session?.access_token),
      isLoading,
      error,
      login,
      logout,
    }),
    [session, isLoading, error, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
