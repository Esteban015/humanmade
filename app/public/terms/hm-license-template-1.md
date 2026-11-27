# Licencia HumanMade, plantilla 1

Esquema de términos: `humanmade.terms/1`. Plantilla: `hm-license-template-1`. Red: Stellar testnet (demostración, sin valor real).

## 1. Qué es este documento

Esta plantilla es el texto fijo de la licencia. Los datos concretos de cada licencia no están escritos aquí: son los campos del documento JSON canónico de la versión de términos publicada y coinciden con lo registrado en el contrato inteligente `LicenseRegistry`. Esos campos son: contrato (`contract_id`), obra (`work_id`), huella SHA-256 del contenido (`content_hash`), titular (`owner`), versión (`version`), precio en stroops (`price_stroops`), activo de pago (`payment_asset`) y alcance para entrenamiento de IA (`ai_training_allowed`). La huella SHA-256 de esta plantilla (`template_sha256`) forma parte de ese JSON, y la huella del JSON es el `terms_hash` registrado on-chain. Cualquier persona puede reconstruir el JSON y comprobar la huella sin depender de un servidor.

## 2. Partes

- **Titular:** la cuenta Stellar indicada en `owner`, que registró la obra y publicó estos términos.
- **Licenciatario:** la cuenta Stellar que ejecuta la compra de la licencia (`purchase`) sobre esa versión de términos.

## 3. Autoría declarada, no verificada

La titularidad de la obra es **declarada por el titular** al registrarla. HumanMade no verifica, no certifica ni garantiza la autoría, la originalidad ni los derechos del titular sobre la obra. Una huella SHA-256 prueba únicamente que alguien conocía ese contenido al registrarlo, no que sea su autor. Dos cuentas distintas pueden registrar la misma obra. El licenciatario acepta este riesgo al comprar.

## 4. Alcance de la licencia

1. Al completarse la compra se registra una licencia on-chain a nombre del licenciatario, ligada a la obra, a la versión de términos y al precio pagado.
2. La licencia otorga un derecho **no exclusivo, intransferible y no sublicenciable** para usar la obra identificada por `content_hash`, dentro de los límites de esta plantilla.
3. El uso para entrenar, ajustar o evaluar modelos de inteligencia artificial está permitido **solo si** `ai_training_allowed` vale `true` en los términos de la licencia. Si vale `false`, ese uso no está permitido por esta licencia.
4. Todo derecho no concedido expresamente queda reservado por el titular.
5. El alcance de una licencia adquirida es el de la versión de términos con la que se compró. Publicaciones posteriores del titular no lo modifican, ni a favor ni en contra del licenciatario.

## 5. Precio y pago

El precio es el valor de `price_stroops` (1 XLM = 10 000 000 stroops) pagado en el activo `payment_asset`. El pago se liquida en una sola transacción on-chain al registrar la licencia. El licenciatario además paga la comisión de red de Stellar. No hay reembolsos, disputas ni intermediación por parte de HumanMade.

## 6. Límites y exclusión de garantías

- El contrato registra consentimientos y licencias; **no impide** copiar, extraer ni usar la obra sin licencia, ni impide un uso posterior no autorizado.
- La obra se ofrece tal cual, sin garantías de ningún tipo.
- El título y la descripción de la obra son públicos e irrevocables en la blockchain. No incluyas datos personales en ellos.

## 7. Aviso legal

Este documento y la aplicación **no constituyen asesoramiento legal** ni un contrato certificado por una autoridad. Es una plantilla técnica para una demostración en testnet. Consulta a un profesional del derecho antes de usar una licencia para un caso real.
