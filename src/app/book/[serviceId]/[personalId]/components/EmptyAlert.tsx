import { format, parseISO } from 'date-fns'
import { cs } from 'date-fns/locale/cs'

/** Den bez volna: řekne to a nabídne nejbližší volný den (s341). */
const EmptyAlert = ({
  nearest,
  onPick,
}: {
  /** YYYY-MM-DD; null = v celém období není volno */
  nearest: string | null
  onPick: (value: Date) => void
}) => {
  return (
    <div className={'mt-5 max-w-[308px] mx-auto text-center'}>
      <div className={'bg-[#E71E6E40] py-2 px-2.5 rounded-special-small'}>
        <p className={'text-primary text-[14px]/[17px]'}>
          {nearest
            ? 'Tento den nebyly nalezeny žádné volné termíny.'
            : 'V nejbližší době nejsou žádné volné termíny.'}
        </p>
      </div>
      {nearest && (
        <button
          type={'button'}
          onClick={() => onPick(parseISO(nearest))}
          className={
            'mt-2.5 w-full min-h-11 px-3 rounded-special-small bg-[#161615] text-white text-[14px] duration-200 hover:bg-primary active:bg-primary'
          }
        >
          {'Nejbližší volný: '}
          <strong>{format(parseISO(nearest), 'EEEE d. MMMM', { locale: cs })}</strong>
        </button>
      )}
    </div>
  )
}

export default EmptyAlert
