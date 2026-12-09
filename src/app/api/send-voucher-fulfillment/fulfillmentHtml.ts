// s329: e-maily tištěného voucheru (docs/vouchers/PAPER_VOUCHER_PROMPT.md §5; s331 pošta —
// PAPER_VOUCHER_V2_PROMPT.md §4). Texty = návrh k odsouhlasení majitelem. Kostra jako rozesílky s323: tón „ty“, tmavé pozadí, tlačítko jako obrys
// (bílá výplň v Apple Mail mizí), skrytý preheader, UTM. PDF voucheru se NIKDY nepřikládá.

export type FulfillmentKind = 'paid' | 'ready' | 'shipped'

export interface FulfillmentMail {
  kind: FulfillmentKind
  buyerName: string
  forName: string
  voucherId: string
  sum: number
  serviceName: string | null
  delivery: 'pickup' | 'post' | 'post_registered' | 'alzabox' | 'handover'
  surcharge: number
  /** s331: rozpad doplatku */
  paperFee: number
  deliveryFee: number
  validUntil: string
  recipientName: string
  /** s331: adresa pro Českou poštu jedním řádkem */
  addressLine: string
  pickupPointLine: string
  trackingNumber: string
  trackingUrl: string
  /** s331: den odeslání (d. m. rrrr) */
  shippedDate: string
  /** s331: obyčejné psaní posíláme podruhé */
  resent: boolean
  salon: { address: string; hours: string; phone: string; mapUrl: string }
}

const esc = (value: unknown) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

const kc = (n: number) => `${n.toLocaleString('cs-CZ').replaceAll(/\s/g, '&nbsp;')}&nbsp;Kč`

const FONT = 'font-family: Arial, Helvetica, sans-serif'

const utm = (url: string, kind: FulfillmentKind) =>
  `${url}${url.includes('?') ? '&amp;' : '?'}utm_source=transactional&amp;utm_medium=email&amp;utm_campaign=voucher-${kind}`

export const SUBJECTS: Record<FulfillmentKind, string> = {
  paid: 'Voucher je zaplacený, připravujeme ho – Bar.Bitch',
  ready: 'Voucher je připravený k vyzvednutí – Bar.Bitch',
  shipped: 'Voucher je na cestě – Bar.Bitch',
}

/** Předmět podle e-mailu (s331: obyčejné psaní posílané znovu). */
export const subjectOf = (m: Pick<FulfillmentMail, 'kind' | 'resent'>) =>
  m.kind === 'shipped' && m.resent ? 'Posíláme voucher znovu – Bar.Bitch' : SUBJECTS[m.kind]

const row = (label: string, value: string, first = false) => `
                  <tr>
                    <td style="padding: 11px 0;${first ? '' : ' border-top: 1px solid #333333;'} ${FONT}; font-size: 15px; line-height: 21px; color: #a0a0a0; text-align: left; vertical-align: top">${label}</td>
                    <td style="padding: 11px 0 11px 16px;${first ? '' : ' border-top: 1px solid #333333;'} ${FONT}; font-size: 15px; line-height: 21px; color: #ffffff; font-weight: 700; text-align: right">${value}</td>
                  </tr>`

const paragraph = (html: string, top = 16) => `
            <tr>
              <td class="px" style="padding: ${top}px 40px 0 40px; text-align: center">
                <div style="${FONT}; font-size: 16px; line-height: 25px; color: #e6e6e6">${html}</div>
              </td>
            </tr>`

const button = (href: string, label: string) => `
            <tr>
              <td style="padding: 28px 40px 8px 40px; text-align: center">
                <table role="presentation" align="center" cellspacing="0" cellpadding="0" border="0" style="margin: 0 auto">
                  <tr>
                    <td style="border: 2px solid #ffffff">
                      <a href="${href}" style="display: inline-block; color: #ffffff; ${FONT}; font-size: 15px; font-weight: 700; letter-spacing: 2px; text-decoration: none; padding: 15px 34px">${label}&nbsp;&nbsp;→</a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>`

const preheaderPad = '&#847; &zwnj;&nbsp;'.repeat(40)

interface Parts {
  kicker: string
  title: string
  preheader: string
  intro: string
  rows: string[]
  after: string
  cta: string
}

/** Společné řádky: co za voucher, pro koho, číslo, platnost. */
const baseRows = (m: FulfillmentMail) => {
  const what = m.serviceName ? esc(m.serviceName) : `na částku ${kc(m.sum)}`
  const rows = [
    row('Voucher', what, true),
    row('Pro', esc(m.forName) || '—'),
    row('Číslo voucheru', esc(m.voucherId)),
  ]
  if (m.validUntil) rows.push(row('Platí do', esc(m.validUntil)))
  return rows
}

const DELIVERY_NAME: Record<FulfillmentMail['delivery'], string> = {
  pickup: 'Vyzvednutí v salonu',
  handover: 'Předán v salonu',
  post: 'Česká pošta, obyčejné psaní',
  post_registered: 'Česká pošta, doporučené psaní',
  alzabox: 'AlzaBox',
}

/** Kam: adresa / výdejní místo (u vyzvednutí nic). */
const whereRows = (m: FulfillmentMail) => {
  if (m.delivery === 'alzabox') {
    return [
      row('AlzaBox', esc(m.pickupPointLine) || '—'),
      row('Na jméno', esc(m.recipientName) || '—'),
    ]
  }
  if (m.delivery === 'post' || m.delivery === 'post_registered') {
    return [row('Adresát', esc(m.recipientName) || '—'), row('Adresa', esc(m.addressLine) || '—')]
  }
  return []
}

const PAID_NEXT: Record<FulfillmentMail['delivery'], string> = {
  pickup: 'Do 1–2 pracovních dnů ti napíšeme, že je připravený k vyzvednutí v salonu.',
  handover: 'Do 1–2 pracovních dnů ti napíšeme, že je připravený k vyzvednutí v salonu.',
  post: 'Do 1–2 pracovních dnů ho pošleme obyčejným psaním (prioritně) a napíšeme ti, až odejde. Česká pošta ho obvykle doručí další pracovní den.',
  post_registered:
    'Do 1–2 pracovních dnů ho pošleme doporučeně (prioritně) a napíšeme ti číslo zásilky pro sledování.',
  alzabox:
    'Do 1–2 pracovních dnů ho pošleme do vybraného AlzaBoxu a napíšeme ti, až odejde. Kód k vyzvednutí pošle Alza SMS.',
}

const PAID_PREHEADER: Record<FulfillmentMail['delivery'], string> = {
  pickup: 'Platba prošla. Do 1–2 pracovních dnů ti napíšeme, že je připravený.',
  handover: 'Platba prošla. Do 1–2 pracovních dnů ti napíšeme, že je připravený.',
  post: 'Platba prošla. Do 1–2 pracovních dnů voucher pošleme poštou.',
  post_registered: 'Platba prošla. Do 1–2 pracovních dnů voucher pošleme doporučeně.',
  alzabox: 'Platba prošla. Do 1–2 pracovních dnů voucher pošleme do AlzaBoxu.',
}

/** E-mail 1: zaplaceno, voucher připravujeme (hned po platbě). */
const paidParts = (m: FulfillmentMail): Parts => {
  const rows = baseRows(m)
  rows.push(row('Doručení', esc(DELIVERY_NAME[m.delivery])))
  rows.push(...whereRows(m))
  // s331: rozpad — tisk a obálka / doprava
  if (m.paperFee) rows.push(row('Tisk a obálka', `+${kc(m.paperFee)}`))
  if (m.deliveryFee) rows.push(row('Doprava', `+${kc(m.deliveryFee)}`))
  if (!m.paperFee && m.surcharge) rows.push(row('Tisk a doprava', `+${kc(m.surcharge)}`))
  rows.push(row('Zaplaceno celkem', kc(m.sum + m.surcharge)))
  return {
    kicker: '✦ &nbsp;TIŠTĚNÝ VOUCHER&nbsp; ✦',
    title: m.buyerName
      ? `Díky, ${esc(m.buyerName)}! Voucher připravujeme`
      : 'Díky! Voucher připravujeme',
    preheader: PAID_PREHEADER[m.delivery],
    intro: `Platba proběhla a voucher je platný. Teď ho pro tebe vytiskneme na pevný růžový papír a složíme do obálky.<br><br>${PAID_NEXT[m.delivery]}`,
    rows,
    after:
      'Voucher je platný už teď — kdyby to spěchalo, obdarovaná si může termín rezervovat hned a stačí říct číslo voucheru.',
    cta: button(utm('https://barbitch.cz/book', m.kind), 'REZERVOVAT TERMÍN'),
  }
}

/** E-mail 2: připraveno k vyzvednutí v salonu. */
const readyParts = (m: FulfillmentMail): Parts => {
  const rows = baseRows(m)
  if (m.salon.address) rows.push(row('Kde', esc(m.salon.address)))
  if (m.salon.hours) rows.push(row('Kdy', esc(m.salon.hours)))
  const call = m.salon.phone ? ` Kdyby něco, zavolej na ${esc(m.salon.phone)}.` : ''
  return {
    kicker: '✦ &nbsp;PŘIPRAVENO&nbsp; ✦',
    title: 'Voucher na tebe čeká v salonu',
    preheader: 'Tištěný voucher je hotový, můžeš si pro něj přijít.',
    intro: 'Tištěný voucher je hotový a leží na recepci. Přijď si pro něj, kdy se ti to hodí.',
    rows,
    after: `S sebou nic nepotřebuješ — stačí říct své jméno nebo číslo voucheru <b style="color: #ffffff">${esc(m.voucherId)}</b>.${call}`,
    cta: button(utm(m.salon.mapUrl || 'https://barbitch.cz/kontakt', m.kind), 'JAK NÁS NAJDEŠ'),
  }
}

/** E-mail 3: odesláno — obyčejné psaní / doporučené psaní / AlzaBox. */
const shippedParts = (m: FulfillmentMail): Parts => {
  const rows = baseRows(m)
  rows.push(...whereRows(m))
  if (m.shippedDate) rows.push(row('Odesláno', esc(m.shippedDate)))
  const booking = button(utm('https://barbitch.cz/book', m.kind), 'REZERVOVAT TERMÍN')

  if (m.delivery === 'post') {
    return {
      kicker: m.resent ? '✦ &nbsp;POSÍLÁME ZNOVU&nbsp; ✦' : '✦ &nbsp;NA CESTĚ&nbsp; ✦',
      title: m.resent ? 'Voucher jsme poslali znovu' : 'Voucher je na cestě',
      preheader: m.resent
        ? 'Poslali jsme nový voucher obyčejným psaním — zdarma.'
        : 'Voucher jsme poslali obyčejným psaním, obvykle dorazí další pracovní den.',
      intro: m.resent
        ? 'Původní dopis nedorazil, a tak jsme voucher vytiskli a poslali znovu obyčejným psaním (prioritně) — zdarma. Česká pošta ho obvykle doručí další pracovní den.'
        : 'Tištěný voucher jsme poslali obyčejným psaním Českou poštou (prioritně). Obvykle dorazí další pracovní den. Obyčejné psaní nemá číslo pro sledování.',
      rows,
      after: 'Kdyby do 5 pracovních dnů nedorazil, napiš nám – pošleme ho znovu zdarma.',
      cta: booking,
    }
  }
  if (m.delivery === 'post_registered') {
    rows.push(row('Podací číslo', esc(m.trackingNumber)))
    return {
      kicker: '✦ &nbsp;NA CESTĚ&nbsp; ✦',
      title: 'Voucher je na cestě',
      preheader: 'Voucher jsme poslali doporučeně — tady je číslo zásilky.',
      intro:
        'Tištěný voucher jsme poslali doporučeně Českou poštou (prioritně). Doručí ho proti podpisu; když adresát nebude doma, nechá pošta ve schránce výzvu k vyzvednutí na poště.',
      rows,
      after: 'Kde zásilka právě je, uvidíš po kliknutí na tlačítko níže (stránka České pošty).',
      cta: m.trackingUrl ? button(esc(m.trackingUrl), 'SLEDOVAT ZÁSILKU') : booking,
    }
  }
  // AlzaBox: číslo zásilky nepovinné, veřejné sledování Alza nemá
  if (m.trackingNumber) rows.push(row('Číslo zásilky', esc(m.trackingNumber)))
  return {
    kicker: '✦ &nbsp;NA CESTĚ&nbsp; ✦',
    title: 'Voucher je na cestě',
    preheader: 'Poslali jsme voucher do AlzaBoxu — kód k vyzvednutí pošle Alza SMS.',
    intro:
      'Tištěný voucher jsme poslali do AlzaBoxu. Až tam dorazí, Alza pošle SMS s kódem k vyzvednutí na telefon z objednávky.',
    rows,
    after: 'Jak dlouho na tebe voucher v boxu počká, napíše Alza ve zprávě o doručení.',
    cta: booking,
  }
}

const PARTS: Record<FulfillmentKind, (m: FulfillmentMail) => Parts> = {
  paid: paidParts,
  ready: readyParts,
  shipped: shippedParts,
}

/** Celé HTML e-mailu. Všechny vstupy se tu escapují. */
export const fulfillmentHtml = (m: FulfillmentMail): string => {
  const { kicker, title, preheader, intro, rows, after, cta } = PARTS[m.kind](m)
  const address = esc(m.salon.address)
  const phoneNote = m.salon.phone ? ` nebo zavolej na ${esc(m.salon.phone)}` : ''

  return `<!doctype html>
<html lang="cs">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <meta name="color-scheme" content="dark light" />
    <meta name="supported-color-schemes" content="dark light" />
    <meta name="format-detection" content="telephone=no, date=no, address=no, email=no" />
    <title>${esc(subjectOf(m))}</title>
    <style>
      :root { color-scheme: dark light; supported-color-schemes: dark light; }
      a[x-apple-data-detectors] { color: inherit !important; text-decoration: none !important; font-size: inherit !important; font-family: inherit !important; font-weight: inherit !important; line-height: inherit !important; }
      @media (max-width: 600px) {
        .container { width: 100% !important; }
        .px { padding-left: 20px !important; padding-right: 20px !important; }
        .h1 { font-size: 27px !important; }
      }
    </style>
  </head>
  <body style="margin: 0; padding: 0; background: #1f1f1f; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%">
    <div style="display: none; max-height: 0; overflow: hidden; mso-hide: all; font-size: 1px; line-height: 1px; color: #161615; opacity: 0">${esc(preheader)}${preheaderPad}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background: #e71e6e">
      <tr>
        <td>
          <table role="presentation" align="center" width="600" class="container" cellspacing="0" cellpadding="0" border="0" style="margin: 0 auto; background: #161615; color: #ffffff; width: 600px">
            <tr>
              <td style="padding: 24px; text-align: center; background: #e71e6e">
                <a href="${utm('https://barbitch.cz/', m.kind)}" style="text-decoration: none">
                  <img src="https://barbitch.cz/assets/logo-email.png" alt="Bar.Bitch" width="220" style="max-width: 220px; height: auto; display: block; margin: 0 auto; border: 0" />
                </a>
              </td>
            </tr>
            <tr>
              <td class="px" style="padding: 36px 32px 8px 32px; text-align: center">
                <div style="${FONT}; font-size: 13px; letter-spacing: 3px; color: #ff6aa0; font-weight: 700; text-transform: uppercase; margin-bottom: 12px">${kicker}</div>
                <div class="h1" style="${FONT}; font-size: 32px; font-weight: 700; line-height: 1.2; color: #ffffff">${title}</div>
              </td>
            </tr>
            ${paragraph(intro)}
            <tr>
              <td class="px" style="padding: 20px 40px 4px 40px">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">${rows.join('')}
                </table>
              </td>
            </tr>
            ${paragraph(after, 12)}
            ${cta}
            <tr>
              <td class="px" style="padding: 28px 40px 32px 40px">
                <div style="border-top: 1px solid #333333; padding-top: 18px; ${FONT}; font-size: 13px; line-height: 20px; color: #a0a0a0; text-align: center">
                  Otázky? Odpověz na tento e-mail${phoneNote}.<br />
                  Bar.Bitch · ${address || 'Brno'}
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}
