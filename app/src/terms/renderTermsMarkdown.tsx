// Renderer de Markdown propio (INC4A-UX-SPEC 5.2): solo crea elementos React a partir de texto, asi que React
// escapa todo (no hay HTML arbitrario, ni enlaces, ni autolinks). La fidelidad por bytes la conserva el <pre>
// "Texto exacto verificado": este renderer solo afecta la presentacion.
import type { ReactNode } from 'react'
import { parseTermsMarkdown, type Block, type Inline } from './termsMarkdown'

function inline(nodes: Inline[]): ReactNode[] {
  return nodes.map((n, i) => {
    switch (n.k) {
      case 'text':
        return n.v
      case 'code':
        return <code key={i}>{n.v}</code>
      case 'b':
        return <strong key={i}>{inline(n.c)}</strong>
      case 'i':
        return <em key={i}>{inline(n.c)}</em>
    }
  })
}

function block(b: Block, i: number): ReactNode {
  switch (b.k) {
    case 'h': {
      // El h1 de la pagina es el titulo de la obra: los encabezados del documento arrancan en h3.
      const H = (['h3', 'h3', 'h4'] as const)[b.level - 1]
      return <H key={i} className={`md-h${b.level}`}>{inline(b.c)}</H>
    }
    case 'p':
      return <p key={i}>{inline(b.c)}</p>
    case 'ul':
      return (
        <ul key={i}>
          {b.items.map((it, j) => (
            <li key={j}>{inline(it)}</li>
          ))}
        </ul>
      )
    case 'ol':
      return (
        <ol key={i}>
          {b.items.map((it, j) => (
            <li key={j}>{inline(it)}</li>
          ))}
        </ol>
      )
  }
}

export function renderTermsMarkdown(text: string): ReactNode[] {
  return parseTermsMarkdown(text).map(block)
}
