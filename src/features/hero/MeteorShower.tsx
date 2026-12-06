import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useReducedMotion } from './useReducedMotion'

type CSSVars = CSSProperties & Record<`--${string}`, string>
type Tone = 'ice' | 'ember'

interface MeteorSpec {
  top: string
  left: string
  /** Ciclo completo en segundos. El trazo ocupa ~26 % del ciclo (2,6–6 s); el resto es cielo en calma. */
  cycle: number
  delay: number
  dist: number
  tail: number
  tone: Tone
}

/* Lluvia tranquila: pocos meteoritos, ciclos largos y retrasos dispares. */
const SHOWER: readonly MeteorSpec[] = [
  { top: '4%', left: '88%', cycle: 10, delay: 0.6, dist: 620, tail: 170, tone: 'ice' },
  { top: '-4%', left: '62%', cycle: 15, delay: 3.4, dist: 540, tail: 130, tone: 'ice' },
  { top: '16%', left: '104%', cycle: 13, delay: 6.2, dist: 720, tail: 210, tone: 'ember' },
  { top: '-2%', left: '38%', cycle: 19, delay: 9.8, dist: 460, tail: 110, tone: 'ice' },
  { top: '32%', left: '100%', cycle: 21, delay: 2.1, dist: 600, tail: 150, tone: 'ice' },
  { top: '-8%', left: '80%', cycle: 17, delay: 12.5, dist: 680, tail: 180, tone: 'ember' },
  { top: '10%', left: '54%', cycle: 23, delay: 15.4, dist: 520, tail: 120, tone: 'ice' }
]

const MAX_SPAWNED = 5
/** Zonas donde un clic no lanza meteorito: controles y bloques de texto. */
const IGNORE_SELECTOR = 'a, button, select, input, textarea, label, [role="tab"], .hero-copy, .hero-tabs'

interface Spawned {
  id: number
  x: number
  y: number
  tone: Tone
}

/**
 * Lluvia de meteoritos del hero. Se coloca entre el arte y el texto, recortada
 * al hero. Un clic en el cielo vacío lanza un meteorito desde el puntero.
 */
export function MeteorShower() {
  const reduce = useReducedMotion()
  const rootRef = useRef<HTMLDivElement>(null)
  const [paused, setPaused] = useState(false)
  const [spawned, setSpawned] = useState<Spawned[]>([])
  const seq = useRef(0)

  // Pausa cuando el hero sale de pantalla o la pestaña está oculta.
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    let offscreen = false
    const sync = () => setPaused(offscreen || document.hidden)
    const observer = new IntersectionObserver(([entry]) => {
      offscreen = !entry.isIntersecting
      sync()
    })
    observer.observe(root)
    document.addEventListener('visibilitychange', sync)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [reduce])

  // Clic en el cielo del hero: meteorito extra desde el puntero.
  useEffect(() => {
    const root = rootRef.current
    const host = root?.parentElement
    if (!root || !host) return
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0) return
      if (e.target instanceof Element && e.target.closest(IGNORE_SELECTOR)) return
      if (window.getSelection()?.toString()) return
      const rect = root.getBoundingClientRect()
      seq.current += 1
      const id = seq.current
      const meteor: Spawned = {
        id,
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        tone: id % 3 === 0 ? 'ember' : 'ice'
      }
      setSpawned((prev) => (prev.length >= MAX_SPAWNED ? prev : [...prev, meteor]))
    }
    host.addEventListener('click', onClick)
    return () => host.removeEventListener('click', onClick)
  }, [reduce])

  if (reduce) return null

  return (
    <div ref={rootRef} className="meteor-shower" aria-hidden="true" data-paused={paused ? 'true' : undefined}>
      {SHOWER.map((m, i) => {
        const style: CSSVars = {
          '--top': m.top,
          '--left': m.left,
          '--cycle': `${m.cycle}s`,
          '--delay': `${m.delay}s`,
          '--dist': `${m.dist}px`,
          '--tail': `${m.tail}px`
        }
        return <span key={i} className={`meteor meteor--${m.tone}`} style={style} />
      })}
      {spawned.map((m) => {
        const style: CSSVars = { '--x': `${m.x}px`, '--y': `${m.y}px` }
        return (
          <span
            key={m.id}
            className={`meteor meteor--spawn meteor--${m.tone}`}
            style={style}
            onAnimationEnd={() => setSpawned((prev) => prev.filter((s) => s.id !== m.id))}
          />
        )
      })}
    </div>
  )
}
