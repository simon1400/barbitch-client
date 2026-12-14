'use client'

import type {
  IEngineAvailability,
  IEngineDay,
  IEngineManageInfo,
} from '../../app/book/fetch/engine'

import { addMonths, endOfMonth, format, parseISO } from 'date-fns'
import { cs } from 'date-fns/locale/cs'
import { revealElement } from 'lib/revealElement'
import dynamic from 'next/dynamic'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { CalendarSkeletonInner } from '../../app/book/[serviceId]/[personalId]/components/CalendarSkeleton'
import EmptyAlert from '../../app/book/[serviceId]/[personalId]/components/EmptyAlert'
import { nearestFreeDay } from '../../app/book/[serviceId]/[personalId]/components/freeDays'
import TimePicker from '../../app/book/[serviceId]/[personalId]/components/TimePicker'
import { engineErrorCode } from '../../app/book/fetch/engine'

const BookDatePicker = dynamic(
  () => import('../../app/book/[serviceId]/[personalId]/components/DatePicker'),
  { ssr: false, loading: () => <CalendarSkeletonInner /> },
)

const RESCHEDULE_ERRORS: Record<string, string> = {
  too_late: 'Termín už nelze změnit online — zavolejte prosím do salonu.',
  not_active: 'Rezervace už není aktivní.',
  reschedule_limit: 'Online přesun už není dostupný — zavolejte prosím do salonu.',
  reschedule_unavailable: 'Tuto rezervaci nelze přesunout online — zavolejte prosím do salonu.',
}

interface Props {
  /** Слоты для переноса (окно from..to) — токен-флоу или JWT-флоу кабинета. */
  fetchAvailability: (from: string, to: string) => Promise<IEngineAvailability>
  /** Сабмит переноса — источник (токен/JWT) знает обёртка, календарь — нет. */
  submitReschedule: (body: { date: string; time: string }) => Promise<IEngineManageInfo>
  onBack: () => void
  onDone: (next: IEngineManageInfo) => void
}

// Общий календарь переноса термина: используется страницей /rezervace/{token}
// (токен из письма) и кабинетом /cabinet (JWT). UI и поведение идентичны —
// различается только источник availability/сабмита (пропсы).
export const RescheduleCalendar = ({
  fetchAvailability,
  submitReschedule,
  onBack,
  onDone,
}: Props) => {
  const [days, setDays] = useState<IEngineDay[] | null>(null)
  const [loadError, setLoadError] = useState('')
  const [selected, setSelected] = useState<Date>(() => new Date())
  const [pendingTime, setPendingTime] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const errorRef = useRef<HTMLDivElement>(null)
  // под календарём: времена, «není volno» или подтверждение
  const belowRef = useRef<HTMLDivElement>(null)
  const dayPicked = useRef(false)

  const windowTo = useMemo(() => format(endOfMonth(addMonths(new Date(), 3)), 'yyyy-MM-dd'), [])

  const loadAvailability = useCallback(async () => {
    setDays(null)
    setLoadError('')
    try {
      const availability = await fetchAvailability(format(new Date(), 'yyyy-MM-dd'), windowTo)
      setDays(availability.days)
      // открываем на первом свободном дне; уже выбранный день не трогаем
      const first = availability.days[0]
      if (first && !dayPicked.current) setSelected(parseISO(first.date))
    } catch (err) {
      const code = engineErrorCode(err)
      setLoadError(
        RESCHEDULE_ERRORS[code] ?? 'Volné termíny se nepodařilo načíst. Zkuste to prosím znovu.',
      )
    }
  }, [fetchAvailability, windowTo])

  useEffect(() => {
    loadAvailability()
  }, [loadAvailability])

  // «Změnit termín» бывает внизу длинной карточки — показать начало календаря (s341).
  useEffect(() => revealElement(rootRef.current), [])

  useEffect(() => {
    if (submitError) revealElement(errorRef.current)
  }, [submitError])

  useEffect(() => {
    if (pendingTime) revealElement(belowRef.current)
  }, [pendingTime])

  const freeDays = useMemo(() => (days ?? []).map((d) => d.date), [days])

  const slots = useMemo(() => {
    if (!days) return []
    const key = format(selected, 'yyyy-MM-dd')
    return (days.find((d) => d.date === key)?.slots ?? []).map((s) => ({ time: s.time }))
  }, [days, selected])

  const selectDate = (value: Date | null) => {
    if (!value) return
    setPendingTime('')
    setSubmitError('')
    dayPicked.current = true
    setSelected(value)
    window.setTimeout(() => revealElement(belowRef.current), 50)
  }

  const handleConfirm = async () => {
    if (submitting || !pendingTime) return
    setSubmitting(true)
    setSubmitError('')
    try {
      const result = await submitReschedule({
        date: format(selected, 'yyyy-MM-dd'),
        time: pendingTime,
      })
      onDone(result)
    } catch (err) {
      const code = engineErrorCode(err)
      if (code === 'slot_taken') {
        setSubmitError('Tento termín byl právě obsazen. Vyberte prosím jiný čas.')
        setPendingTime('')
        loadAvailability()
      } else {
        setSubmitError(RESCHEDULE_ERRORS[code] ?? 'Přesun se nepodařil. Zkuste to prosím znovu.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const renderConfirm = () => (
    <div className={'border border-[#3C3C3C] rounded-special-small px-4 py-4 mt-5 text-center'}>
      <p className={'text-white text-xss mb-4'}>
        {'Přesunout rezervaci na '}
        <strong>
          {format(selected, 'EEEE d. M. yyyy', { locale: cs })}
          {` v ${pendingTime}`}
        </strong>
        {'?'}
      </p>
      <div className={'flex flex-col items-center gap-3'}>
        <button
          type={'button'}
          onClick={handleConfirm}
          disabled={submitting}
          className={`w-full max-w-[270px] transition-colors duration-150 text-white font-semibold text-xs1 py-3.5 rounded-special-small ${
            submitting ? 'bg-[#5a5a5a] cursor-progress' : 'bg-primary hover:bg-[#c9195f]'
          }`}
        >
          {submitting ? 'Přesouvám…' : 'Potvrdit přesun'}
        </button>
        <button
          type={'button'}
          onClick={() => setPendingTime('')}
          disabled={submitting}
          className={
            'w-full max-w-[270px] border border-[#3C3C3C] text-[#A0A0A0] text-xs1 py-3 rounded-special-small hover:text-white'
          }
        >
          {'Jiný čas'}
        </button>
      </div>
    </div>
  )

  const renderBody = () => {
    if (loadError) {
      return (
        <div className={'text-center py-6'}>
          <p className={'text-[#E71E6E] text-xss'}>{loadError}</p>
          <button
            type={'button'}
            onClick={loadAvailability}
            className={'mt-2 min-h-11 px-4 text-white text-xss underline'}
          >
            {'Zkusit znovu'}
          </button>
        </div>
      )
    }
    if (!days) return <CalendarSkeletonInner />
    return (
      <>
        <BookDatePicker freeDays={freeDays} selected={selected} selectDate={selectDate} />
        {submitError && (
          <div
            ref={errorRef}
            role={'alert'}
            className={
              'mt-4 max-w-[308px] mx-auto rounded-special-small border border-[#E71E6E] bg-[#E71E6E40] px-3 py-2.5 text-center text-white text-[14px]/[19px]'
            }
          >
            {submitError}
          </div>
        )}
        <div ref={belowRef}>
          {pendingTime && renderConfirm()}
          {!pendingTime &&
            (slots.length ? (
              <TimePicker slots={slots} handleSelect={setPendingTime} loadingTimepicker={''} />
            ) : (
              <EmptyAlert
                nearest={nearestFreeDay(days, format(selected, 'yyyy-MM-dd'))}
                onPick={selectDate}
              />
            ))}
        </div>
      </>
    )
  }

  return (
    <div ref={rootRef} className={'bg-[#252523] rounded-special-small px-4 md:px-7.5 py-5'}>
      <div className={'flex items-center justify-between mb-4'}>
        <button
          type={'button'}
          onClick={onBack}
          className={'min-h-11 pr-4 text-[#A0A0A0] text-xss hover:text-white'}
        >
          {'← Zpět'}
        </button>
        <p className={'text-white text-xs1 font-semibold'}>{'Nový termín'}</p>
        <span className={'w-10'} />
      </div>
      {renderBody()}
    </div>
  )
}
