import { StarBackground } from './StarBackground'
import { AuthModal } from './components/AuthModal'
import { TwoFactorModal } from './components/TwoFactorModal'
import { StoreProvider, useStore } from './store/StoreContext'
import { Navbar } from './features/nav/Navbar'
import { Hero } from './features/hero/Hero'
import { Catalog } from './features/catalog/Catalog'
import { CartDrawer } from './features/cart/CartDrawer'
import { News } from './features/news/News'
import { Club } from './features/club/Club'
import { Footer } from './features/footer/Footer'
import { Toast } from './features/toast/Toast'

function Shell() {
  const { isAuthOpen, closeAuth, authMode, showToast, is2FAOpen, pending2FAUser, complete2FA, cancel2FA } = useStore()

  return (
    <>
      <a className="skip-link" href="#main">
        Saltar al contenido
      </a>

      {/* Cielo nocturno fijo: tres capas de estrellas en paralaje */}
      <StarBackground />

      <Navbar />

      <main id="main">
        <Hero />
        <Catalog />
        <News />
        <Club />
      </main>

      <Footer />

      <CartDrawer />
      <Toast />

      <AuthModal isOpen={isAuthOpen} onClose={closeAuth} initialMode={authMode} onSuccess={(msg) => showToast(msg, 'success')} />
      <TwoFactorModal isOpen={is2FAOpen} user={pending2FAUser} onSuccess={complete2FA} onCancel={cancel2FA} />
    </>
  )
}

export function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}
