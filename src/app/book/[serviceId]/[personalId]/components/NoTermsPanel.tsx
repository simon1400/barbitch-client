import type { ISelection } from '../../../fetch/engine'

import { shortDay } from 'lib/shortDay'
import Link from 'next/link'

import { selectionToQuery } from '../../../fetch/engine'

/**
 * Místo prázdného kalendáře (s361): specialistka nemá volno nebo se na webu nenabízí.
 * Dřív tu byl celý šedý kalendář bez další cesty — klientky do něj klepaly a odcházely.
 */
const NoTermsPanel = ({
  serviceId,
  selection,
  offline,
  nearestOther,
  isAny,
}: {
  serviceId: string
  selection: ISelection
  /** specialistka je teď z online rezervace stažená */
  offline: boolean
  /** nejbližší volný den u kterékoliv specialistky (YYYY-MM-DD) */
  nearestOther: string | null
  isAny: boolean
}) => {
  const qs = selectionToQuery(selection)
  return (
    <div className={'bg-[#252523] rounded-special-small px-5 py-10 text-center'}>
      <h2 className={'text-xs1 leading-snug mb-5'}>
        {offline
          ? 'K této specialistce se teď online objednat nejde.'
          : isAny
            ? 'V nejbližší době nejsou žádné volné termíny.'
            : 'Tato specialistka je momentálně plně obsazená.'}
      </h2>
      {nearestOther && (
        <Link
          className={
            'block max-w-[308px] mx-auto bg-primary text-white text-xs1 font-bold rounded-special-small px-5 py-3'
          }
          href={`/book/${serviceId}/any${qs}`}
        >
          {'Zobrazit termíny u kohokoliv'}
          <span className={'block mt-1 text-[14px] font-normal'}>
            {`nejbližší ${shortDay(nearestOther)}`}
          </span>
        </Link>
      )}
      <Link
        className={'inline-flex items-center min-h-11 mt-3 text-[14px] text-[#A0A0A0] underline'}
        href={isAny ? '/book' : `/book/${serviceId}${qs}`}
      >
        {isAny ? 'Zpět na výběr služby' : 'Vybrat jinou specialistku'}
      </Link>
    </div>
  )
}

export default NoTermsPanel
