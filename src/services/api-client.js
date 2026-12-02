const API_BASE_URL = import.meta.env.VITE_API_BASE_URL
  || (import.meta.env.DEV ? 'http://localhost:3000/api/v1' : '/api/v1')

export class ApiClientError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiClientError'
    this.status = status
  }
}

async function request(path, options = {}) {
  let response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      credentials: 'include',
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new Error(
      'No se pudo conectar con VetNiko. Verifica que el backend esté iniciado.',
      { cause: error },
    )
  }

  if (response.status === 204) return null

  const result = await response.json()
  if (!response.ok) {
    throw new ApiClientError(
      result.error?.message ?? 'La solicitud no pudo completarse.',
      response.status,
    )
  }

  return result
}

export default request
