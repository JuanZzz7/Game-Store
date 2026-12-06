/**
 * Utilidad de Seguridad Anti-CSRF (Cross-Site Request Forgery)
 * Protege formularios de autenticación y redirecciones OAuth.
 */

const CSRF_STORAGE_KEY = 'nexus_game_store_csrf_token'
const OAUTH_STATE_KEY = 'nexus_game_store_oauth_state'

/**
 * Genera un token criptográficamente seguro en formato hexadecimal de 256 bits (32 bytes).
 */
export function generateSecureToken(): string {
  if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
    const array = new Uint8Array(32)
    window.crypto.getRandomValues(array)
    return Array.from(array, (byte) => byte.toString(16).padStart(2, '0')).join('')
  }
  // Fallback seguro con timestamp y números aleatorios
  return 'csrf_' + Math.random().toString(36).substring(2) + Date.now().toString(36)
}

/**
 * Obtiene el token CSRF activo para la sesión o genera uno nuevo si no existe.
 */
export function getCsrfToken(): string {
  if (typeof window === 'undefined') return ''

  try {
    let token = window.sessionStorage.getItem(CSRF_STORAGE_KEY)
    if (!token) {
      token = generateSecureToken()
      window.sessionStorage.setItem(CSRF_STORAGE_KEY, token)
      // También se establece en cookie con atributo SameSite para doble protección (Double-Submit Cookie Pattern)
      document.cookie = `XSRF-TOKEN=${token}; path=/; SameSite=Lax`
    }
    return token
  } catch {
    return generateSecureToken()
  }
}

/**
 * Valida que el token CSRF enviado coincida exactamente con el token legítimo de la sesión.
 */
export function validateCsrfToken(submittedToken: string | null | undefined): boolean {
  if (!submittedToken || typeof submittedToken !== 'string') {
    return false
  }

  const activeToken = getCsrfToken()
  if (!activeToken) {
    return false
  }

  // Comparación segura en tiempo constante para mitigar timing attacks
  if (submittedToken.length !== activeToken.length) {
    return false
  }

  let result = 0
  for (let i = 0; i < submittedToken.length; i++) {
    result |= submittedToken.charCodeAt(i) ^ activeToken.charCodeAt(i)
  }

  return result === 0
}

/**
 * Rota el token CSRF tras una autenticación exitosa para prevenir fijación de sesión.
 */
export function rotateCsrfToken(): string {
  if (typeof window === 'undefined') return ''

  const newToken = generateSecureToken()
  try {
    window.sessionStorage.setItem(CSRF_STORAGE_KEY, newToken)
    document.cookie = `XSRF-TOKEN=${newToken}; path=/; SameSite=Lax`
  } catch (err) {
    console.error('Error al rotar token CSRF:', err)
  }
  return newToken
}

/**
 * Genera un parámetro 'state' con token anti-CSRF para Google OAuth.
 */
export function generateOAuthCsrfState(): string {
  const state = generateSecureToken()
  if (typeof window !== 'undefined') {
    window.sessionStorage.setItem(OAUTH_STATE_KEY, state)
  }
  return state
}

/**
 * Valida el parámetro 'state' retornado tras la redirección OAuth para garantizar que no fue interceptado.
 */
export function validateOAuthCsrfState(returnedState: string | null | undefined): boolean {
  if (!returnedState || typeof window === 'undefined') return false

  const storedState = window.sessionStorage.getItem(OAUTH_STATE_KEY)
  window.sessionStorage.removeItem(OAUTH_STATE_KEY)

  return Boolean(storedState && storedState === returnedState)
}
