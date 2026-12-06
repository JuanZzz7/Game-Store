import { useEffect, useState } from 'react'

/**
 * Devuelve el id de la sección que cruza una banda fina cerca del centro de la
 * pantalla. Las secciones son contiguas, así que como mucho una la cruza.
 * `ids` debe ser estable (constante de módulo).
 */
export function useScrollSpy(ids: readonly string[]): string | null {
  const [active, setActive] = useState<string | null>(null)

  useEffect(() => {
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null)
    if (elements.length === 0) return

    const visible = new Map<string, boolean>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) visible.set(entry.target.id, entry.isIntersecting)
        setActive(ids.find((id) => visible.get(id)) ?? null)
      },
      { rootMargin: '-40% 0px -55% 0px' }
    )
    elements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [ids])

  return active
}
