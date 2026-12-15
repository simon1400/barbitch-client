'use client'

import { useEffect, useRef, useState } from 'react'

import {
  cabinetErrorCode,
  cabinetErrorStatus,
  postCabinetLogin,
  postCabinetLoginCode,
  setCabinetJwt,
} from '../fetch/cabinetApi'

import { Box, inputCls, primaryBtnCls } from './shared'

const CODE_LENGTH = 6

const linkBtnCls = 'min-h-11 px-3 text-[#A0A0A0] text-xss underline hover:text-white'

// Přihlášení do kabinetu, dva kroky: e-mail → e-mail s kódem (6 číslic) a odkazem →
// zadání kódu TADY, v tom samém prohlížeči (odkaz se často otevře v prohlížeči
// poštovní aplikace a přihlášení pak zůstane „jinde“). Odkaz z e-mailu funguje dál.
export const LoginForm = ({ onLoggedIn }: { onLoggedIn: () => void }) => {
  const [email, setEmail] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [code, setCode] = useState('')
  const [checking, setChecking] = useState(false)
  const [resent, setResent] = useState(false)
  const [focused, setFocused] = useState(false)
  const [error, setError] = useState('')
  const codeRef = useRef<HTMLInputElement>(null)
  // kód, který se právě ověřuje / byl odmítnut — stejný se sám znovu neposílá
  const triedRef = useRef('')

  useEffect(() => {
    if (sent) codeRef.current?.focus()
  }, [sent])

  const sendErrorMessage = (err: unknown): string => {
    if (cabinetErrorCode(err) === 'invalid_email') return 'Zadejte prosím platný e-mail.'
    if (cabinetErrorStatus(err) === 429) {
      return 'Příliš mnoho pokusů — zkuste to prosím za chvíli znovu.'
    }
    return 'Odeslání se nepodařilo. Zkuste to prosím znovu.'
  }

  const codeErrorMessage = (err: unknown): string => {
    const errorCode = cabinetErrorCode(err)
    const status = cabinetErrorStatus(err)
    if (errorCode === 'code_invalid') return 'Kód není správný. Zkontrolujte ho prosím.'
    if (errorCode === 'code_expired') {
      return 'Kód už neplatí. Pošlete si prosím nový.'
    }
    if (status === 429) return 'Příliš mnoho pokusů — zkuste to prosím za chvíli znovu.'
    // server ještě kódy neumí (krátce při nasazení) — odkaz z e-mailu funguje
    if (status === 404 || status === 405) return 'Přihlaste se prosím odkazem z e-mailu.'
    return 'Přihlášení se nepodařilo. Zkuste to prosím znovu.'
  }

  const sendMail = async (): Promise<boolean> => {
    if (sending) return false
    setSending(true)
    setError('')
    try {
      await postCabinetLogin(email)
      return true
    } catch (err) {
      setError(sendErrorMessage(err))
      return false
    } finally {
      setSending(false)
    }
  }

  const handleSubmitEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    if (await sendMail()) {
      setCode('')
      triedRef.current = ''
      setResent(false)
      setSent(true)
    }
  }

  const handleResend = async () => {
    setResent(false)
    if (await sendMail()) {
      setCode('')
      triedRef.current = ''
      setResent(true)
      codeRef.current?.focus()
    }
  }

  const submitCode = async (value: string) => {
    if (checking || value.length !== CODE_LENGTH) return
    triedRef.current = value
    setChecking(true)
    setError('')
    setResent(false)
    try {
      const res = await postCabinetLoginCode(email, value)
      setCabinetJwt(res.jwt)
      onLoggedIn()
    } catch (err) {
      setError(codeErrorMessage(err))
      setChecking(false)
      codeRef.current?.focus()
      codeRef.current?.select()
    }
  }

  const handleCodeChange = (raw: string) => {
    let digits = raw.replace(/\D/g, '')
    // plná políčka (odmítnutý kód) a další číslice na konci = začíná nový kód
    if (digits.length > CODE_LENGTH && code.length === CODE_LENGTH && digits.startsWith(code)) {
      digits = digits.slice(CODE_LENGTH)
    }
    digits = digits.slice(0, CODE_LENGTH)
    setCode(digits)
    setError('')
    // šest číslic (i vložených nebo doplněných z e-mailu) se odešle samo
    if (digits.length === CODE_LENGTH && digits !== triedRef.current) void submitCode(digits)
  }

  if (sent) {
    return (
      <Box>
        <p className={'text-white text-resMd1 mb-1'}>{'Zadejte kód z e-mailu'}</p>
        <p className={'text-[#A0A0A0] text-xss mb-5'}>
          {`Na ${email} jsme poslali e-mail s šestimístným kódem. Platí 15 minut.`}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void submitCode(code)
          }}
          className={'flex flex-col items-center gap-3'}
        >
          {/* Šest políček je jen obraz: píše se do JEDNOHO neviditelného pole přes ně —
              jen tak funguje vložení celého kódu a doplnění z e-mailu na iPhonu. */}
          <div className={'relative w-full max-w-[300px]'}>
            <div aria-hidden={'true'} className={'grid grid-cols-6 gap-2'}>
              {Array.from({ length: CODE_LENGTH }, (_, i) => {
                const active = focused && !checking && i === Math.min(code.length, CODE_LENGTH - 1)
                const border = error
                  ? 'border-[#E71E6E]'
                  : active
                    ? 'border-primary'
                    : code[i]
                      ? 'border-[#5a5a5a]'
                      : 'border-[#3C3C3C]'
                return (
                  <div
                    key={i}
                    className={`flex aspect-[4/5] items-center justify-center rounded-special-small border bg-[#161615] text-[26px] font-semibold text-white transition-colors duration-150 ${border}`}
                  >
                    {code[i] ??
                      (active ? <span className={'h-7 w-px animate-pulse bg-white'} /> : null)}
                  </div>
                )
              })}
            </div>
            <input
              ref={codeRef}
              type={'text'}
              inputMode={'numeric'}
              pattern={'[0-9]*'}
              autoComplete={'one-time-code'}
              name={'code'}
              aria-label={'Kód z e-mailu'}
              aria-invalid={Boolean(error)}
              maxLength={CODE_LENGTH + 2}
              value={code}
              readOnly={checking}
              onChange={(e) => handleCodeChange(e.target.value)}
              onFocus={(e) => {
                setFocused(true)
                // kurzor vždy na konec — políčka neumí ukázat pozici uprostřed
                const end = e.target.value.length
                e.target.setSelectionRange(end, end)
              }}
              onBlur={() => setFocused(false)}
              className={
                'absolute inset-0 h-full w-full cursor-text opacity-0 text-[16px] outline-none'
              }
            />
          </div>
          {error && (
            <p role={'alert'} className={'text-[#E71E6E] text-xss'}>
              {error}
            </p>
          )}
          {resent && !error && (
            <p role={'status'} className={'text-[#A0A0A0] text-xss'}>
              {'Nový kód je na cestě.'}
            </p>
          )}
          <button
            type={'submit'}
            disabled={checking || code.length !== CODE_LENGTH}
            className={primaryBtnCls(checking)}
          >
            {checking ? 'Přihlašuji…' : 'Přihlásit se'}
          </button>
        </form>
        <p className={'text-[#A0A0A0] text-xss mt-4'}>
          {'E-mail nepřišel? Podívejte se do spamu. Přihlásit se můžete i odkazem z e-mailu.'}
        </p>
        <div className={'flex flex-wrap justify-center gap-x-2 mt-1'}>
          <button type={'button'} onClick={handleResend} disabled={sending} className={linkBtnCls}>
            {sending ? 'Odesílám…' : 'Poslat nový kód'}
          </button>
          <button
            type={'button'}
            onClick={() => {
              setSent(false)
              setError('')
            }}
            className={linkBtnCls}
          >
            {'Změnit e-mail'}
          </button>
        </div>
      </Box>
    )
  }

  return (
    <Box>
      <p className={'text-white text-resMd1 mb-1'}>{'Přihlášení'}</p>
      <p className={'text-[#A0A0A0] text-xss mb-5'}>
        {'Zadejte e-mail, na který máte rezervace — pošleme vám kód pro přihlášení.'}
      </p>
      <form onSubmit={handleSubmitEmail} className={'flex flex-col items-center gap-3'}>
        <input
          type={'email'}
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={'vas@email.cz'}
          autoComplete={'email'}
          className={inputCls}
        />
        {error && <p className={'text-[#E71E6E] text-xss'}>{error}</p>}
        <button type={'submit'} disabled={sending} className={primaryBtnCls(sending)}>
          {sending ? 'Odesílám…' : 'Poslat přihlašovací kód'}
        </button>
      </form>
    </Box>
  )
}
