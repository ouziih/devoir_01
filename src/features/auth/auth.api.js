import httpClient from '../../api/httpClient'

export function login(credentials) {
  return httpClient.post('/api/auth/login', credentials)
}

export function register(credentials) {
  return httpClient.post('/api/auth/register', credentials)
}

export function logout(refreshToken) {
  return httpClient.post('/api/auth/logout', { refresh_token: refreshToken })
}

export function verifyEmail(token) {
  return httpClient.post('/api/auth/email/verify', { token })
}