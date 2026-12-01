import type { DOMNode, HTMLReactParserOptions } from 'html-react-parser'

import parse, { attributesToProps, domToReact, Element, Text } from 'html-react-parser'

const INTERNAL_HOSTS = ['barbitch.cz', 'www.barbitch.cz']

/**
 * Blokové prvky: mezera mezi nimi (`</p>\n<p>`) nic neznamená a zahazujeme ji.
 * Mezeru vedle inline prvku (`</a> slovo`, `</strong> <em>`) necháváme — je to
 * mezera mezi slovy (dřív ji `trim: true` mazal a slova se slepovala).
 */
const BLOCK_TAGS = new Set([
  'address',
  'article',
  'aside',
  'blockquote',
  'caption',
  'col',
  'colgroup',
  'dd',
  'details',
  'div',
  'dl',
  'dt',
  'figcaption',
  'figure',
  'footer',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'header',
  'hr',
  'li',
  'main',
  'nav',
  'ol',
  'p',
  'pre',
  'section',
  'summary',
  'table',
  'tbody',
  'td',
  'tfoot',
  'th',
  'thead',
  'tr',
  'ul',
])

function isInternalLink(href: string): boolean {
  if (href.startsWith('/') || href.startsWith('#')) return true
  try {
    const url = new URL(href)
    return INTERNAL_HOSTS.includes(url.hostname)
  } catch {
    return true
  }
}

/** Kořen, blokový prvek nebo chybějící soused — mezera vedle něj je jen formátování HTML. */
function isBlockBoundary(node: unknown): boolean {
  if (!node) return true
  if (node instanceof Element) return BLOCK_TAGS.has(node.name)
  return !(node instanceof Text)
}

/** Text uzlu včetně potomků. */
function textOf(node: DOMNode): string {
  if (node instanceof Text) return node.data
  if (node instanceof Element) return node.children.map((c) => textOf(c as DOMNode)).join('')
  return ''
}

/** Je uvnitř uzlu další odkaz? */
function containsLink(node: Element): boolean {
  return node.children.some(
    (child) => child instanceof Element && (child.name === 'a' || containsLink(child)),
  )
}

/** `<use href="/cdn/…">` uvnitř — sprite z cizího webu. */
function usesForeignSprite(node: Element): boolean {
  return node.children.some(
    (child) =>
      child instanceof Element &&
      ((child.name === 'use' &&
        (child.attribs.href || child.attribs['xlink:href'] || '').startsWith('/cdn/')) ||
        usesForeignSprite(child)),
  )
}

/** Je uvnitř obrázek, video apod. (něco, co se ukáže i bez textu)? Ikona z cizího webu se nepočítá. */
function containsMedia(node: Element): boolean {
  return node.children.some(
    (child) =>
      child instanceof Element &&
      (['img', 'picture', 'video', 'iframe'].includes(child.name) ||
        (child.name === 'svg' && !usesForeignSprite(child)) ||
        containsMedia(child)),
  )
}

/** Odkaz, který vede na stejnou adresu jako `href` a nemá v sobě další odkaz. */
function isSameLink(node: unknown, href: string): node is Element {
  return (
    node instanceof Element &&
    node.name === 'a' &&
    (node.attribs.href || '') === href &&
    !containsLink(node)
  )
}

/** Mezera mezi blokovými prvky (nebo na kraji bloku vedle bloku) — jen formátování HTML. */
function isBlockWhitespace(node: Text): boolean {
  if (node.data.trim()) return false
  const parent = node.parent
  const parentIsBlock = !parent || (parent instanceof Element && BLOCK_TAGS.has(parent.name))
  return parentIsBlock && isBlockBoundary(node.prev) && isBlockBoundary(node.next)
}

type Options = HTMLReactParserOptions

function replaceLink(node: Element, options: Options) {
  // Odkaz v odkazu (text vložený z ChatGPT: `<a class="decorated-link"><a href=…>…</a></a>`)
  // HTML nedovoluje — prohlížeč ho přestaví jinak než server a React hlásí
  // chybu hydratace #418. Vnější obal zahodíme, vnitřní odkaz zůstane.
  if (containsLink(node)) {
    return <>{domToReact(node.children as DOMNode[], options)}</>
  }

  const href = node.attribs.href || ''

  // Prázdné `<a>` bez adresy (z ChatGPT: `<a class="decorated-link"><strong> </strong></a>`)
  // nic neukazuje, jen v sobě drží mezeru mezi slovy. Z mezery zbude obyčejná
  // mezera, úplně prázdný (nebo jen s ikonou z cizího webu) se nevykreslí.
  if (!href && !node.attribs.id && !node.attribs.name && !containsMedia(node)) {
    const text = textOf(node)
    if (!text) return <></>
    if (!text.trim()) return <> </>
  }

  // Slovo rozdělené do dvou odkazů na stejnou adresu (`…v Brn</a><a …>ě</a>`):
  // první odkaz převezme obsah následujících, ty se už nevykreslí.
  if (isSameLink(node.prev, href)) return <></>
  const parts: Element[] = [node]
  for (let next = node.next; isSameLink(next, href); next = next.next) parts.push(next)

  if (isInternalLink(href)) {
    delete node.attribs.target
    delete node.attribs.rel
  }
  if (parts.length > 1) {
    const children = parts.flatMap((part) => part.children as DOMNode[])
    return <a {...attributesToProps(node.attribs, 'a')}>{domToReact(children, options)}</a>
  }
}

/**
 * HTML z editoru Strapi → React. Text bývá vložený z ChatGPT, takže opravujeme:
 * odkaz v odkazu, prázdné `<a>` bez adresy, jedno slovo rozdělené do dvou
 * odkazů na stejnou adresu a ikony z cizího webu.
 */
export function parseHtml(html: string) {
  const options: Options = {
    // Mezery řešíme sami (isBlockWhitespace): `trim: true` mazal i mezeru mezi
    // slovy vedle odkazu nebo <strong>. Prázdné textové uzly v `table/tbody/tr/…`
    // knihovna zahodí i tak — jinak by React hlásil chybu hydratace.
    trim: false,
    replace(domNode: DOMNode) {
      if (domNode instanceof Text) {
        return isBlockWhitespace(domNode) ? <></> : undefined
      }
      if (!(domNode instanceof Element)) return
      // Ikony vložené z ChatGPT (`<svg><use href="/cdn/assets/sprites-core-….svg#…">`)
      // odkazují na soubor, který u nás není → 404 v konzoli. Nic nezobrazují, zahodit.
      if (domNode.name === 'svg' && usesForeignSprite(domNode)) return <></>
      if (domNode.name === 'a') return replaceLink(domNode, options)
    },
  }
  return parse(html, options)
}
