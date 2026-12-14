'use client'
import Button from 'components/Button'
import { Container } from 'components/Container'
import { marketingChoice } from 'components/form/EmailOptOut'
import { sendGoogleAdsConversion } from 'fetch/googleAds'
import { sendCAPIEvent } from 'fetch/pixel'
import { getBookingAttribution } from 'lib/attribution'
import { revealElement } from 'lib/revealElement'
import { LoaderCircle } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'

import { getCabinetJwt, getCabinetMe } from '../../../cabinet/fetch/cabinetApi'
import { useBookReservation } from '../../components/BookReservationContext'
import { createEngineBooking, engineErrorCode, THANK_YOU_STORAGE_KEY } from '../../fetch/engine'

import { UserData } from './components/UserData'

export interface IUserData {
  name: string
  phone: string
  email: string
  checkComent: boolean
  comment: string
  gdprConsent: boolean
  /** s340: „Nepřeji si dostávat nabídky“ — nepovinné */
  marketingOptOut: boolean
}

export interface IErrorUserData {
  name: boolean
  phone: boolean
  email: boolean
  gdprConsent: boolean
}

interface Props {
  idReservation: string
  // Бесплатная «Korekce do 5 dnů»: телефон салона для экрана отказа и ссылка на
  // платный вариант (null у ресниц — у них платного варианта в каталоге нет).
  korekce?: { salonPhone: string; paidHref: string | null } | null
}

const BookForm = ({ idReservation, korekce = null }: Props) => {
  const router = useRouter()
  const { expiredId, setExpiredId } = useBookReservation()
  const isExpired = expiredId === idReservation
  // Сервер не нашёл визит за последние 5 дней (409 korekce_no_visit).
  const [korekceBlocked, setKorekceBlocked] = useState(false)

  const [userData, setUserData] = useState<IUserData>({
    name: '',
    phone: '',
    email: '',
    checkComent: false,
    comment: '',
    gdprConsent: false,
    marketingOptOut: false,
  })

  const [errorData, setErrorData] = useState<IErrorUserData>({
    name: false,
    phone: false,
    email: false,
    gdprConsent: false,
  })

  const [submitError, setSubmitError] = useState<string>('')
  const errorRef = useRef<HTMLDivElement>(null)
  // Odesílá se (do otevření „Děkujeme“). Ref — dvě rychlá klepnutí přijdou dřív, než se
  // stav propíše; dřív každé poslalo vlastní požadavek na rezervaci (s341).
  const [sending, setSending] = useState(false)
  const sendingRef = useRef(false)
  const setBusy = (value: boolean) => {
    sendingRef.current = value
    setSending(value)
  }

  useEffect(() => {
    if (submitError) revealElement(errorRef.current)
  }, [submitError])

  // Имя залогиненного клиента — если есть, данные подставлены из профиля кабинета
  const [accountName, setAccountName] = useState<string | null>(null)

  // Автозаполнение из личного кабинета: если клиент залогинен (client-JWT в
  // localStorage), тянем профиль и подставляем имя/телефон/e-mail. Поля остаются
  // редактируемыми (бронь для другого человека). Невалидный/просроченный JWT —
  // тихо игнорируем. GDPR-согласие НЕ пред-заполняем (должно быть активным).
  useEffect(() => {
    if (!getCabinetJwt()) return
    let cancelled = false
    getCabinetMe()
      .then((me) => {
        if (cancelled) return
        setUserData((prev) => ({
          ...prev,
          name: prev.name || me.name || '',
          phone: prev.phone || me.phone || '',
          email: prev.email || me.email || '',
          // už odhlášená vidí svou volbu (zrušit ji lze v kabinetu)
          marketingOptOut: prev.marketingOptOut || Boolean(me.emailOptOut),
        }))
        setAccountName(me.name || null)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  const handleChange = useCallback((name: string, value: string | boolean) => {
    setUserData((prev) => ({ ...prev, [name]: value }))
    setErrorData((prev) => ({ ...prev, [name]: false }))
  }, [])

  // Ответ движка на неудачную бронь — по коду ошибки (см. EngineError в strapi).
  const onBookingError = (err: unknown) => {
    const code = engineErrorCode(err)
    if (code === 'blacklisted') {
      router.push('/blocked')
      return
    }
    if (code === 'hold_expired' || code === 'hold_not_found') {
      setExpiredId(idReservation)
      return
    }
    if (code === 'slot_taken') {
      setSubmitError('Termín byl bohužel právě obsazen. Vyberte prosím jiný čas.')
      return
    }
    if (code === 'korekce_no_visit') {
      setKorekceBlocked(true)
      return
    }
    setSubmitError('Rezervaci se nepodařilo vytvořit. Zkuste to prosím znovu.')
    console.error('Booking error:', err)
  }

  const handleBook = async () => {
    // Холд уже истёк — движок бронь не примет, не отправляем.
    if (isExpired || sendingRef.current) return

    const errors: Partial<IErrorUserData> = {}

    if (!userData.name.length) errors.name = true
    if (userData.phone.length < 9) errors.phone = true
    if (!userData.email.includes('@')) errors.email = true
    if (!userData.gdprConsent) errors.gdprConsent = true

    if (Object.keys(errors).length) {
      setErrorData((prev) => ({ ...prev, ...errors }))
      // Ukázat první chybu: pole bývá nad obrazovkou a tlačítko pak vypadalo mrtvé (s341).
      const first = (['name', 'phone', 'email', 'gdprConsent'] as const).find((key) => errors[key])
      const field = document.querySelector<HTMLInputElement>(`#booking-form [name="${first}"]`)
      field?.focus({ preventScroll: true })
      revealElement(field?.closest('label') ?? field)
      return
    }

    setBusy(true)
    setSubmitError('')
    try {
      // Блэклист проверяет сервер (403 blacklisted) — клиентского чека больше нет.
      const booking = await createEngineBooking({
        holdId: idReservation,
        name: userData.name,
        phone: userData.phone,
        email: userData.email,
        customerComment: userData.comment,
        attribution: getBookingAttribution(),
        marketing: marketingChoice(userData.marketingOptOut),
      })

      // Данные брони для /thank-you (бейдж времени + предложения дозаписи по cancelToken).
      // sessionStorage: живёт только в этой вкладке, thank-you сам отсеет устаревшее.
      try {
        sessionStorage.setItem(
          THANK_YOU_STORAGE_KEY,
          JSON.stringify({
            cancelToken: booking.cancelToken,
            date: booking.date,
            time: booking.time,
            ts: Date.now(),
          }),
        )
      } catch {
        // приватный режим/квоты — thank-you просто покажет обычный экран
      }

      // Send Lead event to FB CAPI
      sendCAPIEvent('Lead', {
        email: userData.email,
        phone: userData.phone,
      })

      // Send Lead conversion to Google Ads (Data Manager API)
      sendGoogleAdsConversion('Lead', {
        email: userData.email,
        phone: userData.phone,
      })

      router.push('/thank-you')
    } catch (err) {
      setBusy(false)
      onBookingError(err)
    }
  }

  if (korekceBlocked) {
    const phone = korekce?.salonPhone ?? ''
    return (
      <div className={'bg-[#252523] rounded-special-small p-6 text-center'}>
        <p className={'text-white text-resMd1 mb-1'}>{'Návštěvu jsme nenašli'}</p>
        <p className={'text-[#A0A0A0] text-xss mb-5'}>
          {
            'Korekci zdarma poskytujeme do 5 dnů po návštěvě v našem salonu. Podle zadaného telefonního čísla jsme v posledních 5 dnech žádnou návštěvu nenašli. Zavolejte nám prosím — domluvíme se osobně.'
          }
        </p>
        <div className={'flex flex-col items-center gap-3'}>
          {phone && (
            <Button
              text={`Zavolat ${phone}`}
              href={`tel:${phone.replaceAll(' ', '')}`}
              inverse
              small
            />
          )}
          {korekce?.paidHref && (
            <Button text={'Rezervovat placenou korekci'} href={korekce.paidHref} small />
          )}
          <a href={'/book'} className={'text-[#A0A0A0] text-xss underline'}>
            {'Zpět na výběr služby'}
          </a>
        </div>
      </div>
    )
  }

  if (isExpired) {
    return (
      <div className={'bg-[#252523] rounded-special-small p-6 text-center'}>
        <p className={'text-white text-resMd1 mb-1'}>{'Rezervace vypršela'}</p>
        <p className={'text-[#A0A0A0] text-xss mb-5'}>
          {'Vyhrazený čas na dokončení rezervace vypršel. Vyberte prosím nový termín.'}
        </p>
        <Button
          text={'Zpět na výběr termínu'}
          href={'#'}
          inverse
          small
          onClick={(e) => {
            e.preventDefault()
            router.back()
          }}
        />
      </div>
    )
  }

  return (
    <>
      {accountName && (
        <div
          className={
            'bg-[#252523] border border-[#4a2a3a] rounded-special-small px-5 py-3 mb-5 flex items-center gap-2.5'
          }
        >
          <svg width={16} height={16} viewBox={'0 0 24 24'} fill={'none'} aria-hidden>
            <path
              d={'M4.5 12.5l4.5 4.5L19.5 6.5'}
              stroke={'#E71E6E'}
              strokeWidth={2.2}
              strokeLinecap={'round'}
              strokeLinejoin={'round'}
            />
          </svg>
          <span className={'text-xss text-[#A0A0A0]'}>
            {'Údaje vyplněny z účtu '}
            <span className={'text-white'}>{accountName}</span>
            {'. Můžete je upravit.'}
          </span>
        </div>
      )}

      <UserData userData={userData} handleChange={handleChange} errorData={errorData} />

      <div className={'bg-[#252523] rounded-special-small px-5 py-3.5 mb-5'}>
        <div className={'max-w-[270px] mx-auto'}>
          <h3 className={'text-[#FFFFFFBF] text-[16px] mb-3.5'}>{'Storno podmínky'}</h3>
          <p className={'text-[#FFFFFF99] text-xss font-normal'}>
            {'Vezměte prosím na vědomí, že rezervace lze zrušit pouze s tříhodinovým předstihem.'}
          </p>
        </div>
      </div>

      {submitError && (
        <div
          ref={errorRef}
          role={'alert'}
          className={
            'mb-5 rounded-special-small border border-[#E71E6E] bg-[#E71E6E40] px-3 py-2.5 text-center text-white text-[14px]/[19px]'
          }
        >
          {submitError}
        </div>
      )}

      {/* Pruh je jen přechod do tmava — klepnutí vedle tlačítka patří poli pod ním. */}
      <div
        className={
          'fixed flex items-center bottom-[var(--cookie-bar,0px)] left-0 w-full h-[70px] pointer-events-none'
        }
        style={{ backgroundImage: 'linear-gradient(180deg, #16161500 0%, #161615 100%)' }}
      >
        <Container size={'sm'} className={'text-center'}>
          <button
            type={'button'}
            onClick={handleBook}
            aria-busy={sending || undefined}
            className={`pointer-events-auto inline-flex items-center justify-center gap-2 min-h-11 uppercase text-nowrap duration-200 py-3.5 px-6.5 lg:py-3 lg:px-5 text-resXs text-white ${
              sending ? 'bg-[#5a5a5a] cursor-progress' : 'bg-primary hover:text-accent'
            }`}
          >
            {sending && <LoaderCircle className={'animate-spin w-5 h-5'} aria-hidden />}
            {sending ? 'ODESÍLÁM…' : 'POTVRDIT REZERVACI'}
          </button>
        </Container>
      </div>
    </>
  )
}

export default BookForm
