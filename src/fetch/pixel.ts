import axios from 'axios'
import { isLiveSite } from 'lib/liveSite'
import { safeLocalStorage } from 'lib/safeStorage'
import { shortId } from 'lib/shortId'

declare global {
  interface Window {
    dataLayer?: Record<string, any>[]
  }
}

function generateEventId(): string {
  return `${Date.now()}-${shortId()}`
}

function getCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))
  return match ? decodeURIComponent(match[1]) : undefined
}

function getOrCreateExternalId(): string {
  if (typeof window === 'undefined') return ''
  let id = safeLocalStorage.getItem('fb_external_id')
  if (!id) {
    id = `ext_${Date.now()}_${shortId()}`
    safeLocalStorage.setItem('fb_external_id', id)
  }
  return id
}

interface UserData {
  email?: string
  phone?: string
}

interface CustomData {
  currency?: string
  value?: string | number
  [key: string]: unknown
}

export function hasConsentCookie(): boolean {
  if (typeof document === 'undefined') return false
  return document.cookie.includes('cookie_consent=accepted')
}

export interface AdTracking {
  /** souhlas s cookies — server ho uloží k objednávce a bez něj nic neposílá */
  consent: true
  fbp?: string
  fbc?: string
  externalId?: string
  gclid?: string
  gbraid?: string
  wbraid?: string
}

/** Identifikátory reklam k objednávce voucheru — Purchase po zaplacení pošle server (s354). */
export function getAdTracking(): AdTracking | undefined {
  if (!hasConsentCookie()) return undefined
  try {
    return {
      consent: true,
      fbp: getCookie('_fbp'),
      fbc: getCookie('_fbc'),
      externalId: getOrCreateExternalId(),
      gclid: getCookie('gclid'),
      gbraid: getCookie('gbraid'),
      wbraid: getCookie('wbraid'),
    }
  } catch {
    // zablokované úložiště nesmí shodit objednávku; e-mail pro spárování má server
    return { consent: true }
  }
}

/**
 * ID události pro Pixel v GTM (vlastní HTML tag ho předá jako `eventID`). Každá událost má
 * svůj klíč: `fb_event_id` přepisuje každá další, ale tag PageView běží až po načtení GTM.
 */
function pushToDataLayer(eventName: string, eventId: string) {
  window.dataLayer?.push({
    event: `fb_${eventName.toLowerCase()}`,
    fb_event_id: eventId,
    [`fb_${eventName.toLowerCase()}_id`]: eventId,
  })
}

/**
 * Purchase odesílá server Strapi (s354) — z prohlížeče jen stejné ID pro Pixel v GTM.
 * Druhá událost přes CAPI by se počítala dvakrát: Meta slučuje jen prohlížeč + server.
 */
export const pushPurchaseId = (eventId: string) => {
  if (hasConsentCookie() && isLiveSite()) pushToDataLayer('Purchase', eventId)
}

/**
 * Send a server-side event via FB Conversions API + push to dataLayer for GTM deduplication.
 * Respects cookie consent — events are only sent if the user accepted cookies.
 * Only on the live site (lib/liveSite.ts). `id` — u Purchase ID objednávky.
 */
export const sendCAPIEvent = async (
  eventName: string,
  userData?: UserData,
  customData?: CustomData,
  id?: string,
) => {
  if (!hasConsentCookie() || !isLiveSite()) return

  const eventId = id || generateEventId()

  // Push to dataLayer for GTM deduplication (client-side pixel uses same event_id)
  pushToDataLayer(eventName, eventId)

  // Collect browser-side identifiers for better Event Match Quality
  const fbp = getCookie('_fbp')
  const fbc = getCookie('_fbc')
  const externalId = getOrCreateExternalId()

  // Send server-side event via our API route
  try {
    await axios.post('/api/fb-capi', {
      event_name: eventName,
      event_id: eventId,
      event_source_url:
        typeof window !== 'undefined' ? window.location.href : 'https://barbitch.cz',
      user_data: userData,
      custom_data: customData,
      fbp,
      fbc,
      external_id: externalId,
    })
  } catch (error) {
    // Don't break user flow if CAPI fails
    console.error('FB CAPI event failed:', error)
  }
}
