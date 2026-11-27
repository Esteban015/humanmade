# HumanMade: Product SPEC (v0.1)

> 2026-11-27 · Veredicto de producto: GO (ver `docs/research/HUMANMADE-DIFFERENTIATION.md`). Solo Stellar Testnet.
> [E] evidencia · [H] hipótesis · [R] recomendación. Tagline provisional: "Human creativity. Fair compensation."

## 1. Problema
- [H] Creadores y organizaciones no tienen una forma simple de **declarar consentimiento y condiciones** para el uso de sus obras en IA y **cobrar** por ello con evidencia verificable por terceros.
- [E] Existen alternativas parciales: opt-out (Spawning, prospectivo y sin pago), marketplaces centralizados (Human Native, adquirida por Cloudflare en 2026-01), PI programable en otra cadena (Story). Ver DIFFERENTIATION §2.

## 2. Público objetivo
- Primario (demo): creador individual de obras (ilustradora, fotógrafo, músico, escritor) → track Arte.
- Comprador: laboratorio/empresa de IA o curador de datasets que necesita licencia con recibo verificable. [H] Se simula con una segunda wallet.
- Secundario (visión, no P0): organizaciones y comunidades (Memoria, Territorio).

## 3. Propuesta de valor
Un registro público donde el creador declara derechos y condiciones, el comprador **acepta una versión concreta** de ellas y paga, y ambas partes obtienen un **recibo de licencia verificable** en Stellar. Frente a lo verificado: consentimiento explícito + versión aceptada + pago atómico con registro [H de diseño; ver DIFFERENTIATION §3].

## 4. Casos de uso
1. Ilustradora publica una obra con licencia "uso para entrenamiento de IA" a un precio.
2. Una empresa de IA compra la licencia y conserva el recibo como evidencia de adquisición lícita.
3. (Visión) Archivo comunitario o comunidad licencia corpus (Memoria/Territorio): fuera de P0.

## 5. Modelo de negocio
- Comisión por licencia. **3% es hipótesis comercial; NO es requisito del contrato P0** (el contrato P0 puede no cobrarla).
- [H] Futuro: suscripción B2B de cumplimiento y API de verificación de licencias.

## 6. Justificación de blockchain
- [R] Recibo de licencia y pago registrados en un ledger público que ninguna de las partes controla; verificable por un tercero (Stellar Expert) sin confiar en la plataforma.
- Pagos transfronterizos de bajo costo al creador.
- Límite: la cadena registra lo que ocurrió, **no lo impone** fuera de ella.

## 7. Diferenciación
Ver `docs/research/HUMANMADE-DIFFERENTIATION.md`. No se afirma ser "el primero". Prior art a citar: Soundstake, Story Protocol, Human Native, Spawning.

## 8. Alcance
**P0 (flujo obligatorio de 13 pasos):** (1) creador conecta wallet; (2) registra contenido propio o autorizado; (3) declara derechos y consentimiento; (4) define condiciones y precio; (5) publica en el marketplace; (6) comprador conecta otra wallet; (7) selecciona una publicación; (8) acepta una versión específica de las condiciones; (9) paga en Testnet; (10) el creador recibe el pago; (11) se registra la licencia; (12) ambas partes consultan el resultado; (13) la transacción se verifica en Stellar Expert. Trazabilidad a historias en `MVP-SCOPE.md` y `USER-STORIES.md`.

**P1:** distribución automática entre colaboradores; desactivación de nuevas adquisiciones; entrega privada de contenidos autorizados; mejoras comerciales y visuales.

**Exclusiones:** x402, agentes compradores autónomos, multisig avanzado, verificación ZK de humanidad, NFTs innecesarios, token propio, entrenamiento de modelos, mainnet, disputas complejas.

## 9. Limitaciones legales y éticas (visibles en la UI)
- Un hash **no prueba autoría**: solo que existía un archivo con ese contenido al registrarse. El creador declara bajo su responsabilidad.
- El contrato **no impide** usos no autorizados posteriores (copia, scraping, entrenamiento sin licencia); registra consentimiento y adquisiciones.
- Los activos de Testnet **no son dinero real**. Ningún pago real ni mainnet.
- La licencia on-chain no sustituye asesoramiento legal ni contratos; su validez jurídica no está evaluada. [H] La validez dependerá de jurisdicción.
- El contenido no se publica on-chain: solo hash y metadatos mínimos. Revisar datos personales en metadatos.

## 10. Métricas de éxito (hackathon)
- Flujo de 13 pasos completado sin intervención en demo, repetible en vivo.
- ≥1 transacción de compra verificable en Stellar Expert; ≥1 tester externo que complete el flujo (requisito del reto, DIFFERENTIATION §4).
- 100% de criterios de aceptación P0 con evidencia; 0 defectos críticos de seguridad abiertos.
- Criterios del jurado (25% c/u): problema real, conexión con ejes, producto y validación, ejecución técnica.

## 11. Flujo de demostración (3 min)
1. Wallet A (creador): conectar, registrar obra, declarar derechos/consentimiento, fijar condiciones y precio, publicar.
2. Wallet B (comprador): conectar, abrir publicación, ver y aceptar versión v1 de condiciones, pagar.
3. Mostrar saldo del creador, licencia en "Mis licencias" (B) y "Licencias vendidas" (A), y abrir la transacción en Stellar Expert.
4. Mostrar caso negativo: intento de compra duplicada o fuente de error con fondos insuficientes.
5. Cerrar con las limitaciones (hash ≠ autoría; testnet).
