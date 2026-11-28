import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { xdr } from '@stellar/stellar-sdk'

/**
 * Eventos de diagnostico SINTETICOS (MOCK) para simular errores del contrato HumanMade con un codigo dado.
 * Base: el fixture REAL sim-purchase-self.json (#9 emitido por CC75...PTBV); solo se reemplaza el codigo de
 * ScError(Contract, N) por el pedido. El mismo classifyContractError de produccion los decodifica.
 * Nunca es evidencia on-chain: sirve para ejercitar el mapeo de mensajes de la UI.
 * (SDK 17: los tipos XDR exponen propiedades, no metodos.)
 */
const here = path.dirname(fileURLToPath(import.meta.url))
const base = JSON.parse(readFileSync(path.join(here, '..', 'fixtures', 'sim-purchase-self.json'), 'utf8')) as {
  result: { events: string[] }
}

export function hmErrorEvents(code: number): string[] {
  return base.result.events.map((b64) => {
    const ev: any = xdr.DiagnosticEvent.fromXDR(b64, 'base64')
    const topics: any[] = ev.event.body.v0.topics
    const idx = topics.findIndex((t) => t.type === 'scvError')
    if (idx < 0) return b64
    topics[idx] = xdr.ScVal.scvError(xdr.ScError.sceContract(code))
    return ev.toXDR('base64')
  })
}
