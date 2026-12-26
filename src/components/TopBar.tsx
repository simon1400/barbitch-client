import type { ReactNode } from 'react'

import Link from 'next/link'

// Jeden pruh = několik frází vedle sebe. Dva stejné pruhy + posun o -50 %
// dávají nekonečnou bezešvou smyčku.
const SLOTS = ['a', 'b', 'c', 'd', 'e', 'f']

const Strip = ({ phrase }: { phrase: ReactNode }) => (
  <span className={'flex shrink-0'} aria-hidden>
    {SLOTS.map((slot) => (
      <span key={slot} className={'flex items-center gap-4 shrink-0 px-6'}>
        {phrase}
      </span>
    ))}
  </span>
)

/**
 * Fixní běžící lišta nad hlavičkou (nábor — HiringBar, sezónní kampaň —
 * SeasonBar). Celá lišta je jeden odkaz; uvnitř jen <span>, žádné nadpisy
 * (H1 stránky musí zůstat prvním nadpisem v DOM). Pauza při najetí,
 * `prefers-reduced-motion` = stojí. Pod lištou spejsr stejné výšky, takže
 * hlavička (`absolute`) i obsah sjedou dolů. `after:` zvětšuje zónu dotyku na
 * 44 px, vzhled lišty (36 / 40 px) se nemění.
 *
 * `--topbar-h` (36 / 40 px, bez lišty proměnná chybí = 0): sekce „na celou
 * výšku okna“ si ji odečítají, jinak by jejich spodek sjel pod okraj okna.
 */
const BAR_HEIGHT_CSS = ':root{--topbar-h:36px}@media (min-width:1024px){:root{--topbar-h:40px}}'

const TopBar = ({
  href,
  ariaLabel,
  phrase,
  className = '',
}: {
  href: string
  ariaLabel: string
  phrase: ReactNode
  className?: string
}) => (
  <>
    <style>{BAR_HEIGHT_CSS}</style>
    <Link
      href={href}
      aria-label={ariaLabel}
      className={`fixed top-0 left-0 w-full z-[60] h-9 lg:h-10 bg-accent text-white uppercase tracking-wide group after:absolute after:inset-x-0 after:top-0 after:h-11 active:bg-black ${className}`}
    >
      <span className={'flex h-full items-center overflow-hidden'}>
        <span
          className={
            'flex whitespace-nowrap will-change-transform animate-marquee group-hover:[animation-play-state:paused] motion-reduce:animate-none'
          }
        >
          <Strip phrase={phrase} />
          <Strip phrase={phrase} />
        </span>
      </span>
    </Link>
    <div className={'h-9 lg:h-10'} aria-hidden />
  </>
)

export default TopBar
