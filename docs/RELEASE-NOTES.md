# Notas de la versión v0.1.0-hackathon

**Red:** Stellar Testnet (sin fondos reales). **Contrato:** `CC75RHI4RO2QRIKXBHWB4ORQGV4V44HR75QEN5UHB5T6ENNE56GVPTBV` (tx de despliegue `cb6f7dcd8f6770dd73db0c1655c4ea8d2ee02cddbcc1f75d0cf1af972c25e3c3`, ledger 5950754). SAC de XLM nativo: `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`.

## Qué incluye
- Contrato Soroban `LicenseRegistry` (soroban-sdk 30): registro de obras por hash, consentimiento, términos versionados, compra atómica con pago en XLM vía SAC, licencias inmutables y eventos.
- App React 19 + Vite 8 + TypeScript: marketplace, detalle de obra, publicación, compra con aceptación de versión, verificación de licencia y paneles «Mis licencias» y vendidas, con wallet Varial (`@stellar/freighter-api` 6.0.1) y marca HumanMade.
- Evidencias on-chain: despliegue, obra 3 (registro, consentimiento y términos) y compra de la licencia 3 firmada desde el frontend (`6039b79b18567a749dbe7568782d8078ea0f9b260244a03bc14f0889ce561937`, ledger 5958001). Ver `README.md` y `docs/deployment/`.
- QA: Rust 75/75; Vitest 414 PASS / 9 SKIP; Playwright 811 PASS / 0 FAIL / 13 SKIP; `npm audit` 0. Revisión por agentes de IA, no auditoría profesional.

## Limitaciones
- XLM de prueba sin valor real; solo testnet.
- No certifica legalmente la autoría ni hace cumplir licencias fuera de la plataforma; no almacena ni entrega archivos originales (solo hashes).
- La obra 3 es una imagen generada con IA, usada como demostración.
- TC-86 parcial; W-11, W-12, W-13 y PN-05 no ejecutados; sin tester externo; SDK de wallet no migrado al nuevo SDK de Varial.
- Licencia de software pendiente de definición por el autor (todos los derechos reservados por ahora).
