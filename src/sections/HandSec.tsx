import type { IHomeService, IServicePrices } from 'fetch/home'

import { formatKc, HOME_SERVICES } from 'lib/homeContent'
import Link from 'next/link'

import { BbLink, SECTION_Y, SectionTitle, Sparkle, WRAP } from './home/ui'

type Slug = keyof typeof HOME_SERVICES

// Vánoční koule zavěšená na špičce nehtu palce (varianta 5B). Vlastní
// viewBox 0 0 800 920 přes celý obrázek ruky (ten má 230 0 800 920);
// `hand-crop.svg` se nemění. Houpání ±4° kolem háčku, reduced-motion = stojí.
const Ornament = () => (
  <svg
    viewBox={'0 0 800 920'}
    aria-hidden
    className={'absolute inset-0 w-full h-full pointer-events-none'}
  >
    <g className={'motion-safe:animate-season-swing [transform-origin:112px_528px]'}>
      <path d={'M112 528 L112 612'} stroke={'#161615'} strokeWidth={5} strokeLinecap={'round'} />
      <rect x={96} y={606} width={32} height={24} rx={4} fill={'#161615'} />
      <circle cx={112} cy={700} r={74} fill={'#161615'} />
      <path
        d={'M66 676 A54 54 0 0 1 100 644'}
        fill={'none'}
        stroke={'#ff8fb4'}
        strokeWidth={6}
        strokeLinecap={'round'}
      />
      <path
        d={'M112 664 L119 692 L148 700 L119 708 L112 736 L105 708 L76 700 L105 692 Z'}
        fill={'#ffffff'}
      />
    </g>
  </svg>
)

/**
 * „Co u nás uděláme“ (s286): růžová sekce, uprostřed firemní ruka, kolem tři
 * služby webu. Popis z `service.homeText` (Strapi), cena „od“ z enginu
 * (/api/engine/home/service-prices), odkaz s klíčovou kotvou na /service/<slug>.
 */
const HandSec = ({
  title,
  services,
  prices,
  ornament = false,
}: {
  title: string
  services: IHomeService[]
  prices: IServicePrices
  /** Vánoční koule na nehtu palce (lib/season.ts, varianta 5B) — počítá server. */
  ornament?: boolean
}) => {
  const bySlug = new Map(services.map((s) => [s.slug, s]))
  const block = (slug: Slug, className = '') => {
    const meta = HOME_SERVICES[slug]
    const cms = bySlug.get(slug)
    const price = prices[slug]
    return (
      <article className={`flex flex-col gap-2.5 max-w-[360px] ${className}`}>
        <h3 className={'m-0 text-[26px] lg:text-[38px] leading-none font-extrabold uppercase'}>
          {meta.heading}
        </h3>
        <p className={'m-0 text-[15px] lg:text-[17px] leading-[1.5] font-medium'}>
          {cms?.homeText?.trim() || meta.text}
        </p>
        {typeof price === 'number' && price > 0 && (
          <p className={'m-0 text-[16px] lg:text-[20px] font-extrabold'}>
            {`${meta.pricePrefix} ${formatKc(price)}`}
          </p>
        )}
        <Link
          href={`/service/${cms?.slug || slug}`}
          className={
            'self-start py-2.5 text-[15px] font-extrabold text-accent underline underline-offset-4 hover:underline-offset-[6px] hover:text-accent [transition-duration:200ms]'
          }
        >
          {meta.anchor}
        </Link>
      </article>
    )
  }

  return (
    <section
      aria-labelledby={'co-u-nas'}
      // Desktop: na celou výšku okna, obsah svisle uprostřed; mobil podle obsahu.
      className={`relative overflow-hidden bg-bb-pink ${SECTION_Y} lg:flex lg:min-h-[100svh] lg:flex-col lg:justify-center`}
    >
      <Sparkle size={22} className={'top-[60px] left-[88%]'} />
      <Sparkle
        size={14}
        opacity={0.75}
        className={'top-[30%] left-[84%] lg:top-[80%] lg:left-[62%]'}
      />
      <div className={WRAP}>
        <SectionTitle id={'co-u-nas'}>{title}</SectionTitle>

        {/* Mobil: ruka, Manikúra, Řasy, Obočí, tlačítko. Desktop: 3 sloupce. */}
        <div
          className={
            'mt-8 flex flex-col gap-8 lg:mt-[clamp(32px,5svh,64px)] lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-10 lg:items-center'
          }
        >
          <div className={'contents lg:flex lg:flex-col lg:gap-[clamp(48px,9svh,112px)]'}>
            {block('manikura', 'order-2 lg:order-none')}
            {block('oboci', 'order-4 lg:order-none')}
          </div>
          {/* Obal kvůli kouli přes ruku; bez pevné výšky by se v mřížce na desktopu
              smrskl na 0 (max-w v % u obrázku). */}
          <div
            className={
              'order-1 lg:order-none relative w-[240px] max-w-[440px] self-center lg:w-auto lg:h-[min(62svh,920px)] lg:aspect-[800/920] lg:max-w-full lg:justify-self-center'
            }
          >
            <img
              src={'/assets/home/hand-crop.svg'}
              alt={'Ruka s dlouhými nehty, symbol salonu Bar.Bitch'}
              width={800}
              height={920}
              loading={'lazy'}
              // Desktop: výšku drží obal (62svh), ruka i koule se do něj vejdou
              // stejně (object-contain = preserveAspectRatio meet u koule).
              className={'block w-full h-auto lg:h-full lg:object-contain'}
            />
            {ornament && <Ornament />}
          </div>
          <div className={'contents lg:flex lg:flex-col lg:gap-10'}>
            {block('rasy', 'order-3 lg:order-none')}
            <div className={'order-5 lg:order-none'}>
              <BbLink href={'/cenik'} className={'w-full lg:w-auto'}>
                {'Celý ceník'}
              </BbLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default HandSec
