/* eslint-disable import/order */

import type { NextRequest } from 'next/server'
import type { FulfillmentKind, FulfillmentMail } from './fulfillmentHtml'

import { campaignSecretError } from 'lib/campaignSecret'
import { clientIp, makeRateLimiter } from 'lib/route-guard'
import { NextResponse } from 'next/server'
import { Resend } from 'resend'

import { fulfillmentHtml, subjectOf } from './fulfillmentHtml'

const resend = new Resend(process.env.RESEND_API_KEY)
const limit = makeRateLimiter(30, 60_000)

const KINDS: FulfillmentKind[] = ['paid', 'ready', 'shipped']
const EMAIL_RE = /^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/
/** Jen ASCII — adresu s diakritikou Resend odmítne (s326). */
const isAsciiEmail = (v: string) => EMAIL_RE.test(v) && [...v].every((c) => c.charCodeAt(0) < 127)

const str = (v: unknown, max: number) => String(v ?? '').slice(0, max)

const pointLine = (p: unknown) => {
  if (!p || typeof p !== 'object') return ''
  const o = p as Record<string, unknown>
  return [o.name, o.street, [o.zip, o.city].filter(Boolean).join(' ')]
    .map((x) => String(x ?? '').trim())
    .filter(Boolean)
    .join(', ')
}

type Body = Record<string, unknown>

const DELIVERIES: FulfillmentMail['delivery'][] = [
  'pickup',
  'post',
  'post_registered',
  'alzabox',
  'handover',
]
const deliveryOf = (v: unknown): FulfillmentMail['delivery'] =>
  DELIVERIES.includes(v as FulfillmentMail['delivery'])
    ? (v as FulfillmentMail['delivery'])
    : 'pickup'

/** Adresa pro poštu jedním řádkem. */
const addressOf = (v: unknown) => {
  if (!v || typeof v !== 'object') return ''
  const o = v as Record<string, unknown>
  return [o.street, [o.zip, o.city].filter(Boolean).join(' ')]
    .map((x) => String(x ?? '').trim())
    .filter(Boolean)
    .join(', ')
    .slice(0, 200)
}

/** Sledování jen u České pošty (AlzaBox veřejný odkaz nemá). */
const TRACKING_HOSTS = ['https://www.postaonline.cz/']

const salonOf = (v: unknown): FulfillmentMail['salon'] => {
  const s = (v && typeof v === 'object' ? v : {}) as Body
  const mapUrl = str(s.mapUrl, 300)
  return {
    address: str(s.address, 200),
    hours: str(s.hours, 120),
    phone: str(s.phone, 30),
    mapUrl: mapUrl.startsWith('https://') ? mapUrl : '',
  }
}

/** Tělo od Strapi → vstup šablony (délky oříznuté, odkazy jen https). */
const mailInput = (kind: FulfillmentKind, b: Body): FulfillmentMail => {
  const trackingUrl = str(b.trackingUrl, 300)
  return {
    kind,
    buyerName: str(b.buyerName, 60).trim(),
    forName: str(b.forName, 60).trim(),
    voucherId: str(b.voucherId, 20),
    sum: Number(b.sum) || 0,
    serviceName:
      typeof b.serviceName === 'string' && b.serviceName ? str(b.serviceName, 200) : null,
    delivery: deliveryOf(b.delivery),
    surcharge: Number(b.surcharge) || 0,
    paperFee: Number(b.paperFee) || 0,
    deliveryFee: Number(b.deliveryFee) || 0,
    validUntil: str(b.validUntil, 20),
    recipientName: str(b.recipientName, 80),
    addressLine: addressOf(b.address),
    pickupPointLine: pointLine(b.pickupPoint),
    trackingNumber: str(b.trackingNumber, 30),
    trackingUrl: TRACKING_HOSTS.some((h) => trackingUrl.startsWith(h)) ? trackingUrl : '',
    shippedDate: str(b.shippedDate, 20),
    resent: b.resent === true,
    salon: salonOf(b.salon),
  }
}

/** Chyba vstupu, nebo null. */
const invalid = (kind: FulfillmentKind, email: string, b: Body): string | null => {
  if (!KINDS.includes(kind)) return 'Unknown kind'
  if (!isAsciiEmail(email)) return 'Invalid email'
  if (!b.voucherId) return 'Missing voucherId'
  // s331: číslo zásilky povinné jen u doporučeného psaní; obyčejné psaní ho nemá,
  // u AlzaBoxu je nepovinné (s347: dřív se tu chtělo i u AlzaBoxu → e-mail neodešel)
  if (kind === 'shipped' && b.delivery === 'post_registered' && !b.trackingNumber)
    return 'Missing trackingNumber'
  return null
}

// s329: e-maily tištěného voucheru (zaplaceno / připraveno / odesláno). Jen server-to-server:
// volá Strapi (voucher-fulfillment.sendMail) se serverovým tajemstvím. Bez přílohy — tištěný
// voucher PDF e-mailem nedostává (invariant 3 v PAPER_VOUCHER_PROMPT.md).
export async function POST(req: NextRequest) {
  const denied = campaignSecretError(req)
  if (denied) {
    return NextResponse.json(
      { error: denied === 503 ? 'Not configured' : 'Forbidden' },
      { status: denied },
    )
  }
  if (!limit(clientIp(req))) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }
  try {
    const b = ((await req.json()) ?? {}) as Body
    const kind = String(b.kind) as FulfillmentKind
    const email = String(b.email ?? '').trim()
    const bad = invalid(kind, email, b)
    if (bad) return NextResponse.json({ error: bad }, { status: 400 })

    const { data, error } = await resend.emails.send({
      from: 'Bar.Bitch <info@barbitch.cz>',
      to: [email],
      bcc: process.env.RESEND_BCC_EMAIL ? [process.env.RESEND_BCC_EMAIL] : undefined,
      subject: subjectOf({ kind, resent: b.resent === true }),
      html: fulfillmentHtml(mailInput(kind, b)),
    })
    if (error) {
      console.error('send-voucher-fulfillment:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
    return NextResponse.json({ success: true, id: data?.id ?? null })
  } catch (error) {
    console.error('Error in send-voucher-fulfillment API:', error)
    return NextResponse.json({ error: 'Failed to send email' }, { status: 500 })
  }
}
