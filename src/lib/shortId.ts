// 8 случайных hex-символов. Не `crypto.randomUUID`: его нет в iOS до 15.4 и Chrome до 92 (s365).
export const shortId = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
