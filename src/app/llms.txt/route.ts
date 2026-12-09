import { getAllPost } from 'fetch/blog'
import { getBookingPricelist } from 'fetch/bookingPricelist'
import { getContact, getContactExtras } from 'fetch/contact'
import { BRAND, SITE_URL } from 'lib/seo'
import { DELIVERY_FEE, PACKETA_ENABLED, PAPER_FEE, VOUCHER_VALID_MONTHS } from 'lib/vouchers'
import { NextResponse } from 'next/server'

/**
 * /llms.txt (audit s301, GEO: dřív 404) — stručný přehled salonu pro AI vyhledávače.
 * Ceny, délky a kontakt se berou z katalogu enginu a ze Strapi, ne z textu:
 * statický soubor by po změně ceníku lhal (audit N1 — rozpory faktů mezi stránkami).
 */
export const revalidate = 3600

/** Mezery do jedné (bez regexu s backtrackingem). */
const squash = (text: string): string => text.split(/\s/).filter(Boolean).join(' ')

/** HTML z CKEditoru → jeden řádek textu. */
const plain = (html: string | null | undefined): string =>
  squash(
    (html || '')
      .replaceAll(/<br[^<>]*>|<\/p>/gi, ' ')
      .replaceAll(/<[a-z/][^<>]*>/gi, '')
      .replaceAll('&nbsp;', ' ')
      .replaceAll('—', '–'),
  )
    .replaceAll(' – ', '–')
    .replace(/,$/, '')

const ZWJ = String.fromCharCode(0x200d)
const VS16 = String.fromCharCode(0xfe0f)

/** Názvy skupin katalogu mají emoji („Nehty 💅💅💅“). */
const noEmoji = (text: string): string =>
  squash(
    text
      .replaceAll(/\p{Extended_Pictographic}/gu, '')
      .replaceAll(ZWJ, '')
      .replaceAll(VS16, ''),
  )

const kc = (value: number): string => `${value} Kč`

const SERVICE_PAGES = [
  ['Manikúra a gelové nehty', '/service/manikura'],
  ['Prodlužování řas a lash lifting', '/service/rasy'],
  ['Obočí: úprava, barvení, laminace', '/service/oboci'],
  ['Ceník všech služeb', '/cenik'],
  ['Online rezervace (služba, specialistka, termín)', '/book'],
]

const OTHER_PAGES = [
  ['Dárkový voucher', '/darkovy-voucher'],
  ['Firemní vouchery', '/firemni-vouchery'],
  ['Bitchcard – věrnostní program', '/bitchcard'],
  ['O nás', '/o-nas'],
  ['Kontakt a jak k nám', '/kontakt'],
]

const LEGAL_PAGES = [
  ['Obchodní podmínky', '/obchodni-podminky'],
  ['Doprava a platba', '/doprava-a-platba'],
  ['Reklamační řád', '/reklamacni-rad'],
  ['Zásady ochrany osobních údajů', '/zasady-ochrany-osobnich-udaju'],
]

const links = (rows: string[][]): string =>
  rows.map(([label, path]) => `- [${label}](${SITE_URL}${path})`).join('\n')

export async function GET() {
  const [contact, extras, groups, posts] = await Promise.all([
    getContact(),
    getContactExtras(),
    getBookingPricelist(),
    getAllPost(),
  ])

  const address = plain(contact.address) || 'Křenová 294/16, 602 00 Brno'
  const hours = extras.openHoursShort?.trim() || plain(contact.openHours)

  const contactLine = [
    `Rezervace online: ${SITE_URL}/book`,
    contact.phone && `tel. ${contact.phone}`,
    contact.email,
  ]
    .filter(Boolean)
    .join(', ')

  // Bezplatné položky (Korekce do 5 dnů) nejsou cena — stojí zvlášť jako fakt.
  const freeCorrection = groups.some((g) =>
    g.services.some((s) => s.basePrice === 0 && /korekce/i.test(s.title)),
  )

  const prices = groups
    .map((group) => {
      const items = group.services
        .filter((s) => s.basePrice > 0)
        .map((s) => {
          const from = s.variants.length > 0 ? 'od ' : ''
          const time = s.minutes > 0 ? ` (${s.minutes} min)` : ''
          return `${s.title} ${from}${kc(s.basePrice)}${time}`
        })
      return items.length ? `- ${noEmoji(group.title)}: ${items.join('; ')}.` : ''
    })
    .filter(Boolean)
    .join('\n')

  const packetaFact = PACKETA_ENABLED
    ? `, Zásilkovna na výdejní místo / Z-BOX (+${DELIVERY_FEE.packeta} Kč)`
    : ''
  const facts = [
    prices,
    freeCorrection && '- Korekce do 5 dnů od návštěvy zdarma.',
    '- Platba v salonu kartou nebo hotově; vouchery online kartou.',
    extras.howToGetThere?.trim() && `- Jak k nám: ${extras.howToGetThere.trim()}`,
    `- Dárkové vouchery na službu nebo na částku, platí ${VOUCHER_VALID_MONTHS} měsíců: PDF e-mailem hned po zaplacení zdarma, nebo vytištěné na růžovém papíře v obálce (+${PAPER_FEE} Kč) — osobně v salonu zdarma, Česká pošta obyčejně (+${DELIVERY_FEE.post} Kč, bez sledování; když dopis nedorazí, pošleme znovu zdarma) nebo doporučeně (+${DELIVERY_FEE.post_registered} Kč)${packetaFact}; jen ČR. Firemní vouchery od 10 kusů na fakturu.`,
    '- Provozovatel: Dmytro Pechunka, IČO 17407613.',
  ]
    .filter(Boolean)
    .join('\n')

  const blog = posts
    .map(
      (post) => `- [${post.title.replaceAll(';sp;', ' ').trim()}](${SITE_URL}/blog/${post.slug})`,
    )
    .join('\n')

  const body = `# ${BRAND} — beauty salon v Brně

> ${BRAND} je beauty salon v centru Brna (${address}). Manikúra a gelové nehty, prodlužování řas a lash lifting, laminace, barvení a úprava obočí.${hours ? ` Otevřeno ${hours.charAt(0).toLowerCase()}${hours.slice(1)}.` : ''} ${contactLine}.

Hlavní fakta (ceny a délky z aktuálního ceníku online rezervace):
${facts}

## Služby
${links(SERVICE_PAGES)}

## Vouchery, věrnost a salon
${links(OTHER_PAGES)}

## Blog
${blog ? `${blog}\n` : ''}- [Všechny články](${SITE_URL}/blog)

## Optional
${links(LEGAL_PAGES)}
`

  return new NextResponse(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}
