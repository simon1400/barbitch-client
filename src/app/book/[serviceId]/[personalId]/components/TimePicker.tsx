'use client'
import TimeBlock from './TimeBlock'

const TimePicker = ({
  slots,
  handleSelect,
  loadingTimepicker,
}: {
  loadingTimepicker: string
  slots: { time: string }[]
  handleSelect: (time: string) => void
}) => (
  <div className={'flex gap-3 max-w-[308px] mx-auto text-center pt-5'}>
    <TimeBlock
      head={'dopoledne'}
      blockSlots={slots.filter((s) => s.time < '12:00')}
      handleSelect={handleSelect}
      loadingTimepicker={loadingTimepicker}
    />
    <TimeBlock
      head={'odpoledne'}
      blockSlots={slots.filter((s) => s.time >= '12:00')}
      handleSelect={handleSelect}
      loadingTimepicker={loadingTimepicker}
    />
  </div>
)

export default TimePicker
