<p align="center">
  <img src="app/public/brand/logo-horizontal.svg" alt="HumanMade" width="260">
</p>

# HumanMade

> **Human creativity. Fair compensation.**
> _Tu creatividad. Tus condiciones. Tu recompensa._

**Autor:** [Esteban015](https://github.com/Esteban015) · **Repositorio:** https://github.com/Esteban015/humanmade
**Demo pública:** https://humanmade-bay.vercel.app (Stellar Testnet)
**Red:** Stellar Testnet (sin fondos reales) · **Versión:** v0.1.0-hackathon

## Descripción

HumanMade es una plataforma de consentimiento, licenciamiento y compensación para creadores humanos y organizaciones cuyos contenidos se usan en inteligencia artificial. Un creador registra una obra (solo su hash), declara derechos y consentimiento y publica condiciones versionadas con precio. Un comprador acepta una versión concreta de esas condiciones y paga: el pago y el registro de la licencia ocurren en una única transacción atómica en Stellar. Ambas partes obtienen un recibo verificable por terceros en un explorador público.

Es un MVP de hackathon que corre solo en **Stellar Testnet**.

## Problema

Los creadores y las organizaciones no tienen una forma simple de **declarar consentimiento y condiciones** para el uso de sus obras en IA y **cobrar** por ello con evidencia verificable por terceros. Las alternativas existentes son parciales: registros de opt-out sin pago, marketplaces centralizados o propiedad intelectual programable en otras cadenas (ver `docs/research/HUMANMADE-DIFFERENTIATION.md`).

## Propuesta de valor

- **Consentimiento explícito** del creador, registrado con fecha.
- **Aceptación de una versión concreta** de las condiciones y del precio: el contrato rechaza la compra si la versión, el precio o el hash esperado no coinciden.
- **Pago atómico con registro de licencia**: o ocurren ambos o ninguno.
- **Verificación pública**: cualquiera puede comprobar la transacción en Stellar Expert sin confiar en la plataforma.

No afirmamos ser pioneros: el diferenciador es el modelo de consentimiento y aceptación versionada, no el pago ni el marketplace.

## Público objetivo

- **Creadores individuales** de obras (ilustración, fotografía, música, escritura): caso de la demo, track Arte.
- **Compradores**: laboratorios, empresas de IA o curadores de datasets que necesitan una licencia con recibo verificable (en la demo se simula con otra wallet).
- **Organizaciones y comunidades** (visión, fuera del MVP): archivos y comunidades para los ejes Memoria y Territorio.

## Cómo funciona

```
Creador ──► Registra obra (hash) ──► Declara consentimiento ──► Publica términos v1 + precio
                                                                        │
Comprador ──► Elige la obra ──► Acepta la versión exacta ──► Paga ──► Licencia registrada ──► Verificación
                                                              (atómico)                       (Stellar Expert)
```

1. El creador conecta su wallet y registra la obra: el archivo se hashea (SHA-256) en el navegador y **nunca se sube**.
2. Declara derechos y consentimiento (incluido si permite el uso para entrenamiento de IA).
3. Publica los términos (JSON canónico reconstruible, con su hash) y el precio.
4. El comprador conecta otra wallet, revisa y acepta la versión exacta de los términos.
5. `purchase` transfiere el pago al creador y crea la licencia en la misma transacción.
6. Ambas partes consultan la licencia en la app (`/licencia/<id>`, «Mis licencias») y verifican la transacción en Stellar Expert.

## Capturas

| Landing | Marketplace |
|---|---|
| ![Landing](docs/assets/screenshots/landing.png) | ![Marketplace](docs/assets/screenshots/marketplace.png) |
| **Detalle de obra** | **Compra** |
| ![Detalle de obra](docs/assets/screenshots/work-detail.png) | ![Compra](docs/assets/screenshots/purchase.png) |
| **Verificación de licencia** | **Mis licencias** |
| ![Verificación](docs/assets/screenshots/verify.png) | ![Mis licencias](docs/qa/evidence/inc4a/mis-licencias-1440.png) |

## Arquitectura

```mermaid
flowchart LR
  U[Navegador<br/>React + Vite] -->|firma| W[Wallet Varial<br/>freighter-api]
  U -->|build / simulate / send| R[RPC Soroban Testnet]
  R --> C[Contrato LicenseRegistry<br/>soroban-sdk 30]
  C -->|token.transfer| S[SAC XLM nativo<br/>SEP-41]
  C -.eventos.-> R
  U -.enlace al hash.-> E[Stellar Expert Testnet]
```

No hay backend, base de datos ni servicio de archivos: el estado vive en el contrato y los términos se reconstruyen a partir de una plantilla fija más campos on-chain. Detalle en `docs/architecture/ARCHITECTURE.md`, interfaz del contrato en `docs/architecture/CONTRACT-INTERFACE.md` y decisión de stack en `docs/architecture/ADR-001-STELLAR-STACK.md`.

## Stack

| Capa | Tecnología |
|---|---|
| Contrato | Rust, `soroban-sdk` 30 (Soroban) |
| Frontend | React 19, Vite 8, TypeScript |
| Stellar | `@stellar/stellar-sdk` 17.4.0, `@stellar/freighter-api` 6.0.1 (usado con la wallet Varial) |
| Pruebas | Cargo (Rust), Vitest, Playwright |

## Integración Stellar / Soroban

- **Activo de pago:** XLM nativo mediante su Stellar Asset Contract (SAC, SEP-41): `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`. No se desplegó un token propio.
- **Pago atómico:** `purchase` invoca `token.transfer` del comprador al creador y registra la licencia en la misma transacción; si algo falla, nada se aplica. Las compras duplicadas y la autocompra las rechaza el contrato.
- **Eventos:** `work_registered`, `consent_declared`, `terms_published` y `license_purchased`.
- **TTL:** el contrato extiende la vida de la instancia y de las entradas persistentes (umbral ~30 días, extensión a ~90 días).

## Contrato desplegado

**Contract ID:** `CC75RHI4RO2QRIKXBHWB4ORQGV4V44HR75QEN5UHB5T6ENNE56GVPTBV`
[Ver en Stellar Expert](https://stellar.expert/explorer/testnet/contract/CC75RHI4RO2QRIKXBHWB4ORQGV4V44HR75QEN5UHB5T6ENNE56GVPTBV)

## Red

Stellar **Testnet** únicamente. RPC `https://soroban-testnet.stellar.org/`, passphrase `Test SDF Network ; September 2015`. No se usa mainnet ni fondos reales.

## Instalación y ejecución

Requisitos: Node.js y npm (si falla con una versión no LTS, usar Node 22 LTS). Para el contrato: Rust, target `wasm32v1-none` y Stellar CLI (ver `docs/SETUP.md`).

```bash
npm --prefix app ci
npm --prefix app run dev      # servidor de desarrollo
npm --prefix app test         # Vitest
npm --prefix app run build    # tsc -b + vite build
cargo test                    # tests del contrato (raíz del workspace)
```

No hay variables de entorno obligatorias: los valores por defecto de testnet están en `app/src/config/deployed.ts` (referencia opcional en `app/.env.example`).

**Playwright (e2e):** `npm --prefix e2e ci` y `npm --prefix e2e test` (usa el navegador del sistema; ver `e2e/`).

**Despliegue en Vercel:** Root Directory `app`, Build Command `npm run build`, Output Directory `dist` (`app/vercel.json` reescribe las rutas a `index.html`).

## Conectar Varial y obtener XLM de prueba

1. Instala la wallet **Varial** (antes Freighter) y crea o importa una cuenta de prueba.
2. En la wallet, cambia la red a **Testnet**.
3. Fondea la cuenta con **Friendbot** (https://friendbot.stellar.org/?addr=TU_DIRECCION_G...) o desde la herramienta de fondeo de la wallet.
4. Abre la app y pulsa «Conectar wallet». Nunca uses claves de mainnet ni compartas tu frase semilla.

## Evidencias on-chain (Testnet)

Formato: `https://stellar.expert/explorer/testnet/tx/<hash>`

| Evidencia | Hash | Ledger |
|---|---|---|
| Despliegue del contrato | [`cb6f7dcd...25e3c3`](https://stellar.expert/explorer/testnet/tx/cb6f7dcd8f6770dd73db0c1655c4ea8d2ee02cddbcc1f75d0cf1af972c25e3c3) | 5950754 |
| Carga del WASM | [`2fa60fc9...40d813`](https://stellar.expert/explorer/testnet/tx/2fa60fc9017e9c0aedafeed7df5a102c1c6af95fdc13a837fa1980f17a40d813) | 5950753 |
| Obra 3 «Colores de la Quebrada»: registro | [`5f1e92b7...a31630`](https://stellar.expert/explorer/testnet/tx/5f1e92b707cc986e24c0bd9acb2a56590ec27c12b4559dd58e5b48029ea31630) | 5959671 |
| Obra 3: consentimiento | [`7f942abd...91832e`](https://stellar.expert/explorer/testnet/tx/7f942abd73358de3e0b46d4160492bd37d1fe3b9101a4734be34d699a491832e) | 5959683 |
| Obra 3: publicación de términos | [`c3934c60...99c5a4b`](https://stellar.expert/explorer/testnet/tx/c3934c60aea725e2bd1d7496e05019b3b9f08b41d82934ccff1cdba0999c5a4b) | 5959706 |
| Compra de la licencia 3 (obra 2, 10 XLM) desde el frontend, firmada por el usuario con Varial | [`6039b79b...ce561937`](https://stellar.expert/explorer/testnet/tx/6039b79b18567a749dbe7568782d8078ea0f9b260244a03bc14f0889ce561937) | 5958001 |

Contrato: [Stellar Expert](https://stellar.expert/explorer/testnet/contract/CC75RHI4RO2QRIKXBHWB4ORQGV4V44HR75QEN5UHB5T6ENNE56GVPTBV). Detalle y conciliación al stroop en `docs/deployment/TESTNET-DEPLOYMENT.md`, `docs/deployment/testnet-evidence.json` y `docs/qa/INC3-TEST-REPORT.md`.

## Resultados de QA

| Prueba | Resultado |
|---|---|
| Rust (contrato) | 75/75 |
| Vitest | 414 PASS / 9 SKIP |
| Playwright (7 viewports) | 811 PASS / 0 FAIL / 13 SKIP / 0 flaky (6 xfail documentan el defecto menor D-4A-07) |
| `npm audit` | 0 vulnerabilidades |

La revisión de seguridad y de calidad fue realizada por **agentes de IA y no constituye una auditoría profesional**. Informes en `docs/qa/` y `docs/security/`.

## Limitaciones

- Los pagos usan XLM de prueba **sin valor real**.
- HumanMade registra declaraciones de derechos, consentimiento, condiciones y pagos, pero **no certifica legalmente la autoría ni hace cumplir licencias fuera de la plataforma**. Un hash no prueba autoría.
- El MVP **no almacena ni entrega archivos originales**: solo se registran hashes.
- La obra 3 «Colores de la Quebrada» es una imagen **generada con IA** usada como demostración; no es prueba de creatividad humana.
- Cobertura de pruebas incompleta: TC-86 parcial; W-11, W-12, W-13 y PN-05 no ejecutados; todavía no hay tester externo.
- Wallet: se usa el SDK `@stellar/freighter-api` 6.0.1 (no migrado al nuevo SDK de Varial).
- La validez jurídica de la licencia on-chain no está evaluada.

## Roadmap

Cerrado: contrato Soroban, despliegue en testnet, marketplace y compra, paneles y marca, QA y revisión de seguridad. Pendiente: despliegue público y entrega. Visión posterior: reparto entre colaboradores, desactivación de nuevas adquisiciones, entrega privada de contenidos autorizados y verificación de humanidad. Detalle en `docs/ROADMAP.md`.

## Hackathon

Proyecto presentado a **Sin Coordenadas 2026** (la página oficial se titula «Hackathon FLAT 2026 · BAF × Stellar»). Track principal: **Arte**; secundarios: **Memoria** y **Territorio**. La entrega se realiza en Apex.

## Licencia

**Licencia de software:** pendiente de definición por el autor (sin licencia por ahora: todos los derechos reservados).
Las notas de la versión están en `docs/RELEASE-NOTES.md`.
