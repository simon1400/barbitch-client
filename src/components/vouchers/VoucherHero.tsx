import Button from 'components/Button'
import { Container } from 'components/Container'
import Image from 'components/Image'

const voucherShadow = 'shadow-[0_30px_60px_rgba(0,0,0,.4)]'

/**
 * Hero stránek s vouchery: růžová plocha, fotka v režimu multiply, přechod
 * zleva, vpravo náhledy voucheru. Hlavička webu je na něm bílá (viz
 * `isPinkHeroPage`).
 */
export const VoucherHero = ({
  kicker,
  title,
  perex,
  cta,
  variant,
}: {
  kicker: string
  title: string
  perex: string
  cta: { text: string; href: string }
  /** `pair` — dva vouchery přes sebe, `logo` — tištěný voucher s obálkou (firmy). */
  variant: 'pair' | 'logo'
}) => (
  <section
    aria-labelledby={'top-title'}
    className={
      'relative z-10 h-[600px] md:h-[640px] flex items-end overflow-hidden bg-primary text-white'
    }
  >
    <div aria-hidden={'true'} className={'absolute inset-0'}>
      {/* Obyčejný <img> se dvěma WebP: lokální soubory loader nezmenšuje, takže
          next/image dával 8× tentýž JPG 1350×1800 (86 KB) i na mobil. React ho
          sám přednačte (není lazy) — je to LCP (s303). */}
      <img
        src={'/assets/banner-1350.webp'}
        srcSet={'/assets/banner-828.webp 828w, /assets/banner-1350.webp 1350w'}
        sizes={'100vw'}
        alt={''}
        width={1350}
        height={1800}
        fetchPriority={'high'}
        decoding={'async'}
        className={
          'absolute inset-0 h-full w-full object-cover object-center grayscale mix-blend-multiply'
        }
      />
      <div
        className={
          'absolute inset-0 bg-[linear-gradient(90deg,rgba(231,30,110,.9)_0%,rgba(231,30,110,.55)_55%,rgba(231,30,110,.2)_100%)]'
        }
      />
    </div>

    <Container size={'xl'} className={'relative h-full'}>
      {/* Náhledy voucheru — text je v PDF. Vypadají jako to, co se dá vybrat, proto vedou
          stejně jako tlačítko (s341); čtečky a Tab mají tlačítko, odkaz podruhé nepotřebují. */}
      <a
        href={cta.href}
        aria-hidden={'true'}
        tabIndex={-1}
        className={`absolute top-[92px] right-4 md:top-[110px] ${
          // velký vizuál — u pravého okraje, aby nezasahoval do nadpisu
          variant === 'logo' ? '' : 'md:right-[4%] lg:right-[7%]'
        }`}
      >
        {variant === 'pair' && (
          <div
            className={`hidden md:block absolute top-[34px] right-[150px] lg:right-[190px] w-[210px] lg:w-[230px] aspect-[238/522] -rotate-[8deg] brightness-[.94] ${voucherShadow}`}
          >
            {/* Jen od 768 px: na mobilu je blok skrytý, <source> zajistí, že se
                soubor ani nestáhne (img dostane prázdný 1×1 GIF). */}
            <picture>
              <source media={'(min-width: 768px)'} srcSet={'/assets/vouchers/v1000.webp'} />
              <img
                src={
                  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
                }
                alt={''}
                width={680}
                height={1490}
                loading={'lazy'}
                decoding={'async'}
                className={'absolute inset-0 h-full w-full'}
              />
            </picture>
          </div>
        )}
        {variant === 'logo' ? (
          // s331: firmy — tištěný voucher rozložený a obálka (vizuál od designéra,
          // vyříznutý z docs/vouchers/print-a4/mockup/designer-voucher-obalka.png,
          // stín je v obrázku)
          <div
            className={
              'relative w-[190px] md:w-[280px] lg:w-[460px] xl:w-[560px] aspect-[1120/1021]'
            }
          >
            <Image
              src={'/assets/vouchers/tisk-voucher-obalka.webp'}
              alt={''}
              fill
              sizes={'(max-width: 768px) 190px, (max-width: 1024px) 280px, 560px'}
            />
          </div>
        ) : (
          <div
            className={`relative rotate-[6deg] ${voucherShadow} w-[112px] md:w-[210px] lg:w-[230px] aspect-[238/522]`}
          >
            <Image
              src={'/assets/vouchers/v1000.webp'}
              alt={''}
              fill
              sizes={'(max-width: 768px) 112px, 230px'}
            />
          </div>
        )}
      </a>

      {/* Blok textu přes celou šířku překrývá spodek náhledu — klepnutí pouští skrz, odkazy ne */}
      <div
        className={
          'absolute bottom-0 left-2 right-2 md:left-4 md:right-4 pb-10 md:pb-16 pointer-events-none [&_a]:pointer-events-auto'
        }
      >
        <div className={'max-w-[620px]'}>
          <p
            className={
              'text-[13px] leading-[17px] md:text-[14px] md:leading-[18px] font-bold uppercase tracking-[.14em] mb-3'
            }
          >
            {kicker}
          </p>
          <h1
            id={'top-title'}
            className={
              'text-[44px] leading-[44px] md:text-[72px] md:leading-[70px] xl:text-[91px] xl:leading-[88px] font-bold uppercase mb-5'
            }
          >
            {title}
          </h1>
          <p
            className={
              'text-[17px] leading-[26px] md:text-[20px] md:leading-[30px] font-medium max-w-[460px] mb-7'
            }
          >
            {perex}
          </p>
          <Button text={cta.text} href={cta.href} />
        </div>
      </div>
    </Container>
  </section>
)
