import { GamepadIcon } from '../../components/icons'
import './footer.css'

interface FooterLink {
  label: string
  href: string
}

const COLUMNS: ReadonlyArray<{ title: string; links: FooterLink[] }> = [
  {
    title: 'Tienda',
    links: [
      { label: 'Catálogo', href: '#catalogo' },
      { label: 'Ofertas', href: '#destacado' }
    ]
  },
  {
    title: 'Comunidad',
    links: [
      { label: 'Noticias', href: '#noticias' },
      { label: 'Club Galáctico', href: '#club' }
    ]
  },
  {
    title: 'Ayuda',
    links: [{ label: 'Soporte', href: 'mailto:soporte@nexusgames.example' }]
  }
]

function backToTop() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
  // El foco vuelve al principio de la página para quien navega con teclado.
  document.querySelector<HTMLElement>('.skip-link')?.focus({ preventScroll: true })
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-top">
          <div className="footer-brand">
            <a href="#main" className="footer-logo">
              <span className="footer-logo-mark" aria-hidden="true">
                <GamepadIcon size={18} />
              </span>
              Nexus Games
            </a>
            <p>Claves digitales para PC, PS5 y Xbox.</p>
          </div>

          <nav className="footer-nav" aria-label="Pie de página">
            {COLUMNS.map((col) => (
              <div key={col.title} className="footer-col">
                <h2 className="footer-col-title">{col.title}</h2>
                <ul role="list">
                  {col.links.map((link) => (
                    <li key={link.href}>
                      <a className="footer-link" href={link.href}>
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {/* Marca gigante que se hunde bajo el horizonte. Decorativa. */}
        <div className="footer-mark" aria-hidden="true">
          <span className="footer-meteor" />
          <svg className="footer-mark-svg" viewBox="0 0 1000 180" preserveAspectRatio="xMidYMax meet" focusable="false">
            <defs>
              <linearGradient id="footer-mark-fade" gradientUnits="userSpaceOnUse" x1="0" y1="24" x2="0" y2="180">
                <stop offset="0%" stopColor="#eef3ff" stopOpacity="0.92" />
                <stop offset="50%" stopColor="#aab5d0" stopOpacity="0.38" />
                <stop offset="100%" stopColor="#727e9c" stopOpacity="0" />
              </linearGradient>
            </defs>
            <text x="-12" y="196" textLength="1024" lengthAdjust="spacingAndGlyphs" fill="url(#footer-mark-fade)">
              NEXUS
            </text>
          </svg>
        </div>

        <div className="footer-bottom">
          <p>© 2026 Nexus Games</p>
          <p>Imágenes de muestra: Unsplash</p>
          <button type="button" className="footer-top-btn" onClick={backToTop}>
            Volver arriba
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 19V5" />
              <path d="m5 12 7-7 7 7" />
            </svg>
          </button>
        </div>
      </div>
    </footer>
  )
}
