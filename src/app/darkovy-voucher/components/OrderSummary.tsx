'use client'
import type { VoucherDelivery, VoucherForm, VoucherItem } from 'lib/vouchers'
import type { ReactNode } from 'react'

import Alert from 'components/Alert'
import { DELIVERY_FEE, formatKc, PAPER_FEE, surchargeOf, VOUCHER_VALID_MONTHS } from 'lib/vouchers'
import { LoaderCircle } from 'lucide-react'

import { VoucherPreview } from './VoucherPreview'

/** Název dopravy — stejný v souhrnu, ve formuláři a na stránce „Děkujeme“. */
export const DELIVERY_TITLE: Record<VoucherDelivery, string> = {
  pickup: 'Osobně v salonu',
  post: 'Česká pošta – obyčejné psaní',
  post_registered: 'Česká pošta – doporučené psaní',
  packeta: 'Zásilkovna',
}

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className={'flex justify-between gap-4 border-t-[1.5px] border-white/20 pt-4'}>
    <span className={'opacity-70'}>{label}</span>
    <span className={'text-right font-semibold'}>{children}</span>
  </div>
)

/** „Změnit“ — zpět ke katalogu (krok 1). */
export const ChangeLink = ({
  onClick,
  label = 'Změnit',
}: {
  onClick: () => void
  label?: string
}) => (
  <button
    type={'button'}
    onClick={onClick}
    className={
      'shrink-0 py-3 -my-3 text-[12px] leading-[15px] font-bold uppercase tracking-[.06em] underline underline-offset-4 hover:text-[#fe3a7c] duration-200'
    }
  >
    {label}
  </button>
)

/** Tlačítko platby — v souhrnu (od lg) a v liště dole (telefon, tablet). */
export const PayButton = ({
  formId,
  loading,
  className = '',
}: {
  formId: string
  loading: boolean
  className?: string
}) => (
  <button
    type={'submit'}
    form={formId}
    disabled={loading}
    className={`bg-[#fe3a7c] hover:bg-primary text-white text-xs uppercase font-bold duration-200 ${
      loading ? 'cursor-wait' : 'cursor-pointer'
    } ${className}`}
  >
    {loading ? (
      <LoaderCircle
        className={'animate-spin w-7 h-7 mx-auto'}
        aria-label={'Přesměrování na platební bránu'}
      />
    ) : (
      'Zaplatit kartou →'
    )}
  </button>
)

/** Sticky souhrn objednávky: náhled, voucher, tisk a doprava, celkem, platba. */
export const OrderSummary = ({
  item,
  forName,
  form,
  delivery,
  formId,
  loading,
  error,
  onChangeVoucher,
}: {
  item: VoucherItem
  forName: string
  /** s331: forma a doprava zvlášť — tisk +30, doprava podle tarifu */
  form: VoucherForm
  delivery: VoucherDelivery
  formId: string
  loading: boolean
  /** Chyba objednávky (server neotevřel platbu) — text pod tlačítkem. */
  error: string | null
  onChangeVoucher: () => void
}) => {
  const paper = form === 'paper'
  const total = item.price + surchargeOf(form, delivery)
  const deliveryFee = DELIVERY_FEE[delivery]
  return (
    <aside aria-label={'Souhrn objednávky'} className={'lg:sticky lg:top-6 self-start'}>
      <div className={'relative overflow-hidden bg-primary'}>
        <VoucherPreview item={item} large />
        <p
          className={
            'absolute inset-x-0 bottom-0 bg-[rgba(22,22,21,.85)] text-white p-[14px_20px] text-[14px] leading-[20px] font-medium'
          }
        >
          {'Pro: '}
          <b>{forName.trim() || 'Anna'}</b>
        </p>
      </div>

      <div className={'bg-accent text-white p-[28px_28px_26px] flex flex-col gap-[18px]'}>
        <div className={'flex justify-between items-start gap-4'}>
          <div>
            <p
              className={
                'text-[12px] leading-[15px] font-bold uppercase tracking-[.06em] text-[#fe3a7c] mb-2'
              }
            >
              {'Vaše objednávka'}
            </p>
            <p className={'text-[16px] leading-[22px] font-bold'}>{item.title}</p>
            <p className={'text-[14px] leading-[20px] font-medium opacity-70'}>
              {item.kind === 'sluzba'
                ? `${item.tag} · na jednu návštěvu`
                : 'Na libovolnou službu z ceníku'}
            </p>
          </div>
          <ChangeLink onClick={onChangeVoucher} />
        </div>

        <div className={'flex flex-col gap-4 text-[14px] leading-[22px]'}>
          <Row label={'Voucher'}>{formatKc(item.price)}</Row>
          {paper ? (
            <>
              <Row label={'Tisk a obálka'}>{`+${formatKc(PAPER_FEE)}`}</Row>
              <Row label={DELIVERY_TITLE[delivery]}>
                {deliveryFee ? `+${formatKc(deliveryFee)}` : 'zdarma'}
              </Row>
            </>
          ) : (
            <Row label={'Doručení e-mailem (PDF)'}>{'zdarma'}</Row>
          )}
          <Row label={'Platnost'}>{`${VOUCHER_VALID_MONTHS} měsíců`}</Row>
          <div
            className={
              'flex justify-between items-baseline gap-4 border-t-[1.5px] border-white/20 pt-4'
            }
          >
            <span className={'text-[16px] font-bold'}>{'Celkem'}</span>
            {/* aria-live: po změně formy / dopravy čtečka přečte novou částku */}
            <span
              aria-live={'polite'}
              aria-atomic={'true'}
              className={'text-[32px] leading-[36px] font-bold whitespace-nowrap'}
            >
              {formatKc(total)}
            </span>
          </div>
        </div>

        {/* Do lg platí lišta dole (VoucherOrder) — tady tlačítko jen jednou, od lg */}
        <div className={'max-lg:hidden flex flex-col gap-[18px]'}>
          {error && <Alert state={'error'} title={'Platbu se nepodařilo zahájit.'} text={error} />}
          <PayButton formId={formId} loading={loading} className={'h-[57px] w-full'} />
        </div>
        <p
          className={
            'text-[11px] leading-[14px] font-bold uppercase tracking-[.06em] opacity-60 text-center'
          }
        >
          {'Comgate · Visa · Mastercard · Apple Pay · Google Pay'}
        </p>
      </div>
    </aside>
  )
}
