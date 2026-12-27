import { format, parseISO } from 'date-fns'
import { cs } from 'date-fns/locale/cs'

/** „út 29. 12.“ z YYYY-MM-DD. */
export const shortDay = (ymd: string): string =>
  format(parseISO(ymd), 'EEEEEE d. M.', { locale: cs })
