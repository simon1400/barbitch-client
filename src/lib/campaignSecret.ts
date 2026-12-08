import type { NextRequest } from 'next/server'

import { Buffer } from 'node:buffer'
import crypto from 'node:crypto'

// s329: server-to-server routy, které volá jen Strapi (po ověření sezení v adminu) — stejné
// tajemství a stejná logika jako send-bulk-email / send-confirmation-voucher (s175, s182).
// Bez tajemství v prostředí → 503 (fail-closed), špatné → 403.

const timingSafeEqual = (a: string, b: string): boolean => {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

/** null = v pořádku, jinak HTTP status (503 nenastaveno, 403 špatné tajemství). */
export const campaignSecretError = (req: NextRequest): 403 | 503 | null => {
  const secret = process.env.CAMPAIGN_SEND_SECRET
  if (!secret) return 503
  return timingSafeEqual(req.headers.get('x-campaign-secret') || '', secret) ? null : 403
}
