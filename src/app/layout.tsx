/* eslint-disable react-dom/no-dangerously-set-innerhtml */
import type { Metadata, Viewport } from 'next'

import AttributionCapture from 'components/AttributionCapture'
import LazyChatWidget from 'components/ChatWidget.lazy'
import CookieConsent from 'components/CookieConsent'
import ErrorReporter from 'components/ErrorReporter'
import FacebookPageView from 'components/FacebookPageView'
import Footer from 'components/Footer'
import GoogleAdsClickId from 'components/GoogleAdsClickId'
import { Header } from 'components/Header'
import HiringBar from 'components/HiringBar'
import SeasonBar from 'components/SeasonBar'
import { AppProvider } from 'context/AppContext'
import { getLinkToReserve } from 'fetch/contact'
import { HideOnRoutes } from 'helpers/HideOnRoutes'
import { LIVE_HOST_RE } from 'lib/liveSite'
import { seasonPhase } from 'lib/season'
import { BRAND, DEFAULT_OG_IMAGE } from 'lib/seo'
import { Montserrat } from 'next/font/google'
import Script from 'next/script'
import { Suspense } from 'react'
import Banner from 'sections/Banner'
import './globals.scss'

export const metadata: Metadata = {
  metadataBase: new URL('https://barbitch.cz'),
  title: {
    default: 'Bar.Bitch – Manikúra, řasy a obočí v Brně',
    template: '%s | Bar.Bitch',
  },
  description:
    'Objevte moderní beauty studio Bar.Bitch v Brně. Profesionální manikúra, trendy obočí a dokonalé řasy. Individuální přístup a relaxace s kvalitními materiály. Rezervujte si termín ještě dnes!',
  openGraph: {
    title: 'Bar.Bitch – Manikúra, řasy a obočí v Brně',
    description:
      'Objevte moderní beauty studio Bar.Bitch v Brně. Profesionální manikúra, trendy obočí a dokonalé řasy. Individuální přístup a relaxace s kvalitními materiály. Rezervujte si termín ještě dnes!',
    url: 'https://barbitch.cz',
    siteName: BRAND,
    locale: 'cs_CZ',
    type: 'website',
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Bar.Bitch – Manikúra, řasy a obočí v Brně',
    description:
      'Objevte moderní beauty studio Bar.Bitch v Brně. Profesionální manikúra, trendy obočí a dokonalé řasy.',
    images: [DEFAULT_OG_IMAGE.url],
  },
  // Žádné globální `robots: index, follow` — je to výchozí chování a na 404
  // se to srazilo s automatickým `noindex` od Nextu (dvě protichůdné direktivy
  // v jedné hlavičce). Stránky, které mají být `noindex`, si to nastavují samy.
}

const montserat = Montserrat({
  // `latin-ext` nese českou diakritiku (ě š č ř ž ý á í é ů ú). Bez něj
  // spadnou tato písmena uprostřed slov na Arial a H1 se po načtení přelije.
  subsets: ['latin', 'latin-ext'],
  // 500 a 800 — texty a nadpisy hlavní stránky (s286); bez nich prohlížeč
  // vezme 700 a nadpisy jsou slabší než v návrhu.
  weight: ['400', '500', '700', '800'],
  display: 'swap',
  fallback: ['Arial', 'sans-serif'],
})

// Vlastní <meta viewport>/<meta theme-color> v <head> by se zdvojily
// s tím, co Next generuje sám — patří sem.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#e71e6e',
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  // Sezónní lišta (lib/season.ts) má přednost před náborovou — obě najednou ne.
  // Fázi počítá server; stránky se obnovují jednou za hodinu (ISR).
  const phase = seasonPhase()
  const linkToReserve = phase === 'silvestr' ? (await getLinkToReserve()).linkToReserve : '/book'

  return (
    <html lang={'cs'}>
      <head>
        <meta name={'mobile-web-app-capable'} content={'yes'} />
        <meta name={'apple-mobile-web-app-status-bar-style'} content={'black-translucent'} />
        <link rel={'preconnect'} href={'https://ik.imagekit.io'} />
        <link rel={'preconnect'} href={'https://strapi.barbitch.cz'} />
        <link rel={'dns-prefetch'} href={'https://lh3.googleusercontent.com'} />
        <link rel={'icon'} type={'image/png'} href={'/favicon/favicon-96x96.png'} sizes={'96x96'} />
        <link rel={'icon'} type={'image/svg+xml'} href={'/favicon/favicon.svg'} />
        <link rel={'shortcut icon'} href={'/favicon/favicon.ico'} />
        <link rel={'apple-touch-icon'} sizes={'180x180'} href={'/favicon/apple-touch-icon.png'} />
        <link rel={'manifest'} href={'/favicon/site.webmanifest'} />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',functionality_storage:'denied',personalization_storage:'denied',security_storage:'granted'});`,
          }}
        />
      </head>
      <Script id={'gtm-init'} strategy={'lazyOnload'}>
        {/* GTM (a v něm Pixel, GA4, Google Ads, Clarity) jen na ostrém webu — lib/liveSite.ts */}
        {`
          if(${LIVE_HOST_RE}.test(location.hostname)){
            window.dataLayer=window.dataLayer||[];
            window.dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});
            var s=document.createElement('script');
            s.async=true;
            s.src='https://www.googletagmanager.com/gtm.js?id=GTM-5SP5MPTB';
            document.head.appendChild(s);
          }
        `}
      </Script>
      <body className={`bg-base antialiased overflow-x-hidden ${montserat.className}`}>
        <HideOnRoutes routes={['/cabinet', '/book', '/thank-you', '/rezervace', '/blocked']}>
          {phase ? <SeasonBar phase={phase} linkToReserve={linkToReserve} /> : <HiringBar />}
        </HideOnRoutes>
        <AppProvider>
          <ErrorReporter />
          <FacebookPageView />
          <GoogleAdsClickId />
          <AttributionCapture />
          <Suspense
            fallback={
              <header className={'absolute w-full z-50'}>
                <div className={'max-w-[1280px] mx-auto px-4'}>
                  <div className={'flex justify-between py-3 lg:py-8 items-center'}>
                    <div className={'w-[120px] h-[40px]'} />
                    <div className={'w-[180px] h-[40px]'} />
                  </div>
                </div>
              </header>
            }
          >
            <Header />
          </Suspense>
          {children}
          {/* Banner „Dárkový voucher“ — ne na stránkách, které vouchery samy prodávají.
              Hlavní stránka má voucher mezi „O salonu“ a blogem (s286) — vykreslí si ho sama. */}
          <HideOnRoutes
            routes={['/book', '/kontakt', '/cabinet', '/darkovy-voucher', '/firemni-vouchery']}
            exact={['/']}
          >
            <Suspense>
              <Banner />
            </Suspense>
          </HideOnRoutes>
          <HideOnRoutes routes={['/book', '/cabinet']}>
            <Suspense>
              <Footer />
            </Suspense>
          </HideOnRoutes>

          <LazyChatWidget />
          <CookieConsent />
        </AppProvider>
      </body>
    </html>
  )
}
