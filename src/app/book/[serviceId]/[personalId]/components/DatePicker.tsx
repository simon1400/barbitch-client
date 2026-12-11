'use client'
import type { SeasonBadge } from 'lib/season'

import { format } from 'date-fns'
import { cs } from 'date-fns/locale/cs'
import { isHalloweenDay } from 'lib/halloween'
import { SEASON, seasonBadgesInMonth, seasonDayBadge } from 'lib/season'
import { useState } from 'react'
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

const BookDatePicker = ({
  data,
  selectDate,
  selected,
}: {
  data: Date[]
  selected: Date
  selectDate: (value: Date) => void
}) => {
  // Zobrazený měsíc — pro popisek odznaků pod kalendářem.
  const [viewMonth, setViewMonth] = useState<Date>(selected)
  const legend = seasonBadgesInMonth(viewMonth)

  return (
    <div className={'text-center'}>
      <DatePicker
        calendarClassName={`book-calendar-wrap mb-5`}
        selected={selected}
        locale={cs}
        onChange={(date) => {
          if (date) setViewMonth(date as Date)
          selectDate(date as Date)
        }}
        onMonthChange={setViewMonth}
        minDate={new Date()}
        excludeDates={data}
        // Den Halloweenu (lib/halloween.ts) dostane odznak 🎃, vánoční dny
        // (lib/season.ts) jedličku / jiskru — jen vizuální zvýraznění, výběr
        // dne i sloty fungují jako jindy.
        dayClassName={(date) =>
          isHalloweenDay(date)
            ? 'book-calendar-halloween'
            : seasonDayBadge(date)
              ? 'book-calendar-season'
              : ''
        }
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
        showDisabledMonthNavigation
        inline
      />
      {legend.length > 0 && (
        <ul className={'-mt-2 mb-4 flex flex-col items-center gap-1.5 text-[13px] text-white/80'}>
          {legend.map((badge) => (
            <li key={badge} className={'flex items-center gap-2'}>
              <BadgeIcon badge={badge} className={'shrink-0'} />
              {SEASON.badgeLegend[badge]}
            </li>
          ))}
        </ul>
      )}
      <div>{format(selected, 'EEEE d. MMMM', { locale: cs })}</div>
    </div>
  )
}

export default BookDatePicker
