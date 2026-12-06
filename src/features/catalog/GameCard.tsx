import { useRef, type MouseEvent, type PointerEvent } from 'react'
import type { Game } from '../../data/catalog'
import { useStore } from '../../store/StoreContext'
import { formatPrice } from '../../utils/currency'
import { CheckIcon, PlusIcon, StarIcon } from '../../components/icons'

/**
 * Tarjeta del catálogo. No es un enlace (no hay ficha de juego): el único
 * control es el botón de añadir. El brillo que sigue al cursor es decorativo.
 */
export function GameCard({ game }: { game: Game }) {
  const { currency, isInCart, addToCart, openCart } = useStore()
  const inCart = isInCart(game.id)
  const cardRef = useRef<HTMLElement>(null)
  const frame = useRef(0)

  const handlePointerMove = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return
    const { clientX, clientY } = e
    if (frame.current) return
    frame.current = requestAnimationFrame(() => {
      frame.current = 0
      const el = cardRef.current
      if (!el) return
      const r = el.getBoundingClientRect()
      el.style.setProperty('--mx', `${clientX - r.left}px`)
      el.style.setProperty('--my', `${clientY - r.top}px`)
    })
  }

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (inCart) {
      openCart()
      return
    }
    addToCart(game, e.currentTarget)
  }

  const hasDiscount = game.discount > 0 && game.originalPrice > game.price

  return (
    <article className="game-card" ref={cardRef} onPointerMove={handlePointerMove}>
      <div className="game-card__media">
        <img
          src={game.image}
          alt={game.title}
          width={400}
          height={500}
          loading="lazy"
          decoding="async"
        />
        {hasDiscount && <span className="discount-tag game-card__discount">−{game.discount}%</span>}
        <span className="game-card__rating">
          <StarIcon size={12} />
          <span className="visually-hidden">Valoración: </span>
          {game.rating.toFixed(1)}
          <span className="visually-hidden"> de 5</span>
        </span>
      </div>

      <div className="game-card__body">
        <p className="game-card__genre">{game.genre}</p>
        <h3 className="game-card__title">{game.title}</h3>
        <ul className="game-card__platforms" aria-label="Plataformas">
          {game.platforms.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>

        <div className="game-card__footer">
          <p className="game-card__prices">
            {hasDiscount && (
              <span className="price-old">
                <span className="visually-hidden">Antes </span>
                {formatPrice(game.originalPrice, currency)}
              </span>
            )}
            <span className="price">
              {hasDiscount && <span className="visually-hidden">Ahora </span>}
              {formatPrice(game.price, currency)}
            </span>
          </p>

          <button
            type="button"
            className={`btn btn-sm game-card__add ${inCart ? 'btn-ghost' : 'btn-primary'}`}
            data-in-cart={inCart}
            aria-label={inCart ? `En el carrito: ${game.title}. Abrir carrito` : `Añadir ${game.title} al carrito`}
            onClick={handleClick}
          >
            <span className="add-label add-label--add" aria-hidden="true">
              <PlusIcon size={14} />
              Añadir
            </span>
            <span className="add-label add-label--done" aria-hidden="true">
              <CheckIcon size={14} />
              En el carrito
            </span>
          </button>
        </div>
      </div>
    </article>
  )
}
