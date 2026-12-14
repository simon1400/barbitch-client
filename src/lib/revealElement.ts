/** Horní lišty (sezónní pruh + hlavička) a spodní pevné tlačítko — tam prvek vidět není. */
const TOP_PX = 110
const BOTTOM_PX = 90
/** Z vyššího bloku stačí ukázat začátek. */
const ENOUGH_PX = 120

/**
 * Posune stránku na prvek jen tehdy, když ho klientka nevidí (s341): hláška nebo časy pod
 * okrajem obrazovky vypadaly, jako by klepnutí nic neudělalo.
 */
export const revealElement = (el: Element | null | undefined) => {
  if (!el) return
  const { top, height } = el.getBoundingClientRect()
  const cookieBar =
    Number.parseFloat(document.documentElement.style.getPropertyValue('--cookie-bar')) || 0
  const bottomEdge = window.innerHeight - BOTTOM_PX - cookieBar
  if (top >= TOP_PX && top + Math.min(height, ENOUGH_PX) <= bottomEdge) return
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({
    top: window.scrollY + top - Math.max(TOP_PX, (bottomEdge - Math.min(height, ENOUGH_PX)) / 2),
    behavior: reduce ? 'auto' : 'smooth',
  })
}
