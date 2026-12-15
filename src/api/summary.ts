// These elements are removed with their content, because it is not readable text.
const HIDDEN_ELEMENTS =
  /<(script|style|template|iframe|noscript|object|textarea|title)(?=[\s/>])[\s\S]*?(?:<\/\1\s*>|$)/gi
const COMMENTS = /<!--[\s\S]*?(?:-->|$)/g
const DECLARATIONS = /<[!?][^>]*>/g
// A ">" inside a quoted attribute does not end the tag.
const TAGS = /<\/?([a-z][a-z\d]*)(?:"[^"]*"|'[^']*'|[^'">])*>/gi
const BLOCK_TAG =
  /^(?:p|div|ul|ol|li|dl|dt|dd|h[1-6]|blockquote|pre|hr|table|tr|section|article|header|footer)$/i
const ENTITIES = /&(?:#(\d+)|#x([\da-f]+)|([a-z][a-z\d]*));/gi

const NAMED_ENTITIES = new Map([
  ['amp', '&'],
  ['lt', '<'],
  ['gt', '>'],
  ['quot', '"'],
  ['apos', "'"],
  ['nbsp', '\u00a0'],
  ['ndash', '–'],
  ['mdash', '—'],
  ['lsquo', '‘'],
  ['rsquo', '’'],
  ['ldquo', '“'],
  ['rdquo', '”'],
  ['laquo', '«'],
  ['raquo', '»'],
  ['hellip', '…'],
  ['bull', '•'],
  ['middot', '·'],
  ['deg', '°'],
  ['copy', '©'],
  ['reg', '®'],
  ['trade', '™'],
  ['aacute', 'á'],
  ['agrave', 'à'],
  ['acirc', 'â'],
  ['auml', 'ä'],
  ['aring', 'å'],
  ['aelig', 'æ'],
  ['ccedil', 'ç'],
  ['eacute', 'é'],
  ['egrave', 'è'],
  ['ecirc', 'ê'],
  ['euml', 'ë'],
  ['iacute', 'í'],
  ['ntilde', 'ñ'],
  ['oacute', 'ó'],
  ['ocirc', 'ô'],
  ['ouml', 'ö'],
  ['oslash', 'ø'],
  ['uacute', 'ú'],
  ['uuml', 'ü'],
  ['szlig', 'ß'],
  ['Eacute', 'É'],
  ['Auml', 'Ä'],
  ['Aring', 'Å'],
  ['Ouml', 'Ö'],
  ['Oslash', 'Ø'],
  ['Uuml', 'Ü'],
])

/** Returns null for zero, surrogates and numbers outside Unicode. */
function fromCodePoint(code: number): string | null {
  const isValid =
    code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff)
  return isValid ? String.fromCodePoint(code) : null
}

function decodeEntities(text: string): string {
  return text.replace(
    ENTITIES,
    (entity: string, decimal?: string, hex?: string, name?: string) => {
      if (decimal) return fromCodePoint(parseInt(decimal, 10)) ?? entity
      if (hex) return fromCodePoint(parseInt(hex, 16)) ?? entity
      return NAMED_ENTITIES.get(name ?? '') ?? entity
    },
  )
}

/**
 * Converts an HTML summary to plain text paragraphs.
 *
 * It works on the string only and never gives the HTML to the browser, so
 * nothing in it can run or load. The result is text, not safe HTML: render it
 * as a text node.
 */
export function summaryToParagraphs(html: string): string[] {
  const text = html
    .replace(COMMENTS, '')
    .replace(HIDDEN_ELEMENTS, '')
    .replace(DECLARATIONS, '')
    .replace(/\s+/g, ' ')
    .replace(TAGS, (_tag: string, name: string) => {
      if (name.toLowerCase() === 'br') return '\n'
      return BLOCK_TAG.test(name) ? '\n\n' : ''
    })

  // Entities are decoded last and once, so "&lt;b&gt;" stays visible text.
  return decodeEntities(text)
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/ *\n */g, '\n').trim())
    .filter((paragraph) => paragraph !== '')
}
