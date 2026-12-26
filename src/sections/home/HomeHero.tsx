import type { IHomeImage } from 'fetch/home'

import imageLoader from 'lib/image-loader'
import { SEASON } from 'lib/season'
import { Gift } from 'lucide-react'
import { getImageProps } from 'next/image'
import Link from 'next/link'
import { preload } from 'react-dom'

import { ButtonSnow, LETTER_SNOW, LetterSnowDefs, SnowFall } from './Snow'
import SnowSlide from './SnowSlide'
import { BbLink, Sparkle, WRAP } from './ui'

/**
 * Hero hlavní stránky (s286): růžový přechod, fotka stěny salonu přes `screen`
 * (nikdy `multiply` — zčervená), H1 se SEO titulkem, slogan jako <p>, lead, tlačítka
 * a černý pruh faktů, do kterého růžová dlouze přechází (`FADE`, `FACTS_BG`).
 * Výška = celé okno minus běžící lišta, obsah uprostřed. Fotka je LCP → `fetchPriority=high`.
 *
 * Fotku vymění majitel ve Strapi (`homepage.heroImage` / `heroImageMobile`);
 * prázdné pole = soubory z `public/assets/home/`.
 */

const FALLBACK_DESKTOP = { url: '/assets/home/hero-wall.jpg', width: 1920, height: 700 }
const FALLBACK_MOBILE = { url: '/assets/home/hero-wall-m.jpg', width: 1620, height: 580 }

// Přechod růžové do černé jde přes celý spodek hero: dole v růžové ploše
// (`FADE`, pod textem) začne skoro neviditelně a skončí tmavě vínovou, na ni
// plynule naváže pruh faktů (`FACTS_BG`) a dojde do černé až na spodku.
// Alfa roste zvolna a ke konci se zase zpomalí, ať není vidět hrana; přes #e71e6e a #7a1039, čistá
// černá přes růžovou špinaví. Bílé a růžové písmo faktů má na #661336 kontrast nad 4,5.
const FADE =
  'linear-gradient(180deg,rgba(231,30,110,0) 0%,rgba(228,29,108,.02) 22%,rgba(215,27,100,.06) 38%,rgba(195,24,90,.13) 50%,rgba(172,21,80,.25) 61%,rgba(152,19,72,.43) 71%,rgba(138,19,67,.64) 80%,rgba(129,19,65,.83) 88%,rgba(125,19,64,.95) 95%,#7b1340 100%)'
const FACTS_BG =
  'linear-gradient(180deg,#7b1340 0%,#661336 16%,#4d142b 34%,#351521 54%,#231518 76%,#161615 100%)'

const SLOGAN_SNOW = `${LETTER_SNOW} before:[filter:url(#letter-snow-m)] lg:before:[filter:url(#letter-snow)]`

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
    <dd className={'m-0 text-[14px] lg:text-[clamp(14px,1.25vw,18px)] font-bold text-white'}>
      {children}
    </dd>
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
  /** Vánoční kampaň (lib/season.ts), počítá server: padající sníh a „Koupit voucher“ místo „Ceník“. */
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
      // Na celou výšku okna (svh — bez lišt mobilního prohlížeče) minus běžící
      // lišta nad hlavičkou (`--topbar-h`, components/TopBar.tsx) — pruh faktů
      // tak končí přesně na dolním okraji okna.
      className={
        'relative isolate overflow-hidden flex flex-col min-h-[calc(100svh-var(--topbar-h,0px))]'
      }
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
        <div
          aria-hidden
          className={
            'pointer-events-none absolute inset-x-0 bottom-0 h-[300px] lg:h-[clamp(280px,46svh,500px)]'
          }
          style={{ backgroundImage: FADE }}
        />
        {!season.snow && (
          <>
            <Sparkle size={20} className={'top-[150px] left-[52%]'} />
            <Sparkle size={14} opacity={0.8} className={'top-[44%] left-[90%]'} />
          </>
        )}

        <div
          className={`${WRAP} relative z-[2] flex flex-1 flex-col gap-3.5 pt-[83px] pb-[144px] lg:gap-[clamp(14px,2.4svh,22px)] lg:justify-center lg:pt-[clamp(96px,14.2svh,128px)] lg:pb-[clamp(76px,calc(20svh-60px),140px)]`}
        >
          {season.snow && <LetterSnowDefs id={'letter-snow'} k={1} mobileK={0.55} />}
          <h1
            id={'home-h1'}
            className={
              'm-0 max-w-[560px] text-[19px] lg:text-[28px] leading-[1.2] font-extrabold uppercase text-accent'
            }
          >
            {seoTitle}
          </h1>
          <p
            data-snow={season.snow ? `${first}\n${rest.join(' ')}` : undefined}
            className={`relative isolate m-0 text-[62px] tracking-[-1.5px] lg:text-[clamp(64px,min(9.6vw,calc(24svh-90px)),150px)] lg:tracking-[-3px] leading-[0.9] font-extrabold uppercase text-accent ${season.snow ? SLOGAN_SNOW : ''}`}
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
            <BbLink href={linkToReserve} className={'relative w-full lg:w-auto'} id={'book-button'}>
              {season.snow && <ButtonSnow id={'snow-cap-book'} shape={0} />}
              {'Rezervovat termín'}
            </BbLink>
            {/* `bg-white/20`: tlačítko leží na začátku přechodu do černé — bez
                světlé výplně by černý text neměl kontrast 4,5. */}
            {season.voucher ? (
              <BbLink
                href={SEASON.heroVoucher.href}
                tone={'outline'}
                className={'relative w-full gap-2.5 lg:w-auto bg-white/20'}
              >
                {season.snow && <ButtonSnow id={'snow-cap-voucher'} shape={1} />}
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

      {/* Sníh přes celý hero včetně pruhu faktů, ale pod textem (ten má z-[2]). */}
      {season.snow && (
        <div aria-hidden className={'pointer-events-none absolute inset-0 z-[1] overflow-hidden'}>
          <SnowFall />
        </div>
      )}

      <div style={{ backgroundImage: FACTS_BG }}>
        <dl
          className={`${WRAP} relative z-[2] m-0 grid grid-cols-2 gap-x-6 pt-2 lg:pt-0 lg:grid-cols-4 ${season.snow ? 'pb-4 lg:pb-3' : 'pb-2 lg:pb-0'}`}
        >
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
      {season.snow && <SnowSlide />}
    </section>
  )
}
