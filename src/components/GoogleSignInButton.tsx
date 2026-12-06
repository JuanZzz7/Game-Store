import { useEffect, useRef, useState } from 'react'
import { createNonce, googleClientId, loadGoogleIdentity } from '../lib/googleIdentity'
import { signInWithGoogleIdToken } from '../lib/supabase'

interface Props {
  mode: 'login' | 'register'
  /** Se llama cuando Google entrega el token, antes de esperar a Supabase. */
  onStart?: () => void
  onError: (message: string) => void
}

/**
 * Botón oficial de Google (Google Identity Services). Abre un popup de Google
 * con el nombre de nuestra app y nuestro dominio; nunca el subdominio de Supabase.
 * Tras el login, el listener de sesión de StoreContext abre la verificación 2FA.
 */
export function GoogleSignInButton({ mode, onStart, onError }: Props) {
  const slotRef = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'busy' | 'failed'>('loading')

  // Refs para que el callback de Google (registrado una vez) use siempre la versión actual.
  const onStartRef = useRef(onStart)
  const onErrorRef = useRef(onError)
  onStartRef.current = onStart
  onErrorRef.current = onError

  useEffect(() => {
    let cancelled = false

    async function setup() {
      try {
        const [google, nonce] = await Promise.all([loadGoogleIdentity(), createNonce()])
        if (cancelled || !slotRef.current) return

        google.accounts.id.initialize({
          client_id: googleClientId,
          nonce: nonce.hashed,
          ux_mode: 'popup',
          cancel_on_tap_outside: true,
          itp_support: true,
          use_fedcm_for_button: true,
          callback: async ({ credential }) => {
            setStatus('busy')
            onStartRef.current?.()
            const { error } = await signInWithGoogleIdToken(credential, nonce.raw)
            if (cancelled) return
            if (error) {
              setStatus('ready')
              onErrorRef.current(`No se pudo iniciar sesión con Google: ${error.message}`)
            }
            // Si sale bien, StoreContext cierra este modal y abre el 2FA.
          }
        })

        const width = Math.min(400, Math.max(200, Math.round(slotRef.current.clientWidth)))
        slotRef.current.replaceChildren()
        google.accounts.id.renderButton(slotRef.current, {
          type: 'standard',
          theme: 'filled_black',
          size: 'large',
          shape: 'rectangular',
          text: mode === 'login' ? 'continue_with' : 'signup_with',
          logo_alignment: 'center',
          width,
          locale: 'es'
        })
        setStatus('ready')
      } catch (err) {
        if (cancelled) return
        setStatus('failed')
        onErrorRef.current(err instanceof Error ? err.message : 'No se pudo cargar el botón de Google.')
      }
    }

    setup()
    return () => {
      cancelled = true
      window.google?.accounts.id.cancel()
    }
  }, [mode])

  const label =
    status === 'busy'
      ? 'Conectando con Google…'
      : mode === 'login'
        ? 'Continuar con Google'
        : 'Registrarme con Google'

  return (
    <div className="google-gis" data-status={status} aria-busy={status === 'loading' || status === 'busy'}>
      {/* Cara visible con el estilo del modal. El botón oficial de Google queda encima,
          transparente: recibe el clic y el foco, y abre su popup como siempre. */}
      <div className="auth-google-btn google-gis__face" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
        </svg>
        <span>{label}</span>
      </div>
      <div ref={slotRef} className="google-gis__slot" />
      {status === 'busy' && (
        <p className="visually-hidden" role="status">
          Conectando con tu cuenta de Google
        </p>
      )}
    </div>
  )
}
