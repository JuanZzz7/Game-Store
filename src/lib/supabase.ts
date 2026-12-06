import { createClient } from '@supabase/supabase-js'
import type { User } from '@supabase/supabase-js'
import { generateOAuthCsrfState } from '../utils/csrf'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl.startsWith('http') &&
  !supabaseUrl.includes('tu-proyecto')
)

if (!isSupabaseConfigured) {
  console.warn(
    '[Supabase] Las credenciales no están configuradas completamente en .env.local. ' +
    'Asegúrate de que VITE_SUPABASE_URL sea una URL válida (ej: https://xyz.supabase.co) ' +
    'y VITE_SUPABASE_ANON_KEY tu clave anónima (anon/publishable key).'
  )
}

// Cliente de Supabase
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null

export interface GameRecord {
  id: string
  title: string
  genre: string
  category: string
  platforms: string[]
  rating: number
  price: number
  original_price: number
  discount: number
  image_url: string
}

export interface NewsRecord {
  id: string
  title: string
  category: string
  published_date: string
  excerpt: string
  image_url: string
}

// ==========================================
// AUTENTICACIÓN (Email & Password + Google OAuth)
// ==========================================

export async function signInWithEmail(
  email: string,
  password: string
): Promise<{ user: User | null; error: Error | null }> {
  if (!supabase) {
    return {
      user: null,
      error: new Error('Supabase no está configurado. Revisa tu archivo .env.local')
    }
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })

    return {
      user: data.user,
      error: error ? new Error(error.message) : null
    }
  } catch (err: any) {
    return { user: null, error: err }
  }
}

export async function signUpWithEmail(
  email: string,
  password: string,
  fullName: string
): Promise<{ user: User | null; error: Error | null }> {
  if (!supabase) {
    return {
      user: null,
      error: new Error('Supabase no está configurado. Revisa tu archivo .env.local')
    }
  }

  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName
        }
      }
    })

    return {
      user: data.user,
      error: error ? new Error(error.message) : null
    }
  } catch (err: any) {
    return { user: null, error: err }
  }
}

export async function signInWithGoogle(): Promise<{ error: Error | null }> {
  if (!supabase) {
    return {
      error: new Error('Supabase no está configurado. Revisa tu archivo .env.local')
    }
  }

  try {
    // Marcamos que se inició autenticación con Google para requerir Verificación en Dos Pasos (2FA)
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem('game_store_pending_2fa', 'true')
      window.sessionStorage.setItem('game_store_auth_provider', 'google')
    }

    // Generamos token anti-CSRF para proteger la redirección OAuth contra ataques de falsificación
    const csrfState = generateOAuthCsrfState()

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
        queryParams: {
          access_type: 'offline',
          prompt: 'select_account consent',
          state: csrfState,
        }
      }
    })

    return { error: error ? new Error(error.message) : null }
  } catch (err: any) {
    return { error: err }
  }
}

/**
 * Inicia sesión con el ID token que entrega el botón de Google en nuestra propia página.
 * `rawNonce` es el valor original cuyo hash SHA-256 se le pasó a Google.
 */
export async function signInWithGoogleIdToken(
  idToken: string,
  rawNonce: string
): Promise<{ user: User | null; error: Error | null }> {
  if (!supabase) {
    return { user: null, error: new Error('Supabase no está configurado. Revisa tu archivo .env.local') }
  }

  // Igual que en el flujo por redirección: todo inicio con Google pasa por la verificación 2FA.
  window.sessionStorage.setItem('game_store_pending_2fa', 'true')
  window.sessionStorage.setItem('game_store_auth_provider', 'google')

  try {
    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: idToken,
      nonce: rawNonce
    })
    if (error) {
      window.sessionStorage.removeItem('game_store_pending_2fa')
      return { user: null, error: new Error(error.message) }
    }
    return { user: data.user, error: null }
  } catch (err) {
    window.sessionStorage.removeItem('game_store_pending_2fa')
    return { user: null, error: err instanceof Error ? err : new Error(String(err)) }
  }
}

export async function signOutUser(): Promise<{ error: Error | null }> {
  if (typeof window !== 'undefined') {
    window.sessionStorage.removeItem('game_store_pending_2fa')
    window.sessionStorage.removeItem('game_store_auth_provider')
    Object.keys(window.sessionStorage).forEach((key) => {
      if (key.startsWith('game_store_2fa_verified_')) {
        window.sessionStorage.removeItem(key)
      }
    })
  }
  if (!supabase) return { error: null }
  const { error } = await supabase.auth.signOut()
  return { error: error ? new Error(error.message) : null }
}

export async function getCurrentUser(): Promise<User | null> {
  if (!supabase) return null
  try {
    const { data: { user } } = await supabase.auth.getUser()
    return user
  } catch {
    return null
  }
}

// ==========================================
// SERVICIOS DE DATOS
// ==========================================

export async function fetchGamesFromSupabase(): Promise<GameRecord[] | null> {
  if (!supabase) return null

  try {
    const { data, error } = await supabase
      .from('games')
      .select('*')
      .order('rating', { ascending: false })

    if (error) {
      console.error('[Supabase] Error al consultar juegos:', error.message)
      return null
    }

    return data && data.length > 0 ? (data as GameRecord[]) : null
  } catch (err) {
    console.error('[Supabase] Excepción al consultar juegos:', err)
    return null
  }
}

export async function fetchNewsFromSupabase(): Promise<NewsRecord[] | null> {
  if (!supabase) return null

  try {
    const { data, error } = await supabase
      .from('news')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('[Supabase] Error al consultar noticias:', error.message)
      return null
    }

    return data && data.length > 0 ? (data as NewsRecord[]) : null
  } catch (err) {
    console.error('[Supabase] Excepción al consultar noticias:', err)
    return null
  }
}

export async function saveNewsletterSubscriber(email: string): Promise<boolean> {
  if (!supabase) return false

  try {
    const { error } = await supabase
      .from('subscribers')
      .insert([{ email, subscribed_at: new Date().toISOString() }])

    if (error) {
      console.error('[Supabase] Error al guardar suscriptor:', error.message)
      return false
    }

    return true
  } catch (err) {
    console.error('[Supabase] Excepción al guardar suscriptor:', err)
    return false
  }
}

export async function saveOrder(orderData: {
  customer_name?: string
  total: number
  items: Array<{ id: string; title: string; price: number }>
}): Promise<boolean> {
  if (!supabase) return false

  try {
    const { error } = await supabase
      .from('orders')
      .insert([
        {
          total: orderData.total,
          items: orderData.items,
          created_at: new Date().toISOString()
        }
      ])

    if (error) {
      console.error('[Supabase] Error al registrar orden:', error.message)
      return false
    }

    return true
  } catch (err) {
    console.error('[Supabase] Excepción al registrar orden:', err)
    return false
  }
}
