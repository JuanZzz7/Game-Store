import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { useStore } from '../../store/StoreContext'
import { isSupabaseConfigured, saveNewsletterSubscriber } from '../../lib/supabase'
import { isResendConfigured, sendWelcomeNewsletterEmail } from '../../lib/resend'
import { CheckCircleIcon, FlameIcon, KeyIcon, NewspaperIcon } from '../../components/icons'
import './club.css'

type Status = 'idle' | 'submitting' | 'success' | 'error'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const BENEFITS = [
  { icon: FlameIcon, text: 'Alertas de ofertas relámpago' },
  { icon: KeyIcon, text: 'Acceso a betas privadas' },
  { icon: NewspaperIcon, text: 'Resumen semanal de novedades' }
] as const

/** Estrellas detrás de la luna: posición y retardo de parpadeo. */
const STARS: ReadonlyArray<{ x: string; y: string; d: string; s: string }> = [
  { x: '8%', y: '14%', d: '0s', s: '2px' },
  { x: '86%', y: '10%', d: '1.4s', s: '3px' },
  { x: '92%', y: '58%', d: '2.6s', s: '2px' },
  { x: '14%', y: '78%', d: '0.8s', s: '3px' },
  { x: '70%', y: '88%', d: '3.2s', s: '2px' },
  { x: '30%', y: '6%', d: '2s', s: '2px' },
  { x: '4%', y: '46%', d: '3.8s', s: '2px' }
]

function Moon() {
  return (
    <div className="club-sky" aria-hidden="true">
      {STARS.map((star, i) => (
        <span
          key={i}
          className="club-star"
          style={{ '--x': star.x, '--y': star.y, '--d': star.d, '--s': star.s } as CSSProperties}
        />
      ))}
      <div className="club-moon-system">
        {/* Mitad trasera de la órbita: queda detrás de la luna */}
        <div className="club-orbit club-orbit--back" />
        <div className="club-moon">
          <span className="club-crater club-crater--1" />
          <span className="club-crater club-crater--2" />
          <span className="club-crater club-crater--3" />
          <span className="club-crater club-crater--4" />
        </div>
        {/* Mitad delantera de la órbita y el satélite, por encima de la luna */}
        <div className="club-orbit club-orbit--front" />
        <div className="club-sat-track">
          <div className="club-sat-x">
            <div className="club-sat-y">
              <span className="club-sat" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function Club() {
  const { showToast } = useStore()
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)
  const [joinedEmail, setJoinedEmail] = useState('')
  const doneRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const inputId = useId()
  const hintId = useId()
  const errorId = useId()

  // Al confirmar, el foco pasa al mensaje para que no se pierda con el formulario.
  useEffect(() => {
    if (status === 'success') doneRef.current?.focus()
  }, [status])

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (status === 'submitting') return

    const value = email.trim()
    if (!value) {
      setStatus('error')
      setError('Escribe tu correo para unirte.')
      return
    }
    if (!EMAIL_RE.test(value)) {
      setStatus('error')
      setError('Ese correo no parece válido. Revisa que tenga @ y un dominio, por ejemplo tu@correo.com.')
      return
    }

    setStatus('submitting')
    setError(null)
    try {
      if (isSupabaseConfigured) {
        const saved = await saveNewsletterSubscriber(value)
        if (!saved) throw new Error('No se guardó el suscriptor')
      }
      if (isResendConfigured) {
        await sendWelcomeNewsletterEmail(value)
      }
      setJoinedEmail(value)
      setStatus('success')
      showToast('¡Bienvenido al Club Galáctico!', 'success')
    } catch (err) {
      console.error('[Club] Error al registrar el correo:', err)
      setStatus('error')
      inputRef.current?.focus()
      setError('No pudimos apuntarte ahora mismo. Inténtalo de nuevo en unos segundos.')
    }
  }

  const isSubmitting = status === 'submitting'
  const hasError = status === 'error' && error !== null

  return (
    <section id="club" className="section club" aria-labelledby="club-title">
      <div className="wrap">
        <div className="club-band">
          <div className="club-copy">
            <span className="eyebrow">Club Galáctico</span>
            <h2 id="club-title" className="club-title">
              Ofertas antes que nadie, cada viernes
            </h2>
            <p className="club-lead">
              Te mandamos las rebajas de la semana por correo antes de que aparezcan en la portada.
            </p>

            <ul className="club-benefits" role="list">
              {BENEFITS.map(({ icon: Icon, text }) => (
                <li key={text}>
                  <span className="club-benefit-icon" aria-hidden="true">
                    <Icon size={16} />
                  </span>
                  {text}
                </li>
              ))}
            </ul>

            <div className="club-action">
              {status !== 'success' && (
                <form className="club-form" onSubmit={handleSubmit} noValidate aria-busy={isSubmitting}>
                  <label htmlFor={inputId} className="club-label">
                    Tu correo
                  </label>
                  <div className="club-field">
                    <input
                      ref={inputRef}
                      id={inputId}
                      className="club-input"
                      type="email"
                      name="email"
                      inputMode="email"
                      autoComplete="email"
                      spellCheck={false}
                      placeholder="tu@correo.com"
                      required
                      value={email}
                      readOnly={isSubmitting}
                      aria-invalid={hasError}
                      aria-describedby={hasError ? `${errorId} ${hintId}` : hintId}
                      onChange={(e) => {
                        setEmail(e.target.value)
                        if (status === 'error') {
                          setStatus('idle')
                          setError(null)
                        }
                      }}
                    />
                    <button type="submit" className="btn btn-primary club-submit" disabled={isSubmitting}>
                      {isSubmitting && <span className="club-spinner" aria-hidden="true" />}
                      Unirme al club
                    </button>
                  </div>
                  {hasError && (
                    <p id={errorId} className="club-error" role="alert">
                      {error}
                    </p>
                  )}
                  <p id={hintId} className="club-hint">
                    Un correo por semana. Te das de baja con un clic.
                  </p>
                </form>
              )}

              <div role="status" aria-live="polite" className="club-live">
                {status === 'success' && (
                  <div ref={doneRef} tabIndex={-1} className="club-done">
                    <span className="club-done-icon" aria-hidden="true">
                      <CheckCircleIcon size={22} />
                    </span>
                    <div>
                      <p className="club-done-title">Ya estás dentro</p>
                      <p className="club-done-text">
                        El viernes llega tu primer resumen a <strong>{joinedEmail}</strong>.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <Moon />
        </div>
      </div>
    </section>
  )
}
