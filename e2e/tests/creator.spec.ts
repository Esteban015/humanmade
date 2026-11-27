import { test, expect, TAGS } from '../support/fixtures'
import { installWalletMock } from '../support/wallet-mock'
import { ACCOUNTS } from '../support/env'
import { ROUTES } from '../support/routes'

// Flujo del creador: registrar -> consentir -> publicar (US-02..US-05). Todo [MOCK]: wallet mock +
// stubs de RPC. Dependen de FE-02/FE-03. El flujo real firmado es S3-R-05 (manual).
// Usar archivos ALEATORIOS por corrida (QA-15): (owner, hash) es unico on-chain.

test.describe('Registro, consentimiento y publicacion', () => {
  test.beforeEach(async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.creator })
  })

  test.fixme('S3-R-01 SHA-256 local: el archivo no se sube (TC-71)', TAGS.mock, async ({ page, rpc }) => {
    // Seleccionar archivo aleatorio; esperar register-hash == sha256 calculado en el test;
    // inspeccionar page.on('request'): ninguna peticion contiene los bytes; solo RPC de testnet.
    void page; void rpc
  })
  test.fixme('S3-R-02 registrar con firma OK: obra registrada y hash de tx visibles', TAGS.mock, async () => {})
  test.fixme('S3-R-03 DuplicateContent #3: mensaje claro, sin hash ni cobro (TC-74a)', TAGS.mock, async () => {})
  test.fixme('S3-R-04 limites en bytes: titulo 101 bytes, descripcion 281, multibyte; valida antes de simular (#14)', TAGS.mock, async () => {})

  test.fixme('S3-C-01 publicar deshabilitado sin declarar derechos (TC-73a)', TAGS.mock, async ({ page }) => {
    await page.goto(ROUTES.publish)
    await expect(page.getByTestId('publish-submit')).toBeDisabled()
    await page.getByTestId('consent-rights').check()
    await expect(page.getByTestId('publish-submit')).toBeEnabled()
  })
  test.fixme('S3-C-02 avisos US-17 visibles: "un hash no prueba autoria" y los otros dos (TC-52/70)', TAGS.mock, async () => {})
  test.fixme('S3-C-03 ConsentRequired #5 mapeado: "Debes declarar que tienes los derechos..."', TAGS.mock, async () => {})
  test.fixme('S3-P-01 precio 0, vacio, negativo y no numerico rechazados antes de firmar (TC-42/43)', TAGS.mock, async () => {})
  test.fixme('S3-P-02 publicar usa hm-license-template-1, valida su sha256 y expected_version = current_version + 1', TAGS.mock, async () => {})
  test.fixme('S3-P-03 NotOwner #6: "Conecta la cuenta titular"', TAGS.mock, async () => {})
  test.fixme('S3-P-04 StaleVersion #17: "Recarga y vuelve a publicar"', TAGS.mock, async () => {})
  test.fixme('S3-P-05 obra registrada y no publicada no aparece en el marketplace (TC-73b)', TAGS.mock, async () => {})
})
