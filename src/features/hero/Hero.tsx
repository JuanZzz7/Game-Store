import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { useStore } from '../../store/StoreContext'
import { FEATURED_GAMES } from '../../data/catalog'
import { formatPrice } from '../../utils/currency'
import { ArrowRightIcon, CartIcon, CheckIcon, StarIcon } from '../../components/icons'
import { MeteorShower } from './MeteorShower'
import { useCountdown } from './useCountdown'
import { useReducedMotion } from './useReducedMotion'
import './hero.css'

/** Tiempo de salida del texto antes de que entre el del nuevo juego. */
const TEXT_EXIT_MS = 170

interface ArtLayer {
  key: number
  index: number
  kind: 'intro' | 'swap'
}

const preloaded = new Map<string, Promise<void>>()
/** Precarga y decodifica una imagen; así el fundido nunca muestra un hueco. */
function preload(src: string): Promise<void> {
  let task = preloaded.get(src)
  if (!task) {
    const img = new Image()
    img.decoding = 'async'
    img.src = src
    task = img.decode().catch(() => undefined)
    preloaded.set(src, task)
  }
  return task
}

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`
}

const pad = (n: number) => String(n).padStart(2, '0')

function OfferCountdown({ endsAt }: { endsAt: string }) {
  const { days, hours, minutes, seconds, done } = useCountdown(endsAt)

  // El resumen accesible solo cambia una vez por minuto; los dígitos quedan ocultos.
  const summary = done
    ? 'La oferta ha terminado'
    : `La oferta termina en ${plural(days, 'día', 'días')}, ${plural(hours, 'hora', 'horas')} y ${plural(minutes, 'minuto', 'minutos')}`

  const segments = [
    { value: days, unit: 'd' },
    { value: hours, unit: 'h' },
    { value: minutes, unit: 'min' },
    { value: seconds, unit: 's' }
  ]

  return (
    <div className="hero-countdown" role="timer" aria-live="off" aria-label={summary}>
      <span className="hero-countdown__label" aria-hidden="true">
        <span className="hero-countdown__pulse" />
        {done ? 'Oferta terminada' : 'La oferta termina en'}
      </span>
      <span className="hero-countdown__digits" aria-hidden="true">
        {segments.map((s, i) => (
          <span key={s.unit} className="hero-countdown__group">
            {i > 0 && <span className="hero-countdown__sep">·</span>}
            <span className="hero-countdown__seg">
              <span className="hero-countdown__num">{pad(s.value)}</span>
              <span className="hero-countdown__unit">{s.unit}</span>
            </span>
          </span>
        ))}
      </span>
    </div>
  )
}

export function Hero() {
  const { currency, addToCart, isInCart, openCart } = useStore()
  const reduce = useReducedMotion()
  const uid = useId()
  const panelId = `${uid}-panel`
  const tabId = (i: number) => `${uid}-tab-${i}`

  /** Juego elegido (pestañas y arte reaccionan al instante). */
  const [active, setActive] = useState(0)
  /** Juego cuyo texto se muestra; cambia cuando termina la salida del anterior. */
  const [shown, setShown] = useState(0)
  const [hasSwitched, setHasSwitched] = useState(false)
  const [layers, setLayers] = useState<ArtLayer[]>([{ key: 0, index: 0, kind: 'intro' }])
  const [introLoaded, setIntroLoaded] = useState(false)
  const layerSeq = useRef(0)
  const latestRequest = useRef(0)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  // Salida del texto → entrada del nuevo. Si se vuelve a elegir a mitad, se reprograma.
  useEffect(() => {
    if (active === shown) return
    const timer = window.setTimeout(() => setShown(active), reduce ? 0 : TEXT_EXIT_MS)
    return () => window.clearTimeout(timer)
  }, [active, shown, reduce])

  const select = (index: number) => {
    if (index === active) return
    setHasSwitched(true)
    setActive(index)
    const request = ++latestRequest.current
    // El arte nuevo entra cuando ya está decodificado; el anterior sigue debajo.
    void preload(FEATURED_GAMES[index].heroImage).then(() => {
      if (request !== latestRequest.current) return
      layerSeq.current += 1
      const key = layerSeq.current
      setLayers((prev) => [...prev.slice(-2), { key, index, kind: 'swap' }])
    })
  }

  const onTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = FEATURED_GAMES.length - 1
    let next: number | null = null
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = index === last ? 0 : index + 1
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = index === 0 ? last : index - 1
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = last
    if (next === null) return
    e.preventDefault()
    tabRefs.current[next]?.focus()
    select(next)
  }

  const game = FEATURED_GAMES[shown]
  const leaving = active !== shown
  const inCart = isInCart(game.id)
  const copyClass = ['hero-copy', hasSwitched ? 'is-swap' : 'is-intro', leaving ? 'is-leaving' : '']
    .filter(Boolean)
    .join(' ')

  return (
    <section id="destacado" className="hero" aria-labelledby={`${uid}-title`}>
      <div className="hero-art" aria-hidden="true">
        {layers.map((layer) => {
          const g = FEATURED_GAMES[layer.index]
          const isIntro = layer.kind === 'intro'
          return (
            <div
              key={layer.key}
              className={`hero-art__layer is-${layer.kind}${isIntro && introLoaded ? ' is-loaded' : ''}`}
              onAnimationEnd={(e) => {
                if (e.target !== e.currentTarget || isIntro) return
                // Al asentarse la capa nueva, se retiran las de debajo.
                setLayers((prev) => {
                  const at = prev.findIndex((l) => l.key === layer.key)
                  return at > 0 ? prev.slice(at) : prev
                })
              }}
            >
              <img
                src={g.heroImage}
                alt=""
                width={2000}
                height={1333}
                decoding="async"
                fetchPriority={isIntro ? 'high' : 'auto'}
                ref={
                  isIntro
                    ? (img) => {
                        if (img?.complete) setIntroLoaded(true)
                      }
                    : undefined
                }
                onLoad={isIntro ? () => setIntroLoaded(true) : undefined}
                onError={isIntro ? () => setIntroLoaded(true) : undefined}
              />
            </div>
          )
        })}
      </div>
      <div className="hero-horizon" aria-hidden="true" />

      <MeteorShower />

      <div className="wrap hero-inner">
        <div key={game.id} id={panelId} role="tabpanel" aria-labelledby={tabId(active)} className={copyClass}>
          <p className="hero-line eyebrow">{game.tagline}</p>

          <h1 id={`${uid}-title`} className="hero-line hero-title">
            {game.title}
          </h1>

          <p className="hero-line hero-meta">
            <span>{game.genre}</span>
            <span className="hero-meta__dot" aria-hidden="true" />
            <span className="hero-meta__rating">
              <span className="hero-meta__star" aria-hidden="true">
                <StarIcon size={13} />
              </span>
              <span className="visually-hidden">Valoración </span>
              {game.rating.toFixed(1)}
            </span>
            <span className="hero-meta__dot" aria-hidden="true" />
            <span className="hero-meta__platforms">
              <span className="visually-hidden">Plataformas: </span>
              {game.platforms.map((p) => (
                <span key={p} className="hero-chip">
                  {p}
                </span>
              ))}
            </span>
          </p>

          <p className="hero-line hero-desc">{game.description}</p>

          <div className="hero-line hero-offer">
            <div className="hero-price">
              <div className="hero-price__was">
                <span className="visually-hidden">Antes </span>
                <span className="price-old">{formatPrice(game.originalPrice, currency)}</span>
                <span className="discount-tag">-{game.discount}%</span>
              </div>
              <p className="price hero-price__now">
                <span className="visually-hidden">Ahora </span>
                {formatPrice(game.price, currency)}
              </p>
            </div>
            <span className="hero-offer__rule" aria-hidden="true" />
            <OfferCountdown endsAt={game.offerEndsAt} />
          </div>

          <div className="hero-line hero-ctas">
            <button
              type="button"
              className="btn btn-primary"
              onClick={(e) => (inCart ? openCart() : addToCart(game, e.currentTarget))}
            >
              <span className="hero-cta__icon" aria-hidden="true">
                {inCart ? <CheckIcon size={16} /> : <CartIcon size={17} />}
              </span>
              {inCart ? 'En el carrito' : 'Añadir al carrito'}
            </button>
            <a className="btn btn-ghost" href="#catalogo">
              Ver catálogo
              <span className="hero-cta__arrow" aria-hidden="true">
                <ArrowRightIcon size={16} />
              </span>
            </a>
          </div>
        </div>

        <div className="hero-tabs" role="tablist" aria-label="Juegos destacados">
          {FEATURED_GAMES.map((g, i) => {
            const selected = i === active
            return (
              <button
                key={g.id}
                ref={(el) => {
                  tabRefs.current[i] = el
                }}
                id={tabId(i)}
                type="button"
                role="tab"
                className="hero-tab"
                aria-selected={selected}
                aria-controls={panelId}
                tabIndex={selected ? 0 : -1}
                onClick={() => select(i)}
                onKeyDown={(e) => onTabKeyDown(e, i)}
                onPointerEnter={() => void preload(g.heroImage)}
                onFocus={() => void preload(g.heroImage)}
              >
                <span className="hero-tab__thumb">
                  <img src={g.image} alt="" width={140} height={88} loading="lazy" decoding="async" />
                </span>
                <span className="hero-tab__text">
                  <span className="hero-tab__title">{g.title}</span>
                  <span className="hero-tab__meta">
                    <span className="hero-tab__discount">-{g.discount}%</span>
                    <span className="hero-tab__price">{formatPrice(g.price, currency)}</span>
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
