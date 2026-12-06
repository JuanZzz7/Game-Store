/**
 * Inicio de sesión con Google en el propio dominio (Google Identity Services).
 *
 * Google entrega un ID token directamente a la página y se lo pasamos a Supabase con
 * `signInWithIdToken`. Así el usuario nunca ve el subdominio de Supabase
 * (xxxx.supabase.co) y no sale de la tienda.
 *
 * Requisitos en Google Cloud Console → Credentials → OAuth client (Web):
 *   - "Authorized JavaScript origins": tu dominio y http://localhost:5173.
 * Requisitos en Supabase → Authentication → Providers → Google:
 *   - Proveedor activado con este mismo Client ID.
 */

export const googleClientId: string = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''

export const isGoogleIdentityConfigured =
  googleClientId.endsWith('.apps.googleusercontent.com') && !googleClientId.startsWith('tu_')

interface CredentialResponse {
  credential: string
}

interface GsiButtonOptions {
  type?: 'standard' | 'icon'
  theme?: 'outline' | 'filled_blue' | 'filled_black'
  size?: 'large' | 'medium' | 'small'
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin'
  shape?: 'rectangular' | 'pill' | 'circle' | 'square'
  logo_alignment?: 'left' | 'center'
  width?: number
  locale?: string
}

interface GsiApi {
  accounts: {
    id: {
      initialize: (config: {
        client_id: string
        callback: (response: CredentialResponse) => void
        nonce?: string
        auto_select?: boolean
        cancel_on_tap_outside?: boolean
        ux_mode?: 'popup' | 'redirect'
        use_fedcm_for_button?: boolean
        itp_support?: boolean
      }) => void
      renderButton: (parent: HTMLElement, options: GsiButtonOptions) => void
      cancel: () => void
    }
  }
}

declare global {
  interface Window {
    google?: GsiApi
  }
}

const GSI_SRC = 'https://accounts.google.com/gsi/client'
let gsiPromise: Promise<GsiApi> | null = null

/** Carga el script de Google una sola vez. */
export function loadGoogleIdentity(): Promise<GsiApi> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google)
  if (gsiPromise) return gsiPromise

  gsiPromise = new Promise<GsiApi>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = GSI_SRC
    script.async = true
    script.defer = true
    script.onload = () => {
      if (window.google?.accounts?.id) resolve(window.google)
      else reject(new Error('Google Identity Services no se inicializó'))
    }
    script.onerror = () => {
      gsiPromise = null
      script.remove()
      reject(new Error('No se pudo cargar el inicio de sesión de Google. Revisa tu conexión.'))
    }
    document.head.appendChild(script)
  })
  return gsiPromise
}

/**
 * Nonce de un solo uso: Google firma el hash dentro del ID token y Supabase
 * comprueba que coincide con el valor original. Evita reutilizar tokens robados.
 */
export async function createNonce(): Promise<{ raw: string; hashed: string }> {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  const raw = btoa(String.fromCharCode(...bytes)).replace(/[^a-zA-Z0-9]/g, '')
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))
  const hashed = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
  return { raw, hashed }
}
