import type { Metadata } from 'next'

import { Breadcrumbs } from 'components/Breadcrumbs'
import { Container } from 'components/Container'
import { Faq } from 'components/dynamicComponents/Faq'
import { VoucherHero } from 'components/vouchers/VoucherHero'
import { getContact } from 'fetch/contact'
import { BRAND, ogImages } from 'lib/seo'
import { PAPER_FEE, VOUCHER_VALID_MONTHS } from 'lib/vouchers'

import { FirmInquiryForm } from './FirmInquiryForm'
import { VoucherPhoto } from './VoucherPhoto'

export const revalidate = 3600

const PAGE_URL = 'https://barbitch.cz/firemni-vouchery'
// „Brno“ jen tam, kde v titulku chybí a lidé hledají s městem (s305, souhlas majitele).
const TITLE = 'Firemní dárkové vouchery Brno | Bar.Bitch'
const DESCRIPTION =
  'Dárkové vouchery do beauty salonu Barbitch Brno pro tým, klienty a partnery. Na fakturu, s vaším logem, od 5 kusů se slevou, v PDF nebo tištěné.'

export const metadata: Metadata = {
  // `absolute` — šablona layoutu by přidala druhé „| Barbitch“.
  title: { absolute: TITLE },
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    siteName: BRAND,
    locale: 'cs_CZ',
    images: ogImages(undefined, 'Firemní dárkové vouchery Barbitch Brno'),
    url: PAGE_URL,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
    images: ogImages(undefined, 'Firemní dárkové vouchery Barbitch Brno'),
  },
  alternates: { canonical: PAGE_URL },
}

const STEPS = [
  {
    title: 'Pošlete poptávku',
    text: 'Počet kusů, hodnota nebo služba, případně logo.',
  },
  {
    title: 'Potvrdíme cenu a návrh',
    text: 'Do jednoho pracovního dne dostanete kalkulaci a náhled voucheru.',
  },
  {
    title: 'Faktura a dodání',
    text: 'Po úhradě faktury pošleme PDF hromadně nebo tištěné do 2 pracovních dnů.',
  },
]

// Konkrétní slevy se neuvádějí (rozhodnutí majitelky 24. 10. 2026) — přijdou v kalkulaci.
// Stupně 1–4 / 5–14 / 15+ a tisk zdarma od 15 ks — rozhodnutí majitele 9. 12. 2026.
const PRICING = [
  {
    count: '1–4 ks',
    price: 'běžná cena',
    text: `Vouchery na částku i službu, logo zdarma, tisk +${PAPER_FEE} Kč/ks`,
  },
  {
    count: '5–14 ks',
    price: 'množstevní sleva',
    text: 'Výši slevy uvedeme v kalkulaci',
  },
  {
    count: '15+ ks',
    price: 'individuálně',
    text: 'Osobní nabídka, tištěné vouchery v ceně',
  },
]

// Odpovědi jen z toho, co stránka už slibuje (kroky, ceník, náhled voucheru)
// a z pravidel voucherů — žádné nové podmínky (audit s301, s320).
const FAQ = {
  item: [
    {
      title: 'Jaký je minimální počet voucherů?',
      content:
        '<p>Na fakturu objednáte už jeden voucher. Od 5 kusů dostanete množstevní slevu – její výši uvedeme v kalkulaci, od 15 kusů připravíme osobní nabídku a tištěné vouchery jsou v ceně. Jednotlivé vouchery koupíte i online kartou na stránce <a class="text-primary underline underline-offset-4" href="/darkovy-voucher">Dárkový voucher</a>.</p>',
    },
    {
      title: 'Můžeme platit na fakturu?',
      content:
        '<p>Ano. Po potvrzení kalkulace vystavíme fakturu a vouchery pošleme po její úhradě.</p>',
    },
    {
      title: 'Jak rychle vouchery dostaneme?',
      content:
        '<p>Kalkulaci a náhled voucheru pošleme do jednoho pracovního dne od poptávky. Po úhradě faktury dodáme vouchery do 2 pracovních dnů – hromadně v PDF, nebo tištěné: vyzvednete si je v salonu, nebo je pošleme poštou.</p>',
    },
    {
      title: 'Může být na voucheru logo naší firmy?',
      content: '<p>Ano, logo doplníme do pravého horního rohu voucheru zdarma.</p>',
    },
    {
      title: 'Na co voucher platí a jak dlouho?',
      content: `<p>Voucher může být na částku, nebo na konkrétní službu. Každý má unikátní kód a platí ${VOUCHER_VALID_MONTHS} měsíců.</p>`,
    },
    {
      title: 'Jak obdarovaný voucher uplatní?',
      content:
        '<p>Termín si vybere online v <a class="text-primary underline underline-offset-4" href="/book">rezervaci</a> a voucher uplatní přímo v salonu Bar.Bitch na Křenové 294/16 v Brně.</p>',
    },
  ],
}

const blockTitle = 'text-[28px] leading-[32px] md:text-[34px] md:leading-[35px] font-bold mb-4'

// Odkaz roztažený přes celý řádek / krok (s341): růžové „množstevní sleva“ i krok „Pošlete
// poptávku“ vypadají jako odkaz — vedou na formulář. Vzhled se nemění.
const toForm = 'after:absolute after:inset-0 active:opacity-60 hover:underline underline-offset-4'

const FirmVouchers = async () => {
  const contact = await getContact()

  return (
    <main>
      <VoucherHero
        variant={'logo'}
        kicker={'Pro firmy · na fakturu'}
        title={'Firemní vouchery'}
        perex={
          'Dárek pro tým, klienty a partnery. Na fakturu, s vaším logem, hromadně v PDF nebo tištěné.'
        }
        cta={{ text: 'Poslat poptávku', href: '#poptavka' }}
      />
      <Breadcrumbs
        items={[
          { name: 'Hlavní strana', url: 'https://barbitch.cz' },
          { name: 'Dárkové vouchery', url: 'https://barbitch.cz/darkovy-voucher' },
          { name: 'Firemní vouchery', url: PAGE_URL },
        ]}
        back={{ label: 'Zpět na dárkové vouchery', url: '/darkovy-voucher' }}
      />

      <Container size={'xl'}>
        <div
          className={
            'grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_520px] gap-14 lg:gap-20 items-start mb-[90px]'
          }
        >
          <div className={'flex flex-col gap-14'}>
            <section aria-labelledby={'jak-to-funguje'}>
              <h2 id={'jak-to-funguje'} className={blockTitle}>
                {'Jak to funguje'}
              </h2>
              <ol className={'grid grid-cols-1 md:grid-cols-3 gap-8'}>
                {STEPS.map((step, index) => (
                  <li
                    key={step.title}
                    className={'relative border-t-[1.5px] border-[#1616154D] pt-[18px]'}
                  >
                    <span
                      className={'block text-[14px] leading-[20px] font-bold text-primary mb-2'}
                    >
                      {`0${index + 1}`}
                    </span>
                    <h3 className={'text-[20px] leading-[25px] font-bold mb-2'}>
                      {index === 0 ? (
                        <a href={'#poptavka'} className={toForm}>
                          {step.title}
                        </a>
                      ) : (
                        step.title
                      )}
                    </h3>
                    <p className={'text-[15px] leading-[24px] font-medium text-[#444]'}>
                      {step.text}
                    </p>
                  </li>
                ))}
              </ol>
            </section>

            <section aria-labelledby={'mnozstvi-a-cena'}>
              <h2 id={'mnozstvi-a-cena'} className={blockTitle}>
                {'Množství a cena'}
              </h2>
              <dl className={'border-t-[1.5px] border-[#1616154D]'}>
                {PRICING.map((row) => (
                  <div
                    key={row.count}
                    className={
                      'relative grid grid-cols-[110px_minmax(0,1fr)] md:grid-cols-[140px_160px_minmax(0,1fr)] gap-x-6 gap-y-1 py-[18px] border-b-[1.5px] border-[#1616154D]'
                    }
                  >
                    <dt className={'text-[20px] leading-[24px] font-bold row-span-2 md:row-span-1'}>
                      {row.count}
                    </dt>
                    <dd className={'text-[16px] leading-[24px] font-bold text-primary'}>
                      <a href={'#poptavka'} className={toForm}>
                        {row.price}
                      </a>
                    </dd>
                    <dd className={'text-[15px] leading-[24px] font-medium text-[#444]'}>
                      {row.text}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>

            <section aria-labelledby={'jak-voucher-vypada'}>
              <h2 id={'jak-voucher-vypada'} className={blockTitle}>
                {'Jak voucher vypadá'}
              </h2>
              <p
                className={'text-[16px] leading-[26px] font-medium text-[#444] max-w-[620px] mb-8'}
              >
                {`Tištěný voucher je list A4 z pevného růžového papíru, složený na třetiny. Na částku nebo na konkrétní službu, se jménem obdarovaného; do pravého horního rohu doplníme logo vaší firmy. Každý voucher má unikátní kód a platí ${VOUCHER_VALID_MONTHS} měsíců. V PDF posíláme stejný voucher elektronicky.`}
              </p>
              {/* Vizuál od designéra (docs/vouchers/print-a4/mockup). */}
              <VoucherPhoto
                src={'/assets/vouchers/tisk-voucher-foto.webp'}
                alt={'Tištěný voucher Bar.Bitch na 500 Kč, rozložený, vedle růžové obálky'}
                caption={'Voucher na částku. Na voucheru na službu je místo částky název služby.'}
              />
            </section>
          </div>

          <FirmInquiryForm email={contact.email} phone={contact.phone} />

          {/* Na telefonu až za formulářem, na desktopu pod levým sloupcem. */}
          <div className={'lg:col-start-1'}>
            <Faq data={FAQ} title={'Časté otázky'} titleClassName={blockTitle} bare />
          </div>
        </div>
      </Container>
    </main>
  )
}

export default FirmVouchers
