import type { IHomeImage } from 'fetch/home'

import imageLoader from 'lib/image-loader'
import { SEASON } from 'lib/season'
import { Gift } from 'lucide-react'
import { getImageProps } from 'next/image'
import Link from 'next/link'
import { preload } from 'react-dom'

import { BbLink, Sparkle, WRAP } from './ui'

/**
 * Hero hlavní stránky (s286): růžový přechod, fotka stěny salonu přes `screen`
 * (nikdy `multiply` — zčervená), H1 se SEO titulkem, slogan jako <p>, lead, tlačítka
 * a černý pruh faktů. Výška = celé okno (min-h 100svh), obsah uprostřed. Fotka je LCP → `fetchPriority=high`.
 *
 * Fotku vymění majitel ve Strapi (`homepage.heroImage` / `heroImageMobile`);
 * prázdné pole = soubory z `public/assets/home/`.
 */

const FALLBACK_DESKTOP = { url: '/assets/home/hero-wall.jpg', width: 1920, height: 700 }
const FALLBACK_MOBILE = { url: '/assets/home/hero-wall-m.jpg', width: 1620, height: 580 }

// Vánoční „sníh“ (lib/season.ts): pevné pozice, žádné Math.random() při
// renderu. [top %, left %, velikost px, zpoždění s, i na mobilu 1/0] — 34 na
// desktopu, z toho 18 i na mobilu. Mrkání jen v CSS (`animate-twinkle`).
const SNOW: ReadonlyArray<readonly [number, number, number, number, 0 | 1]> = [
  [10.1, 6.9, 28, 2.0, 1],
  [9.6, 19.0, 10, 0.5, 0],
  [7.2, 40.7, 24, 2.3, 1],
  [10.6, 58.1, 8, 0.3, 0],
  [11.3, 74.6, 15, 2.9, 1],
  [13.2, 90.1, 8, 0.2, 0],
  [22.4, 28.4, 18, 0.7, 1],
  [25.8, 39.0, 15, 0.2, 0],
  [26.3, 54.2, 11, 1.5, 1],
  [22.0, 67.3, 26, 1.7, 0],
  [27.7, 88.7, 26, 2.4, 1],
  [35.8, 7.4, 14, 0.2, 1],
  [39.1, 24.0, 28, 1.0, 0],
  [39.6, 39.8, 24, 0.1, 1],
  [37.3, 51.2, 25, 0.4, 0],
  [39.1, 67.8, 7, 1.8, 1],
  [34.0, 94.9, 26, 2.1, 0],
  [56.8, 11.8, 7, 2.5, 0],
  [55.9, 27.2, 16, 0.5, 1],
  [53.9, 36.2, 21, 1.2, 0],
  [51.8, 55.0, 8, 1.9, 1],
  [50.3, 74.6, 8, 2.5, 0],
  [51.1, 85.6, 9, 1.7, 1],
  [62.0, 12.0, 12, 1.8, 1],
  [68.7, 29.1, 13, 0.9, 0],
  [71.7, 40.9, 17, 0.0, 1],
  [68.4, 51.5, 19, 0.9, 0],
  [64.3, 73.8, 21, 0.1, 1],
  [78.2, 14.6, 17, 1.9, 0],
  [78.8, 28.9, 27, 2.3, 1],
  [79.7, 43.5, 8, 3.2, 0],
  [81.1, 53.0, 18, 3.2, 1],
  [82.5, 74.5, 8, 0.2, 0],
  [86.3, 92.4, 16, 0.6, 1],
]

const NO_SEASON = { snow: false, voucher: false }

const pick = (img: IHomeImage | null | undefined, fallback: typeof FALLBACK_DESKTOP) =>
  img?.url && img.width && img.height
    ? { url: img.url, width: img.width, height: img.height, alt: img.alternativeText }
    : { ...fallback, alt: null }

interface HeroFacts {
  address: string
  openHours: string
  phone: string
}

const Fact = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className={'flex flex-col gap-1 py-4 lg:py-[26px]'}>
    <dt className={'text-[13px] font-medium text-[#ff9dbb]'}>{label}</dt>
    <dd className={'m-0 text-[14px] lg:text-[18px] font-bold text-white'}>{children}</dd>
  </div>
)

export const HomeHero = ({
  seoTitle,
  slogan,
  lead,
  heroImage,
  heroImageMobile,
  linkToReserve,
  facts,
  season = NO_SEASON,
}: {
  seoTitle: string
  slogan: string
  lead: string
  heroImage?: IHomeImage | null
  heroImageMobile?: IHomeImage | null
  linkToReserve: string
  facts: HeroFacts
  /** Vánoční kampaň (lib/season.ts), počítá server: sníh jisker a „Koupit voucher“ místo „Ceník“. */
  season?: { snow: boolean; voucher: boolean }
}) => {
  const desktop = pick(heroImage, FALLBACK_DESKTOP)
  // Bez vlastní mobilní fotky ve Strapi: mobil dostane tutéž desktopovou z CMS
  // (oříznutou), ne starý soubor — jinak by po výměně fotky mobil ukazoval starou stěnu.
  const mobile = heroImageMobile?.url
    ? pick(heroImageMobile, FALLBACK_MOBILE)
    : heroImage?.url
      ? desktop
      : pick(null, FALLBACK_MOBILE)
  const alt = desktop.alt || 'Růžová stěna salonu Bar.Bitch s logem'

  // `priority` v getImageProps (Next 15) nenastaví ani fetchpriority, ani preload,
  // a React fotku uvnitř <picture> sám nepřednačte → obojí ručně (s303).
  const common = {
    alt,
    loader: imageLoader,
    quality: 75,
    priority: true,
    fetchPriority: 'high' as const,
  }
  const {
    props: { srcSet: desktopSrcSet, src: desktopSrc },
  } = getImageProps({
    ...common,
    src: desktop.url,
    width: desktop.width,
    height: desktop.height,
    sizes: '100vw',
  })
  const { props: mobileProps } = getImageProps({
    ...common,
    src: mobile.url,
    width: mobile.width,
    height: mobile.height,
    sizes: '100vw',
  })

  // Preload jen té fotky, kterou dané okno opravdu ukáže (media = jako <source>).
  preload(mobileProps.src, {
    as: 'image',
    fetchPriority: 'high',
    imageSrcSet: mobileProps.srcSet,
    imageSizes: '100vw',
    media: '(max-width: 1023.98px)',
  })
  preload(desktopSrc, {
    as: 'image',
    fetchPriority: 'high',
    imageSrcSet: desktopSrcSet,
    imageSizes: '100vw',
    media: '(min-width: 1024px)',
  })

  const [first, ...rest] = slogan.trim().split(/\s+/)

  return (
    <section
      aria-labelledby={'home-h1'}
      // Na celou výšku okna (svh — bez lišt mobilního prohlížeče); pruh faktů dole.
      className={'relative overflow-hidden flex flex-col min-h-[100svh]'}
    >
      <div className={'relative flex flex-1 flex-col overflow-hidden bg-bb-pink'}>
        <picture>
          <source media={'(min-width: 1024px)'} srcSet={desktopSrcSet} sizes={'100vw'} />
          <img
            {...mobileProps}
            // Mobil: proužek dole (36 % výšky), maska shora; desktop: celé pozadí, maska zleva.
            className={
              'absolute left-0 bottom-0 block w-full h-[36%] object-cover object-[12%_center] opacity-80 [filter:grayscale(1)_contrast(1.15)] mix-blend-screen [mask-image:linear-gradient(180deg,transparent_0%,#000_40%)] lg:top-0 lg:h-full lg:object-[right_top] lg:opacity-75 lg:[mask-image:linear-gradient(90deg,transparent_22%,#000_62%)]'
            }
          />
        </picture>
        {season.snow ? (
          SNOW.map(([top, left, size, delay, mobile]) => (
            <Sparkle
              key={`${top}-${left}`}
              size={size}
              className={`motion-safe:animate-twinkle ${mobile ? '' : 'hidden lg:block'}`}
              style={{ top: `${top}%`, left: `${left}%`, animationDelay: `${delay}s` }}
            />
          ))
        ) : (
          <>
            <Sparkle size={20} className={'top-[150px] left-[52%]'} />
            <Sparkle size={14} opacity={0.8} className={'top-[44%] left-[90%]'} />
          </>
        )}

        <div
          className={`${WRAP} relative flex flex-1 flex-col gap-3.5 pt-[83px] pb-[190px] lg:gap-[22px] lg:justify-center lg:pt-[128px] lg:pb-16`}
        >
          <h1
            id={'home-h1'}
            className={
              'm-0 max-w-[560px] text-[19px] lg:text-[28px] leading-[1.2] font-extrabold uppercase text-accent'
            }
          >
            {seoTitle}
          </h1>
          <p
            className={
              'm-0 text-[62px] tracking-[-1.5px] lg:text-[clamp(64px,min(9.6vw,14svh),150px)] lg:tracking-[-3px] leading-[0.9] font-extrabold uppercase text-accent'
            }
          >
            {first}
            {rest.length > 0 && (
              <>
                <br />
                {rest.join(' ')}
              </>
            )}
          </p>
          {!!lead && (
            <p
              className={
                'm-0 max-w-[520px] text-[15px] lg:text-[19px] leading-[1.5] font-medium text-accent'
              }
            >
              {lead}
            </p>
          )}
          <div className={'flex flex-wrap gap-4'}>
            <BbLink href={linkToReserve} className={'w-full lg:w-auto'} id={'book-button'}>
              {'Rezervovat termín'}
            </BbLink>
            {season.voucher ? (
              <BbLink
                href={SEASON.heroVoucher.href}
                tone={'outline'}
                className={'w-full gap-2.5 lg:w-auto'}
              >
                <Gift size={20} strokeWidth={2.4} aria-hidden />
                {SEASON.heroVoucher.label}
              </BbLink>
            ) : (
              <BbLink href={'/cenik'} tone={'outline'} className={'hidden lg:inline-flex'}>
                {'Ceník'}
              </BbLink>
            )}
          </div>
        </div>
      </div>

      <div className={'bg-accent'}>
        <dl className={`${WRAP} m-0 grid grid-cols-2 gap-x-6 py-2 lg:py-0 lg:grid-cols-4`}>
          <Fact label={'Adresa'}>{facts.address}</Fact>
          <Fact label={'Otevřeno'}>{facts.openHours}</Fact>
          <Fact label={'Telefon'}>
            <a
              href={`tel:${facts.phone.replaceAll(' ', '')}`}
              className={'text-white hover:text-[#ff9dbb]'}
            >
              {facts.phone}
            </a>
          </Fact>
          <Fact label={'Rezervace'}>
            <Link href={linkToReserve} className={'text-white hover:text-[#ff9dbb]'}>
              {'Online, kdykoli'}
            </Link>
          </Fact>
        </dl>
      </div>
    </section>
  )
}
