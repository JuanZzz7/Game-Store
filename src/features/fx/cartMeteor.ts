/**
 * Lanza un meteorito desde `origin` hasta `target` siguiendo una curva.
 * La estela apunta siempre hacia atrás, en sentido contrario al movimiento.
 * Resuelve cuando el meteorito impacta (o de inmediato si el usuario pidió
 * movimiento reducido).
 */
export function launchCartMeteor(origin: HTMLElement, target: HTMLElement): Promise<void> {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduce) return Promise.resolve()

  const a = origin.getBoundingClientRect()
  const b = target.getBoundingClientRect()
  const p0 = { x: a.left + a.width / 2, y: a.top + a.height / 2 }
  const p2 = { x: b.left + b.width / 2, y: b.top + b.height / 2 }
  // Punto de control: arco hacia arriba, desplazado hacia el origen.
  const p1 = {
    x: p0.x + (p2.x - p0.x) * 0.25,
    y: Math.min(p0.y, p2.y) - Math.max(140, Math.abs(p2.x - p0.x) * 0.35)
  }

  const host = document.createElement('div')
  host.className = 'cart-meteor'
  host.setAttribute('aria-hidden', 'true')
  host.innerHTML = '<span class="cart-meteor__tail"></span><span class="cart-meteor__head"></span>'
  document.body.appendChild(host)

  const distance = Math.hypot(p2.x - p0.x, p2.y - p0.y)
  const duration = Math.min(1100, Math.max(620, distance * 0.9))
  // Curva de aceleración: arranca suave y cae con fuerza al final, como un meteorito.
  const ease = (t: number) => t * t * (3 - 2 * t) * 0.35 + t * t * t * 0.65

  const point = (t: number) => {
    const u = 1 - t
    return {
      x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
      y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y
    }
  }

  return new Promise((resolve) => {
    const start = performance.now()
    let prev = p0
    const frame = (now: number) => {
      const raw = Math.min(1, (now - start) / duration)
      const t = ease(raw)
      const p = point(t)
      const angle = Math.atan2(p.y - prev.y, p.x - prev.x)
      const speed = Math.hypot(p.x - prev.x, p.y - prev.y)
      const scale = 1 - raw * 0.45
      host.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) rotate(${angle}rad) scale(${scale})`
      host.style.setProperty('--tail', `${Math.min(140, 30 + speed * 7)}px`)
      host.style.opacity = raw < 0.08 ? String(raw / 0.08) : '1'
      prev = p
      if (raw < 1) {
        requestAnimationFrame(frame)
      } else {
        host.classList.add('is-impact')
        window.setTimeout(() => host.remove(), 420)
        resolve()
      }
    }
    requestAnimationFrame(frame)
  })
}
