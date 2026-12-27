import type { AxiosError, InternalAxiosRequestConfig } from 'axios'
import type { MarketingChoice } from 'components/form/EmailOptOut'
import type { AdTracking } from 'fetch/pixel'
import type { BookingAttribution } from 'lib/attribution'

import axios from 'axios'

// Data-слой booking-флоу поверх собственного движка (Strapi custom api booking-engine,
// /api/engine/*). К Noona отсюда обращений НЕТ — каталог/мастера/слоты/холды/брони
// живут в нашей БД. Junior −20% и балансировка «Kdokoliv» считаются на сервере.

const apiUrl =
  process.env.NEXT_PUBLIC_APP_API || process.env.APP_API || 'https://strapi.barbitch.cz'

// Отдельный axios-инстанс: движок отдаёт плоский body (не Strapi-обёртку {data}),
// глобальный Axios из lib/api с интерсептором response.data.data сюда не подходит.
const Engine = axios.create({ baseURL: apiUrl, timeout: 15000 })

// Strapi при деплое перезапускается, и на секунду-другую nginx отвечает 502 —
// 29.09 так у клиентки упала страница дополнений (журнал ошибок сайта, запись #4).
// GET повторяем до двух раз (через 1 и 2 с) при 502/503/504 или обрыве соединения.
// Таймаут не повторяем — страница висела бы 45 с; POST (холд, бронь) — тоже:
// они не идемпотентны, повтор может создать вторую бронь.
const RETRY_DELAYS_MS = [1000, 2000]
const RETRY_STATUSES = new Set([502, 503, 504])

type RetryConfig = InternalAxiosRequestConfig & { retryAttempt?: number }

Engine.interceptors.response.use(undefined, async (error: AxiosError) => {
  const config = error.config as RetryConfig | undefined
  if (!config || (config.method ?? 'get').toLowerCase() !== 'get') throw error
  const status = error.response?.status
  const transient = status
    ? RETRY_STATUSES.has(status)
    : error.code !== 'ECONNABORTED' && error.code !== 'ERR_CANCELED'
  const attempt = config.retryAttempt ?? 0
  if (!transient || attempt >= RETRY_DELAYS_MS.length) throw error
  config.retryAttempt = attempt + 1
  await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS_MS[attempt]))
  return Engine.request(config)
})

/** Код ошибки движка из axios-ошибки ('' если это не ответ движка). */
/** s274: poptávka firemních voucherů (multipart s nepovinným logem) — /firemni-vouchery. */
export const postFirmInquiry = async (body: FormData): Promise<void> => {
  await Engine.post('/api/engine/firm-inquiries', body, { timeout: 30000 })
}

/** s275: objednávka dárkového voucheru — cenu a číslo voucheru určí server, vrátí adresu brány Comgate. */
export interface IVoucherCheckoutBody {
  voucherId: string
  forName: string
  email: string
  phone: string
  consent: boolean
  /** s331: forma a doprava zvlášť; u e-mailu bez `delivery`. Doplatek počítá server. */
  form: 'email' | 'paper'
  delivery?: 'pickup' | 'post' | 'post_registered' | 'alzabox'
  /** Pošta: adresát a adresa; AlzaBox: příjemce a název / adresa boxu */
  recipientName?: string
  addressStreet?: string
  addressCity?: string
  addressZip?: string
  pickupPoint?: { name: string }
  /** odkud kupující přišel na web (lib/attribution) — „Экономика рекламы“ (s338) */
  attribution?: BookingAttribution
  /** údaje pro Purchase ze serveru, jen se souhlasem s cookies (s354) */
  tracking?: AdTracking
  /** „Nepřeji si dostávat nabídky“ + verze textu, který viděl(a) (s340) */
  marketing?: MarketingChoice
}

export const postVoucherCheckout = async (
  body: IVoucherCheckoutBody,
): Promise<{ redirect: string; token: string }> => {
  const { data } = await Engine.post('/api/engine/vouchers/checkout', body, { timeout: 30000 })
  return data
}

export type VoucherPaymentStatus = 'pending' | 'paid' | 'cancelled' | 'refunded'

export interface IVoucherCheckoutStatus {
  status: VoucherPaymentStatus
  price: number
  /** id karty z katalogu (`castka-1000`, `sluzba-…`) — „Zkusit znovu“ vrátí na stejný voucher. */
  voucherId: string
  /** Zamaskovaný e-mail („pe•••@seznam.cz“), jen po zaplacení. */
  email: string | null
  /** s329: tištěný voucher (vyzvednutí / pošta / AlzaBox) — jiný text, PDF e-mailem nepřijde. Starý server pole nemá. */
  delivery?: 'email' | 'pickup' | 'post' | 'post_registered' | 'alzabox' | 'handover'
  /** s355: ID objednávky = ID události Purchase v Meta i Googlu. Starý server pole nemá. */
  orderId?: string
  /** s354: Purchase do Meta / Google posílá server — stránka už ne. Starý server pole nemá. */
  serverPurchase?: boolean
}

export const getVoucherCheckout = async (token: string): Promise<IVoucherCheckoutStatus> => {
  const { data } = await Engine.get(`/api/engine/vouchers/checkout/${encodeURIComponent(token)}`)
  return data
}

export const engineErrorCode = (err: unknown): string => {
  const anyErr = err as { response?: { data?: { error?: { code?: string } } } }
  return anyErr?.response?.data?.error?.code ?? ''
}

/** Абсолютный URL фото (Strapi локально отдаёт относительные /uploads/...). */
export const engineAssetUrl = (path: string | null | undefined): string | null => {
  if (!path) return null
  return path.startsWith('http') ? path : `${apiUrl}${path}`
}

// ── каталог ──

export interface IEngineVariant {
  label: string
  priceDiff: number
  durationDiff: number
  description?: string
}

export interface IEngineModifier {
  key: string
  label: string
  priceDiff: number
  durationDiff: number
  // Взаимоисключающая группа: из одной группы можно выбрать максимум один модификатор.
  group?: string
  description?: string
}

export interface IEngineService {
  id: string
  title: string
  category: string
  durationMin: number
  price: number
  description?: string
  /** Иконка услуги (Strapi media, относительный /uploads/... → engineAssetUrl). */
  iconUrl?: string | null
  variants: IEngineVariant[]
  modifiers: IEngineModifier[]
}

export interface IEngineServiceGroup {
  title: string
  services: IEngineService[]
}

export const getEngineCatalog = async (): Promise<IEngineServiceGroup[]> => {
  const res = await Engine.get('/api/engine/services')
  return res.data?.groups ?? []
}

export const getEngineService = async (serviceId: string): Promise<IEngineService> => {
  const res = await Engine.get(`/api/engine/services/${encodeURIComponent(serviceId)}`)
  return res.data
}

// ── мастера услуги ──

export interface IEngineEmployee {
  documentId: string
  name: string
  tier: 'senior' | 'junior'
  photoUrl: string | null
  /** Nejbližší volný den (YYYY-MM-DD); null = nemá volno; chybí = neznámé (s361). */
  nearestDate?: string | null
}

export interface IEngineEmployeeList {
  employees: IEngineEmployee[]
  /** Сколько мастеров скрыто, потому что не делают выбранный вариант/дополнение. */
  hiddenByRestrictions: number
}

/**
 * Мастера услуги. selection (вариант + дополнения с шага /extras) передаётся на сервер:
 * мастера, которым эта комбинация не разрешена, в список не попадают.
 */
export const getEngineEmployees = async (
  serviceId: string,
  selection?: ISelection,
): Promise<IEngineEmployeeList> => {
  const qs = new URLSearchParams()
  if (selection?.variant) qs.set('variant', selection.variant)
  if (selection?.modifiers.length) qs.set('modifiers', selection.modifiers.join(','))
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  const res = await Engine.get(
    `/api/engine/services/${encodeURIComponent(serviceId)}/employees${suffix}`,
  )
  return {
    employees: res.data?.employees ?? [],
    hiddenByRestrictions: Number(res.data?.hiddenByRestrictions ?? 0),
  }
}

// ── выбор варианта/дополнений (шаг /extras → дальше через query) ──

export interface ISelection {
  variant: string | null
  modifiers: string[]
}

export const selectionToQuery = (sel: ISelection): string => {
  const qs = new URLSearchParams()
  if (sel.variant) qs.set('v', sel.variant)
  if (sel.modifiers.length) qs.set('m', sel.modifiers.join(','))
  const s = qs.toString()
  return s ? `?${s}` : ''
}

export const selectionFromSearchParams = (sp: {
  v?: string | string[]
  m?: string | string[]
}): ISelection => {
  const v = Array.isArray(sp?.v) ? sp.v[0] : sp?.v
  const m = Array.isArray(sp?.m) ? sp.m[0] : sp?.m
  return {
    variant: v || null,
    modifiers: (m || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  }
}

/** Итоговая senior-цена и длительность выбора (зеркало computePricing движка). */
export const calcSelectionPricing = (
  service: IEngineService,
  sel: ISelection,
): { seniorPrice: number; durationMin: number } => {
  const variant = sel.variant
    ? (service.variants.find((v) => v.label === sel.variant) ?? null)
    : null
  const mods = sel.modifiers
    .map((key) => service.modifiers.find((m) => m.key === key))
    .filter((m): m is IEngineModifier => Boolean(m))
  return {
    seniorPrice:
      service.price + (variant?.priceDiff ?? 0) + mods.reduce((s, m) => s + m.priceDiff, 0),
    durationMin:
      service.durationMin +
      (variant?.durationDiff ?? 0) +
      mods.reduce((s, m) => s + m.durationDiff, 0),
  }
}

// ── availability ──

export interface IEngineSlot {
  startMin: number
  time: string
  employees: string[]
}

export interface IEngineDay {
  date: string
  slots: IEngineSlot[]
}

export interface IEngineAvailability {
  durationMin: number
  days: IEngineDay[]
}

export const getEngineAvailability = async (params: {
  service: string
  selection: ISelection
  employee: string // personal documentId или 'any'
  from: string // YYYY-MM-DD
  to: string
}): Promise<IEngineAvailability> => {
  const qs = new URLSearchParams({
    service: params.service,
    employee: params.employee,
    from: params.from,
    to: params.to,
  })
  if (params.selection.variant) qs.set('variant', params.selection.variant)
  if (params.selection.modifiers.length) qs.set('modifiers', params.selection.modifiers.join(','))
  const res = await Engine.get(`/api/engine/availability?${qs.toString()}`)
  return res.data
}

// ── holds ──

export interface IEngineHoldService {
  title: string
  price: number
  durationMin: number
  seniorPrice: number
  // снапшот движка: базовая услуга, её documentId и выбранный вариант (s203 — гейт коррекции)
  base?: string
  serviceDocId?: string
  variant?: string | null
}

// «Korekce do 5 dnů» за 0 Kč — сервер пустит только после визита за последние 5 дней.
export const isFreeKorekceHold = (item: IEngineHoldService | undefined, price: number): boolean =>
  !!item && /^korekce do 5 dn/i.test((item.base ?? item.title).trim()) && price <= 0

export interface IEngineHold {
  holdId: string
  expired?: boolean
  expiresAt: string
  date: string
  time: string | null
  startsAt: string
  endsAt: string
  durationMin: number
  price: number
  employee: { documentId: string; name: string; tier?: string }
  services: IEngineHoldService[]
}

const HOLD_KEY = 'bb_hold_key'
let memoryHoldKey = ''

/**
 * Klíč této karty prohlížeče (s341). Server podle něj pozná vlastní předchozí podržení termínu
 * a pustí ho: klientka se z formuláře vrátila, vybrala jiný čas a dostala „právě obsazen“ —
 * přitom si ho držela sama.
 */
const holdSessionKey = (): string => {
  const fresh = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
      b.toString(16).padStart(2, '0'),
    ).join('')
  try {
    const saved = sessionStorage.getItem(HOLD_KEY)
    if (saved) return saved
    const key = fresh()
    sessionStorage.setItem(HOLD_KEY, key)
    return key
  } catch {
    // soukromý režim bez úložiště — klíč platí do obnovení stránky
    memoryHoldKey ||= fresh()
    return memoryHoldKey
  }
}

export const createEngineHold = async (body: {
  service: string
  selection: ISelection
  employee: string
  date: string
  time: string
}): Promise<IEngineHold> => {
  const res = await Engine.post('/api/engine/holds', {
    service: body.service,
    variant: body.selection.variant || undefined,
    modifiers: body.selection.modifiers.join(','),
    employee: body.employee,
    date: body.date,
    time: body.time,
    sessionKey: holdSessionKey(),
  })
  return res.data
}

export const getEngineHold = async (holdId: string): Promise<IEngineHold> => {
  const res = await Engine.get(`/api/engine/holds/${encodeURIComponent(holdId)}`)
  return res.data
}

// ── бронь ──

export interface IEngineBookingResult {
  bookingId: string
  cancelToken: string
  date: string
  time: string | null
  startsAt: string
  endsAt: string
  totalPrice: number
  employee: { documentId: string; name: string }
  services: IEngineHoldService[]
}

export const createEngineBooking = async (body: {
  holdId: string
  name: string
  phone: string
  email?: string
  customerComment?: string
  /** откуда клиент пришёл на сайт (lib/attribution, s200) */
  attribution?: BookingAttribution
  /** „Nepřeji si dostávat nabídky“ + verze textu, který viděla (s340) */
  marketing?: MarketingChoice
}): Promise<IEngineBookingResult> => {
  const res = await Engine.post('/api/engine/bookings', body)
  return res.data
}

// ── дозапись с thank-you (аутентификация cancelToken только что созданной брони) ──

// Ключ sessionStorage, через который BookForm передаёт данные брони на /thank-you.
export const THANK_YOU_STORAGE_KEY = 'bb_thankyou'

export interface IRebookServiceOption {
  serviceDocId: string
  title: string
  bucket: 'manicure' | 'brows' | 'lashes'
  durationMin: number
  /** Цена услуги у этого мастера (у junior уже −20%) — показывается перечёркнутой. */
  price: number
  /** Итог со скидкой дозаписи −15%. */
  discountedPrice: number
  endTime: string
}

export interface IRebookOffer {
  employeeDocId: string
  employeeName: string
  tier: 'senior' | 'junior'
  photoUrl: string | null
  /** «Lash specialistka» / «Brow & Nail specialistka» — подпись на карточке. */
  specialist: string
  startMin: number
  startTime: string
  services: IRebookServiceOption[]
}

export interface IRebookOffers {
  available: boolean
  reason?: 'expired' | 'not_active' | 'no_client' | 'no_offers'
  discountPercent: number
  expiresAt: string
  anchor: { date: string; time: string | null }
  offers: IRebookOffer[]
}

export interface IRebookCreated {
  bookingId: string
  date: string
  time: string
  endTime: string
  totalPrice: number
  originalPrice: number
  employee: { documentId: string; name: string }
  serviceTitle: string
}

export const getEngineRebookOffers = async (token: string): Promise<IRebookOffers> => {
  const res = await Engine.get(`/api/engine/rebook/${encodeURIComponent(token)}/offers`)
  return res.data
}

export const postEngineRebook = async (
  token: string,
  body: { service: string; employee: string },
): Promise<IRebookCreated> => {
  const res = await Engine.post(`/api/engine/rebook/${encodeURIComponent(token)}`, body)
  return res.data
}

// ── отмена по токену (страница /rezervace/zrusit/[token]) ──

export interface IEngineCancelInfo {
  date: string
  time: string | null
  startsAt: string
  status: 'active' | 'checkedOut' | 'cancelled' | 'noshow'
  employeeName: string
  services: IEngineHoldService[]
  totalPrice: number | null
  cancellable: boolean
  cancelMinHours: number
  cancelled?: boolean
}

export const getEngineCancel = async (token: string): Promise<IEngineCancelInfo> => {
  const res = await Engine.get(`/api/engine/cancel/${encodeURIComponent(token)}`)
  return res.data
}

export const postEngineCancel = async (
  token: string,
  reason?: string,
): Promise<IEngineCancelInfo> => {
  const res = await Engine.post(`/api/engine/cancel/${encodeURIComponent(token)}`, { reason })
  return res.data
}

// ── správa rezervace по токену (страница /rezervace/[token]: перенос + отмена) ──

export interface IEngineManageInfo extends IEngineCancelInfo {
  rescheduleCount: number
  rescheduleLimit: number
  reschedulable: boolean
  rescheduled?: boolean
}

export const getEngineManage = async (token: string): Promise<IEngineManageInfo> => {
  const res = await Engine.get(`/api/engine/manage/${encodeURIComponent(token)}`)
  return res.data
}

/** Слоты для переноса: услуга/мастер берутся из самой брони, её интервал не блокирует. */
export const getEngineManageAvailability = async (
  token: string,
  from: string,
  to: string,
): Promise<IEngineAvailability> => {
  const qs = new URLSearchParams({ from, to })
  const res = await Engine.get(
    `/api/engine/manage/${encodeURIComponent(token)}/availability?${qs.toString()}`,
  )
  return res.data
}

export const postEngineReschedule = async (
  token: string,
  body: { date: string; time: string },
): Promise<IEngineManageInfo> => {
  const res = await Engine.post(`/api/engine/manage/${encodeURIComponent(token)}/reschedule`, body)
  return res.data
}
