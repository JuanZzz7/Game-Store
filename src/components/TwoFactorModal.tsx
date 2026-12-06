import { useState, useEffect, useRef } from 'react'
import type { FormEvent } from 'react'
import './auth.css'
import type { User } from '@supabase/supabase-js'
import {
  ShieldCheckIcon,
  CheckCircleIcon,
  ArrowRightIcon,
  CloseIcon,
  KeyIcon,
  MailIcon
} from './icons'
import { signOutUser } from '../lib/supabase'
import { isResendConfigured, sendTwoFactorCodeEmail } from '../lib/resend'

interface TwoFactorModalProps {
  isOpen: boolean
  user: User | null
  onSuccess: (message: string) => void
  onCancel: () => void
}

export const TwoFactorModal = ({
  isOpen,
  user,
  onSuccess,
  onCancel
}: TwoFactorModalProps) => {
  // 6 casillas numéricas para el código de verificación
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', ''])
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [timer, setTimer] = useState(60)
  const [expectedCode, setExpectedCode] = useState<string>('')
  const [copied, setCopied] = useState(false)
  const [emailStatus, setEmailStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [emailErrorDetail, setEmailErrorDetail] = useState<string | null>(null)

  const inputRefs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null)
  ]

  const dispatchVerificationEmail = async (targetEmail: string, code: string) => {
    if (!isResendConfigured) {
      setEmailStatus('error')
      setEmailErrorDetail('Resend API no está configurada.')
      return
    }

    setEmailStatus('sending')
    setEmailErrorDetail(null)

    const result = await sendTwoFactorCodeEmail(targetEmail, code)
    if (result.success) {
      setEmailStatus('sent')
    } else {
      setEmailStatus('error')
      setEmailErrorDetail(result.error || 'No se pudo entregar el correo.')
    }
  }

  // Generar código y enviarlo al correo del usuario al abrir el modal
  useEffect(() => {
    if (!isOpen || !user) return

    const randomCode = Math.floor(100000 + Math.random() * 900000).toString()
    setExpectedCode(randomCode)
    setTimer(60)
    setDigits(['', '', '', '', '', ''])
    setErrorMsg(null)
    setLoading(false)

    const targetEmail = user.email || user.user_metadata?.email
    if (targetEmail) {
      dispatchVerificationEmail(targetEmail, randomCode)
    }

    setTimeout(() => {
      inputRefs[0].current?.focus()
    }, 150)
  }, [isOpen, user?.id])

  // Contador regresivo para reenvío
  useEffect(() => {
    if (!isOpen || timer <= 0) return
    const interval = setInterval(() => {
      setTimer((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(interval)
  }, [isOpen, timer])

  if (!isOpen) return null

  const handleDigitChange = (index: number, value: string) => {
    if (value.length > 1) {
      const cleanDigits = value.replace(/\D/g, '').slice(0, 6).split('')
      if (cleanDigits.length > 0) {
        const newDigits = [...digits]
        cleanDigits.forEach((d, i) => {
          if (index + i < 6) newDigits[index + i] = d
        })
        setDigits(newDigits)
        setErrorMsg(null)
        const nextIdx = Math.min(index + cleanDigits.length, 5)
        inputRefs[nextIdx].current?.focus()
        return
      }
    }

    const singleChar = value.replace(/\D/g, '').slice(-1)
    const newDigits = [...digits]
    newDigits[index] = singleChar
    setDigits(newDigits)
    setErrorMsg(null)

    if (singleChar && index < 5) {
      inputRefs[index + 1].current?.focus()
    }
  }

  const handleKeyDown = (index: number, e: KeyboardEvent) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs[index - 1].current?.focus()
    }
  }

  const handleResend = () => {
    if (timer > 0) return
    const newCode = Math.floor(100000 + Math.random() * 900000).toString()
    setExpectedCode(newCode)
    setTimer(60)
    setDigits(['', '', '', '', '', ''])
    setErrorMsg(null)
    setCopied(false)

    const targetEmail = user?.email || user?.user_metadata?.email
    if (targetEmail) {
      dispatchVerificationEmail(targetEmail, newCode)
    }

    inputRefs[0].current?.focus()
  }

  const handleAutoFill = () => {
    setDigits(expectedCode.split(''))
    setCopied(true)
    setErrorMsg(null)
    setTimeout(() => setCopied(false), 2000)
    inputRefs[5].current?.focus()
  }

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault()
    const enteredCode = digits.join('')

    if (enteredCode.length < 6) {
      setErrorMsg('Por favor ingresa los 6 dígitos del código de verificación.')
      return
    }

    setLoading(true)
    setErrorMsg(null)

    setTimeout(() => {
      if (enteredCode === expectedCode) {
        onSuccess('¡Código verificado! Sesión iniciada correctamente.')
      } else {
        setErrorMsg('El código ingresado es incorrecto. Revisa el correo enviado e intenta nuevamente.')
        setLoading(false)
      }
    }, 500)
  }

  const handleCancel = async () => {
    await signOutUser()
    onCancel()
  }

  const userEmail = user?.email || user?.user_metadata?.email || 'tu correo electrónico'
  const isGoogle =
    user?.app_metadata?.provider === 'google' ||
    user?.identities?.some((i) => i.provider === 'google')

  return (
    <div className="modal-overlay auth-overlay-night" role="dialog" aria-modal="true">
      <div className="twofa-modal-content" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close"
          onClick={handleCancel}
          aria-label="Cerrar y cancelar autenticación"
        >
          <CloseIcon size={18} />
        </button>

        {/* Encabezado con Icono de Seguridad */}
        <div className="twofa-header">
          <div className="twofa-icon-badge">
            <ShieldCheckIcon size={32} />
          </div>
          <div className="twofa-step-badge">Verificación por Correo Electrónico</div>
          <h2 className="twofa-title">Ingresa tu Código de Acceso</h2>
          <p className="twofa-subtitle">
            {emailStatus === 'sending' && (
              <>Enviando código de verificación de 6 dígitos a <strong className="twofa-google-text">{userEmail}</strong>...</>
            )}
            {emailStatus === 'sent' && (
              <>Hemos enviado un código de 6 dígitos a <strong className="twofa-google-text">{userEmail}</strong>. Ingrésalo a continuación para iniciar sesión.</>
            )}
            {(emailStatus === 'error' || emailStatus === 'idle') && (
              <>Para completar tu acceso a Nexus Games, ingresa el código de seguridad de 6 dígitos correspondiente a <strong className="twofa-google-text">{userEmail}</strong>.</>
            )}
          </p>
        </div>

        {/* Tarjeta informativa de la cuenta */}
        <div className="twofa-account-card">
          <div className="twofa-account-icon">
            {isGoogle ? (
              <svg width="20" height="20" viewBox="0 0 24 24">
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
            ) : (
              <MailIcon size={20} />
            )}
          </div>
          <div className="twofa-account-details">
            <span className="twofa-account-label">
              {emailStatus === 'sent' ? 'Correo enviado a' : 'Cuenta'}
            </span>
            <span className="twofa-account-email">{userEmail}</span>
          </div>
          <div className="twofa-verified-tag">
            <CheckCircleIcon size={14} />
            <span>{emailStatus === 'sent' ? 'Enviado' : 'Activo'}</span>
          </div>
        </div>

        {/* Si hubo restricción sandbox de Resend (ej. correo distinto al propietario de la cuenta Resend), mostramos el código de respaldo para no bloquear la prueba */}
        {emailStatus === 'error' && (
          <div className="twofa-demo-box">
            <div className="twofa-demo-info">
              <KeyIcon size={16} />
              <span>
                Código de respaldo {emailErrorDetail ? `(Sandbox Resend)` : ''}:
              </span>
            </div>
            <div className="twofa-demo-code-row">
              <span className="twofa-demo-code">
                {expectedCode.slice(0, 3)} - {expectedCode.slice(3)}
              </span>
              <button
                type="button"
                className="twofa-autofill-btn"
                onClick={handleAutoFill}
                title="Pegar código automáticamente"
              >
                {copied ? '¡Copiado!' : 'Autocompletar'}
              </button>
            </div>
          </div>
        )}

        {/* Mensaje de Error */}
        {errorMsg && (
          <div className="auth-alert error">
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Formulario de 6 dígitos */}
        <form onSubmit={handleVerify} className="twofa-form">
          <div className="twofa-digits-container">
            {digits.map((digit, idx) => (
              <input
                key={idx}
                ref={inputRefs[idx]}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleDigitChange(idx, (e.target as HTMLInputElement).value)}
                onKeyDown={(e) => handleKeyDown(idx, e as any)}
                className={`twofa-digit-input ${digit ? 'filled' : ''}`}
                autoComplete="one-time-code"
                aria-label={`Dígito ${idx + 1}`}
              />
            ))}
          </div>

          {/* Temporizador y reenvío */}
          <div className="twofa-timer-row">
            {timer > 0 ? (
              <span className="twofa-timer-text">
                Puedes solicitar un nuevo código en: <strong>{timer}s</strong>
              </span>
            ) : (
              <button
                type="button"
                className="twofa-resend-btn"
                onClick={handleResend}
              >
                Reenviar código a mi correo
              </button>
            )}
          </div>

          {/* Botón de envío con diseño cósmico de meteoritos */}
          <button
            type="submit"
            className="auth-submit-btn twofa-submit-btn"
            disabled={loading || digits.join('').length < 6}
          >
            <span className="auth-btn-text">
              {loading ? (
                <span>Verificando código...</span>
              ) : (
                <>
                  <span>Verificar e Iniciar Sesión</span>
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
            </div>
            <div className="auth-btn-glow" aria-hidden="true">
              <div className="auth-btn-circle" />
              <div className="auth-btn-circle" />
            </div>
          </button>

          {/* Botón secundario para cancelar */}
          <button
            type="button"
            className="twofa-cancel-btn"
            onClick={handleCancel}
          >
            Cancelar e intentar con otra cuenta
          </button>
        </form>
      </div>
    </div>
  )
}
