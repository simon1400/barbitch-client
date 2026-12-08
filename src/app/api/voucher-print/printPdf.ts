/* eslint-disable import/order */
import type { PDFFont, PDFPage } from 'pdf-lib'

import fs from 'node:fs'
import path from 'node:path'
import fontkit from '@pdf-lib/fontkit'
import { PDFDocument, rgb } from 'pdf-lib'

// s329: tištěný voucher A4 na růžový papír (Pantum P2500W, jen černá). Šablony a souřadnice —
// docs/vouchers/print-a4/README.md (schváleno majitelem 08.12.2026). E-mailový voucher (voucherPdf.ts)
// se nemění. Stránka 595,276 × 841,89 pt, počátek vlevo dole.
const PRINT_DIR = path.join(process.cwd(), 'public', 'vouchers', 'print-a4')
const FONTS_DIR = path.join(process.cwd(), 'public', 'fonts')

/** Šablony na částku (voucher-<částka>.pdf); voucher na službu = voucher-sluzba.pdf. */
export const PRINT_AMOUNTS = ['500', '1000', '1500', '2000']

// Laser tiskne jen čistou černou — jiný odstín by rastroval.
const BLACK = rgb(0, 0, 0)

// Jméno v rámečku „pro:“ (MeowScript)
const NAME = { centerX: 230.16, middleY: 200.88, maxSize: 40.5, width: 300, mid: 0.3 }
// Jako v e-mailovém PDF (drawName): pod tuto velikost → dva řádky, ty nejvýš TWO_LINE_MAX
const NAME_MIN_ONE_LINE = 28.5
const NAME_TWO_LINE_MAX = 32
// Platnost a ID (Montserrat ExtraBold)
const VALID = { x: 227.91, y: 125.16, size: 10.5 }
const ID = { x: 379.36, y: 125.16, size: 10.5 }
// Název služby (Montserrat ExtraBold, verzálky)
const SERVICE = { centerX: 297.64, middleY: 383.44, maxSize: 34.5, width: 329.9, mid: 0.355 }
const SERVICE_MIN_ONE_LINE = 18.5
const SERVICE_TWO_LINE_MAX = 19.5

export interface PrintVoucherInput {
  /** Částka (500/1000/1500/2000) — voucher na částku. */
  amount?: string
  /** Název služby — voucher na službu (pak se `amount` ignoruje). */
  serviceTitle?: string
  forName: string
  validUntil: string
  idVoucher: string
}

export class PrintTemplateError extends Error {}

/** „08.06.2027“ → „8. 6. 2027“ (jako ve schváleném vzorku); jiný tvar beze změny. */
export const czDate = (value: string) => {
  const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(value.trim())
  return m ? `${Number(m[1])}. ${Number(m[2])}. ${m[3]}` : value
}

const readFont = (file: string) => fs.readFileSync(path.join(FONTS_DIR, file))

/** Rozdělí text na dva řádky co nejpodobnější délky. */
const splitInTwo = (text: string): [string, string] => {
  const words = text.split(/\s+/)
  let best: [string, string] = [text, '']
  let bestDiff = Infinity
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ')
    const b = words.slice(i).join(' ')
    const diff = Math.abs(a.length - b.length)
    if (diff < bestDiff) {
      best = [a, b]
      bestDiff = diff
    }
  }
  return best
}

/**
 * Text vystředěný kolem bodu (centerX, middleY): zmenší se na šířku, a když by byl menší než
 * `minOneLine`, zalomí se na dva řádky (nejvýš `twoLineMax`).
 */
const drawFitted = (
  page: PDFPage,
  text: string,
  font: PDFFont,
  box: { centerX: number; middleY: number; maxSize: number; width: number; mid: number },
  minOneLine: number,
  twoLineMax: number,
) => {
  const value = text.trim()
  if (!value) return
  const fit = (t: string) => box.width / font.widthOfTextAtSize(t, 1)
  const oneLineSize = Math.min(box.maxSize, fit(value))
  const twoLines = oneLineSize < minOneLine && value.includes(' ')
  const lines = twoLines ? splitInTwo(value) : [value]
  const size = twoLines ? Math.min(twoLineMax, ...lines.map(fit)) : oneLineSize
  const gap = size * 1.05
  let y = box.middleY - size * box.mid + (gap * (lines.length - 1)) / 2
  for (const line of lines) {
    const x = box.centerX - font.widthOfTextAtSize(line, size) / 2
    page.drawText(line, { x, y, size, font, color: BLACK })
    y -= gap
  }
}

/** Vyplněný tištěný voucher A4 (bajty PDF). Neznámá částka → PrintTemplateError, ne prázdný list. */
export const buildPrintVoucherPdf = async (input: PrintVoucherInput): Promise<Uint8Array> => {
  const amount = String(input.amount ?? '')
  if (!input.serviceTitle && !PRINT_AMOUNTS.includes(amount)) {
    throw new PrintTemplateError(
      `Pro částku ${amount || '?'} Kč není tisková šablona (jen ${PRINT_AMOUNTS.join(' / ')} Kč nebo voucher na službu)`,
    )
  }
  const file = input.serviceTitle ? 'voucher-sluzba.pdf' : `voucher-${amount}.pdf`
  const pdfDoc = await PDFDocument.load(fs.readFileSync(path.join(PRINT_DIR, file)))
  pdfDoc.registerFontkit(fontkit)
  const [page] = pdfDoc.getPages()

  const script = await pdfDoc.embedFont(readFont('MeowScript-Regular.ttf'))
  const bold = await pdfDoc.embedFont(readFont('Montserrat-ExtraBold.ttf'), { subset: true })

  if (input.serviceTitle) {
    drawFitted(
      page,
      input.serviceTitle.toUpperCase(),
      bold,
      SERVICE,
      SERVICE_MIN_ONE_LINE,
      SERVICE_TWO_LINE_MAX,
    )
  }
  drawFitted(page, input.forName, script, NAME, NAME_MIN_ONE_LINE, NAME_TWO_LINE_MAX)
  page.drawText(czDate(input.validUntil), { ...VALID, font: bold, color: BLACK })
  page.drawText(String(input.idVoucher), { ...ID, font: bold, color: BLACK })

  pdfDoc.setTitle(`Voucher ${input.idVoucher}`)
  return pdfDoc.save()
}
