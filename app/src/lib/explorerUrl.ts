// Unico modulo que construye URLs externas (guia INC3 sec. 12). Devuelve null si el formato falla.
import { StrKey } from '@stellar/stellar-sdk'

const BASE = 'https://stellar.expert/explorer/testnet/'

export const explorerUrl = {
  tx(value: string): string | null {
    // Estricto (DEF-LINK-1): solo hex en minusculas; la entrada NO se normaliza antes de validar.
    return typeof value === 'string' && /^[0-9a-f]{64}$/.test(value) ? `${BASE}tx/${value}` : null
  },
  contract(value: string): string | null {
    return typeof value === 'string' && StrKey.isValidContract(value) ? `${BASE}contract/${value}` : null
  },
  account(value: string): string | null {
    return typeof value === 'string' && StrKey.isValidEd25519PublicKey(value) ? `${BASE}account/${value}` : null
  },
}

/**
 * Unico enlace externo no-explorador permitido: pagina oficial de Varial (anteriormente Freighter), constante validada
 * sin entrada del usuario. Verificada: https://www.freighter.app/ responde 301 a https://varialwallet.com/, que enlaza
 * a las tiendas de extensiones y al repositorio stellar/freighter.
 */
export const VARIAL_URL = 'https://varialwallet.com/'
