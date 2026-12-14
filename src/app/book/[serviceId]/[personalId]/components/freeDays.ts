/** Nejbližší volný den od `from` (včetně); když už žádný není, první volný vůbec. */
export const nearestFreeDay = (days: { date: string }[], from: string): string | null =>
  days.find((d) => d.date >= from)?.date ?? days[0]?.date ?? null
