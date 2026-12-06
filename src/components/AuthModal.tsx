import { useState, useEffect } from 'react'
import type { FormEvent } from 'react'
import './auth.css'
import { GoogleSignInButton } from './GoogleSignInButton'
import { isGoogleIdentityConfigured } from '../lib/googleIdentity'
import {
  MailIcon,
  LockIcon,
  UserIcon,
  EyeIcon,
  EyeOffIcon,
  ArrowRightIcon,
  ArrowLeftIcon,
  CheckCircleIcon
} from './icons'
import {
  signInWithEmail,
  signUpWithEmail,
  signInWithGoogle
} from '../lib/supabase'
import {
  getCsrfToken,
  validateCsrfToken,
  rotateCsrfToken
} from '../utils/csrf'

interface AuthModalProps {
  isOpen: boolean
  onClose: () => void
  initialMode?: 'login' | 'register'
  onSuccess: (message: string) => void
}

export function AuthModal({
  isOpen,
  onClose,
  initialMode = 'login',
  onSuccess
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [infoMsg, setInfoMsg] = useState<string | null>(null)
  const [csrfToken, setCsrfToken] = useState<string>('')

  // Inicializar o refrescar token de seguridad @csrf al abrir
  useEffect(() => {
    if (isOpen) {
      setCsrfToken(getCsrfToken())
    }
  }, [isOpen])

  if (!isOpen) return null

  const resetForm = () => {
    setEmail('')
    setPassword('')
    setFullName('')
    setErrorMsg(null)
    setInfoMsg(null)
  }

  const handleModeSwitch = (newMode: 'login' | 'register') => {
    setMode(newMode)
    resetForm()
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setInfoMsg(null)

    // Verificación de Seguridad Anti-CSRF (@csrf)
    if (!validateCsrfToken(csrfToken)) {
      setErrorMsg('Error de seguridad CSRF: Petición no autorizada o token inválido. Por favor recarga el formulario.')
      return
    }

    if (!email || !password) {
      setErrorMsg('Por favor completa todos los campos requeridos.')
      return
    }

    if (password.length < 6) {
      setErrorMsg('La contraseña debe tener al menos 6 caracteres.')
      return
    }

    setLoading(true)

    try {
      if (mode === 'login') {
        if (typeof window !== 'undefined') {
          window.sessionStorage.setItem('game_store_pending_2fa', 'true')
          window.sessionStorage.setItem('game_store_auth_provider', 'email')
        }
        const { user, error } = await signInWithEmail(email.trim(), password)
        if (error) {
          if (typeof window !== 'undefined') {
            window.sessionStorage.removeItem('game_store_pending_2fa')
          }
          setErrorMsg(error.message || 'Error al iniciar sesión. Verifica tus datos.')
        } else if (user) {
          rotateCsrfToken()
          onClose()
        }
      } else {
        if (!fullName.trim()) {
          setErrorMsg('Por favor ingresa tu nombre completo.')
          setLoading(false)
          return
        }

        const { user, error } = await signUpWithEmail(
          email.trim(),
          password,
          fullName.trim()
        )

        if (error) {
          setErrorMsg(error.message || 'Error al registrar la cuenta.')
        } else {
          rotateCsrfToken()
          setInfoMsg(
            '¡Cuenta creada exitosamente! Revisa tu bandeja de correo para confirmar tu registro.'
          )
          onSuccess('¡Cuenta creada exitosamente!')
          setTimeout(() => {
            if (user) {
              onClose()
            }
          }, 2000)
        }
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Ocurrió un error inesperado.')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleLogin = async () => {
    setErrorMsg(null)
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem('game_store_pending_2fa', 'true')
    }
    const { error } = await signInWithGoogle()
    if (error) {
      if (typeof window !== 'undefined') {
        window.sessionStorage.removeItem('game_store_pending_2fa')
      }
      setErrorMsg(`Error con Google: ${error.message}`)
    }
  }

  return (
    <div className="modal-overlay auth-overlay-night" role="dialog" aria-modal="true">
      {/* Noche estrellada con nebulosa y lluvia de meteoritos */}
      <div className="night-sky-backdrop" aria-hidden="true">
        <div className="night-glow" />
        <div className="night-stars-layer layer-1" />
        <div className="night-stars-layer layer-2" />

        {/* Meteoritos / Estrellas fugaces */}
        <div className="meteors-shower">
          <span className="meteor m-1" />
          <span className="meteor m-2" />
          <span className="meteor m-3" />
          <span className="meteor m-4" />
          <span className="meteor m-5" />
          <span className="meteor m-6" />
          <span className="meteor m-7" />
          <span className="meteor m-8" />
          <span className="meteor m-9" />
          <span className="meteor m-10" />
          <span className="meteor m-11" />
          <span className="meteor m-12" />
          <span className="meteor m-13" />
          <span className="meteor m-14" />
        </div>
      </div>

      {/* Botón flotante para regresar a la tienda */}
      <button
        type="button"
        className="night-sky-back-btn"
        onClick={onClose}
        aria-label="Volver a la tienda"
      >
        <ArrowLeftIcon size={18} />
        <span>Volver a la Tienda</span>
      </button>

      <div
        className="auth-modal-content"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Encabezado y Selector de Modo con Fases Lunares */}
        <div className="auth-header">
          <div className="auth-moon-toggle-container">
            <button
              type="button"
              className={`moon-mode-label ${mode === 'login' ? 'active' : ''}`}
              onClick={() => handleModeSwitch('login')}
            >
              Iniciar Sesión
            </button>

            <button
              type="button"
              className={`moon-toggle ${mode === 'register' ? 'is-register' : 'is-login'}`}
              onClick={() => handleModeSwitch(mode === 'login' ? 'register' : 'login')}
              role="switch"
              aria-checked={mode === 'register'}
              aria-label={mode === 'login' ? 'Cambiar a Crear Cuenta' : 'Cambiar a Iniciar Sesión'}
            >
              <span className="moon-toggle__handler">
                <span className="moon-phase-shadow" />
                <span className="crater crater--1" />
                <span className="crater crater--2" />
                <span className="crater crater--3" />
              </span>
              <span className="star star--1" />
              <span className="star star--2" />
              <span className="star star--3" />
              <span className="star star--4" />
              <span className="star star--5" />
              <span className="star star--6" />
            </button>

            <button
              type="button"
              className={`moon-mode-label ${mode === 'register' ? 'active' : ''}`}
              onClick={() => handleModeSwitch('register')}
            >
              Crear Cuenta
            </button>
          </div>
          <p className="auth-subtitle">
            {mode === 'login'
              ? 'Accede a tu biblioteca de videojuegos, compras y ofertas exclusivas'
              : 'Únete a Nexus Games y accede a descuentos gamer y betas privadas'}
          </p>
        </div>

        {/* Acceso con Google en nuestro dominio (sin pasar por xxxx.supabase.co).
            Si falta VITE_GOOGLE_CLIENT_ID se usa el flujo por redirección de Supabase. */}
        {isGoogleIdentityConfigured ? (
          <GoogleSignInButton
            mode={mode}
            onStart={() => setErrorMsg(null)}
            onError={(msg) => setErrorMsg(msg)}
          />
        ) : (
            <button
              type="button"
              className="auth-google-btn"
              onClick={handleGoogleLogin}
            >
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>
                {mode === 'login' ? 'Continuar con Google' : 'Registrarme con Google'}
              </span>
            </button>
        )}

        {/* Separador */}
        <div className="auth-divider">
          <span>o usa tu correo electrónico</span>
        </div>

        {/* Mensajes de Alerta */}
        {errorMsg && (
          <div className="auth-alert error">
            <span>{errorMsg}</span>
          </div>
        )}

        {infoMsg && (
          <div className="auth-alert success">
            <CheckCircleIcon size={16} />
            <span>{infoMsg}</span>
          </div>
        )}

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="auth-form">
          {/* Directiva de Seguridad @csrf (Token Anti-Falsificación) */}
          <input type="hidden" name="_csrf" value={csrfToken} />
          {mode === 'register' && (
            <div className="auth-field">
              <label htmlFor="reg-name" className="auth-label">
                Nombre y Apellidos
              </label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon">
                  <UserIcon size={18} />
                </span>
                <input
                  id="reg-name"
                  type="text"
                  required
                  placeholder="Tu nombre completo..."
                  value={fullName}
                  onChange={(e) => setFullName((e.target as HTMLInputElement).value)}
                  className="auth-input"
                />
              </div>
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="auth-email" className="auth-label">
              Correo Electrónico
            </label>
            <div className="auth-input-wrap">
              <span className="auth-input-icon">
                <MailIcon size={18} />
              </span>
              <input
                id="auth-email"
                type="email"
                required
                placeholder="ejemplo@correo.com"
                value={email}
                onChange={(e) => setEmail((e.target as HTMLInputElement).value)}
                className="auth-input"
              />
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="auth-password" className="auth-label">
              Contraseña
            </label>
            <div className="auth-input-wrap">
              <span className="auth-input-icon">
                <LockIcon size={18} />
              </span>
              <input
                id="auth-password"
                type={(showPassword ? 'text' : 'password') as any}
                required
                placeholder={mode === 'register' ? 'Mínimo 6 caracteres' : 'Tu contraseña'}
                value={password}
                onChange={(e) => setPassword((e.target as HTMLInputElement).value)}
                className="auth-input password-input"
              />
              <button
                type="button"
                className="auth-eye-btn"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
              >
                {showPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="auth-submit-btn"
            disabled={loading}
          >
            <span className="auth-btn-text">
              {loading ? (
                <span>Cargando...</span>
              ) : (
                <>
                  <span>{mode === 'login' ? 'Iniciar Sesión' : 'Crear mi Cuenta'}</span>
                  <ArrowRightIcon size={16} />
                </>
              )}
            </span>
            <div className="auth-btn-container-stars" aria-hidden="true">
              <span className="btn-meteor bm-1" />
              <span className="btn-meteor bm-2" />
              <span className="btn-meteor bm-3" />
              <span className="btn-meteor bm-4" />
              <span className="btn-meteor bm-5" />
              <span className="btn-meteor bm-6" />
              <span className="btn-meteor bm-7" />
            </div>
            <div className="auth-btn-glow" aria-hidden="true">
              <div className="auth-btn-circle" />
              <div className="auth-btn-circle" />
            </div>
          </button>
        </form>

        {/* Pie del modal: alternar modo */}
        <div className="auth-footer">
          {mode === 'login' ? (
            <p>
              ¿Aún no tienes cuenta?{' '}
              <button
                type="button"
                className="auth-switch-link"
                onClick={() => handleModeSwitch('register')}
              >
                Regístrate gratis
              </button>
            </p>
          ) : (
            <p>
              ¿Ya tienes una cuenta registrada?{' '}
              <button
                type="button"
                className="auth-switch-link"
                onClick={() => handleModeSwitch('login')}
              >
                Inicia sesión aquí
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
