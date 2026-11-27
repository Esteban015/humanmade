import { shortAddress } from '../lib/hex'
import { ExplorerLink } from './ExplorerLink'

/** Cuenta abreviada (G...XXXXXX) enlazada al explorador de testnet; la direccion completa queda para lectores de pantalla. */
export function AddressChip({ address }: { address: string }) {
  return (
    <span className="chip" title={address}>
      <ExplorerLink kind="account" value={address}>
        {shortAddress(address)}
      </ExplorerLink>
    </span>
  )
}
