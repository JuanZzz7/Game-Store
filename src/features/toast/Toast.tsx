import { useEffect, useState } from 'react'
import { useStore, type ToastMessage } from '../../store/StoreContext'
import { CheckCircleIcon, SparklesIcon } from '../../components/icons'
import './toast.css'

/** Debe coincidir con la duración de `toast-out` en toast.css. */
const EXIT_MS = 200

interface RenderedToast {
  toast: ToastMessage
  leaving: boolean
}

export function Toast() {
  const { toast } = useStore()
  const [items, setItems] = useState<RenderedToast[]>([])

  // El aviso anterior se queda 200 ms animando su salida mientras entra el nuevo
  // (o mientras desaparece, si el estado vuelve a null).
  useEffect(() => {
    setItems((prev) => {
      const next = prev.map((item) => (item.toast.id === toast?.id ? item : { ...item, leaving: true }))
      if (toast && !prev.some((item) => item.toast.id === toast.id)) next.push({ toast, leaving: false })
      return next
    })
    const timer = window.setTimeout(() => {
      setItems((prev) => prev.filter((item) => !item.leaving))
    }, EXIT_MS)
    return () => window.clearTimeout(timer)
  }, [toast])

  return (
    <div className="toast-region" role="status" aria-live="polite" aria-atomic="true">
      {items.map(({ toast: t, leaving }) => (
        <div key={t.id} className={`toast toast--${t.tone}${leaving ? ' is-leaving' : ''}`} aria-hidden={leaving || undefined}>
          <span className="toast-icon" aria-hidden="true">
            {t.tone === 'success' ? <CheckCircleIcon size={18} /> : <SparklesIcon size={18} />}
          </span>
          <p className="toast-text">{t.text}</p>
        </div>
      ))}
    </div>
  )
}
