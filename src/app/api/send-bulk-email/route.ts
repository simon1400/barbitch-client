/* eslint-disable import/order */

import type { NextRequest } from 'next/server'

import { Buffer } from 'node:buffer'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { NextResponse } from 'next/server'
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

// Роут ТОЛЬКО server-to-server: его дёргает Strapi (api::campaign) после
// проверки JWT владельца и фильтрации получателей. Из браузера сюда больше
// никто не ходит, поэтому CORS не нужен.
//
// 🟥 Почему появился секрет (s175): раньше роут был открыт в интернет без
// какой-либо авторизации с Access-Control-Allow-Origin:* — кто угодно мог
// слать до 100 писем за запрос от имени info@barbitch.cz на произвольные
// адреса. Чужой спам с верифицированного домена убивает доставляемость ВСЕХ
// писем салона, включая подтверждения броней.
// Секрет живёт в .env Strapi и клиента (одинаковый), в браузерный бандл не
// попадает. Нет секрета в окружении → 503, режим fail-closed.

// Белый список шаблонов. Имя подставляется в path.join, поэтому без списка
// «шаблон» вида ../../../secret прочитал бы посторонний .html с диска.
// s323: декабрьские рассылки (отложенные кампании Strapi, api::scheduled-campaign)
const TEMPLATES = new Set([
  'win-back',
  'birthday-discount',
  'xmas-termine',
  'xmas-voucher',
  'silvestr',
  'pf-2027',
])

// s323: Resend отвечает 429 с этими кодами, когда кончилась квота команды.
// Дальше слать бессмысленно — оставшиеся пачки не трогаем, Strapi останавливает кампанию.
const QUOTA_ERRORS = new Set(['daily_quota_exceeded', 'monthly_quota_exceeded'])
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const timingSafeEqual = (a: string, b: string): boolean => {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

interface EmailRecipient {
  email: string
  variables?: Record<string, string>
  // s271: Strapi кладёт List-Unsubscribe с подписанной ссылкой отписки
  headers?: Record<string, string>
}

// Отписка без ссылки из Strapi (адрес не из базы клиентов или нет секрета) — письмом.
const MAILTO_UNSUBSCRIBE = 'mailto:info@barbitch.cz?subject=NEZASILAT'

// Из Strapi принимаем только два заголовка отписки и только с https-адресом —
// роут закрыт секретом, но произвольные заголовки в письмо всё равно не пускаем.
const unsubscribeHeaders = (h: Record<string, string> | undefined): Record<string, string> => {
  const list = h?.['List-Unsubscribe']
  if (typeof list !== 'string' || !list.startsWith('<https://') || /[\r\n]/.test(list)) {
    return { 'List-Unsubscribe': `<${MAILTO_UNSUBSCRIBE}>` }
  }
  return {
    'List-Unsubscribe': list,
    'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
  }
}

interface BulkEmailRequest {
  template: string
  subject: string
  recipients: EmailRecipient[]
}

type BatchEmail = Parameters<Resend['batch']['send']>[0][number]

// Пачки по 100 через Resend batch API. s323: при 429 квоты остальные пачки не
// трогаем (quotaExceeded), при rate limit — пауза и один повтор.
async function sendBatches(batches: BatchEmail[][]) {
  let successful = 0
  let failed = 0
  let quotaExceeded: string | null = null
  const allResults: Array<{ id?: string; error?: any }> = []

  for (const batch of batches) {
    if (quotaExceeded) {
      // квота кончилась на прошлой пачке — эти письма не отправлялись вовсе
      failed += batch.length
      allResults.push(...batch.map(() => ({ error: 'not_attempted' })))
      continue
    }
    try {
      let result = await resend.batch.send(batch)
      // rate limit (10 req/s) — подождать и повторить один раз
      if (result.error?.name === 'rate_limit_exceeded') {
        await sleep(1500)
        result = await resend.batch.send(batch)
      }

      // Resend batch returns nested structure: { data: { data: [...] } }
      const batchResults = (result.data as any)?.data
      const errName = (result.error as any)?.name as string | undefined

      if (batchResults && Array.isArray(batchResults)) {
        // Each item in data is { id: string }
        successful += batchResults.length
        allResults.push(...batchResults.map((item: any) => ({ id: item.id })))
      } else {
        if (errName && QUOTA_ERRORS.has(errName)) quotaExceeded = errName
        console.error('Batch send error:', result.error)
        failed += batch.length
        allResults.push(...batch.map(() => ({ error: errName || 'No response data' })))
      }
    } catch (error) {
      // If batch fails, mark all emails in this batch as failed
      console.error('Batch send error:', error)
      failed += batch.length
      allResults.push(...batch.map(() => ({ error: 'Batch send failed' })))
    }
  }
  return { successful, failed, quotaExceeded, allResults }
}

export async function POST(req: NextRequest) {
  try {
    const secret = process.env.CAMPAIGN_SEND_SECRET
    if (!secret) {
      return NextResponse.json({ error: 'Campaign sending is not configured' }, { status: 503 })
    }
    const provided = req.headers.get('x-campaign-secret') || ''
    if (!timingSafeEqual(provided, secret)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { template, subject, recipients }: BulkEmailRequest = await req.json()

    // Validate required fields
    if (!template || !subject || !recipients || recipients.length === 0) {
      return NextResponse.json(
        { error: 'Template, subject and recipients are required' },
        { status: 400 },
      )
    }

    if (!TEMPLATES.has(template)) {
      return NextResponse.json({ error: `Unknown template "${template}"` }, { status: 400 })
    }

    // Load HTML template
    const templatePath = path.join(
      process.cwd(),
      'src',
      'app',
      'api',
      'email-templates',
      `${template}.html`,
    )
    let htmlTemplate: string

    try {
      htmlTemplate = fs.readFileSync(templatePath, 'utf-8')
    } catch {
      return NextResponse.json({ error: `Template "${template}" not found` }, { status: 404 })
    }

    // Адрес не в ASCII («á», кириллица) Resend отклоняет вместе со всей пачкой
    // из 100 (8.12: 2 таких адреса → 200 писем не ушло). Strapi их уже режет,
    // здесь — страховка: такой адрес не отправляем, остальные идут как обычно.
    const isAscii = (s: string) => /^[\x21-\x7E]+$/.test(s)
    const sendable = recipients.filter((r) => isAscii(String(r.email || '')))

    // Prepare batch emails
    const batchEmails = sendable.map((recipient) => {
      // Replace variables in template
      let personalizedHtml = htmlTemplate
      // {{unsubscribeUrl}} есть в шаблонах всегда (s271): без ссылки из Strapi — mailto
      const variables: Record<string, string> = {
        unsubscribeUrl: MAILTO_UNSUBSCRIBE,
        ...recipient.variables,
      }
      Object.entries(variables).forEach(([key, value]) => {
        const regex = new RegExp(`{{${key}}}`, 'g')
        personalizedHtml = personalizedHtml.replace(regex, value)
      })

      return {
        from: 'Bar.Bitch <info@barbitch.cz>',
        to: [recipient.email],
        subject,
        html: personalizedHtml,
        // Сигнал отписки для спам-фильтров (Gmail/Seznam показывают «Odhlásit»).
        // s271: https-адрес Strapi + One-Click (RFC 8058) — отписка без людей;
        // без него — mailto, ответ «NEZASÍLAT» обрабатывается вручную.
        headers: unsubscribeHeaders(recipient.headers),
      }
    })

    // Send emails using Resend batch API (up to 100 emails per request)
    const batchSize = 100
    const batches = []
    for (let i = 0; i < batchEmails.length; i += batchSize) {
      batches.push(batchEmails.slice(i, i + batchSize))
    }

    const { successful, failed, quotaExceeded, allResults } = await sendBatches(batches)

    // results — по порядку исходных recipients (Strapi сопоставляет по индексу)
    let k = 0
    const results = recipients.map((recipient) => {
      if (!isAscii(String(recipient.email || ''))) {
        return { email: recipient.email, status: 'rejected', error: 'invalid_address', id: null }
      }
      const r = allResults[k++]
      return {
        email: recipient.email,
        status: r?.error ? 'rejected' : 'fulfilled',
        error: r?.error || null,
        id: r?.id || null,
      }
    })

    return NextResponse.json(
      {
        success: true,
        total: recipients.length,
        successful,
        failed: failed + (recipients.length - sendable.length),
        ...(quotaExceeded ? { quotaExceeded } : {}),
        results,
      },
      { status: 200 },
    )
  } catch (error) {
    console.error('Error in send-bulk-email API:', error)
    return NextResponse.json({ error: 'Failed to send emails' }, { status: 500 })
  }
}
