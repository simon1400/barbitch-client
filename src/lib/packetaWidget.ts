// s331: výběr výdejního místa Zásilkovny — widget Packeta v6 (docs.packeta.com/docs/pudo-delivery/widget,
// ověřeno 09.12.2026): skript https://widget.packeta.com/v6/www/js/library.js,
// `Packeta.Widget.pick(apiKey, callback, options)`, callback dostane Point nebo null (zavřeno).
// Skript se načítá líně — až při kliknutí na „Vybrat na mapě“. Widget žije v iframe widget.packeta.com.

export interface PacketaPoint {
  id: string
  name: string
  street: string
  city: string
  zip: string
  country: 'cz'
}

interface RawPoint {
  id?: string | number
  name?: string
  street?: string
  city?: string
  zip?: string
  country?: string
}

declare global {
  interface Window {
    Packeta?: {
      Widget: {
        pick: (apiKey: string, callback: (point: RawPoint | null) => void, options?: object) => void
      }
    }
  }
}

const SRC = 'https://widget.packeta.com/v6/www/js/library.js'
let loading: Promise<void> | null = null

const loadScript = () =>
  (loading ??= new Promise<void>((resolve, reject) => {
    if (window.Packeta?.Widget) return resolve()
    const script = document.createElement('script')
    script.src = SRC
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      loading = null
      script.remove()
      reject(new Error('Packeta widget se nenačetl'))
    }
    document.head.appendChild(script)
  }))

/**
 * Otevře mapu výdejních míst (jen ČR, česky, vlastní místa Zásilkovny a Z-BOXy — mají číselné id).
 * Vrací vybrané místo, nebo null, když zákaznice mapu zavřela. Chyba načtení = výjimka.
 */
export const pickPacketaPoint = async (apiKey: string): Promise<PacketaPoint | null> => {
  await loadScript()
  const widget = window.Packeta?.Widget
  if (!widget) throw new Error('Packeta widget není k dispozici')
  return new Promise((resolve) => {
    widget.pick(
      apiKey,
      (p) => {
        const id = p?.id === undefined || p?.id === null ? '' : String(p.id)
        if (!p || !/^\d{1,12}$/.test(id)) return resolve(null)
        resolve({
          id,
          name: String(p.name ?? '').trim(),
          street: String(p.street ?? '').trim(),
          city: String(p.city ?? '').trim(),
          zip: String(p.zip ?? '').trim(),
          country: 'cz',
        })
      },
      {
        country: 'cz',
        language: 'cs',
        // vlastní výdejní místa Zásilkovny + Z-BOXy (externí dopravci nemají `id`)
        vendors: [{ country: 'cz' }, { country: 'cz', group: 'zbox' }],
      },
    )
  })
}
