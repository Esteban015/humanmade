import { xdr } from '@stellar/stellar-sdk'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { listingScVal, readSimResult, sampleTerms, sampleWork, sc, type RpcMock } from './rpc-mock'

// Catalogo sintetico para el seam RPC (MOCK; nunca evidencia on-chain). Compartido por catalog.spec y catalog-layout.spec.
const here = path.dirname(fileURLToPath(import.meta.url))
export const ASSETS = JSON.parse(
  readFileSync(path.resolve(here, '..', '..', 'app', 'public', 'images', 'artworks', 'demo-assets.json'), 'utf8'),
) as Record<string, string | number>
export const ORIGINAL = String(ASSETS.originalSha256)

export type CatalogItem = { id: bigint; hash?: string; price?: bigint }

export function stubCatalog(rpc: RpcMock, items: CatalogItem[]): void {
  const l = items.map((i) =>
    listingScVal(
      sampleWork({ id: i.id, title: `Obra ${i.id}`, contentHash: i.hash ?? 'd'.repeat(64) }),
      sampleTerms({ workId: i.id, price: i.price ?? 100000000n }),
    ),
  )
  const max = items.reduce((m, i) => (i.id > m ? i.id : m), 0n)
  const byId = (id: unknown) => l[items.findIndex((i) => i.id === BigInt(id as number))]
  rpc.stubFns({
    work_count: () => readSimResult(sc.u64(max)),
    list_listings: () => readSimResult(xdr.ScVal.scvVec(l)),
    get_listing: (args) => readSimResult(byId(args[0])),
  })
}
