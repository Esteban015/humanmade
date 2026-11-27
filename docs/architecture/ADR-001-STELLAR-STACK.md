# ADR-001: stack Stellar para HumanMade P0

Estado: propuesto (para G1). Fecha: 2026-11-27. Evidencia y comparativas detalladas: `COMPONENT-REUSE.md`.

## Contexto
Hackathon Sin Coordenadas 2026, deadline 2026-11-28 23:59, ~1,5 días de implementación, solo testnet. P0: flujo de 13 pasos con pago real en testnet verificable, registro de licencia y negativos (versión/precio, duplicada, fondos, firma rechazada). Entorno Windows con Rust 1.100, Stellar CLI 30.0.1, Node 25 (falta el target `wasm32v1-none`).

## Decisión
1. **Contrato único `LicenseRegistry`** en Soroban (soroban-sdk 30.0.0): obras, consentimiento, versiones de términos, compra atómica y licencias. Constructor `__constructor(admin: Option<Address>, payment_token)`.
2. **Activo de pago: XLM nativo vía su SAC (SEP-41)**, dirección como parámetro del constructor; precios `i128` en stroops. Sin token propio.
3. **Estructura mínima, sin Scaffold**: `contracts/` (BC), `app/` (FE, Vite+React+TS), `scripts/stellar/` (BC). Bindings con `npx @stellar/stellar-sdk generate --contract-id <C...> --network testnet --output-dir app/src/contract` (el subcomando `stellar contract bindings typescript` está Deprecated en CLI 30.0.1; sigue como fallback).
4. **Wallet**: Stellar Wallets Kit 2.8.0 (módulo Freighter), fallback `@stellar/freighter-api` 6.x. SDK JS `@stellar/stellar-sdk` 17.4.0.
5. **Términos off-chain reconstruibles**: plantilla fija + campos on-chain -> JSON canónico -> SHA-256 almacenado on-chain. Sin backend.
6. **Anti duplicado por clave `(work_id, buyer, version)`**; protecciones de versión/precio/hash por parámetros en `purchase`.
7. **Persistent storage + TTL** de 90 días con umbral de 30, extensión en escrituras y funciones públicas de mantenimiento.
8. Comisión 3%, splits, desactivación, entrega privada, x402, passkeys: fuera de P0.

## Alternativas consideradas
| Alternativa | Por qué no |
|---|---|
| USDC testnet | Trustlines y faucet externo; más fallos en demo. Migrable por configuración |
| Escrow (Trustless Work) | P0 es pago atómico sin entrega diferida; añade contrato y dependencia |
| SoroSplits / Tributary | SoroSplits sin licencia verificable e inactivo; Tributary es Solana. Splits son P1 |
| Scaffold Stellar | Binario pre-1.0, plantilla grande, choque con el reparto de ownership; los bindings se obtienen con el CLI del js-stellar-sdk |
| Un contrato por obra (factory) | Más superficie y deploys; un registro único es suficiente |
| NFT por licencia | Excluido por el SPEC; la licencia es un registro, sin transferibilidad |
| Terms en IPFS/backend | Requiere infraestructura/cuenta; la reconstrucción determinista logra verificabilidad sin ella |
| Nonce del comprador contra duplicados | No cubre dos intentos con nonces distintos (justificación en CONTRACT-INTERFACE §7) |
| Eventos como fuente de verdad de licencias | Retención corta en RPC; el estado vive en storage |
| Contrato upgradeable / pausable (OZ) | No necesario en P0; admin sin poderes en v0.2 |

## Consecuencias
- (+) Cero instalaciones nuevas salvo el target wasm; todo el plan cabe en el plazo. Pago y licencia son atómicos por construcción de la invocación.
- (+) La interfaz v0.2 está congelada (FROZEN) y permite que BC y FE trabajen en paralelo con bindings generados.
- (-) Wizard del creador con 3 firmas; índices por clave de elemento con contador y consultas paginadas (v0.2, SEC-01; sustituyen a los `Vec<u64>` de v0.1); el contrato no verifica el hash de términos.
- (-) APIs verificadas contra documentación del SDK 29 (skill), no contra SDK 30: BC debe confirmar al compilar. Límites TTL de testnet no verificados.
- (-) XLM fluctúa y es testnet: no representa precios reales.
- (-) Wallets Kit v2 es reciente: mitigado con fallback.
- Reversibilidad: cambiar el activo = otro `payment_token` en el constructor (redeploy); agregar comisión = v0.3 de la interfaz.
- Límite explícito: un hash no prueba autoría y el contrato no impide usos posteriores no autorizados.
