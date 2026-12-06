import { useId } from 'react'

/** Marca: estrella de cuatro puntas con una estela corta de meteorito (hielo + brasa). */
export function BrandMark({ size = 30 }: { size?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const trail = `nav-mark-trail-${uid}`
  const star = `nav-mark-star-${uid}`

  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" focusable="false" className="nav-brand__mark">
      <defs>
        <linearGradient id={trail} x1="29" y1="3" x2="14" y2="18" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ff8a3d" stopOpacity="0" />
          <stop offset="0.55" stopColor="#ff8a3d" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffb85c" />
        </linearGradient>
        <radialGradient id={star} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(12 20) scale(10)">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.45" stopColor="#8ae6ff" />
          <stop offset="1" stopColor="#3cc8f2" />
        </radialGradient>
      </defs>
      {/* Estela: entra desde arriba a la derecha, como la lluvia del hero */}
      <path d="M29.5 2.5 15.2 16.8" stroke={`url(#${trail})`} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M24 3.5 17.5 10" stroke={`url(#${trail})`} strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
      {/* Estrella de cuatro puntas */}
      <path
        d="M12 9.5c.55 4.6 1.9 5.95 6.5 6.5-4.6.55-5.95 1.9-6.5 6.5-.55-4.6-1.9-5.95-6.5-6.5 4.6-.55 5.95-1.9 6.5-6.5Z"
        transform="translate(0 4)"
        fill={`url(#${star})`}
      />
      <circle cx="12" cy="20" r="1.6" fill="#ffffff" />
    </svg>
  )
}
