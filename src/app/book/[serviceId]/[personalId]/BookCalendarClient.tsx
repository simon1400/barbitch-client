'use client'
import type { ISelection } from '../../fetch/engine'

import { format, parseISO } from 'date-fns'
import { revealElement } from 'lib/revealElement'
import dynamic from 'next/dynamic'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, useTransition } from 'react'

import { createEngineHold, engineErrorCode } from '../../fetch/engine'

import { CalendarSkeletonInner } from './components/CalendarSkeleton'
import EmptyAlert from './components/EmptyAlert'
import { nearestFreeDay } from './components/freeDays'
import TimePicker from './components/TimePicker'

const BookDatePicker = dynamic(() => import('./components/DatePicker'), {
  ssr: false,
  loading: () => <CalendarSkeletonInner />,
})

export interface ISlotDay {
  date: string
  slots: { time: string }[]
}

interface BookCalendarClientProps {
  initialData: {
    filteredData: ISlotDay[]
    selection: ISelection
  }
}

const ymd = (date: Date) => format(date, 'yyyy-MM-dd')

export default function BookCalendarClient({ initialData }: BookCalendarClientProps) {
  const params = useParams()
  const serviceId = params?.serviceId as string
  const personalId = params?.personalId as string
  const router = useRouter()
  const days = initialData.filteredData

  // Начинаем с первого свободного дня, а не с сегодняшнего: сегодня часто занято,
  // и вместо времён клиентка видела «není volno» (s341).
  const [selected, setSelected] = useState<Date>(() =>
    days[0] ? parseISO(days[0].date) : new Date(),
  )
  const [loadingTimepicker, setLoadingTimepicker] = useState<string>('')
  const [slotError, setSlotError] = useState<string>('')
  const [navigating, startNavigation] = useTransition()
  const errorRef = useRef<HTMLDivElement>(null)
  const slotsRef = useRef<HTMLDivElement>(null)

  const freeDays = useMemo(() => days.map((d) => d.date), [days])
  const selectedKey = ymd(selected)
  const slots = days.find((d) => d.date === selectedKey)?.slots ?? []

  useEffect(() => {
    // День из ссылки (?d=YYYY-MM-DD). Сюда же его пишет selectDate — после «zpět»
    // из формы календарь открывается на том же дне.
    const d = new URLSearchParams(window.location.search).get('d')
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
      const dt = parseISO(d)
      if (!Number.isNaN(dt.getTime()) && d >= ymd(new Date())) setSelected(dt)
    }
  }, [])

  useEffect(() => {
    if (slotError) revealElement(errorRef.current)
  }, [slotError])

  // Форма открылась (или переход не удался) → снять кружок загрузки.
  useEffect(() => {
    if (!navigating) setLoadingTimepicker('')
  }, [navigating])

  const selectDate = (value: Date | null) => {
    // пока держим время, день менять нельзя — иначе форма откроется на другой
    if (!value || loadingTimepicker) return
    setSlotError('')
    setSelected(value)
    const url = new URL(window.location.href)
    url.searchParams.set('d', ymd(value))
    window.history.replaceState(null, '', url)
    // времена под краем экрана → показать (после перерисовки)
    window.setTimeout(() => revealElement(slotsRef.current), 50)
  }

  const handleSelect = async (time: string) => {
    if (!time || loadingTimepicker) return
    setLoadingTimepicker(time)
    setSlotError('')
    try {
      // Холд на 5 минут; для 'any' конкретного мастера выберет движок (балансировка).
      const hold = await createEngineHold({
        service: serviceId,
        selection: initialData.selection,
        employee: personalId,
        date: selectedKey,
        time,
      })
      // Кружок крутится до открытия формы, не только до ответа сервера.
      startNavigation(() => router.push(`/book/reservation/${hold.holdId}`))
    } catch (error) {
      setLoadingTimepicker('')
      const code = engineErrorCode(error)
      if (code === 'employee_offline') {
        // мастера сняли с сайта, пока страница была открыта — сервер отдаст панель с выходом
        router.refresh()
        return
      }
      if (code === 'slot_taken') {
        // Слот заняли, пока клиент выбирал — обновляем доступность с сервера.
        setSlotError('Tento termín byl právě obsazen. Vyberte prosím jiný čas.')
        router.refresh()
        return
      }
      setSlotError('Rezervaci se nepodařilo vytvořit. Zkuste to prosím znovu.')
      console.error('Slot hold error:', error)
    }
  }

  return (
    <div className={'bg-[#252523] rounded-special-small px-4 md:px-7.5 py-5'}>
      <BookDatePicker freeDays={freeDays} selected={selected} selectDate={selectDate} />
      {slotError && (
        <div
          ref={errorRef}
          role={'alert'}
          className={
            'mt-4 max-w-[308px] mx-auto rounded-special-small border border-[#E71E6E] bg-[#E71E6E40] px-3 py-2.5 text-center text-white text-[14px]/[19px]'
          }
        >
          {slotError}
        </div>
      )}
      <div ref={slotsRef}>
        {slots.length ? (
          <TimePicker
            slots={slots}
            handleSelect={handleSelect}
            loadingTimepicker={loadingTimepicker}
          />
        ) : (
          <EmptyAlert nearest={nearestFreeDay(days, selectedKey)} onPick={selectDate} />
        )}
      </div>
    </div>
  )
}
