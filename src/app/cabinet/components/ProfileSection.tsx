'use client'

import type { ICabinetClient } from '../fetch/cabinetApi'

import { MARKETING_OPT_OUT_TEXT } from 'components/form/EmailOptOut'
import { useState } from 'react'

import { cabinetErrorCode, patchCabinetMe } from '../fetch/cabinetApi'

import { inputCls, PanelHeader } from './shared'

const PATCH_ERRORS: Record<string, string> = {
  invalid_name: 'Neplatné jméno.',
  invalid_phone: 'Neplatný telefon.',
  invalid_birthday: 'Neplatné datum narození.',
}

interface Props {
  client: ICabinetClient
  onSaved: (next: ICabinetClient) => void
  onBack: () => void
}

// Под-панель «Profil»: jméno/telefon/datum narození/odmítnutí nabídek; e-mail
// read-only (identity kabinetu — смена = отдельный verify-флоу, не в К2).
export const ProfileSection = ({ client, onSaved, onBack }: Props) => {
  const [name, setName] = useState(client.name || '')
  const [phone, setPhone] = useState(client.phone || '')
  const [birthday, setBirthday] = useState(client.birthday || '')
  const savedOptOut = Boolean(client.emailOptOut)
  const [optOut, setOptOut] = useState(savedOptOut)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  // klepnutí na „Uložit“ beze změn — dřív šedé tlačítko, které mlčelo (s341)
  const [nothing, setNothing] = useState(false)

  const dirty =
    name !== (client.name || '') ||
    phone !== (client.phone || '') ||
    birthday !== (client.birthday || '') ||
    optOut !== savedOptOut

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saving) return
    if (!dirty) {
      setNothing(true)
      return
    }
    setNothing(false)
    setSaving(true)
    setError('')
    setSaved(false)
    try {
      const next = await patchCabinetMe({
        name,
        phone,
        birthday: birthday || null,
        // jen když se změnilo — uložení telefonu nesmí nic říkat o nabídkách
        ...(optOut !== savedOptOut ? { emailOptOut: optOut } : {}),
      })
      onSaved(next)
      setSaved(true)
    } catch (err) {
      setError(PATCH_ERRORS[cabinetErrorCode(err)] ?? 'Uložení se nepodařilo. Zkuste to znovu.')
    } finally {
      setSaving(false)
    }
  }

  const field = (label: string, node: React.ReactNode) => (
    <label className={'block mb-3.5'}>
      <span className={'block text-[#A0A0A0] text-xss mb-1.5'}>{label}</span>
      {node}
    </label>
  )

  return (
    <section>
      <PanelHeader title={'Profil'} subtitle={'Údaje pro rezervace a novinky'} onBack={onBack} />
      <form onSubmit={handleSave} className={'bg-[#252523] rounded-special-small px-5 py-4'}>
        {field(
          'E-mail',
          <div className={'relative'}>
            <input
              type={'email'}
              value={client.email || ''}
              disabled
              className={`${inputCls} opacity-60 cursor-not-allowed pr-28`}
            />
            <span
              className={
                'absolute right-4 top-1/2 -translate-y-1/2 text-[#6b6b6b] text-[10px] font-extrabold uppercase tracking-wide pointer-events-none'
              }
            >
              {'Nelze změnit'}
            </span>
          </div>,
        )}
        {field(
          'Jméno',
          <input
            type={'text'}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputCls}
          />,
        )}
        {field(
          'Telefon',
          <input
            type={'tel'}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={'+420…'}
            className={inputCls}
          />,
        )}
        {field(
          'Datum narození',
          <input
            type={'date'}
            value={birthday}
            onChange={(e) => setBirthday(e.target.value)}
            className={`${inputCls} [color-scheme:dark]`}
          />,
        )}
        <label className={'flex items-start gap-2.5 mb-2 py-2.5 min-h-11 cursor-pointer'}>
          <input
            type={'checkbox'}
            checked={optOut}
            onChange={(e) => setOptOut(e.target.checked)}
            className={'mt-0.5 accent-primary'}
          />
          <span className={'text-[#A0A0A0] text-xss'}>
            {`${MARKETING_OPT_OUT_TEXT} Potvrzení a připomenutí rezervací chodí dál.`}
          </span>
        </label>
        {error && <p className={'text-[#E71E6E] text-xss mb-3'}>{error}</p>}
        {saved && !dirty && <p className={'text-[#4ade80] text-xss mb-3'}>{'✓ Uloženo.'}</p>}
        {nothing && !saved && !dirty && (
          <p role={'status'} className={'text-[#A0A0A0] text-xss mb-3'}>
            {'Údaje jsou beze změny — není co ukládat.'}
          </p>
        )}
        <div className={'flex gap-2.5'}>
          <button
            type={'submit'}
            disabled={saving}
            className={`flex-1 transition-colors duration-150 text-white font-semibold text-xs1 py-3.5 rounded-special-small ${
              saving || !dirty ? 'bg-[#5a5a5a]' : 'bg-primary hover:bg-[#c9195f]'
            }`}
          >
            {saving ? 'Ukládám…' : 'Uložit profil'}
          </button>
          <button
            type={'button'}
            onClick={onBack}
            className={
              'shrink-0 border border-[#3C3C3C] text-[#A0A0A0] text-xs1 px-6 py-3.5 rounded-special-small hover:text-white transition-colors'
            }
          >
            {'Zpět'}
          </button>
        </div>
      </form>
    </section>
  )
}
