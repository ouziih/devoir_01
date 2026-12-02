import axios from 'axios'
import { ApiError, normalizeApiError } from './apiError'
import { getSession, saveSession } from '../features/auth/auth.session'

const refreshClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3000',
  headers: { 'Content-Type': 'application/json' },
})

let refreshPromise = null

export function refreshAccessToken(session = getSession()) {
  if (!session?.refresh_token) return Promise.reject(new ApiError('La session a expiré.'))
  if (!refreshPromise) {
    refreshPromise = refreshClient
      .post('/api/auth/refresh', { refresh_token: session.refresh_token })
      .then((response) => {
        const latestSession = getSession()
        if (!latestSession) {
          throw new ApiError('La session a été fermée pendant son renouvellement.', {
            code: 'SESSION_CLOSED_DURING_REFRESH',
          })
        }
        if (latestSession.refresh_token !== session.refresh_token) {
          return latestSession.access_token
        }

        const tokens = response.data?.data
        if (
          typeof tokens?.access_token !== 'string' ||
          typeof tokens.refresh_token !== 'string'
        ) {
          throw new ApiError('Le serveur a renvoyé une réponse de renouvellement invalide.', {
            code: 'INVALID_REFRESH_RESPONSE',
          })
        }

        const nextSession = { ...latestSession, ...tokens }
        saveSession(nextSession)
        return nextSession.access_token
      })
      .catch((error) => {
        if (error instanceof ApiError) throw error
        throw normalizeApiError(error)
      })
      .finally(() => {
        refreshPromise = null
      })
  }

  return refreshPromise
}

export function installAuthRefresh(client, readResponseData) {
  client.interceptors.response.use(
    (response) => readResponseData(response),
    async (error) => {
      const request = error.config
      const currentAuthorization =
        request?.headers?.Authorization ??
        request?.headers?.authorization ??
        request?.headers?.get?.('Authorization')

      if (
        error.response?.status !== 401 ||
        !request ||
        request._retry ||
        !currentAuthorization
      ) {
        return Promise.reject(normalizeApiError(error))
      }

      const session = getSession()
      if (!session?.refresh_token) {
        return Promise.reject(normalizeApiError(error))
      }

      request._retry = true
      try {
        const accessToken = await refreshAccessToken(session)
        const bearerHeader = `Bearer ${accessToken}`
        if (typeof request.headers?.set === 'function') {
          request.headers.set('Authorization', bearerHeader)
        } else {
          request.headers = {
            ...request.headers,
            Authorization: bearerHeader,
          }
        }
        return client.request(request)
      } catch (refreshError) {
        return Promise.reject(refreshError)
      }
    },
  )
}
