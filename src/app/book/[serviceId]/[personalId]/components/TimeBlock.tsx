import { LoaderCircle } from 'lucide-react'

export interface IBlockSlots {
  time: string
}

// Клик по времени сразу создаёт холд (мастера для «Kdokoliv» выбирает движок —
// балансировка по загрузке + буст приоритета серверные).
const TimeBlock = ({
  head,
  blockSlots,
  handleSelect,
  loadingTimepicker,
}: {
  head: string
  blockSlots: IBlockSlots[]
  handleSelect: (time: string) => void
  loadingTimepicker: string
}) => {
  const busy = loadingTimepicker.length > 0
  return (
    <div className={'flex flex-col gap-2 w-full'}>
      <span className={'text-[14px] text-[#FFFFFF99] block'}>{head}</span>
      {blockSlots.map((item) => {
        const loading = loadingTimepicker === item.time
        return (
          <button
            key={item.time}
            type={'button'}
            aria-busy={loading || undefined}
            onClick={() => {
              if (!busy) handleSelect(item.time)
            }}
            className={`h-11 flex items-center justify-center w-full rounded-special-small text-white text-[14px] duration-200 ${
              loading ? 'bg-primary' : 'bg-[#161615]'
            } ${
              busy
                ? `cursor-progress ${loading ? '' : 'opacity-50'}`
                : 'hover:bg-primary active:bg-primary cursor-pointer'
            }`}
          >
            {loading ? (
              <LoaderCircle className={'animate-spin w-6 h-6 stroke-white'} aria-hidden />
            ) : (
              item.time
            )}
          </button>
        )
      })}
    </div>
  )
}

export default TimeBlock
