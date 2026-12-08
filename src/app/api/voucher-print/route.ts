/* eslint-disable import/order */

import type { NextRequest } from 'next/server'

import { Buffer } from 'node:buffer'
import { campaignSecretError } from 'lib/campaignSecret'
import { NextResponse } from 'next/server'

import { buildPrintVoucherPdf, PrintTemplateError } from './printPdf'

// s329: PDF A4 k tisku tištěného voucheru. Jen server-to-server: volá Strapi
// (GET /api/engine/admin/vouchers/:id/print po ověření sezení v adminu) se serverovým tajemstvím.
// Údaje (jméno, platnost, číslo) bere Strapi z voucheru — z prohlížeče sem nic nejde.
export async function POST(req: NextRequest) {
  const denied = campaignSecretError(req)
  if (denied) {
    return NextResponse.json(
      { error: denied === 503 ? 'Not configured' : 'Forbidden' },
      { status: denied },
    )
  }
  try {
    const { amount, serviceTitle, forName, validUntil, idVoucher } = await req.json()
    if (!idVoucher || !validUntil) {
      return NextResponse.json({ error: 'Chybí číslo nebo platnost voucheru' }, { status: 400 })
    }
    const pdf = await buildPrintVoucherPdf({
      amount: amount ? String(Number(amount)) : undefined,
      serviceTitle:
        typeof serviceTitle === 'string' && serviceTitle ? serviceTitle.slice(0, 200) : undefined,
      forName: String(forName ?? '').slice(0, 40),
      validUntil: String(validUntil).slice(0, 20),
      idVoucher: String(idVoucher).slice(0, 20),
    })
    return new NextResponse(Buffer.from(pdf), {
      status: 200,
      headers: { 'Content-Type': 'application/pdf', 'Cache-Control': 'no-store' },
    })
  } catch (error) {
    if (error instanceof PrintTemplateError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    console.error('voucher-print failed:', error)
    return NextResponse.json({ error: 'PDF se nepodařilo vytvořit' }, { status: 500 })
  }
}
