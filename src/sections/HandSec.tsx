import type { IHomeService, IServicePrices } from 'fetch/home'

import { formatKc, HOME_SERVICES } from 'lib/homeContent'
import Link from 'next/link'

import { ButtonSnow, SnowFall, SnowGround } from './home/Snow'
import SnowSlide from './home/SnowSlide'
import { BbLink, SECTION_Y, SectionTitle, Sparkle, WRAP } from './home/ui'

// Zrcadlo přechodu z hero (`FADE` + `FACTS_BG` v HomeHero.tsx): hero dole končí
// černou, tady se černá zase rozplyne do růžové. Nadpis je černý → horní odsazení
// sekce ho drží až pod tmavou částí (od ~54 % výšky přechodu).
const FADE_TOP =
  'linear-gradient(180deg,#161615 0%,#231518 7%,#351521 14%,#4d142b 21%,#661336 28%,#7b1340 34%,rgba(125,19,64,.95) 37%,rgba(129,19,65,.83) 42%,rgba(138,19,67,.64) 47%,rgba(152,19,72,.43) 53%,rgba(172,21,80,.25) 60%,rgba(195,24,90,.13) 67%,rgba(215,27,100,.06) 75%,rgba(228,29,108,.02) 86%,rgba(231,30,110,0) 100%)'

type Slug = keyof typeof HOME_SERVICES

// Vánoční koule zavěšená na špičce nehtu palce (varianta 5B). Vlastní
// viewBox 0 0 800 920 přes celý obrázek ruky (ten má 230 0 800 920);
// `hand-crop.svg` se nemění. Houpání ±4° kolem háčku, reduced-motion = stojí.
// Obrázek složený ze dvou fotek CC0 / public domain z Wikimedia Commons
// (ChristmasTreeOrnament006, Christmas tree 2008 (1)), sníh je zapečený.
const Ornament = () => (
  <svg
    viewBox={'0 0 800 920'}
    aria-hidden
    className={'absolute inset-0 w-full h-full overflow-visible pointer-events-none'}
  >
    <g className={'motion-safe:animate-season-swing [transform-origin:112px_528px]'}>
      <image href={'/assets/home/ornament.webp'} x={-3} y={524} width={230} height={358.3} />
    </g>
  </svg>
)

// Sníh na ruce: tahy po horních hranách palce a sevřených prstů, zvlněné a
// nasvícené filtrem. Stejný viewBox jako koule; nehýbe se (filtr se počítá jednou).
const HandSnow = () => (
  <svg
    viewBox={'0 0 800 920'}
    aria-hidden
    className={'absolute inset-0 w-full h-full pointer-events-none'}
  >
    <defs>
      <filter
        id={'hand-snow'}
        x={'-5%'}
        y={'-10%'}
        width={'110%'}
        height={'120%'}
        colorInterpolationFilters={'sRGB'}
      >
        <feTurbulence type={'fractalNoise'} baseFrequency={0.035} numOctaves={2} seed={4} />
        <feDisplacementMap
          in={'SourceGraphic'}
          scale={14}
          xChannelSelector={'R'}
          yChannelSelector={'G'}
        />
        <feGaussianBlur stdDeviation={2.4} />
        <feComponentTransfer result={'snow'}>
          <feFuncA type={'linear'} slope={7} intercept={-3} />
        </feComponentTransfer>
        <feGaussianBlur in={'snow'} stdDeviation={3} />
        <feDiffuseLighting surfaceScale={7} diffuseConstant={1.15} lightingColor={'#ffffff'}>
          <feDistantLight azimuth={262} elevation={52} />
        </feDiffuseLighting>
        <feColorMatrix values={'.4 0 0 0 .64  0 .6 0 0 .44  0 0 .5 0 .54  0 0 0 0 1'} />
        <feComposite in2={'snow'} operator={'in'} />
      </filter>
    </defs>
    <g
      filter={'url(#hand-snow)'}
      fill={'none'}
      stroke={'#ffffff'}
      strokeLinecap={'round'}
      strokeLinejoin={'round'}
    >
      <path strokeWidth={15} d={'M82 510C110 506 135 506 158 505'} />
      <path strokeWidth={17} d={'M186 490C225 474 265 484 300 494C325 501 345 507 362 511'} />
      <path strokeWidth={15} d={'M487 354C503 337 530 336 548 354'} />
      <path strokeWidth={14} d={'M574 367C590 363 604 369 612 382'} />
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
  snow = false,
}: {
  title: string
  services: IHomeService[]
  prices: IServicePrices
  /** Vánoce (lib/season.ts), počítá server: sníh místo jisker a koule na nehtu palce (5B). */
  snow?: boolean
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
      className={`relative overflow-hidden bg-bb-pink ${SECTION_Y} pt-[156px] lg:pt-[clamp(184px,25svh,228px)] lg:flex lg:min-h-[100svh] lg:flex-col lg:justify-center`}
    >
      <div
        aria-hidden
        className={
          'pointer-events-none absolute inset-x-0 top-0 h-[290px] lg:h-[clamp(330px,46svh,430px)]'
        }
        style={{ backgroundImage: FADE_TOP }}
      />
      {snow ? (
        <>
          <SnowFall variant={1} />
          <SnowGround />
        </>
      ) : (
        <>
          <Sparkle size={22} className={'top-[60px] left-[88%]'} />
          <Sparkle
            size={14}
            opacity={0.75}
            className={'top-[30%] left-[84%] lg:top-[80%] lg:left-[62%]'}
          />
        </>
      )}
      <div className={`${WRAP} relative`}>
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
            {snow && (
              <>
                <Ornament />
                <HandSnow />
              </>
            )}
          </div>
          <div className={'contents lg:flex lg:flex-col lg:gap-10'}>
            {block('rasy', 'order-3 lg:order-none')}
            <div className={'order-5 lg:order-none'}>
              <BbLink href={'/cenik'} className={'relative w-full lg:w-auto'}>
                {snow && <ButtonSnow id={'snow-cap-cenik'} shape={0} />}
                {'Celý ceník'}
              </BbLink>
            </div>
          </div>
        </div>
      </div>
      {snow && <SnowSlide />}
    </section>
  )
}

export default HandSec
