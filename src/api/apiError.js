export class ApiError extends Error {
  constructor(
    message,
    {
      code = 'UNKNOWN_ERROR',
      status = null,
      requestId = null,
      details = null,
    } = {},
  ) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
    this.requestId = requestId
    this.details = details
  }
}

export function normalizeApiError(error) {
  const responseData = error.response?.data

  if (responseData) {
    return new ApiError(
      responseData.error?.message ?? 'Le serveur a renvoyé une erreur.',
      {
        code: responseData.error?.code,
        status: error.response.status,
        requestId: responseData.request_id,
        details: responseData.error?.details,
      },
    )
  }

  if (error.request) {
    return new ApiError(
      'Le serveur est inaccessible. Vérifiez qu’il est démarré.',
      {
        code: 'NETWORK_ERROR',
      },
    )
  }

  return new ApiError(error.message ?? 'Une erreur inconnue est survenue.')
}