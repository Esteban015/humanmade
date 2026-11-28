import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { renderTermsMarkdown } from './renderTermsMarkdown'
import { parseTermsMarkdown } from './termsMarkdown'

const html = (md: string) => renderToStaticMarkup(<div>{renderTermsMarkdown(md)}</div>)

describe('renderTermsMarkdown: subconjunto soportado', () => {
  it('encabezados, parrafos, listas, negrita, cursiva y codigo', () => {
    const h = html('# Titulo\n\n## Seccion\n\nTexto **fuerte** y *suave* con `codigo`.\n\n- uno\n- dos\n\n1. a\n2. b')
    expect(h).toContain('<h3 class="md-h1">Titulo</h3>')
    expect(h).toContain('<strong>fuerte</strong>')
    expect(h).toContain('<em>suave</em>')
    expect(h).toContain('<code>codigo</code>')
    expect(h).toContain('<ul><li>uno</li><li>dos</li></ul>')
    expect(h).toContain('<ol><li>a</li><li>b</li></ol>')
  })
  it('renderiza la plantilla real sin perder texto', () => {
    const md = readFileSync('public/terms/hm-license-template-1.md', 'utf8')
    const h = html(md)
    expect(h).toContain('Licencia HumanMade, plantilla 1')
    expect(h).toContain('<strong>declarada por el titular</strong>')
    expect(h).toContain('Aviso legal')
  })
})

describe('renderTermsMarkdown: entradas hostiles', () => {
  it('<script> sale como texto escapado', () => {
    const h = html('Hola <script>alert(1)</script>')
    expect(h).not.toContain('<script')
    expect(h).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
  })
  it('<img onerror> sale como texto, sin elemento img', () => {
    const h = html('<img src=x onerror=alert(1)>')
    expect(h).not.toContain('<img')
    expect(h).toContain('&lt;img src=x onerror=alert(1)&gt;')
  })
  it('enlaces javascript: no se convierten en <a>', () => {
    const h = html('[clic](javascript:alert(1)) y <a href="javascript:alert(1)">x</a> y javascript:alert(1)')
    expect(h).not.toContain('<a')
    expect(h).toContain('[clic](javascript:alert(1))')
  })
  it('imagenes Markdown y autolinks quedan literales', () => {
    const h = html('![x](data:text/html,hola) <autolink-evil>')
    expect(h).not.toContain('<img')
    expect(h).not.toContain('<a')
  })
  it('** sin cerrar se conserva literal y no rompe', () => {
    const h = html('texto **sin cerrar y `tampoco y *nada')
    expect(h).toContain('**sin cerrar')
    expect(h).not.toContain('<strong')
    expect(h).toContain('*nada')
  })
  it('no descarta texto desconocido (tablas, citas, h4)', () => {
    const h = html('| a | b |\n|---|---|\n\n> cita\n\n#### cuatro')
    expect(h).toContain('| a | b |')
    expect(h).toContain('&gt; cita')
    expect(h).toContain('#### cuatro')
  })
  it('anidacion acotada: no lanza', () => {
    expect(() => parseTermsMarkdown('**' + '**a'.repeat(200) + '**')).not.toThrow()
  })
})
