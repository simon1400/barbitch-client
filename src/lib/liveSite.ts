// Měření a reklama (GTM s Pixelem, Meta CAPI, Google Ads) běží jen na ostrém webu.
// localhost, náhledy a testovací domény nesmí do reklamních účtů nic posílat (s355).
import type { NextRequest } from 'next/server'

/** Stejné pravidlo je i v inline skriptu GTM v app/layout.tsx. */
export const LIVE_HOST_RE = /^(?:www\.)?barbitch\.cz$/i

export const isLiveHost = (host?: string | null) =>
  LIVE_HOST_RE.test((host ?? '').replace(/:\d+$/, ''))

/** V prohlížeči: jsme na barbitch.cz? */
export const isLiveSite = () => typeof window !== 'undefined' && isLiveHost(location.hostname)

/**
 * Proč API routa událost neodešle; null = smí. Prohlížeči se nevěří: souhlas se čte
 * z cookie požadavku, doména z hlavičky Host (nginx posílá skutečnou).
 */
export const adEventBlock = (req: NextRequest): 'not_live' | 'no_consent' | null => {
  if (process.env.NODE_ENV !== 'production' || !isLiveHost(req.headers.get('host'))) {
    return 'not_live'
  }
  if (req.cookies.get('cookie_consent')?.value !== 'accepted') return 'no_consent'
  return null
}
