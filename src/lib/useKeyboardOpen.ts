'use client'
import { useEffect, useState } from 'react'

/** Menší úbytek výšky je lišta prohlížeče, ne klávesnice. */
const KEYBOARD_MIN_PX = 150

/**
 * Je na telefonu opravdu otevřená klávesnice? Samotný fokus nestačí: po „Hotovo“ / „zpět“
 * klávesnice zmizí, ale pole fokus má dál — lišta s platbou pak zůstávala schovaná a nebylo
 * jak zaplatit (s341). Měří se viditelná výška; největší naměřená = stav bez klávesnice.
 */
export const useKeyboardOpen = (typing: boolean): boolean => {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    let full = 0
    let width = 0
    const measure = () => {
      const height = vv.height * vv.scale
      // otočení telefonu → měřit znovu
      if (Math.abs(window.innerWidth - width) > 1) {
        width = window.innerWidth
        full = 0
      }
      full = Math.max(full, height)
      setOpen(full - height > KEYBOARD_MIN_PX)
    }
    measure()
    vv.addEventListener('resize', measure)
    return () => vv.removeEventListener('resize', measure)
  }, [])

  return typing && open
}
