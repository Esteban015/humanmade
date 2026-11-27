# Reutilización de componentes, activo de pago y bootstrap (INC0B-SA-01)

Fecha: 2026-11-27. Alcance: decisiones independientes del SPEC. La arquitectura definitiva (ARCHITECTURE, DATA-MODEL, CONTRACT-INTERFACE, ADR) se hace después del Product SPEC.
Etiquetas: **[E]** evidencia verificada hoy (comando o API), **[H]** hipótesis, **[R]** recomendación.

## 1. Entorno (comandos reales, 2026-11-27)

| Herramienta | Salida real | Estado |
|---|---|---|
| rustup | `rustup 1.29.3 (edbc831ce 2026-11-02)` | OK |
| rustc | `rustc 1.100.0 (0ef1bc386 2026-11-09)` | OK (docs piden >= 1.84) |
| cargo | `cargo 1.100.0 (3acc79c0c 2026-11-05)` | OK |
| stellar CLI | `stellar 30.0.1 (f2a7b741...)`, `stellar-xdr 30.0.0` | OK |
| node / npm | `v25.9.0` / `11.12.1` | OK (Node 25 es versión "Current", no LTS; ver riesgo R3) |
| git | `git version 2.52.0.windows.1` | OK |
| Targets rustup instalados | solo `x86_64-pc-windows-msvc` | **FALTA `wasm32v1-none`** |
| Redes en `stellar network ls` | futurenet, local, mainnet, testnet | testnet: `https://soroban-testnet.stellar.org/`, passphrase `Test SDF Network ; September 2015` |
| Plugin `stellar scaffold` | `error: unrecognized subcommand 'scaffold'` | No instalado |

[E] El bloqueo B2 del Inc 0A (Rust y Stellar CLI ausentes) ya no existe: ambos están instalados. Solo falta el target wasm (un comando, ver `docs/SETUP.md`).

## 2. Tabla de reutilización

Licencias y fechas verificadas hoy vía API de GitHub y `npm view` [E]. "No verificada" = no hay licencia detectable.

| Componente | Uso propuesto | Mantenimiento (último release / push) | Licencia | Decisión |
|---|---|---|---|---|
| **Stellar Asset Contract (SAC) / SEP-41** | Activo de pago: el contrato llama `token::Client::transfer(buyer, creator, amount)` sobre el SAC de XLM. Sin token propio | Parte de la plataforma (Protocolo) | n/a (protocolo) | **Reutilizar** (obligatorio) |
| **soroban-sdk** (rs-soroban-sdk) | Contrato `LicenseRegistry` | v30.0.0, 2026-11-24 | Apache-2.0 | **Reutilizar**. Fijar la versión exacta en `Cargo.toml` [H: coincide con CLI 30.x] |
| **Patrón `require_auth`** (guía oficial smart-contracts/development) | `creator.require_auth()` en registrar/definir condiciones; `buyer.require_auth()` en comprar; el `transfer` del SAC exige la auth del comprador dentro de la misma invocación (atomicidad por la transacción) | Skill `stellar-dev:smart-contracts` | Apache-2.0 (docs) | **Reutilizar** |
| **soroban-examples** (auth, token, atomic_swap) | Referencia de código; no se copia lógica | v23.0.0, 2025-09-08 (push 2026-11-26) | Apache-2.0 | **Reutilizar como referencia**. Ojo: el último tag es de v23, contrastar patrones con SDK 30 |
| **@stellar/stellar-sdk** (JS) | Construir/simular/enviar invocaciones, `rpc.Server`, `Asset.contractId` | 17.4.0, 2026-10-25 | Apache-2.0 | **Reutilizar** |
| **Stellar Wallets Kit** (`@creit.tech/stellar-wallets-kit`) | Conexión multi-wallet y firma | 2.8.0, 2026-10-28 (push 2026-11-20) | MIT | **Reutilizar** (ver 2.1) |
| **Freighter API** (`@stellar/freighter-api`) | Alternativa directa de un solo wallet | 6.0.1 (npm); app Freighter 5.53.1, 2026-11-25. La doc oficial hoy lo llama "Varial (formerly Freighter)" | Apache-2.0 | **No como dependencia directa**; queda cubierto vía Wallets Kit |
| **Stellar CLI** | Build, deploy, invoke, identidades testnet | v30.0.1, 2026-11-03 | Apache-2.0 | **Reutilizar** |
| **SoroSplits** (findolor/sorosplits) | Patrón de split P1 | Último push 2024-10-20 (inactivo) | **No verificada**: la API de GitHub no devuelve licencia y no hay archivo LICENSE en el repo | **No reutilizar código**. P1: reimplementar el split (lista de `(Address, bps)`, ~20 líneas, suma 10000 bps, resto al primer receptor) citando el patrón. Sin licencia clara no se copia |
| **Tributary Protocol** (tributary-so/tributary) | Pagos recurrentes | Push 2026-11-23, MIT | MIT | **No reutilizar**: [E] su descripción dice "Solana-based" (suscripciones en Solana). No aplica a Stellar ni a un pago único por licencia |
| **Stellar Scaffold** (stellar-scaffold/cli) | Generador full-stack | stellar-scaffold-cli v0.0.34, 2026-10-25 (push 2026-11-06) | Apache-2.0 | **No reutilizar ahora** (ver sección 4) |
| **Trustless Work (escrow)** | Escrow por hitos | no evaluado hoy | no verificada | **No reutilizar**: P0 es pago atómico sin escrow; no hay entrega diferida que justifique escrow |
| **Passkeys / smart wallets, x402, MPP, SDP** | Onboarding sin XLM, pago por consulta | docs oficiales | docs | **Fuera del P0**. Candidatos P1+/pitch, no se diseñan ahora |

Notas:
- OpenZeppelin Stellar Contracts (visible en Raven como skill) no se necesita en P0: no hay token propio ni upgrade/pausa requeridos. [R] No agregar dependencia.
- Conflicto de fuente a tener en cuenta: la guía de assets dice "Freighter"; la doc oficial de hoy lo titula "Varial Wallet (formerly Freighter)". Wallets Kit evita acoplarse al nombre.

### 2.1 Wallets Kit vs Freighter API
[R] **Stellar Wallets Kit** con módulo Freighter habilitado: una sola API (`openModal`, `signTransaction`), permite probar con otras wallets si Freighter falla en la demo, MIT y mantenido (push hace 7 días). Costo: una dependencia npm más (v2.x; el FE debe leer su README para el API de v2, no usar ejemplos de v1) [H]. Freighter API directo es la alternativa mínima si el Kit diera problemas de bundling con Vite.

## 3. Activo de pago testnet

Opciones: (A) XLM nativo vía su SAC, (B) USDC de prueba.

| Criterio | A: XLM nativo (SAC) | B: USDC testnet |
|---|---|---|
| Trustline | No necesita [E: doc de activos, "Native (XLM): no trustline needed"] | Necesita `changeTrust` para comprador y creador (pasos extra, fallos posibles en demo) |
| Fondeo | Friendbot gratis (10.000 XLM testnet) ("Free via Friendbot" en docs/networks [E]) | Requiere faucet de Circle o un emisor propio [H: no verificado hoy] |
| SAC id testnet | `stellar contract id asset --asset native --network testnet` produjo `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` [E, derivación local determinista; **no consultado on-chain**, BC debe confirmarlo con una invocación `symbol`/`balance`] | Id depende del emisor elegido; no verificado |
| Decimales | 7 (stroops; 1 XLM = 10_000_000) | 7 en SAC |
| Dependencias externas | Ninguna | Faucet externo |
| Realismo del pitch | Menor (el precio fluctúa) | Mayor (estable) |

[R] **XLM nativo vía SAC** como activo único del P0. Motivo: cero trustlines, fondeo por Friendbot, cero dependencias externas, menor riesgo con 1 día de plazo. El contrato recibe el `asset` (Address del SAC) como parámetro de inicialización, de modo que pasar a USDC es un cambio de configuración, no de código. Los precios se expresan en stroops (`i128`). Es **XLM de testnet, sin valor monetario**; la UI debe rotularlo "Testnet, sin valor real".
[H] Para el pitch se puede mostrar el precio en una etiqueta "~USD" ficticia; no hacerlo salvo que el SPEC lo pida.

## 4. Scaffold vs estructura mínima

[E] Scaffold Stellar es un plugin del CLI (`stellar scaffold init`, requiere instalar `stellar-scaffold-cli`, v0.0.x) que genera `contracts/`, `packages/` (clientes TS auto-generados) y `src/` (React) y sus prerequisitos son Rust, Node y Stellar CLI (doc oficial). Hoy `stellar scaffold` no está instalado.

| | Scaffold | Mínima (React/Vite + workspace Rust + CLI) |
|---|---|---|
| Instalaciones nuevas | 1 binario (`cargo install` compilado desde fuente: minutos en Windows, necesita toolchain MSVC) [H] | 0 (solo el target wasm) |
| Dependencias que arrastra | Plantilla completa (React, routers, componentes de ejemplo, contratos de ejemplo, scripts de entorno) [H] | Solo las elegidas: vite, react, stellar-sdk, wallets-kit, vitest |
| Versión | 0.0.34 (pre-1.0, cambios frecuentes) | n/a |
| Riesgo en Windows | Medio: compilación desde fuente, scripts de shell/watchers [H] | Bajo |
| Ownership | Colisiona con `app/`, `contracts/`, `Cargo.toml` de distintos dueños | Respeta el reparto de CLAUDE.md |
| Ganancia | Clientes TS generados | Se obtiene igual con `npx @stellar/stellar-sdk generate` (CLI del js-stellar-sdk; `stellar contract bindings typescript` está Deprecated en CLI 30.0.1) [E] |

[R] **Estructura mínima.** Con el CLI ya instalado, Scaffold agrega un binario pre-1.0, una plantilla grande que habría que podar y fricción con el reparto de archivos, a cambio de lo que `contract bindings typescript` ya da. Si el usuario insistiera en Scaffold: generarlo en un directorio temporal fuera del repo (por ejemplo `C:\tmp\scaffold-probe`), revisar, y copiar solo archivos sueltos a `app/` y `contracts/` por tarea del orquestador, nunca sobre el repo.

Estructura propuesta (sin crear):
```
contracts/            # workspace Rust (BC): Cargo.toml raíz de workspace, contracts/license-registry
scripts/stellar/      # deploy/invoke testnet (BC)
app/                  # Vite + React + TS (FE)
```

## 5. Estrategia de deploy

Contrato (testnet, Stellar CLI) [propuesto; nada ejecutado]:
1. `stellar keys generate hm-deployer --network testnet --fund` crea la identidad y la fondea con Friendbot. Las claves quedan en el config del CLI del usuario, nunca en el repo (el hook bloquea leer claves; usar solo `stellar keys address hm-deployer`). Idem `hm-creator` y `hm-buyer` para pruebas.
2. `stellar contract build` (genera `.wasm` en `target/wasm32v1-none/release/`).
3. `stellar contract deploy --wasm <ruta> --source-account hm-deployer --network testnet` devuelve el contract id; BC lo registra en un archivo de despliegue sin secretos (p. ej. `scripts/stellar/deployments/testnet.json`).
4. [Corregido en INC0B-SA-02] No hay `init` separado: el constructor corre en el deploy, así que el paso 3 pasa los argumentos tras `--`: `stellar contract deploy --wasm <ruta> --source-account hm-deployer --network testnet -- --payment_token CDLZ...GCYSC` (más `--admin <G...>` opcional). Ver `CONTRACT-INTERFACE.md` v0.2.
5. Bindings para el FE: `npx @stellar/stellar-sdk generate --contract-id <C...> --network testnet --output-dir app/src/contract --overwrite` (o `--wasm target/wasm32v1-none/release/license_registry.wasm` [H: ruta de salida según el workspace]) [E: README js-stellar-sdk]; el subcomando `stellar contract bindings typescript` (CLI 30.0.1) está Deprecated pero sigue disponible como alternativa [E: `--help`, BC].
- Despliegue temprano: subir un contrato "hello" mínimo hoy para validar toda la cadena (identidad, friendbot, build, deploy) antes de que exista el SPEC. [R] Pedirlo a BC como smoke.
- Riesgo: Friendbot y el RPC público de testnet pueden estar limitados o caídos; repetir con reintentos. El hook pide confirmación para RPC no testnet (el RPC testnet de la tabla es el permitido).

Frontend estático (sin desplegar nada): `vite build` produce `app/dist`. Opciones por orden de simplicidad [R]:
1. **GitHub Pages** vía GitHub Actions (QA ya es dueño de `.github/workflows/`), sin secretos; requiere `base` correcto en Vite.
2. **Vercel/Netlify** (deploy desde repo o CLI), más rápido, pero requiere cuenta/token del usuario.
3. Demo local con `vite preview` como respaldo para el video del hackathon.
El FE lee contract id y red de variables `VITE_*` públicas (no secretos). Freighter/Wallets Kit exigen contexto seguro (HTTPS o localhost).

## 6. Riesgos
- R1: el id del SAC XLM es derivación local, falta confirmarlo on-chain (BC en el smoke).
- R2: sin target wasm no se puede compilar; bloqueo trivial pero previo a todo (usuario ejecuta un comando).
- R3: Node 25 no es LTS; algunas dependencias podrían no declarar soporte. [H] Si Vite/Vitest/Playwright dieran problemas, usar Node 22 LTS (instalación de SO: decide el usuario).
- R4: Wallets Kit v2 es reciente en API; riesgo de integración en horas finales. Mitigación: fallback a `@stellar/freighter-api` 6.x.
- R5: SoroSplits sin licencia verificable: no copiar código.
- R6: soroban-examples tiene tag v23 frente a SDK 30; las APIs pueden diferir.

## 7. Fuentes
- Install CLI: https://developers.stellar.org/docs/tools/cli/install-cli
- Setup (target wasm): https://developers.stellar.org/docs/build/smart-contracts/getting-started/setup
- Scaffold: https://developers.stellar.org/docs/tools/scaffold-stellar
- Redes/Friendbot: https://developers.stellar.org/docs/networks
- SAC deploy/id: https://developers.stellar.org/docs/tools/cli/cookbook/deploy-stellar-asset-contract
- Wallet Kit: https://developers.stellar.org/docs/tools/developer-tools/wallets
- Licencias/releases: API de GitHub (stellar/rs-soroban-sdk, stellar/soroban-examples, stellar/js-stellar-sdk, stellar/stellar-cli, Creit-Tech/Stellar-Wallets-Kit, stellar/freighter, stellar-scaffold/cli, tributary-so/tributary, findolor/sorosplits) y `npm view` (@stellar/stellar-sdk 17.4.0 Apache-2.0; @creit.tech/stellar-wallets-kit 2.8.0 MIT; @stellar/freighter-api 6.0.1 Apache-2.0), consultados 2026-11-27.
