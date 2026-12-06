/**
 * Datos del catálogo. Son el respaldo local cuando Supabase no está configurado
 * o no devuelve filas. Las imágenes son fotos de stock (Unsplash) usadas como
 * sustitutas hasta tener el arte oficial de cada juego.
 */

export interface Game {
  id: string
  title: string
  genre: string
  category: string
  platforms: string[]
  rating: number
  price: number
  originalPrice: number
  discount: number
  image: string
}

export interface NewsItem {
  id: string
  title: string
  category: string
  date: string
  excerpt: string
  image: string
}

export const DEFAULT_GAMES: Game[] = [
  {
    id: 'g1',
    title: 'Elden Ring: Shadow of the Erdtree',
    genre: 'Acción / RPG',
    category: 'RPG',
    platforms: ['PC', 'PS5', 'XSX'],
    rating: 4.9,
    price: 39.99,
    originalPrice: 49.99,
    discount: 20,
    image: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=700&q=80'
  },
  {
    id: 'g2',
    title: 'Cyberpunk 2077: Phantom Liberty',
    genre: 'Mundo Abierto / Sci-Fi',
    category: 'Sci-Fi',
    platforms: ['PC', 'PS5', 'XSX'],
    rating: 4.8,
    price: 29.99,
    originalPrice: 59.99,
    discount: 50,
    image: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&w=700&q=80'
  },
  {
    id: 'g3',
    title: 'Helldivers 2 - Galactic Edition',
    genre: 'Shooter Cooperativo',
    category: 'Shooter',
    platforms: ['PC', 'PS5'],
    rating: 4.7,
    price: 31.99,
    originalPrice: 39.99,
    discount: 20,
    image: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=700&q=80'
  },
  {
    id: 'g4',
    title: 'Hollow Knight: Silksong',
    genre: 'Metroidvania / Aventura',
    category: 'Aventura',
    platforms: ['PC', 'Switch', 'PS5', 'XSX'],
    rating: 5.0,
    price: 19.99,
    originalPrice: 24.99,
    discount: 20,
    image: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=700&q=80'
  },
  {
    id: 'g5',
    title: 'Final Fantasy VII Rebirth',
    genre: 'JRPG / Fantasía',
    category: 'RPG',
    platforms: ['PS5', 'PC'],
    rating: 4.9,
    price: 48.99,
    originalPrice: 69.99,
    discount: 30,
    image: 'https://images.unsplash.com/photo-1579373903781-fd5c0c30c4cd?auto=format&fit=crop&w=700&q=80'
  },
  {
    id: 'g6',
    title: 'Star Wars Jedi: Survivor',
    genre: 'Acción / Aventura Espacial',
    category: 'Sci-Fi',
    platforms: ['PC', 'PS5', 'XSX'],
    rating: 4.6,
    price: 27.99,
    originalPrice: 69.99,
    discount: 60,
    image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=700&q=80'
  },
  {
    id: 'g7',
    title: 'DOOM: The Dark Ages',
    genre: 'Fast-Paced FPS',
    category: 'Shooter',
    platforms: ['PC', 'PS5', 'XSX'],
    rating: 4.9,
    price: 59.99,
    originalPrice: 69.99,
    discount: 15,
    image: 'https://images.unsplash.com/photo-1552820728-8b83bb6b773f?auto=format&fit=crop&w=700&q=80'
  },
  {
    id: 'g8',
    title: 'Black Myth: Wukong',
    genre: 'Acción / Mitología',
    category: 'Acción',
    platforms: ['PC', 'PS5'],
    rating: 4.8,
    price: 49.99,
    originalPrice: 59.99,
    discount: 17,
    image: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=700&q=80'
  }
]

export const DEFAULT_NEWS: NewsItem[] = [
  {
    id: 'n1',
    title: 'Nueva actualización masiva de Unreal Engine 5.5 llega con trazado de luces en tiempo real ultraoptimizado',
    category: 'Tecnología',
    date: '17 Noviembre 2026',
    excerpt: 'Los desarrolladores celebran el nuevo rendimiento en consolas y PC que promete 60 FPS estables con máxima fidelidad visual y mundos expansivos.',
    image: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=700&q=80'
  },
  {
    id: 'n2',
    title: 'PlayStation y Xbox confirman los grandes títulos exclusivos que llegarán a inicios del próximo año',
    category: 'Industria',
    date: '15 Noviembre 2026',
    excerpt: 'Desde nuevas sagas galácticas hasta secuelas esperadas, ambas compañías adelantan fechas de lanzamiento y compatibilidad cruzada.',
    image: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=700&q=80'
  },
  {
    id: 'n3',
    title: 'Torneo Mundial de Esports reparte bolsa histórica de 15 millones de dólares en la gran final',
    category: 'Esports',
    date: '12 Noviembre 2026',
    excerpt: 'Más de 3.2 millones de espectadores simultáneos siguieron la intensa final que coronó a los campeones mundiales de shooters tácticos.',
    image: 'https://images.unsplash.com/photo-1542751110-97427bbecf20?auto=format&fit=crop&w=700&q=80'
  }
]

export const CATEGORIES = ['Todos', 'RPG', 'Sci-Fi', 'Shooter', 'Aventura', 'Acción'] as const


export type Category = (typeof CATEGORIES)[number]

/** Juegos destacados que rotan en el hero (el usuario elige, nunca rotan solos). */
export interface FeaturedGame extends Game {
  tagline: string
  description: string
  heroImage: string
  /** Fecha ISO en la que termina la oferta, para la cuenta atrás. */
  offerEndsAt: string
}

/** Fin de la oferta semanal: el próximo domingo a las 23:59 (hora local). */
function nextSundayEnd(): string {
  const d = new Date()
  const daysUntilSunday = (7 - d.getDay()) % 7
  d.setDate(d.getDate() + daysUntilSunday)
  d.setHours(23, 59, 59, 0)
  return d.toISOString()
}

const weekEnd = nextSundayEnd()

export const FEATURED_GAMES: FeaturedGame[] = [
  {
    id: 'hero-1',
    title: 'Cyber Odyssey 2077: Neon Edge',
    genre: 'Mundo Abierto / Sci-Fi',
    category: 'Sci-Fi',
    platforms: ['PC', 'PS5', 'XSX'],
    rating: 4.9,
    price: 41.99,
    originalPrice: 69.99,
    discount: 40,
    image: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&w=700&q=80',
    heroImage: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&w=2000&q=80',
    tagline: 'Novedad de la semana',
    description:
      'Una megalópolis viva con trazado de rayos de nueva generación, combates cinemáticos y una historia con múltiples finales.',
    offerEndsAt: weekEnd
  },
  {
    id: 'g1',
    title: 'Elden Ring: Shadow of the Erdtree',
    genre: 'Acción / RPG',
    category: 'RPG',
    platforms: ['PC', 'PS5', 'XSX'],
    rating: 4.9,
    price: 39.99,
    originalPrice: 49.99,
    discount: 20,
    image: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=700&q=80',
    heroImage: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=2000&q=80',
    tagline: 'La expansión más valorada',
    description:
      'Cruza a la Tierra Sombría: nuevas armas, jefes implacables y un mundo que castiga cada paso en falso.',
    offerEndsAt: weekEnd
  },
  {
    id: 'g6',
    title: 'Star Wars Jedi: Survivor',
    genre: 'Acción / Aventura Espacial',
    category: 'Sci-Fi',
    platforms: ['PC', 'PS5', 'XSX'],
    rating: 4.6,
    price: 27.99,
    originalPrice: 69.99,
    discount: 60,
    image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=700&q=80',
    heroImage: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=2000&q=80',
    tagline: 'El mayor descuento de la noche',
    description:
      'Cinco años después, Cal Kestis sigue huyendo. Planetas nuevos, combate con postura y un sable que pesa más que nunca.',
    offerEndsAt: weekEnd
  }
]
