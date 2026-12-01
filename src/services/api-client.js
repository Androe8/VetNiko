const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:3000/api/v1'

async function request(path, options = {}) {
  let response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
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
    throw new Error(result.error?.message ?? 'La solicitud no pudo completarse.')
  }

  return result
}

export default request
