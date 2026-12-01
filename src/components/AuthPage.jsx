import { useEffect, useRef, useState } from 'react'
import { authApi } from '../services/auth-api.js'
import Icon from './Icon.jsx'

const GOOGLE_IDENTITY_SCRIPT_ID = 'google-identity-services'
const GOOGLE_IDENTITY_SCRIPT_URL = 'https://accounts.google.com/gsi/client'
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ''

let googleScriptPromise

function loadGoogleIdentityServices() {
  if (window.google?.accounts?.id) return Promise.resolve()
  if (googleScriptPromise) return googleScriptPromise

  googleScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.id = GOOGLE_IDENTITY_SCRIPT_ID
    script.src = GOOGLE_IDENTITY_SCRIPT_URL
    script.async = true
    script.onload = resolve
    script.onerror = () => reject(new Error('No se pudo cargar el inicio de sesión de Google.'))
    document.head.append(script)
  })

  return googleScriptPromise
}

function AuthPage({ onSignIn, onCancel }) {
  const buttonContainer = useRef(null)
  const [isSigningIn, setIsSigningIn] = useState(false)
  const [error, setError] = useState('')
  const [nonceVersion, setNonceVersion] = useState(0)

  useEffect(() => {
    let isCurrent = true

    if (!GOOGLE_CLIENT_ID) return () => {
      isCurrent = false
    }

    async function initializeGoogleButton() {
      try {
        const [{ nonce }] = await Promise.all([
          authApi.getGoogleNonce(),
          loadGoogleIdentityServices(),
        ])
        if (!isCurrent || !buttonContainer.current) return

        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          nonce,
          use_fedcm_for_button: true,
          callback: async ({ credential }) => {
            if (!isCurrent) return
            if (!credential) {
              setError('Google no devolvió una credencial válida. Inténtalo de nuevo.')
              return
            }

            setIsSigningIn(true)
            setError('')
            try {
              await onSignIn(credential, nonce)
            } catch (signInError) {
              setError(signInError.message || 'No se pudo iniciar sesión con Google.')
              setNonceVersion((current) => current + 1)
            } finally {
              if (isCurrent) setIsSigningIn(false)
            }
          },
        })
        window.google.accounts.id.renderButton(buttonContainer.current, {
          theme: 'outline',
          size: 'large',
          shape: 'rectangular',
          text: 'signin_with',
          width: 250,
        })
      } catch (scriptError) {
        if (isCurrent) setError(scriptError.message)
      }
    }

    initializeGoogleButton()
    return () => {
      isCurrent = false
      window.google?.accounts?.id?.cancel()
    }
  }, [nonceVersion, onSignIn])

  const displayedError = error || (!GOOGLE_CLIENT_ID
    ? 'Falta configurar VITE_GOOGLE_CLIENT_ID en el archivo .env.local del frontend.'
    : '')

  return (
    <section className="auth-page page-container" aria-labelledby="auth-title">
      <div className="auth-card">
        <span className="auth-icon"><Icon name="shield" size={25} /></span>
        <span className="eyebrow">Tu información, protegida</span>
        <h1 id="auth-title">Inicia sesión en VetNiko</h1>
        <p>Usa tu cuenta de Google para consultar y cuidar los perfiles de tus mascotas.</p>
        {displayedError && <p className="auth-error" role="alert">{displayedError}</p>}
        <div
          className={`google-sign-in${isSigningIn ? ' is-pending' : ''}`}
          ref={buttonContainer}
          aria-busy={isSigningIn}
        />
        {isSigningIn && <p role="status">Verificando tu cuenta...</p>}
        <button
          className="button-outline auth-return-button"
          type="button"
          onClick={onCancel}
          disabled={isSigningIn}
        >
          Volver a VetNiko
        </button>
      </div>
    </section>
  )
}

export default AuthPage
