import type { Metadata } from 'next'

import { Container } from 'components/Container'
import { BRAND } from 'lib/seo'

import { BookHeader } from './components/BookHeader'
import { BookReservationProvider } from './components/BookReservationContext'
import HideSmartsupp from './components/HiddenChatbox'
import './styles.scss'

const metaTitle = 'Online rezervace | Bar.Bitch'
const metaDescription =
  'Objednej se online na manikúru, prodloužení řas nebo úpravu obočí v Barbitch Beauty Studiu v Brně. Rychlá a jednoduchá rezervace, profesionální péče a trendy výsledky.'
const metaImage = 'https://barbitch.cz/assets/bigBaner.jpg'
const metaUrl = 'https://barbitch.cz/book'

export async function generateMetadata(): Promise<Metadata> {
  return {
    // `absolute` — titulek značku už obsahuje, šablona by ji přidala podruhé.
    title: { absolute: metaTitle },
    description: metaDescription,
    robots: {
      index: true,
      follow: true,
    },
    openGraph: {
      title: metaTitle,
      description: metaDescription,
      siteName: BRAND,
      locale: 'cs_CZ',
      images: [
        {
          url: metaImage,
          width: 1200,
          height: 630,
          alt: 'Bar.Bitch Brno – online rezervace',
        },
      ],
      url: metaUrl,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: metaTitle,
      description: metaDescription,
      images: [metaImage],
    },
    alternates: {
      canonical: metaUrl,
    },
  }
}

export default async function BookLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <>
      <style>{`html, body { background-color: #161615; }`}</style>
      <main className={'min-h-screen pb-[calc(100px+var(--cookie-bar,0px))] pt-[112px] dark-tm'}>
        <Container size={'sm'}>
          <BookReservationProvider>
            <BookHeader />
            {children}
          </BookReservationProvider>
          <HideSmartsupp />
        </Container>
      </main>
    </>
  )
}
