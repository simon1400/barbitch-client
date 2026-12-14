import type { IUserData } from '../BookForm'

import { bookingErrorCls, bookingFieldCls } from 'components/form/fieldStyles'

// Na telefonu správná klávesnice a nabídka uložených údajů.
const FIELD = {
  name: { type: 'text', autoComplete: 'name' },
  phone: { type: 'tel', autoComplete: 'tel' },
  email: { type: 'email', autoComplete: 'email' },
} as const

export const Input = ({
  label,
  data,
  error = false,
  errorText,
  name,
  handleChange,
}: {
  label: string
  error?: boolean
  errorText?: string
  data: IUserData
  name: 'name' | 'phone' | 'email'
  handleChange: (name: string, value: string) => void
}) => {
  return (
    <div className={'mb-3'}>
      <label
        htmlFor={`book-${name}`}
        className={`${error ? 'text-[#E71E1E]' : 'text-[#A0A0A0]'} block text-book font-medium mb-1`}
      >
        {label}
      </label>
      <input
        id={`book-${name}`}
        className={`${bookingFieldCls(error)} h-11 px-3.5`}
        type={FIELD[name].type}
        autoComplete={FIELD[name].autoComplete}
        aria-invalid={error || undefined}
        aria-describedby={error && errorText ? `book-${name}-error` : undefined}
        name={name}
        value={data[name]}
        onChange={(e) => handleChange(name, e.target.value)}
      />
      {error && errorText && (
        <span id={`book-${name}-error`} className={bookingErrorCls}>
          {errorText}
        </span>
      )}
    </div>
  )
}
