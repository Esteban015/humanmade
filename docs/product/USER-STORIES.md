# HumanMade: Historias de usuario

Formato: Given/When/Then o checklist. Roles: **Creador (C)**, **Comprador (B)**. Solo Testnet. Pasos P0 = flujo de 13 pasos del SPEC §8.

## P0

**US-01 Conectar wallet del creador** (paso 1)
- Given una wallet compatible instalada, When C pulsa conectar, Then la UI muestra su dirección abreviada y la red "Testnet".
- Given la wallet está en otra red, Then la UI bloquea acciones de escritura e indica cambiar a Testnet.

**US-02 Registrar contenido** (paso 2)
- Given C conectado, When selecciona un archivo, Then el hash (SHA-256) se calcula localmente y el archivo no se sube on-chain.
- [ ] Título, descripción y hash quedan asociados a la dirección de C.
- [ ] Registrar el mismo hash dos veces por la misma cuenta se rechaza con mensaje claro.

**US-03 Declarar derechos y consentimiento** (paso 3)
- Given un contenido registrado, When C intenta publicar sin marcar la declaración, Then el botón está deshabilitado.
- [ ] La declaración incluye: "soy titular o tengo autorización", y el alcance de uso permitido (p. ej. entrenamiento de IA sí/no).
- [ ] Se muestra el aviso "un hash no prueba autoría".

**US-04 Definir condiciones y precio** (paso 4)
- Given declaración completa, When C fija precio > 0 y condiciones, Then se genera una versión (v1) con hash de condiciones+precio.
- [ ] Precio ≤ 0 o vacío es rechazado.
- [ ] Cambiar condiciones o precio crea una **versión nueva**; la anterior no se modifica.

**US-05 Publicar en el marketplace** (paso 5)
- When C firma la publicación, Then la obra aparece en el listado con su precio y versión vigente.
- [ ] Si la firma es rechazada, no aparece (ver US-16).

**US-06 Conectar wallet del comprador** (paso 6)
- Igual que US-01 con una cuenta distinta.
- [ ] El comprador no puede ser la misma dirección que el creador de la obra (compra propia bloqueada con mensaje).

**US-07 Seleccionar una publicación** (paso 7)
- Given listado, When B abre una obra, Then ve título, creador, precio, alcance de uso, declaración de derechos y versión vigente.

**US-08 Aceptar una versión específica de condiciones** (paso 8)
- Given B en la ficha, When marca "acepto la versión vN (hash …)", Then se habilita el pago.
- [ ] Sin aceptación explícita, el pago está deshabilitado.
- [ ] La aceptación referencia versión + hash + precio mostrados.

**US-09 Pagar en Testnet y el creador recibe** (pasos 9 y 10)
- Given aceptación vN y fondos suficientes, When B firma, Then se transfiere el precio acordado a C y la transacción se confirma.
- [ ] **Sin comisión en P0** (el 3% es hipótesis comercial, no requisito): el saldo de C sube **exactamente `price` stroops** (ΔA == +price), medido antes y después de la tx.
- [ ] El saldo de B baja exactamente `price` + el fee de red efectivamente cobrado (ΔB == -(price + fee)); el fee se lee del resultado de la tx.
- [ ] No se presentan mocks como transacciones reales: el hash de tx proviene de Testnet.

**US-10 Registrar la licencia adquirida** (paso 11)
- When el pago se confirma, Then queda registrada la licencia (obra, comprador, versión y hash de condiciones aceptadas, precio, tx).
- [ ] Pago y registro son consistentes: no existe licencia sin pago ni pago sin licencia (verificación por arquitectura/QA).
- [ ] Se entiende por "tx" de la licencia: el **ledger** registrado en la licencia más el **hash de la transacción de compra**, obtenido de una fuente consultable por ambas partes (el mecanismo, p. ej. eventos del contrato, lo define SA). El hash no depende solo del almacenamiento local del navegador del comprador.

**US-11 Consultar el resultado** (paso 12)
- [ ] B ve la licencia en "Mis licencias" con versión aceptada.
- [ ] C ve la venta en "Licencias vendidas" con comprador y monto.
- [ ] Ambas vistas coinciden con el estado on-chain al recargar.

**US-12 Verificar en Stellar Expert** (paso 13)
- When cualquiera de las partes pulsa "ver transacción", Then se abre Stellar Expert (red Testnet) con el hash correcto.
- [ ] El enlace contiene el hash exacto de la tx registrada.
- [ ] Esto se cumple para **ambas** partes, incluido el creador desde otro navegador/dispositivo y el comprador tras limpiar su almacenamiento local, mientras el hash sea obtenible de la fuente definida por SA.
- [ ] Si el hash ya no es obtenible (p. ej. fuera de la ventana de retención de eventos), la UI lo indica y ofrece como alternativa el enlace de Stellar Expert del contrato; no muestra un enlace roto ni un hash inventado.

**US-13 Precio o versión cambiados tras aceptar** (negativo)
- Given B aceptó v1 al precio P, When C publica v2 o cambia el precio antes del pago, Then la compra con la aceptación de v1 **falla** (o exige reaceptación de v2) y no se cobra distinto a P.
- [ ] Ningún cobro excede el precio aceptado.
- [ ] La UI informa "las condiciones cambiaron; revisá y aceptá la nueva versión".

**US-14 Compra duplicada** (negativo)
- Given B ya posee licencia de la obra en la versión vigente, When intenta comprar de nuevo, Then se rechaza y no se cobra.
- [ ] El **contrato** rechaza la duplicada mediante un mecanismo explícito de identificación de compras (p. ej. clave única obra+comprador+versión o id de compra); un bloqueo solo en la UI no cumple esta historia.
- [ ] Al rechazarse, no se transfiere el precio (ΔA == 0 en stroops) ni se crea una segunda licencia; solo puede cobrarse el fee de red si la tx se aplicó (si falla en simulación, ΔB == 0).
- [ ] Doble clic/doble envío o reenvío directo al contrato no genera dos licencias ni dos cobros.
- [ ] Una licencia adquirida no puede modificarse ni sobrescribirse.

**US-15 Fondos insuficientes** (negativo)
- Given saldo de B insuficiente para cubrir el pago (según el criterio de precheck que defina SA: precio, fee de red y reserva mínima de cuenta), When B intenta pagar, Then la UI informa que los fondos no alcanzan, y no se pierde estado.
- [ ] No se transfiere el precio (ΔA == 0 en stroops) y no se crea licencia.
- [ ] Solo puede cobrarse el fee de red si la tx llegó a aplicarse; si la falla se detecta en la simulación o en el precheck, ΔB == 0.
- [ ] La UI distingue "fondos insuficientes" de otros fallos (red, contrato); un saldo justo exacto no produce un falso positivo ni un falso negativo (el criterio de detección lo especifica SA).

**US-16 Wallet rechaza la firma** (negativo)
- When B o C cancelan la firma, Then la UI muestra "firma cancelada", no registra licencia ni publicación y permite reintentar.

**US-17 Avisos legales y de testnet** (transversal)
- [ ] Visible en la UI: "Testnet: activos sin valor real", "un hash no prueba autoría", "el contrato no impide usos no autorizados".
- [ ] Accesibilidad básica (propuesta QA-14, a confirmar por QA): 0 violaciones Critical/Serious en un escaneo axe-core de las pantallas del flujo; flujo operable solo con teclado; campos con label; errores anunciados con `aria-live`.

**US-18 Prueba con usuario externo** (requisito del reto)
- [ ] Al menos una persona ajena al equipo, con su propia wallet en Testnet (cuenta fondeada con Friendbot, nunca fondos reales), completa el flujo sin ayuda del equipo.
- [ ] "Completa el flujo" = llega al paso 13 (abre su transacción en Stellar Expert). Si necesitó ayuda, el resultado se registra como "completó con ayuda", con cuál y en qué paso.
- [ ] El registro (en `docs/qa/evidence/G5/TC-90/`, según TEST-STRATEGY §6) incluye: fecha UTC, versión/commit, hash(es) de tx, resultado, feedback textual y capturas sin datos sensibles. Solo iniciales o seudónimo; sin datos personales ni claves en el repo.
- [ ] Hay consentimiento de la persona para registrar la sesión.

## P1

**US-20 Distribución entre colaboradores**: Given obra con colaboradores y porcentajes que suman 100%, When se compra, Then cada colaborador recibe su parte en la misma operación; suma ≠ 100% se rechaza.

**US-21 Desactivar nuevas adquisiciones**: Given C desactiva la obra, Then nuevas compras fallan y las licencias existentes permanecen válidas.

**US-22 Entrega privada de contenido autorizado**: Given licencia vigente, Then solo B accede al archivo; terceros reciben denegación.

**US-23 Mejoras comerciales y visuales**: checklist definido por el orquestador (filtros, panel de ingresos, mejoras de UI); no bloquea el gate.

## Trazabilidad flujo P0 → historias

| Paso | Historias |
|---|---|
| 1 | US-01 |
| 2 | US-02 |
| 3 | US-03 |
| 4 | US-04 |
| 5 | US-05 |
| 6 | US-06 |
| 7 | US-07 |
| 8 | US-08 |
| 9-10 | US-09 |
| 11 | US-10 |
| 12 | US-11 |
| 13 | US-12 |
| Negativos y transversales | US-13 a US-18 |
