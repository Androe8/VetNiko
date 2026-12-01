import { useCallback, useEffect, useState } from 'react'
import { ApiClientError } from '../services/api-client.js'
import { authApi } from '../services/auth-api.js'

function useAuth() {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let isCurrent = true

    async function loadCurrentUser() {
      try {
        const result = await authApi.getCurrentUser()
        if (isCurrent) setUser(result.user)
      } catch (loadError) {
        if (!isCurrent) return
        if (loadError instanceof ApiClientError && loadError.status === 401) {
          setUser(null)
          setError('')
        } else {
          setError(loadError.message || 'No se pudo verificar la sesión.')
        }
      } finally {
        if (isCurrent) setIsLoading(false)
      }
    }

    loadCurrentUser()
    return () => {
      isCurrent = false
    }
  }, [retryCount])

  const signInWithGoogle = useCallback(async (credential, nonce) => {
    const result = await authApi.signInWithGoogle(credential, nonce)
    setError('')
    setUser(result.user)
  }, [])

  const signOut = useCallback(async () => {
    try {
      await authApi.signOut()
      setUser(null)
      setError('')
      return true
    } catch (signOutError) {
      setError(signOutError.message || 'No se pudo cerrar la sesión.')
      return false
    }
  }, [])

  const retry = useCallback(() => {
    setError('')
    setIsLoading(true)
    setRetryCount((current) => current + 1)
  }, [])

  return { user, isLoading, error, signInWithGoogle, signOut, retry }
}

export default useAuth
