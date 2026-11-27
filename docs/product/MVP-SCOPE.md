# HumanMade: alcance MVP (hackathon)

Deadline: 2026-11-28 23:59 (hora de Argentina), entrega en Apex [E, sitio oficial]. Ventana de implementación: ~1,5 días.

## Dentro (P0)
- Flujo de 13 pasos (SPEC §8) = US-01 a US-12.
- Negativos clave: US-13 (versión/precio), US-14 (duplicada), US-15 (fondos), US-16 (firma rechazada).
- Avisos legales/testnet (US-17) y prueba con tercero (US-18).

## Fuera
P1: splits, desactivación, entrega privada, mejoras visuales. Excluidos: x402, agentes autónomos, multisig avanzado, ZK, NFTs innecesarios, token propio, entrenamiento de modelos, mainnet, disputas.

## Supuestos
- [H] Testnet basta para "algo real en Stellar"; las bases leídas no lo confirman. Confirmar con organizadores hoy.
- [R] Activo de pago: el más simple en Testnet (p. ej. XLM nativo) para evitar trustlines; decisión final del solution-architect.
- La comisión (3%) es hipótesis comercial; no se exige en P0.
- El contenido se guarda off-chain; on-chain solo hash y metadatos mínimos.
- Dos wallets de testnet disponibles para la demo.

## Qué se recorta primero (en este orden)
1. P1 completo y toda mejora visual no ligada al flujo.
2. Comisión de plataforma: ya fuera de P0 (sin comisión; saldo de C sube exactamente el precio, US-09). Solo P1+.
3. Panel/filtros del marketplace (listado simple basta).
4. Versionado múltiple: dejar una versión por obra, **pero mantener** la vinculación aceptación-versión-precio (US-08, US-13), que es el diferenciador.
**No recortar:** pago real en Testnet verificable (US-09/12), registro de licencia (US-10), avisos legales (US-17) y prueba externa (US-18), por los criterios del jurado. Además, por integridad financiera (exigencia del contrato):
- **US-14**: identificación explícita de compras en el contrato; el rechazo de compra duplicada lo hace el contrato, no solo la UI.
- Atomicidad pago-licencia (US-10).
- Inmutabilidad de las licencias adquiridas.

## Entregables sugeridos para Apex [R]
Repo público con README, demo desplegada, video 2–3 min, hashes de tx y registro de la prueba externa. Formato exacto no confirmado.
