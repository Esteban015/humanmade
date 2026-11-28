// Sonda puntual (INC4B-QA-02): estado de los logos de header/footer en rutas internas de la URL publica. Solo lectura.
import { chromium } from '@playwright/test'
const BASE = process.env.E2E_PUBLIC_URL
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
for (const r of ['/panel/comprador', '/mis-obras', '/marketplace']) {
  await p.goto(BASE + r)
  await p.waitForTimeout(4000)
  const i = await p.evaluate(() => [...document.querySelectorAll('header img, footer img')].map((x) => ({ s: x.currentSrc.split('/').pop(), ok: x.complete && x.naturalWidth > 0, w: x.getBoundingClientRect().width, disp: getComputedStyle(x).display })))
  console.log(r, JSON.stringify(i))
  await p.screenshot({ path: '../docs/qa/evidence/inc4b/public/probe' + r.replace(/\//g, '_') + '.png', clip: { x: 0, y: 0, width: 1440, height: 90 } })
}
await b.close()
