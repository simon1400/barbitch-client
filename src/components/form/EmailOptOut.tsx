import { ConsentCheckbox } from './ConsentCheckbox'

/**
 * Odmítnutí nabídek už při zadání e-mailu (s340, § 7 odst. 3 zák. 480/2004 Sb.).
 * Vždy NEzaškrtnuté a nepovinné. Text se stejným klíčem se NIKDY nemění — server podle
 * klíče ukládá, co klientka viděla: nový text = nový klíč i ve strapi/src/utils/marketing-notice.ts.
 */
export const MARKETING_NOTICE = 'form-2026-12'
export const MARKETING_OPT_OUT_TEXT = 'Nepřeji si dostávat nabídky salonu Bar.Bitch e-mailem.'

/** Součást těla rezervace / objednávky voucheru. */
export interface MarketingChoice {
  optOut: boolean
  notice: string
}
export const marketingChoice = (optOut: boolean): MarketingChoice => ({
  optOut,
  notice: MARKETING_NOTICE,
})

export const MarketingOptOut = ({
  checked,
  onChange,
  variant,
  textClassName,
}: {
  checked: boolean
  onChange: (value: boolean) => void
  variant?: 'booking' | 'soft'
  textClassName?: string
}) => (
  <ConsentCheckbox
    name={'marketingOptOut'}
    checked={checked}
    onChange={onChange}
    variant={variant}
    textClassName={textClassName}
  >
    {MARKETING_OPT_OUT_TEXT}
  </ConsentCheckbox>
)
