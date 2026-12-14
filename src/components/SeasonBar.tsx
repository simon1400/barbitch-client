'use client'

import type { SeasonPhase } from 'lib/season'

import { SEASON } from 'lib/season'
import { usePathname } from 'next/navigation'

import TopBar from './TopBar'

// Vánoční / silvestrovská lišta (lib/season.ts). Fázi počítá server (layout)
// a předává ji propem. Výzva #ff6aa0 — firemní #e71e6e na černé nemá 4.5:1.
const SeasonBar = ({ phase, linkToReserve }: { phase: SeasonPhase; linkToReserve: string }) => {
  const config = SEASON.phases[phase]
  const pathname = usePathname()
  const target = config.href ?? linkToReserve
  // Na stránce, kam lišta zve (vouchery), se neukazuje: klientka už tam je (s341).
  if (pathname === target) return null

  return (
    <TopBar
      href={target}
      ariaLabel={`${config.text} — ${config.cta.replace('→', '').trim()}`}
      className={'text-[12px] lg:text-[14px] font-medium'}
      phrase={
        <>
          <svg width={12} height={12} viewBox={'0 0 20 20'} aria-hidden className={'shrink-0'}>
            <path
              d={'M10 0 L11.5 8 L20 10 L11.5 12 L10 20 L8.5 12 L0 10 L8.5 8 Z'}
              fill={'#ffffff'}
            />
          </svg>
          <span>{config.text}</span>
          <span className={'font-extrabold text-[#ff6aa0]'}>{config.cta}</span>
        </>
      }
    />
  )
}

export default SeasonBar
