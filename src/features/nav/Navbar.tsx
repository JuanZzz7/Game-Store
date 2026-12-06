import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { useStore } from '../../store/StoreContext'
import type { CurrencyCode } from '../../utils/currency'
import { CartIcon, UserIcon } from '../../components/icons'
import { BrandMark } from './BrandMark'
import { useScrollSpy } from './useScrollSpy'
import './nav.css'

const LINKS = [
  { id: 'catalogo', label: 'Tienda' },
  { id: 'destacado', label: 'Ofertas' },
  { id: 'noticias', label: 'Noticias' },
  { id: 'club', label: 'Club' }
] as const

const SECTION_IDS: readonly string[] = LINKS.map((l) => l.id)
const CURRENCY_OPTIONS: readonly CurrencyCode[] = ['USD', 'COP', 'EUR']
const MOBILE_QUERY = '(max-width: 900px)'

type CSSVars = CSSProperties & Record<`--${string}`, string>

interface Indicator {
  x: number
  w: number
  /** La primera vez aparece en su sitio, sin deslizarse desde el borde. */
  instant: boolean
}

function isCurrency(value: string): value is CurrencyCode {
  return (CURRENCY_OPTIONS as readonly string[]).includes(value)
}

function readMeta(meta: Record<string, unknown> | undefined, key: string): string | null {
  const value = meta?.[key]
  return typeof value === 'string' && value.trim() !== '' ? value : null
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function Navbar() {
  const { currency, setCurrency, isLiveConnected, user, signOut, openAuth, cart, cartButtonRef, cartImpact, openCart } =
    useStore()

  const uid = useId()
  const panelId = `${uid}-panel`
  const userMenuId = `${uid}-user`
  const currencyId = `${uid}-currency`
  const panelCurrencyId = `${uid}-currency-panel`

  /* ---------- Cristal al hacer scroll ---------- */
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  /* ---------- Scroll-spy + indicador que se desliza ---------- */
  const active = useScrollSpy(SECTION_IDS)
  const listRef = useRef<HTMLUListElement>(null)
  const [indicator, setIndicator] = useState<Indicator | null>(null)

  useLayoutEffect(() => {
    const measure = () => {
      const list = listRef.current
      const label = active ? list?.querySelector<HTMLElement>(`[data-section="${active}"] .nav-link__label`) : null
      if (!list || !label) return
      const a = list.getBoundingClientRect()
      const b = label.getBoundingClientRect()
      setIndicator((prev) => ({ x: b.left - a.left, w: b.width, instant: prev === null }))
    }
    measure()
    window.addEventListener('resize', measure)
    document.fonts?.ready.then(measure).catch(() => undefined)
    return () => window.removeEventListener('resize', measure)
  }, [active])

  /* ---------- Impacto del meteorito en el carrito ---------- */
  // El número del distintivo cambia cuando el meteorito llega, no cuando se pulsa.
  const [landedImpact, setLandedImpact] = useState(cartImpact)
  const [landedCount, setLandedCount] = useState(cart.length)
  if (cartImpact !== landedImpact) {
    setLandedImpact(cartImpact)
    setLandedCount(cart.length)
  }
  const badgeCount = Math.min(landedCount, cart.length)

  useEffect(() => {
    if (cartImpact === 0) return
    const button = cartButtonRef.current
    if (!button || prefersReducedMotion()) return
    const bump = button.animate(
      [
        { transform: 'scale(1)', easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
        { transform: 'scale(1.12)', offset: 0.3, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
        { transform: 'scale(1)' }
      ],
      { duration: 460 }
    )
    return () => bump.cancel()
  }, [cartImpact, cartButtonRef])

  /* ---------- Menú del usuario ---------- */
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const userWrapRef = useRef<HTMLDivElement>(null)
  const userButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!userMenuOpen) return
    const onPointer = (e: PointerEvent) => {
      if (e.target instanceof Node && !userWrapRef.current?.contains(e.target)) setUserMenuOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setUserMenuOpen(false)
        userButtonRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [userMenuOpen])

  /* ---------- Panel móvil ---------- */
  const [panelOpen, setPanelOpen] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const firstPanelLinkRef = useRef<HTMLAnchorElement>(null)

  const closePanel = (returnFocus: boolean) => {
    setPanelOpen(false)
    if (returnFocus) toggleRef.current?.focus()
  }

  useEffect(() => {
    if (!panelOpen) return
    const body = document.body
    const prevOverflow = body.style.overflow
    body.style.overflow = 'hidden'
    // El resto de la página queda inerte: el foco solo recorre la barra y el panel.
    const inertTargets = Array.from(document.querySelectorAll<HTMLElement>('#main, footer'))
    inertTargets.forEach((el) => (el.inert = true))
    firstPanelLinkRef.current?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPanelOpen(false)
        toggleRef.current?.focus()
      }
    }
    const mq = window.matchMedia(MOBILE_QUERY)
    const onMq = () => {
      if (!mq.matches) setPanelOpen(false)
    }
    document.addEventListener('keydown', onKey)
    mq.addEventListener('change', onMq)
    return () => {
      body.style.overflow = prevOverflow
      inertTargets.forEach((el) => (el.inert = false))
      document.removeEventListener('keydown', onKey)
      mq.removeEventListener('change', onMq)
    }
  }, [panelOpen])

  /* ---------- Datos derivados ---------- */
  const meta = user?.user_metadata as Record<string, unknown> | undefined
  const displayName = readMeta(meta, 'full_name') ?? readMeta(meta, 'name') ?? user?.email ?? 'Tu cuenta'
  const avatarUrl = readMeta(meta, 'avatar_url') ?? readMeta(meta, 'picture')
  const initial = displayName.trim().charAt(0).toUpperCase() || 'N'
  const cartLabel = `Abrir carrito, ${cart.length} ${cart.length === 1 ? 'juego' : 'juegos'}`

  const indicatorStyle: CSSVars | undefined = indicator
    ? { '--ind-x': `${indicator.x}px`, '--ind-w': `${indicator.w}` }
    : undefined

  const renderCurrency = (id: string, extraClass: string) => (
    <div className={`nav-currency ${extraClass}`}>
      <label htmlFor={id} className="visually-hidden">
        Moneda
      </label>
      <select
        id={id}
        className="nav-currency__select"
        value={currency}
        onChange={(e) => {
          if (isCurrency(e.target.value)) setCurrency(e.target.value)
        }}
      >
        {CURRENCY_OPTIONS.map((code) => (
          <option key={code} value={code}>
            {code}
          </option>
        ))}
      </select>
      <svg className="nav-currency__chevron" width="12" height="12" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <polyline points="6 9 12 15 18 9" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  )

  return (
    <>
      <header className="nav" data-scrolled={scrolled || panelOpen ? 'true' : undefined}>
        <div className="wrap nav__inner">
          <a href="#main" className="nav-brand" aria-label="Nexus Games, ir al inicio">
            <BrandMark />
            <span className="nav-brand__word" aria-hidden="true">
              <span className="nav-brand__nexus">NEXUS</span>
              <span className="nav-brand__games">GAMES</span>
            </span>
          </a>

          <nav className="nav-links" aria-label="Principal">
            <ul ref={listRef} className="nav-links__list">
              {LINKS.map((link) => (
                <li key={link.id} data-section={link.id}>
                  <a
                    href={`#${link.id}`}
                    className="nav-link"
                    aria-current={active === link.id ? 'true' : undefined}
                  >
                    <span className="nav-link__label">{link.label}</span>
                  </a>
                </li>
              ))}
            </ul>
            <span
              className="nav-indicator"
              aria-hidden="true"
              data-visible={active && indicator ? 'true' : undefined}
              data-instant={indicator?.instant ? 'true' : undefined}
              style={indicatorStyle}
            />
          </nav>

          <div className="nav-actions">
            {renderCurrency(currencyId, 'nav-currency--bar')}

            {isLiveConnected && (
              <span className="nav-live" title="Catálogo sincronizado en vivo">
                <span className="nav-live__dot" aria-hidden="true" />
                <span className="nav-live__text">En vivo</span>
              </span>
            )}

            {user ? (
              <div className="nav-user" ref={userWrapRef}>
                <button
                  ref={userButtonRef}
                  type="button"
                  className="nav-user__button"
                  aria-label={`Cuenta de ${displayName}`}
                  aria-expanded={userMenuOpen}
                  aria-controls={userMenuId}
                  onClick={() => setUserMenuOpen((o) => !o)}
                >
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="" width={32} height={32} referrerPolicy="no-referrer" />
                  ) : (
                    <span className="nav-user__initial" aria-hidden="true">
                      {initial}
                    </span>
                  )}
                </button>
                <div id={userMenuId} className="nav-user__menu" data-open={userMenuOpen ? 'true' : undefined}>
                  <p className="nav-user__name">{displayName}</p>
                  {user.email && user.email !== displayName && <p className="nav-user__email">{user.email}</p>}
                  <button
                    type="button"
                    className="nav-user__signout"
                    onClick={() => {
                      setUserMenuOpen(false)
                      void signOut()
                    }}
                  >
                    Cerrar sesión
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" className="btn btn-ghost btn-sm nav-login" onClick={() => openAuth('login')}>
                <span className="nav-login__icon" aria-hidden="true">
                  <UserIcon size={16} />
                </span>
                <span className="nav-login__text">Entrar</span>
              </button>
            )}

            <button
              ref={cartButtonRef}
              type="button"
              className="icon-btn nav-cart"
              aria-label={cartLabel}
              onClick={() => {
                if (panelOpen) setPanelOpen(false)
                openCart()
              }}
            >
              <CartIcon size={19} />
              {cartImpact > 0 && <span key={`ring-${cartImpact}`} className="nav-cart__ring" aria-hidden="true" />}
              {badgeCount > 0 && (
                <span
                  key={`badge-${cartImpact}`}
                  className={`nav-cart__badge${cartImpact > 0 ? ' is-pop' : ''}`}
                  aria-hidden="true"
                >
                  {badgeCount}
                </span>
              )}
            </button>

            <button
              ref={toggleRef}
              type="button"
              className="icon-btn nav-toggle"
              aria-expanded={panelOpen}
              aria-controls={panelId}
              aria-label={panelOpen ? 'Cerrar menú' : 'Abrir menú'}
              onClick={() => (panelOpen ? closePanel(true) : setPanelOpen(true))}
            >
              <span className="nav-toggle__bars" aria-hidden="true">
                <span />
                <span />
              </span>
            </button>
          </div>
        </div>
      </header>

      <div id={panelId} className="nav-panel" data-open={panelOpen ? 'true' : undefined}>
        <div className="wrap nav-panel__inner">
          <nav aria-label="Menú">
            <ul className="nav-panel__list">
              {LINKS.map((link, i) => (
                <li key={link.id}>
                  <a
                    ref={i === 0 ? firstPanelLinkRef : undefined}
                    href={`#${link.id}`}
                    className="nav-panel__link"
                    aria-current={active === link.id ? 'true' : undefined}
                    onClick={() => closePanel(false)}
                  >
                    <span className="nav-panel__index" aria-hidden="true">
                      0{i + 1}
                    </span>
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="nav-panel__foot">
            <span className="nav-panel__caption">Moneda</span>
            {renderCurrency(panelCurrencyId, 'nav-currency--panel')}
            {isLiveConnected && (
              <span className="nav-live nav-live--panel">
                <span className="nav-live__dot" aria-hidden="true" />
                <span>En vivo</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
