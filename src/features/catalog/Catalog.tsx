import { useId, useMemo, useRef, useState, type CSSProperties } from 'react'
import './catalog.css'
import { CATEGORIES, type Game } from '../../data/catalog'
import { useStore } from '../../store/StoreContext'
import { ChevronDownIcon, CloseIcon } from '../../components/icons'
import { CategoryChips } from './CategoryChips'
import { GameCard } from './GameCard'
import { Constellation, SearchIcon } from './localIcons'

type SortKey = 'featured' | 'discount' | 'price-asc' | 'price-desc' | 'rating'

const SORT_OPTIONS: ReadonlyArray<{ value: SortKey; label: string }> = [
  { value: 'featured', label: 'Destacados' },
  { value: 'discount', label: 'Mayor descuento' },
  { value: 'price-asc', label: 'Precio: menor a mayor' },
  { value: 'price-desc', label: 'Precio: mayor a menor' },
  { value: 'rating', label: 'Mejor valorados' }
]

const ALL = CATEGORIES[0]

type CSSVars = CSSProperties & Record<`--${string}`, string>

/** Minúsculas y sin tildes: "acción" encuentra "Accion" y viceversa. */
function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

function isSortKey(value: string): value is SortKey {
  return SORT_OPTIONS.some((o) => o.value === value)
}

function sortGames(list: Game[], sort: SortKey): Game[] {
  const copy = [...list]
  switch (sort) {
    case 'discount':
      return copy.sort((a, b) => b.discount - a.discount)
    case 'price-asc':
      return copy.sort((a, b) => a.price - b.price)
    case 'price-desc':
      return copy.sort((a, b) => b.price - a.price)
    case 'rating':
      return copy.sort((a, b) => b.rating - a.rating)
    default:
      return copy
  }
}

/**
 * Retardo de entrada por posición: huecos que se acortan (~30 ms al principio)
 * y un tope de 240 ms, para que la oleada nunca haga esperar.
 */
function enterDelay(index: number): number {
  return Math.round(Math.min(240, 250 * (1 - Math.pow(0.88, index))))
}

export function Catalog() {
  const { games } = useStore()
  const [category, setCategory] = useState<string>(ALL)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortKey>('featured')
  const searchRef = useRef<HTMLInputElement>(null)
  const ids = useId()

  const results = useMemo(() => {
    const q = normalize(query)
    const filtered = games.filter(
      (g) => (category === ALL || g.category === category) && (q === '' || normalize(g.title).includes(q))
    )
    return sortGames(filtered, sort)
  }, [games, category, query, sort])

  // Oleada de entrada: solo cuando el usuario cambia un filtro y el resultado cambia de verdad.
  // Ni en la primera carga ni cuando llegan datos remotos. (Ajuste de estado durante el render.)
  const filterKey = `${category}|${sort}|${normalize(query)}`
  const resultKey = results.map((g) => g.id).join(',')
  const [prev, setPrev] = useState({ filterKey, resultKey })
  const [wave, setWave] = useState(0)
  if (prev.filterKey !== filterKey || prev.resultKey !== resultKey) {
    if (prev.filterKey !== filterKey && prev.resultKey !== resultKey) setWave((w) => w + 1)
    setPrev({ filterKey, resultKey })
  }

  const isFiltered = category !== ALL || query !== '' || sort !== 'featured'
  const count = results.length

  const resetFilters = () => {
    setCategory(ALL)
    setQuery('')
    setSort('featured')
    // El botón desaparece con el estado vacío: el foco vuelve al buscador.
    searchRef.current?.focus()
  }

  const clearSearch = () => {
    setQuery('')
    searchRef.current?.focus()
  }

  return (
    <section id="catalogo" className="section catalog" aria-labelledby={`${ids}-title`}>
      <div className="wrap">
        <header className="section-head">
          <div>
            <span className="eyebrow">Catálogo</span>
            <h2 id={`${ids}-title`}>Juegos con descuento esta semana</h2>
          </div>
          <p className="catalog__meta">
            <span className="catalog__count">{games.length}</span> juegos · claves digitales para PC, PS5 y Xbox
          </p>
        </header>

        <div className="catalog-toolbar">
          <CategoryChips categories={CATEGORIES} active={category} onChange={setCategory} />

          <div className="catalog-toolbar__controls">
            <div className="search-field">
              <label htmlFor={`${ids}-search`} className="visually-hidden">
                Buscar juego
              </label>
              <SearchIcon size={18} className="search-field__icon" />
              <input
                ref={searchRef}
                id={`${ids}-search`}
                type="search"
                className="search-field__input"
                placeholder="Buscar juego"
                autoComplete="off"
                spellCheck={false}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && query) {
                    e.preventDefault()
                    setQuery('')
                  }
                }}
              />
              {query && (
                <button type="button" className="search-field__clear" aria-label="Borrar búsqueda" onClick={clearSearch}>
                  <CloseIcon size={16} />
                </button>
              )}
            </div>

            <div className="select-field">
              <label htmlFor={`${ids}-sort`} className="visually-hidden">
                Ordenar por
              </label>
              <select
                id={`${ids}-sort`}
                className="select-field__input"
                value={sort}
                onChange={(e) => {
                  if (isSortKey(e.target.value)) setSort(e.target.value)
                }}
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <ChevronDownIcon size={16} className="select-field__icon" />
            </div>
          </div>
        </div>

        <p className="visually-hidden" role="status" aria-live="polite">
          {count === 1 ? 'Mostrando 1 juego' : `Mostrando ${count} juegos`}
        </p>

        {count > 0 ? (
          <ul className="catalog-grid">
            {results.map((game, i) => (
              <li
                key={`${game.id}-${wave}`}
                className={wave > 0 ? 'catalog-grid__item is-entering' : 'catalog-grid__item'}
                style={wave > 0 ? ({ '--enter-delay': `${enterDelay(i)}ms` } as CSSVars) : undefined}
              >
                <GameCard game={game} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="catalog-empty">
            <Constellation className="catalog-empty__art" />
            <p className="catalog-empty__title">
              {query.trim() ? `Ningún juego coincide con “${query.trim()}”` : 'Ningún juego en esta categoría'}
            </p>
            <p className="catalog-empty__hint">Prueba con otro nombre o vuelve a ver todo el catálogo.</p>
            {isFiltered && (
              <button type="button" className="btn btn-ghost" onClick={resetFilters}>
                Limpiar filtros
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
