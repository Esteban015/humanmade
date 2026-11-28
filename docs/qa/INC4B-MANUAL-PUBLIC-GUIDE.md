# INC4B: guía de prueba manual pública con Varial (compra de la obra 3)

Ejecuta: Varial (el usuario firma personalmente). Solo testnet, activos sin valor real. QA no firma ni envía nada.
Cubriría **PN-05** y **revalidaría BUG-UI-01 y BUG-UI-02 en condiciones reales** si las evidencias de abajo quedan completas.

## 0. Datos fijos

| Dato | Valor |
|---|---|
| URL pública | https://humanmade-bay.vercel.app |
| Deployment verificado | `dpl_Dbyjr9xRCPzmTPfDBUsZj46JC5Db`, commit `d9f96f9` (puede haber un redeploy menor por OG; anótalo si cambia) |
| Contrato | `CC75RHI4RO2QRIKXBHWB4ORQGV4V44HR75QEN5UHB5T6ENNE56GVPTBV` |
| Compradora (cuenta A) | `GA5J4MMCLNZMWHQ44YOWO5UK34T3G4VTRWBXILIHTU6CFSL2HCLVUE5Z` |
| Titular de la obra 3 | `GDHXX235Z2MFNYQJ7ALZNFS4JQPCXZWIJBVXZWUBMAKUFPCAR7ENDG3V` |
| Obra / precio | Obra 3 «Colores de la Quebrada», 15 XLM (`price` = 150000000 stroops), versión 1, IA permitida |
| Explorador | https://stellar.expert/explorer/testnet |

**Foto previa (lectura, ya tomada):** `docs/qa/inc4b-manual/before-public-purchase.json` (2026-11-28 13:46 UTC, ledger 5969988). Saldo A = 9994,9999900 XLM; saldo titular = 19989,3692427 XLM; obra 3 activa, v1, owner = titular. Si pasa tiempo o hubo otras operaciones, regenera la foto justo antes de comprar (solo lectura):
`cd e2e && node support/read-work-state.mjs 3 ../docs/qa/inc4b-manual/before-public-purchase.json`

## 1. Preparación
1. Varial en **Testnet**, con la cuenta A seleccionada. Chrome sin modo incógnito (o con Varial permitido).
2. Confirma que A tiene al menos 16 XLM (precio + comisión + margen). Anota el saldo de Varial.
3. Abre DevTools (F12) > Console y deja la pestaña visible durante toda la prueba.

## 2. Casos

| ID | Paso | Resultado esperado | Obtenido | Evidencia |
|---|---|---|---|---|
| MP-01 | Abre la URL pública, pulsa «Conectar Varial» y autoriza | Header muestra dirección de A abreviada (`GA5J4M…UE5Z`) y su saldo; sin errores en consola | | captura header |
| MP-02 | Marketplace > obra 3 «Ver y licenciar» | Detalle con título, 15 XLM, versión 1, IA permitida, condiciones, aviso de testnet | | captura detalle |
| MP-03 | Lee condiciones y precio. Pulsa «Comprar con Varial» | Se muestra comisión estimada de red; la app dice que HumanMade no cobra comisión; saldo mínimo coherente | | captura previa a firmar |
| MP-04 | **Firma en Varial** (verifica en Varial: contrato, precio 15 XLM, red Testnet) | Estado «Procesando» / «Enviada…»; no vuelvas a pagar | | captura |
| MP-05 | Espera confirmación | «Compra confirmada» + recibo: licencia n.º, obra 3, versión 1, precio pagado 15 XLM, hash de términos, fecha, ledger, hash de la transacción, comisión real | | captura del recibo; **copia el hash de tx y el n.º de licencia** |
| MP-06 | **BUG-UI-01:** sin recargar, mira el saldo del header | Se actualiza solo (aprox. saldo previo − 15 − comisión real) | | capturas antes/después del header |
| MP-07 | Abre el hash en Stellar Expert (testnet) | Tx exitosa, invoca el contrato; pago de 15 XLM de A al titular; evento de compra | | captura de Expert |
| MP-08 | **BUG-UI-02:** sal de la obra (marketplace) y vuelve a `/obra/3` | Indica «Ya tienes esta licencia» y muestra el **hash de la transacción** (no «hash no disponible») | | captura |
| MP-09 | Recarga (F5) `/obra/3` y `/licencia/N` | Mismo resultado; licencia con obra 3, comprador A, versión 1, 15 XLM, ledger | | captura |
| MP-10 | «Ver la licencia» / verificador público con el n.º N (sin wallet, en otra ventana) | Datos on-chain coinciden con el recibo; enlaces a Expert válidos | | captura |
| MP-11 | Panel `/panel/comprador` («Mis licencias») con A | Aparece la licencia N, con hash recuperado | | captura |
| MP-12 | Panel `/panel/creador` con la cuenta del titular (opcional; requiere conectar esa cuenta) | La obra 3 muestra la venta/ingreso de 15 XLM | | captura |
| MP-13 | Consola | Sin errores bloqueantes; anota warnings | | texto de consola |

## 3. Verificación posterior (lectura, la hace QA o el usuario)
Tras la compra ejecuta (solo lectura):
`cd e2e && node support/read-work-state.mjs 3 ../docs/qa/inc4b-manual/after-public-purchase.json`

Comprobaciones (comparar con `before-public-purchase.json`):
- Titular: saldo después − antes = **+15 XLM exactos** (sin comisión de plataforma; la comisión de red la paga A).
- A: saldo antes − después = **15 XLM + comisión real de red** (la del recibo, en Expert como `fee charged`).
- Obra 3 sigue activa, v1, mismo owner y mismo precio (la compra no la modifica).
- Existe exactamente **una** licencia nueva para A y la obra 3; el hash de la tx está en Expert como éxito.
- Si hubo otras transacciones del titular entre las dos fotos, resta su efecto antes de concluir.

## 4. Criterios para cerrar PN-05, BUG-UI-01 y BUG-UI-02
- PN-05 PASS: MP-01 a MP-05, MP-07 y la verificación posterior con evidencia (hash de tx real verificado en Expert).
- BUG-UI-01 validado en real: MP-06 (saldo actualizado sin recargar, cifra coherente).
- BUG-UI-02 validado en real: MP-08 (hash visible al volver a la obra adquirida) y MP-09.
- Falta cualquiera de las capturas o el hash: queda **NO-PASS parcial** (no se asume).
- Si algo falla, **no repitas el pago**: anota el estado, la consola y el hash (si existe) y avisa.

## 5. Registro
| Campo | Valor |
|---|---|
| Fecha y hora (UTC) | |
| Hash de la tx | |
| Licencia n.º | |
| Ledger | |
| Saldo A antes / después | |
| Saldo titular antes / después | |
| Comisión real de red | |
| Defectos / observaciones | |
