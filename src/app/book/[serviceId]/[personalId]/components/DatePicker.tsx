'use client'
import type { SeasonBadge } from 'lib/season'

import { addMonths, endOfMonth, format, parseISO } from 'date-fns'
import { cs } from 'date-fns/locale/cs'
import { isHalloweenDay } from 'lib/halloween'
import { SEASON, seasonBadgesInMonth, seasonDayBadge } from 'lib/season'
import { useEffect, useState } from 'react'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import './calendar.scss'

// Odznaky vánoční kampaně (lib/season.ts) — inline SVG, ne emodži.
const TREE_PATH = 'M7.5 0 L11.5 5 H9.5 L13 9.5 H10.5 L14.5 14 H0.5 L4.5 9.5 H2 L5.5 5 H3.5 Z'
const SPARK_PATH = 'M10 0 L11.5 8 L20 10 L11.5 12 L10 20 L8.5 12 L0 10 L8.5 8 Z'

const BadgeIcon = ({ badge, className }: { badge: SeasonBadge; className?: string }) =>
  badge === 'tree' ? (
    <svg width={15} height={17} viewBox={'0 0 15 17'} aria-hidden className={className}>
      <path d={TREE_PATH} fill={'#ff6aa0'} />
      <rect x={6.2} y={14} width={2.6} height={3} fill={'#ff6aa0'} />
    </svg>
  ) : (
    <svg width={13} height={13} viewBox={'0 0 20 20'} aria-hidden className={className}>
      <path d={SPARK_PATH} fill={'#ffffff'} />
    </svg>
  )

const ymd = (date: Date) => format(date, 'yyyy-MM-dd')

const BookDatePicker = ({
  freeDays,
  selectDate,
  selected,
}: {
  /** Dny s volným časem (YYYY-MM-DD, vzestupně). Ostatní jsou obsazené. */
  freeDays: string[]
  selected: Date
  selectDate: (value: Date) => void
}) => {
  const free = new Set(freeDays)
  const today = ymd(new Date())
  // Zobrazený měsíc — pro popisek odznaků pod kalendářem. Den se vybírá i tlačítkem
  // „Nejbližší volný“, kalendář pak měsíc přepne sám — popisek musí s ním.
  const [viewMonth, setViewMonth] = useState<Date>(selected)
  useEffect(() => setViewMonth(selected), [selected])

  // Popisek odznaku je tlačítko na první volný den s odznakem; bez volna se neukazuje (s341).
  const legend = seasonBadgesInMonth(viewMonth).flatMap((badge) => {
    const day = SEASON.badges[badge].find((d) => free.has(d))
    return day ? [{ badge, day }] : []
  })

  // Obsazený den jde vybrat — řekne „není volno“ a nabídne nejbližší volný. Dřív byl vypnutý
  // a klepnutí na něj neudělalo nic (s341).
  const dayClass = (date: Date) => {
    const full = ymd(date) >= today && !free.has(ymd(date)) ? 'book-calendar-full' : ''
    if (isHalloweenDay(date)) return `book-calendar-halloween ${full}`
    return seasonDayBadge(date) ? `book-calendar-season ${full}` : full
  }

  return (
    <div className={'text-center'}>
      <DatePicker
        calendarClassName={`book-calendar-wrap mb-5`}
        selected={selected}
        locale={cs}
        // onSelect, ne onChange: ozve se i na už vybraný den — kalendář pak ukáže jeho časy
        onSelect={(date) => selectDate(date as Date)}
        onMonthChange={setViewMonth}
        minDate={new Date()}
        // stejné období, za které se načítají volné časy (page.tsx, RescheduleCalendar)
        maxDate={endOfMonth(addMonths(new Date(), 3))}
        // Den Halloweenu (lib/halloween.ts) dostane odznak 🎃, vánoční dny
        // (lib/season.ts) jedličku / jiskru — jen vizuální zvýraznění, výběr
        // dne i sloty fungují jako jindy.
        dayClassName={dayClass}
        renderDayContents={(day, date) => {
          if (date && isHalloweenDay(date)) {
            return (
              <>
                {day}
                <span className={'book-calendar-halloween__badge'} aria-hidden>
                  {'🎃'}
                </span>
                <span className={'sr-only'}>{' Halloween'}</span>
              </>
            )
          }
          const badge = date ? seasonDayBadge(date) : null
          if (badge) {
            return (
              <>
                {day}
                <BadgeIcon badge={badge} className={'book-calendar-season__badge'} />
                <span className={'sr-only'}>{` ${SEASON.badgeSr[badge]}`}</span>
              </>
            )
          }
          return day
        }}
        inline
      />
      {legend.length > 0 && (
        <ul className={'-mt-4 mb-2 flex flex-col items-center text-[13px] text-white/80'}>
          {legend.map(({ badge, day }) => (
            <li key={badge}>
              <button
                type={'button'}
                onClick={() => selectDate(parseISO(day))}
                className={
                  'min-h-11 px-3 flex items-center gap-2 hover:text-white active:text-primary'
                }
              >
                <BadgeIcon badge={badge} className={'shrink-0'} />
                {SEASON.badgeLegend[badge]}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div>{format(selected, 'EEEE d. MMMM', { locale: cs })}</div>
    </div>
  )
}

export default BookDatePicker
