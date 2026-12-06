import { useStore } from '../../store/StoreContext'
import type { NewsItem } from '../../data/catalog'
import { CalendarIcon } from '../../components/icons'
import './news.css'

/** Máximo de noticias en pantalla: una principal y hasta cuatro filas. */
const MAX_ITEMS = 5

const dateFormatter = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric' })

/** Supabase devuelve fechas ISO; los datos locales ya vienen escritos en español. */
function formatNewsDate(raw: string): { label: string; iso?: string } {
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
    const d = new Date(raw)
    if (!Number.isNaN(d.getTime())) return { label: dateFormatter.format(d), iso: raw.slice(0, 10) }
  }
  return { label: raw }
}

/** Pide a Unsplash el ancho que necesita cada hueco; otras URLs se dejan tal cual. */
function sizedImage(url: string, width: number): string {
  try {
    const u = new URL(url)
    if (u.hostname !== 'images.unsplash.com') return url
    u.searchParams.set('w', String(width))
    return u.toString()
  } catch {
    return url
  }
}

function NewsMeta({ item }: { item: NewsItem }) {
  const date = formatNewsDate(item.date)
  return (
    <div className="news-meta">
      <span className="news-tag">{item.category}</span>
      <time className="news-date" dateTime={date.iso}>
        <span aria-hidden="true">
          <CalendarIcon size={13} />
        </span>
        {date.label}
      </time>
    </div>
  )
}

export function News() {
  const { news } = useStore()
  const items = news.slice(0, MAX_ITEMS)
  if (items.length === 0) return null

  const [lead, ...rest] = items

  return (
    <section id="noticias" className="section news" aria-labelledby="news-title">
      <div className="wrap">
        <header className="section-head">
          <div>
            <span className="eyebrow">Noticias</span>
            <h2 id="news-title">Lo que se mueve en la industria</h2>
          </div>
          <p>Lanzamientos, motores gráficos y esports. Lo justo para decidir qué juegas después.</p>
        </header>

        <div className="news-layout">
          <article className="news-lead" aria-labelledby={`news-${lead.id}`}>
            <div className="news-media news-media--lead">
              <img
                src={sizedImage(lead.image, 1200)}
                alt=""
                width={1200}
                height={750}
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className="news-lead-body">
              <NewsMeta item={lead} />
              <h3 id={`news-${lead.id}`} className="news-lead-title">
                {lead.title}
              </h3>
              <p className="news-excerpt">{lead.excerpt}</p>
            </div>
          </article>

          {rest.length > 0 && (
            <ul className="news-rows" role="list">
              {rest.map((item) => (
                <li key={item.id}>
                  <article className="news-row" aria-labelledby={`news-${item.id}`}>
                    <div className="news-media news-media--thumb">
                      <img
                        src={sizedImage(item.image, 400)}
                        alt=""
                        width={400}
                        height={300}
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    <div className="news-row-body">
                      <NewsMeta item={item} />
                      <h3 id={`news-${item.id}`} className="news-row-title">
                        {item.title}
                      </h3>
                      <p className="news-excerpt news-excerpt--clamp">{item.excerpt}</p>
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}
