import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject
} from 'react'
import type { User } from '@supabase/supabase-js'
import {
  fetchGamesFromSupabase,
  fetchNewsFromSupabase,
  saveOrder,
  signOutUser,
  isSupabaseConfigured,
  supabase
} from '../lib/supabase'
import { DEFAULT_GAMES, DEFAULT_NEWS, type Game, type NewsItem } from '../data/catalog'
import type { CurrencyCode } from '../utils/currency'
import { launchCartMeteor } from '../features/fx/cartMeteor'

type AuthMode = 'login' | 'register'

export interface ToastMessage {
  id: number
  text: string
  tone: 'info' | 'success'
}

interface StoreValue {
  // Catálogo
  games: Game[]
  news: NewsItem[]
  isLiveConnected: boolean

  // Moneda
  currency: CurrencyCode
  setCurrency: (c: CurrencyCode) => void

  // Carrito
  cart: Game[]
  cartTotal: number
  cartSavings: number
  isInCart: (id: string) => boolean
  /** Añade al carrito. Si se pasa `origin`, lanza un meteorito desde ese elemento hasta el botón del carrito. */
  addToCart: (game: Game, origin?: HTMLElement | null) => void
  removeFromCart: (id: string) => void
  checkout: () => Promise<void>
  isCartOpen: boolean
  openCart: () => void
  closeCart: () => void
  /** El navbar asigna aquí su botón del carrito: es el destino del meteorito. */
  cartButtonRef: RefObject<HTMLButtonElement | null>
  /** Sube cada vez que un meteorito llega al carrito. Úsalo como `key` para animar el impacto. */
  cartImpact: number

  // Avisos
  toast: ToastMessage | null
  showToast: (text: string, tone?: ToastMessage['tone']) => void

  // Sesión
  user: User | null
  signOut: () => Promise<void>
  isAuthOpen: boolean
  authMode: AuthMode
  openAuth: (mode: AuthMode) => void
  closeAuth: () => void
  is2FAOpen: boolean
  pending2FAUser: User | null
  complete2FA: (msg: string) => void
  cancel2FA: () => void
}

const StoreContext = createContext<StoreValue | null>(null)

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore debe usarse dentro de <StoreProvider>')
  return ctx
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [games, setGames] = useState<Game[]>(DEFAULT_GAMES)
  const [news, setNews] = useState<NewsItem[]>(DEFAULT_NEWS)
  const [isLiveConnected, setIsLiveConnected] = useState(false)
  const [currency, setCurrency] = useState<CurrencyCode>(() => {
    const saved = localStorage.getItem('nexus_currency')
    return saved === 'COP' || saved === 'EUR' || saved === 'USD' ? saved : 'USD'
  })
  const [cart, setCart] = useState<Game[]>([])
  const [isCartOpen, setIsCartOpen] = useState(false)
  const [cartImpact, setCartImpact] = useState(0)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [isAuthOpen, setIsAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState<AuthMode>('login')
  const [is2FAOpen, setIs2FAOpen] = useState(false)
  const [pending2FAUser, setPending2FAUser] = useState<User | null>(null)

  const cartButtonRef = useRef<HTMLButtonElement | null>(null)
  const toastTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    localStorage.setItem('nexus_currency', currency)
  }, [currency])

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    window.clearTimeout(toastTimer.current)
    setToast({ id: Date.now(), text, tone })
    toastTimer.current = window.setTimeout(() => setToast(null), 3400)
  }, [])

  // Datos remotos y sesión
  useEffect(() => {
    async function loadRemoteData() {
      if (!isSupabaseConfigured) return
      try {
        const [remoteGames, remoteNews] = await Promise.all([fetchGamesFromSupabase(), fetchNewsFromSupabase()])
        if (remoteGames && remoteGames.length > 0) {
          setGames(
            remoteGames.map((g) => ({
              id: g.id,
              title: g.title,
              genre: g.genre,
              category: g.category,
              platforms: g.platforms || [],
              rating: Number(g.rating),
              price: Number(g.price),
              originalPrice: Number(g.original_price),
              discount: Number(g.discount),
              image: g.image_url
            }))
          )
          setIsLiveConnected(true)
        }
        if (remoteNews && remoteNews.length > 0) {
          setNews(
            remoteNews.map((n) => ({
              id: n.id,
              title: n.title,
              category: n.category,
              date: n.published_date,
              excerpt: n.excerpt,
              image: n.image_url
            }))
          )
        }
      } catch (err) {
        console.error('Error al sincronizar con Supabase:', err)
      }
    }
    loadRemoteData()

    if (!supabase) return

    const handleUserSession = (u: User | null) => {
      if (!u) {
        setUser(null)
        setPending2FAUser(null)
        setIs2FAOpen(false)
        return
      }
      const isPending2FA = sessionStorage.getItem('game_store_pending_2fa') === 'true'
      const is2FAVerified = sessionStorage.getItem(`game_store_2fa_verified_${u.id}`) === 'true'
      // Se pide el código por correo (2FA) en cualquier inicio de sesión
      if (isPending2FA || !is2FAVerified) {
        setPending2FAUser(u)
        setIs2FAOpen(true)
        setIsAuthOpen(false)
      } else {
        setUser(u)
      }
    }

    supabase.auth.getUser().then(({ data }) => handleUserSession(data.user))
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      handleUserSession(session?.user || null)
    })
    return () => authListener.subscription.unsubscribe()
  }, [])

  const isInCart = useCallback((id: string) => cart.some((c) => c.id === id), [cart])

  const addToCart = useCallback(
    (game: Game, origin?: HTMLElement | null) => {
      if (cart.some((item) => item.id === game.id)) {
        showToast(`"${game.title}" ya está en tu carrito`)
        return
      }
      setCart((prev) => [...prev, game])
      showToast(`"${game.title}" agregado al carrito`, 'success')
      const target = cartButtonRef.current
      if (origin && target) {
        launchCartMeteor(origin, target).then(() => setCartImpact((n) => n + 1))
      } else {
        setCartImpact((n) => n + 1)
      }
    },
    [cart, showToast]
  )

  const removeFromCart = useCallback((id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const cartTotal = useMemo(() => cart.reduce((acc, g) => acc + g.price, 0), [cart])
  const cartSavings = useMemo(() => cart.reduce((acc, g) => acc + Math.max(0, g.originalPrice - g.price), 0), [cart])

  const checkout = useCallback(async () => {
    const items = [...cart]
    const total = cartTotal
    setCart([])
    setIsCartOpen(false)
    showToast('¡Compra realizada! Tus claves llegarán a tu correo.', 'success')
    if (isSupabaseConfigured) {
      await saveOrder({
        customer_name: user?.user_metadata?.full_name || user?.email,
        total,
        items: items.map((c) => ({ id: c.id, title: c.title, price: c.price }))
      })
    }
  }, [cart, cartTotal, showToast, user])

  const signOut = useCallback(async () => {
    await signOutUser()
    setUser(null)
    showToast('Sesión cerrada')
  }, [showToast])

  const openAuth = useCallback((mode: AuthMode) => {
    setAuthMode(mode)
    setIsAuthOpen(true)
  }, [])

  const complete2FA = useCallback(
    (msg: string) => {
      if (!pending2FAUser) return
      sessionStorage.removeItem('game_store_pending_2fa')
      sessionStorage.setItem(`game_store_2fa_verified_${pending2FAUser.id}`, 'true')
      setUser(pending2FAUser)
      setPending2FAUser(null)
      setIs2FAOpen(false)
      showToast(msg, 'success')
    },
    [pending2FAUser, showToast]
  )

  const cancel2FA = useCallback(() => {
    sessionStorage.removeItem('game_store_pending_2fa')
    setPending2FAUser(null)
    setIs2FAOpen(false)
    setUser(null)
    showToast('Inicio de sesión cancelado.')
  }, [showToast])

  const value: StoreValue = {
    games,
    news,
    isLiveConnected,
    currency,
    setCurrency,
    cart,
    cartTotal,
    cartSavings,
    isInCart,
    addToCart,
    removeFromCart,
    checkout,
    isCartOpen,
    openCart: () => setIsCartOpen(true),
    closeCart: () => setIsCartOpen(false),
    cartButtonRef,
    cartImpact,
    toast,
    showToast,
    user,
    signOut,
    isAuthOpen,
    authMode,
    openAuth,
    closeAuth: () => setIsAuthOpen(false),
    is2FAOpen,
    pending2FAUser,
    complete2FA,
    cancel2FA
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}
