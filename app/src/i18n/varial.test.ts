// Nombre visible de la wallet: "Varial (anteriormente Freighter)" en la instalacion; "Varial" en el resto.
import { describe, expect, it } from 'vitest'
import { t } from '.'
import { es } from './es'
import { VARIAL_URL } from '../lib/explorerUrl'

describe('wallet: nombre visible Varial', () => {
  it('instalacion usa la forma larga', () => {
    expect(t('wallet.install')).toBe('Instalar Varial (anteriormente Freighter)')
    expect(t('wallet.notInstalled')).toContain('Varial (anteriormente Freighter)')
  })
  it('ningun otro texto de UI menciona Freighter, salvo la aclaracion "anteriormente Freighter"', () => {
    for (const [k, v] of Object.entries(es)) {
      const stripped = v.replaceAll('(anteriormente Freighter)', '')
      expect(stripped, k).not.toMatch(/freighter/i)
    }
  })
  it('enlace de instalacion: https fijo al dominio oficial de Varial', () => {
    expect(VARIAL_URL).toBe('https://varialwallet.com/')
  })
})
