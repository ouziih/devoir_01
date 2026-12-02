import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '../../api/apiError'

const MISSING_SESSION_TOKEN = new ApiError(
  'La session ne contient pas de jeton d’accès.',
  { code: 'MISSING_SESSION_TOKEN' },
)

export default function useDashboardResource(load, enabled = true) {
  const [resource, setResource] = useState(null)
  const [isLoading, setIsLoading] = useState(enabled)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  useEffect(() => {
    if (!enabled) return undefined

    const controller = new AbortController()

    async function fetchResource() {
      setIsLoading(true)
      setError(null)

      try {
        const response = await load(controller.signal)
        if (response?.success !== true || response.data === undefined) {
          throw new ApiError('Le serveur a renvoyé une réponse invalide.', {
            code: 'INVALID_API_RESPONSE',
          })
        }
        setResource({ data: response.data, meta: response.meta ?? null })
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(requestError)
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    fetchResource()
    return () => controller.abort()
  }, [enabled, load, reloadKey])

  const retry = useCallback(() => setReloadKey((key) => key + 1), [])

  return {
    data: enabled ? resource?.data ?? null : null,
    meta: enabled ? resource?.meta ?? null : null,
    isLoading: enabled && isLoading,
    error: enabled ? error : MISSING_SESSION_TOKEN,
    retry,
  }
}
