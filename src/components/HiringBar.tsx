import { HIRING } from 'lib/hiring'

import TopBar from './TopBar'

// Náborová lišta (lib/hiring.ts): text + výzva + šipka jako v blogu.
const HiringBar = () => {
  if (!HIRING.enabled) return null

  return (
    <TopBar
      href={HIRING.href}
      ariaLabel={`${HIRING.marquee} — ${HIRING.cta}`}
      className={'text-xs lg:text-sm'}
      phrase={
        <>
          <span>{HIRING.marquee}</span>
          <span className={'text-primary flex items-center gap-3'}>
            {HIRING.cta}
            <span className={'text-base lg:text-md leading-none relative -top-[3px]'}>{'→'}</span>
          </span>
        </>
      }
    />
  )
}

export default HiringBar
