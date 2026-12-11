import type { ReactNode } from 'react'

import Link from 'next/link'

// Jeden pruh = několik frází vedle sebe. Dva stejné pruhy + posun o -50 %
// dávají nekonečnou bezešvou smyčku.
const SLOTS = ['a', 'b', 'c', 'd', 'e', 'f']

const Strip = ({ phrase }: { phrase: ReactNode }) => (
  <div className={'flex shrink-0'} aria-hidden>
    {SLOTS.map((slot) => (
      <span key={slot} className={'flex items-center gap-4 shrink-0 px-6'}>
        {phrase}
      </span>
    ))}
  </div>
)

/**
 * Fixní běžící lišta nad hlavičkou (nábor — HiringBar, sezónní kampaň —
 * SeasonBar). Celá lišta je jeden odkaz; uvnitř jen <span>, žádné nadpisy
 * (H1 stránky musí zůstat prvním nadpisem v DOM). Pauza při najetí,
 * `prefers-reduced-motion` = stojí. Pod lištou spejsr stejné výšky, takže
 * hlavička (`absolute`) i obsah sjedou dolů.
 */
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
    <Link
      href={href}
      aria-label={ariaLabel}
      className={`fixed top-0 left-0 w-full z-[60] h-9 lg:h-10 bg-accent text-white flex items-center overflow-hidden uppercase tracking-wide group ${className}`}
    >
      <div
        className={
          'flex whitespace-nowrap will-change-transform animate-marquee group-hover:[animation-play-state:paused] motion-reduce:animate-none'
        }
      >
        <Strip phrase={phrase} />
        <Strip phrase={phrase} />
      </div>
    </Link>
    <div className={'h-9 lg:h-10'} aria-hidden />
  </>
)

export default TopBar
