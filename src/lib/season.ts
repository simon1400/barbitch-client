// Vánoční a silvestrovská kampaň webu (zadání docs/marketing/XMAS_SITE_PROMPT.md).
// ──────────────────────────────────────────────────────────────────────────
// VYPNUTÍ: stačí změnit `enabled` na `false` a nasadit. Zmizí černá běžící
// lišta nahoře, sníh a „Koupit voucher“ v hero hlavní stránky, vánoční
// koule na ruce i odznaky v kalendáři rezervace. Po datu `to` (včetně) se vše
// vypne samo — stránky se obnovují jednou za hodinu (ISR), takže nejpozději
// do hodiny po půlnoci. Hero zůstává růžový (na rozdíl od lib/halloween.ts).
// ──────────────────────────────────────────────────────────────────────────

import { formatInTimeZone } from 'date-fns-tz'

export type SeasonPhase = 'gifts' | 'lastminute' | 'silvestr'
export type SeasonBadge = 'tree' | 'spark'

interface PhaseConfig {
  // První den fáze (YYYY-MM-DD, pražský čas). Fáze trvá do dne před další.
  from: string
  // Text v běžící liště a zvýrazněná výzva za ním (růžová #ff6aa0).
  text: string
  cta: string
  // Kam vede lišta. `null` = odkaz na rezervaci ze Strapi (linkToReserve).
  href: string | null
  // Vedlejší tlačítko v hero hlavní stránky: „Koupit voucher“ místo „Ceník“.
  heroVoucher: boolean
}

export const SEASON = {
  // Hlavní vypínač celé kampaně.
  enabled: true,

  // Celé období (sníh v hero, koule na ruce, odznaky v kalendáři), obě data včetně.
  from: '2026-12-08',
  to: '2026-12-31',

  // Fáze běžící lišty — seřazené podle `from`.
  phases: {
    gifts: {
      from: '2026-12-08',
      text: 'Vánoční voucher na manikúru, řasy nebo obočí',
      cta: 'Koupit →',
      href: '/darkovy-voucher',
      heroVoucher: true,
    },
    lastminute: {
      from: '2026-12-20',
      text: 'Nestíháš dárek? Voucher ti přijde na e-mail hned po zaplacení',
      cta: 'Koupit →',
      href: '/darkovy-voucher',
      heroVoucher: true,
    },
    silvestr: {
      from: '2026-12-25',
      text: 'Nehty na Silvestra — poslední volné termíny',
      cta: 'Rezervovat →',
      href: null,
      // Lišta zve na rezervaci, v hero ale „Koupit voucher“ zůstává do konce
      // kampaně (rozhodnutí majitele 26.12) — lidé ho kupují i po Vánocích.
      heroVoucher: true,
    },
  } satisfies Record<SeasonPhase, PhaseConfig>,

  // Odznaky v kalendáři rezervace: růžová jedlička a bílá jiskra.
  badges: {
    tree: ['2026-12-22', '2026-12-23'],
    spark: ['2026-12-29', '2026-12-30', '2026-12-31'],
  } satisfies Record<SeasonBadge, string[]>,

  // Text pro čtečky obrazovky u odznaku a popisek pod kalendářem.
  badgeSr: { tree: 'poslední termíny před Vánoci', spark: 'Silvestr' },
  badgeLegend: {
    tree: 'Poslední termíny před Vánoci',
    spark: 'Nehty, řasy a obočí na Silvestra',
  },

  // Tlačítko v hero hlavní stránky ve fázích s `heroVoucher`.
  heroVoucher: { label: 'Koupit voucher', href: '/darkovy-voucher' },
} as const

const PHASE_ORDER: SeasonPhase[] = ['gifts', 'lastminute', 'silvestr']

const pragueDay = (date: Date) => formatInTimeZone(date, 'Europe/Prague', 'yyyy-MM-dd')

// Volat jen na serveru (layout/stránka) a výsledek předat propem — jinak by
// se server a prohlížeč kolem půlnoci mohly rozejít a hydratace by nesedla.
export const isSeasonOn = (now: Date = new Date()): boolean => {
  if (!SEASON.enabled) return false
  const day = pragueDay(now)
  return day >= SEASON.from && day <= SEASON.to
}

// Aktuální fáze běžící lišty, mimo kampaň `null`. Jen na serveru (viz výše).
export const seasonPhase = (now: Date = new Date()): SeasonPhase | null => {
  if (!isSeasonOn(now)) return null
  const day = pragueDay(now)
  let current: SeasonPhase | null = null
  for (const phase of PHASE_ORDER) {
    if (day >= SEASON.phases[phase].from) current = phase
  }
  return current
}

const localYmd = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

// Odznak dne v kalendáři rezervace (lokální den prohlížeče). Porovnává se jen
// datum, ne „teď“ — bez rizika rozdílu server/prohlížeč.
export const seasonDayBadge = (date: Date): SeasonBadge | null => {
  if (!SEASON.enabled) return null
  const ymd = localYmd(date)
  if ((SEASON.badges.tree as readonly string[]).includes(ymd)) return 'tree'
  if ((SEASON.badges.spark as readonly string[]).includes(ymd)) return 'spark'
  return null
}

// Které odznaky padají do daného měsíce (pro popisek pod kalendářem).
export const seasonBadgesInMonth = (month: Date): SeasonBadge[] => {
  if (!SEASON.enabled) return []
  const ym = localYmd(month).slice(0, 7)
  return (['tree', 'spark'] as const).filter((badge) =>
    SEASON.badges[badge].some((ymd) => ymd.startsWith(ym)),
  )
}
