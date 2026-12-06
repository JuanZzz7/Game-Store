/** Iconos que solo usa el catálogo y el carrito (los compartidos viven en components/icons). */

interface IconProps {
  size?: number
  className?: string
}

export function SearchIcon({ size = 18, className = '' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  )
}

export function TrashIcon({ size = 18, className = '' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v5M14 11v5" />
    </svg>
  )
}

/** Constelación pequeña: unos puntos unidos por líneas finas. Decorativa. */
export function Constellation({ className = '' }: { className?: string }) {
  const stars: Array<[number, number, number]> = [
    [14, 58, 2.2],
    [44, 30, 3],
    [78, 44, 2],
    [104, 16, 2.6],
    [132, 50, 2.2]
  ]
  return (
    <svg className={`constellation ${className}`} viewBox="0 0 146 72" width="146" height="72" aria-hidden="true" focusable="false">
      <polyline className="constellation__line" points={stars.map(([x, y]) => `${x},${y}`).join(' ')} />
      <line className="constellation__line" x1="78" y1="44" x2="132" y2="50" />
      {stars.map(([x, y, r], i) => (
        <circle key={i} className="constellation__star" cx={x} cy={y} r={r} />
      ))}
    </svg>
  )
}
