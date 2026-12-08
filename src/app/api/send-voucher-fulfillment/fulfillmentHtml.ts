// s329: e-maily tištěného voucheru (docs/vouchers/PAPER_VOUCHER_PROMPT.md §5). Texty = návrh
// k odsouhlasení majitelem. Kostra jako rozesílky s323: tón „ty“, tmavé pozadí, tlačítko jako obrys
// (bílá výplň v Apple Mail mizí), skrytý preheader, UTM. PDF voucheru se NIKDY nepřikládá.

export type FulfillmentKind = 'paid' | 'ready' | 'shipped'

export interface FulfillmentMail {
  kind: FulfillmentKind
  buyerName: string
  forName: string
  voucherId: string
  sum: number
  serviceName: string | null
  delivery: 'pickup' | 'packeta' | 'handover'
  surcharge: number
  validUntil: string
  recipientName: string
  pickupPointLine: string
  trackingNumber: string
  trackingUrl: string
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

/** E-mail 1: zaplaceno, voucher připravujeme (hned po platbě). */
const paidParts = (m: FulfillmentMail): Parts => {
  const packeta = m.delivery === 'packeta'
  const rows = baseRows(m)
  const how = packeta ? 'Zásilkovna' : 'Vyzvednutí v salonu'
  rows.push(row('Doručení', `${how} (+${kc(m.surcharge)})`))
  if (packeta) {
    rows.push(row('Výdejní místo', esc(m.pickupPointLine) || '—'))
    rows.push(row('Na jméno', esc(m.recipientName) || '—'))
  }
  rows.push(row('Zaplaceno celkem', kc(m.sum + m.surcharge)))
  const next = packeta
    ? 'Do 1–2 pracovních dnů ho pošleme na výdejní místo Zásilkovny a napíšeme ti číslo zásilky.'
    : 'Do 1–2 pracovních dnů ti napíšeme, že je připravený k vyzvednutí v salonu.'
  return {
    kicker: '✦ &nbsp;TIŠTĚNÝ VOUCHER&nbsp; ✦',
    title: m.buyerName
      ? `Díky, ${esc(m.buyerName)}! Voucher připravujeme`
      : 'Díky! Voucher připravujeme',
    preheader: packeta
      ? 'Platba prošla. Do 1–2 pracovních dnů voucher pošleme Zásilkovnou.'
      : 'Platba prošla. Do 1–2 pracovních dnů ti napíšeme, že je připravený.',
    intro: `Platba proběhla a voucher je platný. Teď ho pro tebe vytiskneme na pevný růžový papír a složíme do obálky.<br><br>${next}`,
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

/** E-mail 3: odesláno Zásilkovnou (číslo zásilky a sledování). */
const shippedParts = (m: FulfillmentMail): Parts => {
  const rows = baseRows(m)
  rows.push(row('Výdejní místo', esc(m.pickupPointLine) || '—'))
  rows.push(row('Na jméno', esc(m.recipientName) || '—'))
  rows.push(row('Číslo zásilky', esc(m.trackingNumber)))
  return {
    kicker: '✦ &nbsp;NA CESTĚ&nbsp; ✦',
    title: 'Voucher je na cestě',
    preheader: 'Poslali jsme voucher Zásilkovnou — tady je číslo zásilky.',
    intro:
      'Tištěný voucher jsme poslali Zásilkovnou. Až dorazí na výdejní místo, Zásilkovna ti pošle zprávu s kódem k vyzvednutí.',
    rows,
    after: 'Jak dlouho na tebe zásilka počká, napíše ti Zásilkovna ve zprávě o doručení.',
    cta: m.trackingUrl ? button(esc(m.trackingUrl), 'SLEDOVAT ZÁSILKU') : '',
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
    <title>${esc(SUBJECTS[m.kind])}</title>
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
