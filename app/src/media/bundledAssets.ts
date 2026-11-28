// Lectura de demo-assets.json en BUILD (opcion (a) de la spec 4.5): el archivo se queda en public/images/artworks/
// y el bundle usa una copia congelada. Se importan solo las claves necesarias (el resto no entra al bundle).
import { contractId, network, originalSha256, preview, previewSha256, workId } from '../../public/images/artworks/demo-assets.json'
import { getConfigResult } from '../config'
import { TESTNET_PASSPHRASE } from '../config/network'
import { parseDemoAssets, resolvePreview, type DemoAssets } from './demoAssets'

export const DEMO_ASSETS: DemoAssets | null = parseDemoAssets({ network, contractId, workId, originalSha256, previewSha256, preview })

/** Vista previa de una obra con la config validada de la app. Sin config valida no hay imagen. */
export function previewForWork(work: { id: bigint; content_hash: Uint8Array }): { src: string } | null {
  const cfg = getConfigResult()
  if (!cfg.ok) return null
  return resolvePreview({
    appNetwork: cfg.config.networkPassphrase === TESTNET_PASSPHRASE ? 'testnet' : 'other',
    appContractId: cfg.config.contractId,
    workId: work.id,
    contentHash: work.content_hash,
    assets: DEMO_ASSETS,
  })
}

/** true si la obra tiene vista previa valida (para etiquetas y para ordenar la landing). */
export const hasPreview = (work: { id: bigint; content_hash: Uint8Array }): boolean => previewForWork(work) !== null
