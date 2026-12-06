import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import './cart.css'
import type { Game } from '../../data/catalog'
import { useStore } from '../../store/StoreContext'
import { formatPrice, type CurrencyCode } from '../../utils/currency'
import { CloseIcon } from '../../components/icons'
import { TrashIcon } from '../catalog/localIcons'
import { useFocusTrap } from './useFocusTrap'

/** Debe coincidir con la duración de salida del panel en cart.css. */
const EXIT_MS = 280
/** Debe coincidir con el colapso de una fila en cart.css. */
const ROW_EXIT_MS = 260

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function CartDrawer() {
  const {
    isCartOpen,
    closeCart,
    cart,
    removeFromCart,
    cartTotal,
    cartSavings,
    checkout,
    currency,
    user,
    openAuth,
    cartButtonRef
  } = useStore()

  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const emptyCtaRef = useRef<HTMLButtonElement>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)
  const pendingFocusIndex = useRef<number | null>(null)
  const wasOpen = useRef(false)

  // Montado durante la salida para que el panel pueda animarse hacia fuera.
  const [mounted, setMounted] = useState(isCartOpen)
  const [shown, setShown] = useState(false)
  if (isCartOpen && !mounted) setMounted(true)

  // Recordar quién tenía el foco antes de abrir (antes de moverlo al panel).
  useLayoutEffect(() => {
    if (!isCartOpen) return
    const active = document.activeElement
    returnFocusRef.current = active instanceof HTMLElement && active !== document.body ? active : null
  }, [isCartOpen])

  // Entrada, salida y foco.
  useEffect(() => {
    if (isCartOpen) {
      wasOpen.current = true
      closeRef.current?.focus({ preventScroll: true })
      let inner = 0
      const outer = requestAnimationFrame(() => {
        inner = requestAnimationFrame(() => setShown(true))
      })
      return () => {
        cancelAnimationFrame(outer)
        cancelAnimationFrame(inner)
      }
    }

    if (!wasOpen.current) return
    wasOpen.current = false
    setShown(false)
    const target = returnFocusRef.current?.isConnected ? returnFocusRef.current : cartButtonRef.current
    target?.focus({ preventScroll: true })
    returnFocusRef.current = null
    const t = window.setTimeout(() => setMounted(false), prefersReducedMotion() ? 0 : EXIT_MS)
    return () => window.clearTimeout(t)
  }, [isCartOpen, cartButtonRef])

  // Bloquear el scroll de la página (el hueco de la barra se conserva: nada salta).
  useEffect(() => {
    if (!isCartOpen) return
    const html = document.documentElement
    const prevOverflow = html.style.overflow
    const prevGutter = html.style.scrollbarGutter
    html.style.scrollbarGutter = 'stable'
    html.style.overflow = 'hidden'
    return () => {
      html.style.overflow = prevOverflow
      html.style.scrollbarGutter = prevGutter
    }
  }, [isCartOpen])

  // Esc cierra.
  useEffect(() => {
    if (!isCartOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        closeCart()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [isCartOpen, closeCart])

  useFocusTrap(panelRef, isCartOpen)

  // Tras quitar un juego, el foco pasa al siguiente (o al anterior, o al botón del estado vacío).
  useEffect(() => {
    const index = pendingFocusIndex.current
    if (index === null) return
    pendingFocusIndex.current = null
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>('[data-remove]')
    const next = buttons?.[Math.min(index, buttons.length - 1)]
    ;(next ?? emptyCtaRef.current ?? closeRef.current)?.focus({ preventScroll: true })
  }, [cart])

  if (!mounted) return null

  const subtotal = cart.reduce((acc, g) => acc + g.originalPrice, 0)
  const count = cart.length

  const handleRemoved = (id: string, index: number) => {
    pendingFocusIndex.current = index
    removeFromCart(id)
  }

  const exploreCatalog = () => {
    closeCart()
    requestAnimationFrame(() => {
      document.getElementById('catalogo')?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
    })
  }

  const goToLogin = () => {
    closeCart()
    openAuth('login')
  }

  return (
    <div className="cart-root" data-state={isCartOpen && shown ? 'open' : 'closed'}>
      <div className="cart-overlay" aria-hidden="true" onClick={closeCart} />

      <div ref={panelRef} className="cart-panel" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <header className="cart-head">
          <h2 id={titleId} className="cart-head__title">
            Tu carrito
            <span className="cart-head__count">
              {count}
              <span className="visually-hidden">{count === 1 ? ' juego' : ' juegos'}</span>
            </span>
          </h2>
          <button ref={closeRef} type="button" className="icon-btn" aria-label="Cerrar carrito" onClick={closeCart}>
            <CloseIcon size={18} />
          </button>
        </header>

        {count === 0 ? (
          <div className="cart-empty">
            <div className="cart-orbit" aria-hidden="true">
              <span className="cart-orbit__ring" />
              <span className="cart-orbit__ring cart-orbit__ring--outer" />
              <span className="cart-orbit__planet" />
              <span className="cart-orbit__arm">
                <span className="cart-orbit__moon" />
              </span>
            </div>
            <p className="cart-empty__title">Tu carrito está vacío</p>
            <p className="cart-empty__hint">Los juegos que añadas aparecerán aquí.</p>
            <button ref={emptyCtaRef} type="button" className="btn btn-primary" onClick={exploreCatalog}>
              Explorar catálogo
            </button>
          </div>
        ) : (
          <>
            <ul ref={listRef} className="cart-list" aria-label="Juegos en el carrito">
              {cart.map((game, index) => (
                <CartItemRow key={game.id} game={game} currency={currency} onRemoved={() => handleRemoved(game.id, index)} />
              ))}
            </ul>

            <footer className="cart-summary">
              <dl className="cart-summary__rows">
                <div className="cart-summary__row">
                  <dt>Subtotal</dt>
                  <dd className="cart-mono">{formatPrice(subtotal, currency)}</dd>
                </div>
                {cartSavings > 0 && (
                  <div className="cart-summary__row cart-summary__row--save">
                    <dt>Ahorro</dt>
                    <dd className="cart-mono">−{formatPrice(cartSavings, currency)}</dd>
                  </div>
                )}
                <div className="cart-summary__row cart-summary__row--total">
                  <dt>Total</dt>
                  <dd className="price">{formatPrice(cartTotal, currency)}</dd>
                </div>
              </dl>

              <button type="button" className="btn btn-primary cart-summary__pay" onClick={() => void checkout()}>
                Pagar {formatPrice(cartTotal, currency)}
              </button>
              <p className="cart-summary__trust">Pago seguro · Claves enviadas a tu correo al instante</p>

              {!user && (
                <p className="cart-summary__login">
                  ¿Tienes cuenta?{' '}
                  <button type="button" className="cart-text-btn" onClick={goToLogin}>
                    Inicia sesión
                  </button>{' '}
                  para guardar tus claves
                </p>
              )}
            </footer>
          </>
        )}
      </div>
    </div>
  )
}

interface CartItemRowProps {
  game: Game
  currency: CurrencyCode
  onRemoved: () => void
}

/** Fila del carrito. Al quitarla se pliega y se desvanece antes de salir de la lista. */
function CartItemRow({ game, currency, onRemoved }: CartItemRowProps) {
  const [leaving, setLeaving] = useState(false)
  const onRemovedRef = useRef(onRemoved)
  useLayoutEffect(() => {
    onRemovedRef.current = onRemoved
  })

  useEffect(() => {
    if (!leaving) return
    const t = window.setTimeout(() => onRemovedRef.current(), prefersReducedMotion() ? 0 : ROW_EXIT_MS)
    return () => window.clearTimeout(t)
  }, [leaving])

  const hasDiscount = game.originalPrice > game.price

  return (
    <li className="cart-item" data-leaving={leaving}>
      <div className="cart-item__inner">
        <div className="cart-item__content">
          <img className="cart-item__thumb" src={game.image} alt="" width={56} height={70} loading="lazy" decoding="async" />
          <div className="cart-item__info">
            <p className="cart-item__title">{game.title}</p>
            <p className="cart-item__platforms">{game.platforms.join(' · ')}</p>
            <p className="cart-item__prices">
              <span className="price">{formatPrice(game.price, currency)}</span>
              {hasDiscount && (
                <span className="price-old">
                  <span className="visually-hidden">Antes </span>
                  {formatPrice(game.originalPrice, currency)}
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            className="icon-btn cart-item__remove"
            data-remove
            aria-label={`Quitar ${game.title}`}
            onClick={() => setLeaving(true)}
          >
            <TrashIcon size={17} />
          </button>
        </div>
      </div>
    </li>
  )
}
