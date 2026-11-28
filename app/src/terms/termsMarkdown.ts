// Analizador minimo de Markdown para los terminos (INC4A-UX-SPEC 5.2). Solo produce estructuras de datos:
// nunca HTML. Soporta #..### , parrafos, listas (- y 1.), **negrita**, *cursiva* y `codigo`.
// Todo lo demas (HTML, enlaces, imagenes, tablas, citas, marcadores sin cerrar) queda como texto literal.

export type Inline = { k: 'text'; v: string } | { k: 'b'; c: Inline[] } | { k: 'i'; c: Inline[] } | { k: 'code'; v: string }

export type Block =
  | { k: 'h'; level: 1 | 2 | 3; c: Inline[] }
  | { k: 'p'; c: Inline[] }
  | { k: 'ul'; items: Inline[][] }
  | { k: 'ol'; items: Inline[][] }

const MAX_DEPTH = 3

export function parseInline(s: string, depth = 0): Inline[] {
  const out: Inline[] = []
  let buf = ''
  const flush = () => {
    if (buf) out.push({ k: 'text', v: buf })
    buf = ''
  }
  let i = 0
  while (i < s.length) {
    const ch = s[i]
    if (ch === '`') {
      const j = s.indexOf('`', i + 1)
      if (j > i + 1) {
        flush()
        out.push({ k: 'code', v: s.slice(i + 1, j) })
        i = j + 1
        continue
      }
    } else if (ch === '*' && s[i + 1] === '*' && depth < MAX_DEPTH) {
      const j = s.indexOf('**', i + 2)
      if (j > i + 2) {
        flush()
        out.push({ k: 'b', c: parseInline(s.slice(i + 2, j), depth + 1) })
        i = j + 2
        continue
      }
      buf += '**' // marcador sin cerrar: literal (no se reinterpreta como cursiva)
      i += 2
      continue
    } else if (ch === '*' && s[i + 1] !== '*' && s[i + 1] !== undefined && !/\s/.test(s[i + 1]) && depth < MAX_DEPTH) {
      let j = s.indexOf('*', i + 1)
      while (j !== -1 && s[j + 1] === '*') j = s.indexOf('*', j + 2)
      if (j > i + 1) {
        flush()
        out.push({ k: 'i', c: parseInline(s.slice(i + 1, j), depth + 1) })
        i = j + 1
        continue
      }
    }
    // Marcador sin cerrar (o caracter normal): se conserva como texto.
    buf += ch
    i++
  }
  flush()
  return out
}

const HEADING = /^(#{1,3})[ \t]+(.+?)[ \t]*$/
const UL = /^[ \t]*[-*][ \t]+(.*)$/
const OL = /^[ \t]*\d+[.)][ \t]+(.*)$/

export function parseTermsMarkdown(text: string): Block[] {
  const lines = text.replace(/\r\n?/g, '\n').split('\n')
  const blocks: Block[] = []
  let para: string[] = []
  let list: { kind: 'ul' | 'ol'; items: string[] } | null = null
  const flushPara = () => {
    if (para.length) blocks.push({ k: 'p', c: parseInline(para.join(' ')) })
    para = []
  }
  const flushList = () => {
    if (list) blocks.push({ k: list.kind, items: list.items.map((x) => parseInline(x)) })
    list = null
  }
  for (const line of lines) {
    if (line.trim() === '') {
      flushPara()
      flushList()
      continue
    }
    const h = HEADING.exec(line)
    if (h) {
      flushPara()
      flushList()
      blocks.push({ k: 'h', level: h[1].length as 1 | 2 | 3, c: parseInline(h[2]) })
      continue
    }
    const ul = UL.exec(line)
    const ol = ul ? null : OL.exec(line)
    const item = ul ?? ol
    if (item) {
      flushPara()
      const kind = ul ? 'ul' : 'ol'
      if (list && list.kind !== kind) flushList()
      list ??= { kind, items: [] }
      list.items.push(item[1])
      continue
    }
    if (list) flushList()
    para.push(line.trim())
  }
  flushPara()
  flushList()
  return blocks
}
