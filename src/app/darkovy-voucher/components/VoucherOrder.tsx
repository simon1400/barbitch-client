'use client'
import type { IVoucherCheckoutBody } from 'app/book/fetch/engine'
import type { VoucherDelivery, VoucherForm, VoucherItem, VoucherKind } from 'lib/vouchers'
import type { FormEvent, ReactNode } from 'react'

import { engineErrorCode, postVoucherCheckout } from 'app/book/fetch/engine'
import Alert from 'components/Alert'
import { Container } from 'components/Container'
import { ConsentCheckbox } from 'components/form/ConsentCheckbox'
import { marketingChoice, MarketingOptOut } from 'components/form/EmailOptOut'
import { Input } from 'components/form/Input'
import { getAdTracking } from 'fetch/pixel'
import { getBookingAttribution } from 'lib/attribution'
import { useKeyboardOpen } from 'lib/useKeyboardOpen'
import { rememberCheckout } from 'lib/voucherCheckout'
import {
  DELIVERY_FEE,
  FOR_NAME_MAX,
  formatKc,
  isPostal,
  PAPER_FEE,
  surchargeOf,
  VOUCHER_VALID_MONTHS,
} from 'lib/vouchers'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

import { DELIVERY_TITLE, OrderSummary, PayButton, SelectedVoucherBar } from './OrderSummary'
import { KIND_ANCHOR, VoucherCatalog } from './VoucherCatalog'

// s331 (PAPER_VOUCHER_V2_PROMPT.md §2): objednávka ve dvou krocích na jedné adrese.
// Krok 1 = katalog, krok 2 = formulář (katalog schovaný, nahoře „Vybraný voucher · Změnit voucher“).
// Krok je v URL jako hash `#objednavka` (pushState) — „zpět“ v prohlížeči vrací ke katalogu,
// adresa pro indexaci ani canonical se nemění. Data formuláře žijí tady → „Změnit“ je neztratí.

const FORM_ID = 'voucher-form'
const STEP_HASH = '#objednavka'
const EMAIL_RE = /^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/

interface FormState {
  forName: string
  email: string
  phone: string
  recipientName: string
  addressStreet: string
  addressCity: string
  addressZip: string
  /** AlzaBox: název nebo adresa boxu */
  pickupPoint: string
}

/** Pořadí = pořadí v DOM: první chyba dostane fokus. */
type ErrorKey =
  | 'forName'
  | 'email'
  | 'phone'
  | 'pickupPoint'
  | 'recipientName'
  | 'addressStreet'
  | 'addressCity'
  | 'addressZip'
  | 'consent'

const EMPTY_FORM: FormState = {
  forName: '',
  email: '',
  phone: '',
  recipientName: '',
  addressStreet: '',
  addressCity: '',
  addressZip: '',
  pickupPoint: '',
}

const STEPS = ['Voucher', 'Komu a jak', 'Platba']

/** Kroky objednávky — vypadají jako navigace, proto jí jsou (s341): katalog / formulář / platba. */
const Steps = ({ current, onStep }: { current: number; onStep: (index: number) => void }) => (
  <ol
    className={'flex flex-wrap gap-x-5 -my-[15px] text-[12px] leading-[15px] font-bold uppercase'}
  >
    {STEPS.map((label, index) => (
      <li key={label} aria-current={index + 1 === current ? 'step' : undefined}>
        <button
          type={'button'}
          onClick={() => onStep(index)}
          className={`flex gap-1.5 py-[15px] uppercase duration-200 hover:text-primary active:text-primary ${
            index + 1 <= current ? 'text-accent' : 'text-[#767676]'
          }`}
        >
          <span className={'text-primary'}>{`0${index + 1}`}</span>
          {label}
        </button>
      </li>
    ))}
  </ol>
)

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const scrollToId = (id: string) => {
  document
    .getElementById(id)
    ?.scrollIntoView({ block: 'start', behavior: reduceMotion() ? 'auto' : 'smooth' })
}

const GroupTitle = ({ children }: { children: string }) => (
  <h3 className={'text-[23px] leading-[28px] font-bold mb-6'}>{children}</h3>
)

/** s329: adresa a otevírací doba salonu z CMS (Kontakt) — u vyzvednutí tištěného voucheru. */
export interface SalonInfo {
  address: string
  hours: string
}

const COLLAPSE_MS = 300
const REDIRECT_TIMEOUT_MS = 20_000

/** Zavolá `fn` po dvou snímcích (prohlížeč mezitím vykreslí výchozí stav); vrací zrušení. */
const afterTwoFrames = (fn: () => void) => {
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(fn)
  })
  return () => cancelAnimationFrame(frame)
}

/**
 * Plynulé rozbalení / sbalení bloku (výška přes grid 0fr → 1fr + průhlednost), aby obsah pod ním
 * neskákal. Při zavírání zůstane poslední obsah do konce animace (`inert` — bez fokusu), pak zmizí
 * z DOM (pole se stejným `name` v jiné dopravě se tak nepletou). `prefers-reduced-motion` = hned.
 */
const Collapse = ({ open, children }: { open: boolean; children: ReactNode }) => {
  const [mounted, setMounted] = useState(open)
  const [expanded, setExpanded] = useState(open)
  const last = useRef<ReactNode>(children)
  if (open) last.current = children

  useEffect(() => {
    if (open) setMounted(true)
    let timer = 0
    // Otevření až po vykreslení se zavřenou výškou (jinak se přechod nespustí); zavření se stejným
    // zpožděním — při přepnutí dopravy se starý a nový blok mění současně a obsah pod nimi neposkočí.
    const cancel = afterTwoFrames(() => {
      setExpanded(open)
      if (!open)
        timer = window.setTimeout(() => setMounted(false), reduceMotion() ? 0 : COLLAPSE_MS)
    })
    return () => {
      cancel()
      window.clearTimeout(timer)
    }
  }, [open])

  if (!mounted) return null
  return (
    <div
      inert={!open || undefined}
      className={`grid transition-[grid-template-rows,opacity] ease-out motion-reduce:transition-none ${
        expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
      }`}
      style={{ transitionDuration: `${COLLAPSE_MS}ms` }}
    >
      <div className={'min-h-0 overflow-hidden'}>{open ? children : last.current}</div>
    </div>
  )
}

interface RadioOption<T extends string> {
  value: T
  title: string
  note: string
  price: string
}

/** Řádky s radiem (varianta A z prototypu). Nativní radia → šipky a Tab fungují. */
const RadioRows = <T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  children,
}: {
  name: string
  legend: string
  options: RadioOption<T>[]
  value: T
  onChange: (v: T) => void
  /** Pole pod vybranou volbou. */
  children?: (value: T) => ReactNode
}) => (
  <fieldset>
    <legend className={'text-[23px] leading-[28px] font-bold mb-6'}>{legend}</legend>
    <div className={'flex flex-col gap-3'}>
      {options.map((o) => {
        const checked = value === o.value
        return (
          <div key={o.value}>
            <label
              className={`flex items-start gap-3 p-[14px_16px] border-[1.5px] cursor-pointer duration-200 active:border-primary active:bg-[#ffe3ec] ${
                checked ? 'border-primary bg-[#fff5f8]' : 'border-[#1616154D] hover:border-accent'
              }`}
            >
              <input
                type={'radio'}
                name={name}
                value={o.value}
                checked={checked}
                onChange={() => onChange(o.value)}
                className={'mt-1 w-4 h-4 accent-[#E71E6E] shrink-0'}
              />
              <span className={'flex-1 min-w-0'}>
                <span className={'flex justify-between gap-3 text-[16px] leading-[22px] font-bold'}>
                  <span>{o.title}</span>
                  <span className={'shrink-0'}>{o.price}</span>
                </span>
                <span className={'block text-[14px] leading-[20px] text-[#767676] mt-0.5'}>
                  {o.note}
                </span>
              </span>
            </label>
            {children && <Collapse open={checked}>{children(o.value)}</Collapse>}
          </div>
        )
      })}
    </div>
  </fieldset>
)

const Panel = ({ children }: { children: ReactNode }) => (
  <div className={'mt-3 p-5 bg-[#f6f6f4] flex flex-col gap-[18px]'}>{children}</div>
)

const NoteText = ({ children }: { children: ReactNode }) => (
  <p className={'m-0 text-[13px] leading-[19px] font-medium text-[#5c5c5c]'}>{children}</p>
)

/** Mapa AlzaBoxů (hledání podle názvu nebo PSČ) — Alza widget pro cizí weby nemá,
 * zákazník box opíše. alza.cz/alzabox mapu schovává v rozbalovacím bloku. */
const ALZABOX_MAP_URL = 'https://www.alzabox.cz/mapa-alzaboxu'

const priceText = (fee: number) => (fee ? `+${formatKc(fee)}` : 'zdarma')

/** Kód chyby ze serveru → pole formuláře. */
const SERVER_FIELD: Record<string, ErrorKey> = {
  invalid_forName: 'forName',
  invalid_email: 'email',
  invalid_phone: 'phone',
  invalid_pickupPoint: 'pickupPoint',
  invalid_recipientName: 'recipientName',
  invalid_addressStreet: 'addressStreet',
  invalid_addressCity: 'addressCity',
  invalid_addressZip: 'addressZip',
  invalid_consent: 'consent',
}

/** Text chyby objednávky podle kódu ze serveru. */
const checkoutErrorText = (code: string) => {
  if (['invalid_voucherId', 'invalid_delivery', 'invalid_form'].includes(code)) {
    return 'Tuto objednávku teď nejde dokončit. Obnovte prosím stránku.'
  }
  if (SERVER_FIELD[code]) return 'Zkontrolujte prosím označené pole.'
  if (code === 'too_many')
    return 'Příliš mnoho objednávek za krátkou dobu. Zkuste to prosím později.'
  return 'Platební bránu se nepodařilo otevřít. Zkuste to prosím za chvíli nebo nám zavolejte.'
}

/** Prvek, na který jde fokus u chyby pole. */
const fieldElement = (key: ErrorKey) =>
  document.querySelector<HTMLElement>(`#${FORM_ID} [name="${key}"]`)

/**
 * Katalog voucherů + objednávka. Vybraný voucher jde nastavit i odkazem `?voucher=<id>`
 * (reklama, banner); s `#objednavka` rovnou krok 2 („Zkusit znovu“ po nezdařené platbě).
 */
export const VoucherOrder = ({
  items,
  salon = null,
}: {
  items: VoucherItem[]
  salon?: SalonInfo | null
}) => {
  const [selectedId, setSelectedId] = useState(items[0]?.id ?? '')
  // s341: „Vybráno“ v katalogu až po skutečném výběru (první karta ho měla hned po načtení)
  const [picked, setPicked] = useState(false)
  const [step, setStep] = useState<'pick' | 'order'>('pick')
  const [voucherForm, setVoucherForm] = useState<VoucherForm>('email')
  const [delivery, setDelivery] = useState<VoucherDelivery>('pickup')
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [consent, setConsent] = useState(false)
  // s340: „Nepřeji si dostávat nabídky“ — nepovinné, vždy začíná nezaškrtnuté
  const [optOut, setOptOut] = useState(false)
  const [errors, setErrors] = useState<Partial<Record<ErrorKey, boolean>>>({})
  const [loading, setLoading] = useState(false)
  // Text chyby u tlačítka; null = bez chyby
  const [error, setError] = useState<string | null>(null)
  // Na telefonu schovat lištu, jen dokud je opravdu otevřená klávesnice
  const [typing, setTyping] = useState(false)
  const keyboardOpen = useKeyboardOpen(typing)

  const selected = useMemo(
    () => items.find((i) => i.id === selectedId) ?? items[0],
    [items, selectedId],
  )

  // Skupina katalogu na telefonu: výchozí „na částku“ (viz KindSwitch)
  const [tab, setTab] = useState<VoucherKind>('castka')

  const paper = voucherForm === 'paper'
  const alzabox = paper && delivery === 'alzabox'
  const postal = paper && isPostal(delivery)

  /** Krok podle adresy (načtení stránky, „zpět“ / „vpřed“ v prohlížeči, odkaz #vouchery). */
  const syncFromUrl = useCallback(() => {
    const params = new URLSearchParams(window.location.search)
    const item = items.find((i) => i.id === params.get('voucher'))
    if (item) {
      setSelectedId(item.id)
      setPicked(true)
    }
    const order = window.location.hash === STEP_HASH && Boolean(item)
    setStep(order ? 'order' : 'pick')
    return { order, item }
  }, [items])

  useEffect(() => {
    const { order, item } = syncFromUrl()
    if (item) setTab(item.kind)
    if (order) {
      const timer = window.setTimeout(() => scrollToId('objednavka'), 50)
      return () => window.clearTimeout(timer)
    }
    // Odkaz přímo na skupinu (např. z textu ve Strapi) musí na telefonu ukázat ji
    if (window.location.hash === '#voucher-na-sluzbu') {
      setTab('sluzba')
      // flushSync v efektu nejde — počkat, až se skupina vykreslí
      const timer = window.setTimeout(() => scrollToId('voucher-na-sluzbu'), 50)
      return () => window.clearTimeout(timer)
    }
  }, [syncFromUrl])

  useEffect(() => {
    const onPop = () => {
      let order = false
      flushSync(() => {
        order = syncFromUrl().order
      })
      // kotva z hero / textu (#vouchery, #voucher-na-castku…) — katalog je už vykreslený
      const id = window.location.hash.slice(1)
      if (!order && id) scrollToId(id)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [syncFromUrl])

  // Lišta s platbou (do lg) — nahoře nad patičkou nechat místo (třída v globals.scss)
  useEffect(() => {
    if (step !== 'order') return
    document.body.classList.add('has-pay-bar')
    return () => document.body.classList.remove('has-pay-bar')
  }, [step])

  // s341: „zpět“ z platební brány vrací stránku z paměti prohlížeče i s točícím se
  // zablokovaným „Zaplatit kartou“ — objednat znovu nešlo bez obnovení stránky.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setLoading(false)
    }
    window.addEventListener('pageshow', onShow)
    return () => window.removeEventListener('pageshow', onShow)
  }, [])

  /** Krok 2: formulář nahoru, fokus na „Pro koho“. */
  const openOrder = (id: string) => {
    flushSync(() => {
      setSelectedId(id)
      setPicked(true)
      setStep('order')
      setError(null)
    })
    const url = new URL(window.location.href)
    url.searchParams.set('voucher', id)
    url.hash = STEP_HASH
    window.history.pushState({ voucherStep: 'order' }, '', url)
    scrollToId('objednavka')
    document
      .querySelector<HTMLInputElement>(`#${FORM_ID} [name="forName"]`)
      ?.focus({ preventScroll: true })
  }

  /** „Změnit voucher“: zpět ke katalogu (jako „zpět“ v prohlížeči), data formuláře zůstávají. */
  const changeVoucher = () => {
    if (!selected) return
    if ((window.history.state as { voucherStep?: string } | null)?.voucherStep === 'order') {
      flushSync(() => setTab(selected.kind))
      window.history.back()
    } else {
      const url = new URL(window.location.href)
      url.hash = ''
      window.history.replaceState(null, '', url)
      flushSync(() => {
        setTab(selected.kind)
        setStep('pick')
      })
    }
    window.setTimeout(() => {
      const phone = window.matchMedia('(max-width: 767px)').matches
      scrollToId(
        phone ? 'vouchery' : selected.kind === 'sluzba' ? 'voucher-na-sluzbu' : 'voucher-na-castku',
      )
    }, 30)
  }

  const handleChange = (name: string, value: string) => {
    setForm((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => ({ ...prev, [name]: false }))
  }

  /** Fokus a posun na pole (střed obrazovky — dole je lišta s platbou). */
  const focusField = (key: ErrorKey) => {
    const el = fieldElement(key)
    if (!el) return
    const target = key === 'consent' ? (el.closest('label') ?? el) : el
    target.scrollIntoView({ block: 'center', behavior: reduceMotion() ? 'auto' : 'smooth' })
    el.focus({ preventScroll: true })
  }

  const validate = () => {
    const zip = form.addressZip.replace(/\s+/g, '')
    const next: Partial<Record<ErrorKey, boolean>> = {
      forName: form.forName.trim().length < 2,
      email: !EMAIL_RE.test(form.email.trim()),
      phone: alzabox && form.phone.replace(/\D/g, '').length < 9,
      pickupPoint: alzabox && form.pickupPoint.trim().length < 3,
      recipientName:
        (alzabox || postal) &&
        !(form.recipientName.trim().length >= 3 && form.recipientName.trim().includes(' ')),
      addressStreet:
        postal && !(form.addressStreet.trim().length >= 3 && /\d/.test(form.addressStreet)),
      addressCity: postal && form.addressCity.trim().length < 2,
      addressZip: postal && !/^\d{5}$/.test(zip),
      consent: !consent,
    }
    setErrors(next)
    const firstInvalid = (Object.keys(next) as ErrorKey[]).find((key) => next[key])
    if (firstInvalid) focusField(firstInvalid)
    return !firstInvalid
  }

  /** Doprava do objednávky — jen u tištěného, jen pole vybrané dopravy. */
  const deliveryBody = (): Partial<IVoucherCheckoutBody> => {
    if (!paper) return {}
    if (postal) {
      return {
        delivery,
        recipientName: form.recipientName.trim(),
        addressStreet: form.addressStreet.trim(),
        addressCity: form.addressCity.trim(),
        addressZip: form.addressZip.trim(),
      }
    }
    if (alzabox) {
      return {
        delivery,
        recipientName: form.recipientName.trim(),
        pickupPoint: { name: form.pickupPoint.trim() },
      }
    }
    return { delivery }
  }

  /** Klepnutí na krok nahoře: katalog / začátek formuláře / platba (první chybějící pole). */
  const goToStep = (index: number) => {
    if (index === 0) changeVoucher()
    else if (index === 1) focusField('forName')
    else if (validate()) {
      const pay = [
        ...document.querySelectorAll<HTMLElement>(`button[type="submit"][form="${FORM_ID}"]`),
      ].find((el) => el.getClientRects().length > 0)
      pay?.scrollIntoView({ block: 'nearest', behavior: reduceMotion() ? 'auto' : 'smooth' })
      pay?.focus({ preventScroll: true })
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (loading || !selected || !validate()) return

    setLoading(true)
    setError(null)

    const email = form.email.trim()
    const phone = form.phone.trim()

    try {
      // Cenu, číslo voucheru i platbu v Comgate zakládá server; sem se vrátí jen
      // adresa platební brány. PDF / e-mail o přípravě přijde až po potvrzení platby.
      const { redirect, token } = await postVoucherCheckout({
        voucherId: selected.id,
        forName: form.forName.trim(),
        email,
        phone,
        consent,
        form: voucherForm,
        ...deliveryBody(),
        attribution: getBookingAttribution(),
        tracking: getAdTracking(),
        marketing: marketingChoice(optOut),
      })
      // Kontakt pro událost Purchase na stránce „Děkujeme“ (v URL nikdy není).
      rememberCheckout(token, { email, phone })
      window.location.assign(redirect)
      // Brána se neotevřela (výpadek sítě, prohlížeč v aplikaci) — tlačítko nenechat viset
      window.setTimeout(() => setLoading(false), REDIRECT_TIMEOUT_MS)
    } catch (err) {
      const code = engineErrorCode(err)
      const field = SERVER_FIELD[code]
      if (field) {
        setErrors((prev) => ({ ...prev, [field]: true }))
        focusField(field)
      }
      setError(checkoutErrorText(code))
      setLoading(false)
    }
  }

  if (!selected) return null

  const step3 = form.forName.trim() && EMAIL_RE.test(form.email.trim())
  const total = selected.price + surchargeOf(voucherForm, delivery)

  const formOptions: RadioOption<VoucherForm>[] = [
    { value: 'email', title: 'E-mailem', note: 'PDF přijde hned po zaplacení', price: 'zdarma' },
    {
      value: 'paper',
      title: 'Vytištěný',
      note: 'Na pevném růžovém papíře, v obálce',
      price: `+${formatKc(PAPER_FEE)}`,
    },
  ]
  const deliveryOptions: RadioOption<VoucherDelivery>[] = [
    {
      value: 'pickup',
      title: DELIVERY_TITLE.pickup,
      note: [salon?.address, 'připravíme do 1–2 pracovních dnů'].filter(Boolean).join(' · '),
      price: priceText(DELIVERY_FEE.pickup),
    },
    {
      value: 'post',
      title: DELIVERY_TITLE.post,
      note: 'Prioritně, obvykle další pracovní den po odeslání · bez sledování',
      price: priceText(DELIVERY_FEE.post),
    },
    {
      value: 'post_registered',
      title: DELIVERY_TITLE.post_registered,
      note: 'Prioritně, se sledováním zásilky a předáním proti podpisu',
      price: priceText(DELIVERY_FEE.post_registered),
    },
    {
      value: 'alzabox',
      title: DELIVERY_TITLE.alzabox,
      note: 'Do vybraného AlzaBoxu, kód k vyzvednutí pošle Alza SMS',
      price: priceText(DELIVERY_FEE.alzabox),
    },
  ]

  const recipientInput = (label: string) => (
    <Input
      variant={'soft'}
      name={'recipientName'}
      label={label}
      placeholder={'Anna Nováková'}
      value={form.recipientName}
      handleChange={handleChange}
      autoComplete={'name'}
      maxLength={80}
      required
      error={errors.recipientName}
      errorText={'Vyplňte jméno i příjmení'}
    />
  )

  const deliveryDetails = (d: VoucherDelivery) => {
    if (d === 'pickup') {
      return (
        <Panel>
          <div className={'text-[14px] leading-[21px]'}>
            {salon?.address && <b>{salon.address}</b>}
            {salon?.address && salon?.hours && ' · '}
            {salon?.hours}
            <NoteText>
              {'Napíšeme vám e-mail, až bude voucher připravený – obvykle do 1–2 pracovních dnů.'}
            </NoteText>
          </div>
        </Panel>
      )
    }
    if (d === 'post' || d === 'post_registered') {
      return (
        <Panel>
          <div className={'grid grid-cols-1 sm:grid-cols-2 gap-[18px_24px]'}>
            {recipientInput('Jméno a příjmení adresáta')}
            <Input
              variant={'soft'}
              name={'addressStreet'}
              label={'Ulice a číslo popisné'}
              placeholder={'Křenová 16'}
              value={form.addressStreet}
              handleChange={handleChange}
              autoComplete={'street-address'}
              maxLength={120}
              required
              error={errors.addressStreet}
              errorText={'Vyplňte ulici i číslo popisné'}
            />
            <Input
              variant={'soft'}
              name={'addressCity'}
              label={'Město'}
              placeholder={'Brno'}
              value={form.addressCity}
              handleChange={handleChange}
              autoComplete={'address-level2'}
              maxLength={60}
              required
              error={errors.addressCity}
              errorText={'Vyplňte město'}
            />
            <Input
              variant={'soft'}
              name={'addressZip'}
              label={'PSČ'}
              placeholder={'602 00'}
              value={form.addressZip}
              handleChange={handleChange}
              inputMode={'numeric'}
              autoComplete={'postal-code'}
              maxLength={6}
              required
              error={errors.addressZip}
              errorText={'PSČ má 5 číslic'}
            />
          </div>
          <NoteText>
            {d === 'post_registered'
              ? 'Posíláme doporučeně po České republice. Číslo zásilky pro sledování vám pošleme e-mailem.'
              : 'Posíláme obyčejným psaním po České republice, bez sledování zásilky. Kdyby dopis nedorazil, pošleme voucher znovu zdarma.'}
          </NoteText>
        </Panel>
      )
    }
    return (
      <Panel>
        <div className={'grid grid-cols-1 sm:grid-cols-2 gap-[18px_24px]'}>
          <Input
            variant={'soft'}
            name={'pickupPoint'}
            label={'AlzaBox'}
            placeholder={'AlzaBox Brno – Křenová'}
            value={form.pickupPoint}
            handleChange={handleChange}
            maxLength={120}
            required
            error={errors.pickupPoint}
            errorText={'Napište, do kterého AlzaBoxu voucher poslat'}
            hint={
              <>
                {'Název nebo adresa boxu – '}
                <a
                  href={ALZABOX_MAP_URL}
                  target={'_blank'}
                  rel={'noopener noreferrer'}
                  className={'underline font-bold'}
                >
                  {'najít AlzaBox na mapě'}
                </a>
              </>
            }
          />
          {recipientInput('Jméno a příjmení příjemce')}
        </div>
        <NoteText>
          {'Kód k vyzvednutí pošle Alza na telefon uvedený výše ve Vašich údajích.'}
        </NoteText>
      </Panel>
    )
  }

  return (
    <>
      {step === 'pick' && (
        <VoucherCatalog
          items={items}
          selectedId={picked ? selected.id : ''}
          onSelect={openOrder}
          tab={tab}
          // už vybraná skupina → posun na její vouchery (přepnutí je vidět samo)
          onTab={(kind) => (kind === tab ? scrollToId(KIND_ANCHOR[kind]) : setTab(kind))}
        />
      )}

      {step === 'order' && (
        <section
          id={'objednavka'}
          aria-labelledby={'objednavka-title'}
          className={'bg-white pt-8 md:pt-12 pb-[90px] scroll-mt-6'}
        >
          <Container size={'xl'}>
            {/* Krok 2: místo katalogu jen vybraný voucher a „Změnit voucher“ (na všech šířkách) */}
            <SelectedVoucherBar
              title={selected.title}
              // Částka je už v názvu voucheru na částku — bez dublu
              note={
                selected.kind === 'sluzba'
                  ? `${formatKc(selected.price)} · na jednu návštěvu`
                  : 'Na libovolnou službu z ceníku'
              }
              onClick={changeVoucher}
            />

            <div
              className={
                'flex flex-col md:flex-row md:justify-between md:items-end gap-4 border-b-[1.5px] border-[#1616154D] pb-5 mb-10'
              }
            >
              <h2
                id={'objednavka-title'}
                className={'text-[28px] leading-[32px] md:text-[34px] md:leading-[35px] font-bold'}
              >
                {'Objednávka'}
              </h2>
              <Steps current={step3 ? 3 : 2} onStep={goToStep} />
            </div>

            <div className={'grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_460px] gap-12 lg:gap-20'}>
              <form
                id={FORM_ID}
                noValidate
                onSubmit={handleSubmit}
                onFocus={(e) =>
                  setTyping(
                    e.target instanceof HTMLInputElement &&
                      e.target.type !== 'radio' &&
                      e.target.type !== 'checkbox',
                  )
                }
                onBlur={() => setTyping(false)}
                className={'flex flex-col gap-11'}
              >
                <div>
                  <GroupTitle>{'Komu voucher věnujete'}</GroupTitle>
                  <div className={'max-w-[480px]'}>
                    <Input
                      variant={'soft'}
                      name={'forName'}
                      label={'Pro koho'}
                      placeholder={'Anna'}
                      value={form.forName}
                      handleChange={handleChange}
                      maxLength={FOR_NAME_MAX}
                      required
                      error={errors.forName}
                      errorText={'Vyplňte jméno obdarované'}
                      hint={`${form.forName.length} / ${FOR_NAME_MAX} znaků — tiskne se na voucher`}
                    />
                  </div>
                </div>

                <div>
                  <GroupTitle>{'Vaše údaje'}</GroupTitle>
                  <div className={'grid grid-cols-1 sm:grid-cols-2 gap-[20px_24px]'}>
                    <Input
                      variant={'soft'}
                      type={'email'}
                      inputMode={'email'}
                      autoComplete={'email'}
                      name={'email'}
                      label={'E-mail'}
                      placeholder={'vas@email.cz'}
                      value={form.email}
                      handleChange={handleChange}
                      required
                      error={errors.email}
                      errorText={'Zadejte platný e-mail'}
                    />
                    <Input
                      variant={'soft'}
                      type={'tel'}
                      inputMode={'tel'}
                      autoComplete={'tel'}
                      name={'phone'}
                      label={'Telefon'}
                      placeholder={'+420'}
                      value={form.phone}
                      handleChange={handleChange}
                      required={alzabox}
                      error={errors.phone}
                      errorText={'Zadejte telefon (aspoň 9 číslic)'}
                      hint={
                        alzabox
                          ? 'U AlzaBoxu povinný – přijde na něj kód k vyzvednutí.'
                          : 'Nepovinný.'
                      }
                    />
                  </div>
                  <p className={'mt-3 text-[13px] leading-[19px] font-medium text-[#767676]'}>
                    {paper
                      ? 'Pošleme sem potvrzení platby a zprávu, až bude voucher připravený nebo odeslaný.'
                      : 'Na tento e-mail přijde voucher v PDF hned po zaplacení.'}
                  </p>
                </div>

                <RadioRows
                  name={'voucherForm'}
                  legend={'Forma voucheru'}
                  options={formOptions}
                  value={voucherForm}
                  onChange={(v) => {
                    setVoucherForm(v)
                    setError(null)
                  }}
                />

                {/* Doprava jen u tištěného voucheru (plynule přes Collapse); čtečce oznámí změnu aria-live */}
                <div aria-live={'polite'}>
                  <Collapse open={paper}>
                    <RadioRows
                      name={'delivery'}
                      legend={'Doprava'}
                      options={deliveryOptions}
                      value={delivery}
                      onChange={(v) => {
                        setDelivery(v)
                        setError(null)
                      }}
                    >
                      {deliveryDetails}
                    </RadioRows>
                  </Collapse>
                </div>

                <div>
                  <ConsentCheckbox
                    variant={'soft'}
                    name={'consent'}
                    checked={consent}
                    error={errors.consent}
                    textClassName={'text-[14px] leading-[22px]'}
                    onChange={(value) => {
                      setConsent(value)
                      setErrors((prev) => ({ ...prev, consent: false }))
                    }}
                  >
                    {'Souhlasím s '}
                    <a
                      href={'/obchodni-podminky'}
                      target={'_blank'}
                      className={'underline underline-offset-2 hover:text-primary'}
                    >
                      {'obchodními podmínkami'}
                    </a>
                    {`. Voucher platí ${VOUCHER_VALID_MONTHS} měsíců od zakoupení.`}
                    <span className={'text-primary'}>{' *'}</span>
                  </ConsentCheckbox>
                  <div>
                    <MarketingOptOut
                      variant={'soft'}
                      textClassName={'text-[14px] leading-[22px]'}
                      checked={optOut}
                      onChange={setOptOut}
                    />
                  </div>
                  {/* do lg je tlačítko v liště dole — chyba serveru u formuláře */}
                  {error && (
                    <div className={'lg:hidden mt-6'}>
                      <Alert state={'error'} title={'Platbu se nepodařilo zahájit.'} text={error} />
                    </div>
                  )}
                </div>
              </form>

              <OrderSummary
                item={selected}
                forName={form.forName}
                form={voucherForm}
                delivery={delivery}
                formId={FORM_ID}
                loading={loading}
                error={error}
                onChangeVoucher={changeVoucher}
                onEditName={() => focusField('forName')}
              />
            </div>
          </Container>
        </section>
      )}

      {/* Telefon a tablet: lišta s celkovou částkou a platbou (jen krok 2). Nad cookie lištou
          (--cookie-bar), při otevřené klávesnici schovaná. Pevná pozice → žádný posun obsahu. */}
      {step === 'order' && (
        <div
          className={`lg:hidden fixed inset-x-0 bottom-[var(--cookie-bar,0px)] z-40 bg-accent text-white border-t-[1.5px] border-white/25 pb-[env(safe-area-inset-bottom)] duration-200 ${
            keyboardOpen ? 'translate-y-[calc(100%+var(--cookie-bar,0px))]' : ''
          }`}
        >
          <div className={'flex items-center justify-between gap-[14px] px-4 py-3'}>
            <div className={'flex flex-col gap-0.5 min-w-0'}>
              <span
                className={
                  'text-[12px] leading-[15px] font-bold uppercase tracking-[.06em] text-[#c9c9c9]'
                }
              >
                {'Celkem'}
              </span>
              <span className={'text-[22px] leading-[26px] font-bold whitespace-nowrap'}>
                {formatKc(total)}
              </span>
            </div>
            <PayButton
              formId={FORM_ID}
              loading={loading}
              className={'shrink-0 h-[52px] px-[22px]'}
            />
          </div>
        </div>
      )}
    </>
  )
}
