import { useEffect, useLayoutEffect, useRef } from 'react'

interface CategoryChipsProps {
  categories: readonly string[]
  active: string
  onChange: (category: string) => void
}

/**
 * Filtros por categoría con un único indicador que se desliza bajo el chip activo.
 * La posición se mide en el DOM (offsetLeft/offsetWidth) y se vuelve a medir al
 * cambiar el tamaño de cualquier chip (fuentes que cargan, rotación, zoom).
 */
export function CategoryChips({ categories, active, onChange }: CategoryChipsProps) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const isFirst = useRef(true)

  // Indicador: medir y colocar.
  useLayoutEffect(() => {
    const track = trackRef.current
    if (!track) return

    const measure = () => {
      const btn = track.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')
      if (!btn) return
      track.style.setProperty('--pill-x', `${btn.offsetLeft}px`)
      track.style.setProperty('--pill-w', `${btn.offsetWidth}px`)
    }
    measure()

    // La primera colocación no se anima: el indicador ya está en su sitio al pintar.
    let raf = 0
    if (!track.dataset.ready) {
      raf = requestAnimationFrame(() => {
        track.dataset.ready = 'true'
      })
    }

    const ro = new ResizeObserver(measure)
    ro.observe(track)
    track.querySelectorAll('button').forEach((b) => ro.observe(b))
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [active, categories])

  // En móvil la fila hace scroll: lleva el chip activo a la vista (no en la primera carga).
  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false
      return
    }
    const scroller = scrollerRef.current
    const btn = trackRef.current?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')
    if (!scroller || !btn || scroller.scrollWidth <= scroller.clientWidth) return
    const left = btn.offsetLeft
    const right = left + btn.offsetWidth
    const view = scroller.scrollLeft
    const pad = 32
    if (left < view + pad || right > view + scroller.clientWidth - pad) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      scroller.scrollTo({ left: left - scroller.clientWidth / 2 + btn.offsetWidth / 2, behavior: reduce ? 'auto' : 'smooth' })
    }
  }, [active])

  // Máscaras de borde: solo se desvanece el lado que tiene contenido oculto.
  useEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) return
    const update = () => {
      const max = scroller.scrollWidth - scroller.clientWidth
      scroller.dataset.fadeStart = String(scroller.scrollLeft > 2)
      scroller.dataset.fadeEnd = String(max - scroller.scrollLeft > 2)
    }
    update()
    scroller.addEventListener('scroll', update, { passive: true })
    const ro = new ResizeObserver(update)
    ro.observe(scroller)
    return () => {
      scroller.removeEventListener('scroll', update)
      ro.disconnect()
    }
  }, [])

  return (
    <div className="chips-scroller" ref={scrollerRef}>
      <div className="chips" ref={trackRef} role="group" aria-label="Filtrar por categoría">
        <span className="chips__pill" aria-hidden="true" />
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            className="chip"
            aria-pressed={cat === active}
            onClick={() => onChange(cat)}
          >
            {cat}
          </button>
        ))}
      </div>
    </div>
  )
}
