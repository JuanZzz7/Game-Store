# Nexus Games: rediseño premium "Noche de meteoritos"

## Intención
Que la tienda se sienta como un producto de estudio caro (nivel sitio de lanzamiento AAA) y no como una plantilla,
sin perder su identidad: el cielo nocturno con estrellas en paralaje y los meteoritos. Stack: React 19 + Vite + TypeScript.

## Metas
- La primera pantalla vende: un juego destacado enorme, su precio con descuento y una cuenta atrás real.
- Los meteoritos pasan de vivir solo en el login a ser el lenguaje de movimiento del sitio:
  lluvia en el hero, meteorito que vuela al carrito al comprar, impacto en el botón del carrito.
- Comprar es rápido: filtrar, buscar, ordenar, añadir y pagar sin salir de la página.
- Accesible (WCAG 2.2 AA), rápido, responsive de 320 px a 1920 px.

## No-metas
- No se cambian el login, el registro ni el 2FA (`src/components/AuthModal.tsx`, `TwoFactorModal.tsx`, `auth.css`).
- No se cambia el fondo de estrellas (`src/StarBackground.tsx`, `src/stars-background.css`).
- No hay rutas ni fichas de juego separadas en esta fase.

## Anti-metas (si pasa esto, fracasó aunque funcione)
- Violeta o lavanda en el diseño nuevo (el login conserva los suyos).
- Fade-in de cada tarjeta o sección al hacer scroll, parallax en texto, carruseles que rotan solos, tilt 3D.
- Cifras, reseñas o testimonios inventados.
- Bordes izquierdo/derecho desiguales entre secciones.

## Sistema (ya construido, no lo redefinas)
- Tokens: `src/styles/tokens.css`. Cielo `--night-0..3`, tinta `--ink/--ink-2/--ink-3`,
  acento frío `--ice*` (acciones, foco, interacción), acento cálido `--ember*` (solo precios, descuentos, urgencia, meteoritos).
- Tipos: `--font-display` Unbounded (títulos), `--font-sans` Manrope (texto), `--font-mono` JetBrains Mono (precios, fechas, etiquetas).
- Base y utilidades: `src/styles/base.css`: `.wrap` (único contenedor), `.section`, `.section-head`, `.eyebrow`,
  `.btn .btn-primary .btn-ghost .btn-sm`, `.icon-btn`, `.price .price-old .discount-tag`, `.visually-hidden`.
- Estado global: `src/store/StoreContext.tsx` → `useStore()` (catálogo, moneda, carrito, `addToCart(game, originEl)`
  que lanza el meteorito al carrito, `cartButtonRef`, `cartImpact`, toast, sesión, auth).
- Datos: `src/data/catalog.ts` (`Game`, `NewsItem`, `CATEGORIES`, `FEATURED_GAMES` con `offerEndsAt`).
- Precios: `formatPrice(usd, currency)` de `src/utils/currency.ts`.
- Iconos: `src/components/icons.tsx`.

## Enfoques considerados
1. **Evolutivo sobre la base actual, migrado a React (elegido).** Componentes por sección, CSS por sección, tokens comunes.
   Conserva el login y el cielo tal cual. Riesgo bajo y permite trabajar en paralelo.
2. Hero WebGL en 3D (planeta/nebulosa). Más impacto, pero pesado en móvil y compite con el cielo existente. Descartado.
3. Migrar además a Tailwind y Framer Motion. Coste alto sin ganancia visible. Descartado.

## Reparto
| Parte | Archivos | Dueño |
|---|---|---|
| Base: tokens, estado, datos, meteorito al carrito, ensamblaje | `src/styles/*`, `src/store/*`, `src/data/*`, `src/features/fx/*`, `src/App.tsx`, `src/main.tsx` | Líder |
| Navegación + hero + lluvia de meteoritos | `src/features/nav/*`, `src/features/hero/*` | Agente A |
| Catálogo + carrito | `src/features/catalog/*`, `src/features/cart/*` | Agente B |
| Noticias + club + footer + toast | `src/features/news/*`, `src/features/club/*`, `src/features/footer/*`, `src/features/toast/*` | Agente C |
| QA: tipos, build, capturas en 4 anchos, accesibilidad, rendimiento de animaciones | — | Líder |

## Reglas comunes de construcción
- Cada sección usa `.wrap` para sus bordes. Títulos de sección con `.section-head` + `.eyebrow` + `h2`.
- Un solo par de botones (`.btn-primary`, `.btn-ghost`). Una sola familia de tarjetas por sección.
- Hover en todo lo clicable: tarjeta enlazada sube 2 px, la foto hace zoom 1.03 dentro de su marco,
  los botones suben 1 px y se hunden al pulsar, los subrayados se dibujan. Nada se inclina.
- La entrada animada al cargar es solo para el hero. No hay animaciones ligadas al scroll.
- Animar solo `transform`, `opacity` y `filter`. Respetar `prefers-reduced-motion` (todo queda quieto y visible).
- Áreas táctiles de al menos 44 px. `:focus-visible` siempre visible. Controles con nombre accesible. Imágenes con `alt`, `width`, `height`;
  `loading="lazy"` salvo la imagen principal del hero (`fetchPriority="high"`).
- Textos en español, directos, sin relleno de marketing ni cifras inventadas.
- Sin dependencias nuevas.

## Lo que queda a criterio de cada constructor
Composición interna, microinteracciones y detalles creativos dentro de su sección, siempre con estas reglas.
