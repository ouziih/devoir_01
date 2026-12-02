const SESSION_KEY = 'auth_session'
export const AUTH_SESSION_UPDATED_EVENT = 'auth-session-updated'

function accessTokenExpiresAt(token) {
  try {
    const payload = token?.split('.')[1]
    if (!payload) return undefined
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const decoded = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')))
    return typeof decoded.exp === 'number' ? decoded.exp * 1000 : undefined
  } catch {
    return undefined
  }
}

export function saveSession(session) {
  const expiresAt = accessTokenExpiresAt(session?.access_token)
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...session, access_token_expires_at: expiresAt }))
  window.dispatchEvent(new Event(AUTH_SESSION_UPDATED_EVENT))
}

export function getSession() {
  const session = sessionStorage.getItem(SESSION_KEY)

  if (!session) return null
  const parsed = JSON.parse(session)
  return parsed.access_token_expires_at ? parsed : { ...parsed, access_token_expires_at: accessTokenExpiresAt(parsed.access_token) }
}

export function getAccessToken() {
  return getSession()?.access_token ?? null
}

export function getRefreshToken() {
  return getSession()?.refresh_token ?? null
}

export function clearSession() {
  sessionStorage.removeItem(SESSION_KEY)
}
