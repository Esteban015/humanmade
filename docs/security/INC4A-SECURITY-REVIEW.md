# INC4A-SECURITY-REVIEW: Incremento 4A (rediseño de marca y experiencia comercial)

Tarea INC4A-SEC-01. Revisión por agente de IA, no auditoría profesional. Alcance: `git diff 3d5b1eb -- app/` más archivos nuevos no versionados de `app/`. No se modificó código.

**Estado de ejecución: PASS. Veredicto de seguridad para G5: GO** (0 Críticas, 0 Altas abiertas).

## Hallazgos

| ID | Severidad | Estado | Evidencia | Descripción y recomendación |
|---|---|---|---|---|
| I4A-SEC-01 | Baja | Abierta, aceptada | `media/demoAssets.ts:51-73`; `media/bundledAssets.ts:8` | La vista previa exige red testnet, `contractId` de la config, `workId`==3 y `content_hash`==`originalSha256`, pero no compara `work.owner`. Suplantación visual: un tercero no puede reusar la imagen, porque el id 3 ya está ocupado en ese contrato y otro contrato falla en `contractId`. Riesgo solo si se redeploya o se agrega otra obra. Recomendación opcional: sumar `owner` al JSON y a la condición. |
| I4A-SEC-02 | Info | Abierta, aceptada | `public/images/artworks/demo-assets.json` (servido tal cual en `dist/images/artworks/`) | El JSON completo es público por estar en `public/`; incluye `provenance` y `originalKitFilename` (nombre, no el archivo). El bundle JS importa solo 6 claves, y esas dos no están en él. El PNG original no está en `public/` ni en `dist/`, ni se enlaza. Todo es dato público. |
| I4A-SEC-03 | Info | Abierta, aceptada | `publish/preview.ts:3-11`; `PublishWizard.tsx:111-120,423-436` | Vista previa por `file.type` (png/jpeg/webp/gif), SVG excluido. Un `.svg` renombrado con `type` falso o un `type` ajeno al archivo no ejecuta nada: es un `<img>` (sin scripts) con object URL del propio usuario, que no se enlaza ni abre. Un `file.type` vacío o raro cae en "sin vista previa". Residual: imágenes de dimensiones enormes (tope 25 MB) pueden consumir memoria local. DoS solo de la propia pestaña. |
| I4A-SEC-04 | Info | Abierta | `i18n/es.ts:187-188` (`work.acquireSoon`) | Cadena huérfana ("Próximamente: la compra…"), sin uso en el código (grep). No es riesgo. Limpieza menor, puede inducir a error si se reutiliza. |
| I3-DEP-01 | Media | Abierta, aceptada (sin cambio) | `app/package.json:14` (`@stellar/freighter-api` 6.0.1, pin exacto) | Sin cambio. `package.json` y lockfile no difieren de `3d5b1eb`. |
| I3-DEP-02 | Baja | Abierta (sin cambio) | `wallet/adapter.ts` sin diff | Sigue pendiente la prueba manual con Freighter real. |
| I3-SEC-01 | Baja | Abierta (sin cambio) | `.claude/hooks/guard-commands.mjs` | Ajeno al 4A. Sin cambio. |
| I3-SEC-11 | Baja | Abierta, aceptada (sin cambio) | `lib/explorerUrl.ts:24`; `WalletBox.tsx:64` | `VARIAL_URL` fijo con `rel="noopener noreferrer"`. Sin cambio. |

## Resultado por punto revisado

1. **XSS: sin hallazgos.** Grep sin `dangerouslySetInnerHTML`, `innerHTML`, `javascript:`, `eval`, `window.open`. `termsMarkdown.ts` produce solo estructuras de datos y `renderTermsMarkdown.tsx:6-52` solo crea elementos React: HTML, enlaces, imágenes y autolinks quedan como texto literal, y no se construyen URLs desde los términos. El título, la descripción y `terms_uri` salen como texto (`WorkDetailPage.tsx:127,189,198`; `ListingCard.tsx:55,71`). `source-guards.test.ts` sigue vigente y pasa.
2. **URLs e imágenes: conforme.**
   - `parseDemoAssets` valida red, `contractId` con regex, `workId` entero seguro y positivo, y ambos hashes en hex64. La ruta de la vista previa se restringe a `/images/artworks/…*.webp`, sin `..`, `//`, `\`, `:`, `?` ni `#`.
   - `resolvePreview` aplica las 4 condiciones y nunca compara `previewSha256`. La config inválida (`getConfigResult`) devuelve null, es decir fail-closed.
   - Las URLs de la app no intervienen: el guard de `location.search`/`hash` pasa.
   - Los enlaces externos (`ExplorerLink`, `VARIAL_URL`) llevan `rel="noopener noreferrer"`.
   - No hay fuentes ni recursos remotos en `index.html`, CSS ni TSX; solo `soroban-testnet.stellar.org`, stellar.expert testnet y `varialwallet.com`. Los SVG de marca no contienen scripts, `foreignObject`, `@import` ni referencias externas.
3. **Vista previa local:** `createObjectURL` en `useEffect` con cleanup `revokeObjectURL`. Se libera también al cambiar de archivo y al desmontar. `PublishWizard.tsx:111-120`. Tope de vista previa de 25 MB. El `File` solo va a `hashFile` (local) y a `<img>`; no hay `fetch` ni upload. Hash sobre los bytes originales (sin cambio en `hashFile`).
4. **Hashes:** `scripts/qa/check-terms-hashes.mjs` PASS (plantilla 1 `1779cca2…`, plantilla demo `cf30a3ff…`, copia de arquitectura idéntica). `contracts/` y `app/src/contract/` sin cambios.
5. **Consentimiento y compra:** la casilla `terms-accept` sigue siendo obligatoria (`PurchasePanel.tsx`). Con licencia (`state.s==='confirmed'`) no se renderizan casilla ni botón (UX-03). La obra 1 sigue bloqueada (`isQaWork`/`work.qaBlocked`). `purchase/flow.ts`, `purchase/port.ts` (`signAssembled`) y `config/`, `wallet/` sin diff. Comisión: se muestra "estimada: se calcula al simular" (`pay.feeUnknown`), con precio y margen preventivo (`RESERVE_MARGIN`) como conceptos separados. No se presenta una comisión real derivada de la estimación. Aclara que HumanMade no cobra comisión de plataforma.
6. **Testnet:** la insignia (`Layout.tsx:108`) es incondicional y ningún `display:none` de `index.css` la alcanza (en móvil solo cambia su alineación, línea 89). La config fail-closed no cambió. Los parámetros de URL no tocan red, RPC ni contrato.
7. **Honestidad: conforme.** La imagen se rotula "generada con IA… no acredita autoría humana" (`media.aiCaption`). Se declara que no hay certificación de autoría, ni almacenamiento o entrega de archivos, ni asesoramiento legal (`home.limits.body`, `license.notice`, `footer.legal*`). No hay métricas inventadas. Observación menor: `home.benefits.buyers.3` y similares son afirmaciones verificables en cadena, correctas para testnet.
8. **Dependencias:** sin cambios en `app/package.json`, `package-lock.json` ni `e2e/`. `@stellar/freighter-api` 6.0.1.
9. **Escaneo de secretos:** 337 archivos (versionados más no versionados no ignorados, incluido el kit): sin secret keys `S…` de 56 caracteres, sin PEM/OpenSSH, sin mnemonics ni asignaciones de claves. El único archivo tipo env es `app/.env.example`. Las referencias a "mainnet" están solo en guards, políticas, docs y tests negativos. `dist/` inspeccionado sin reconstruir: solo `assets/`, `brand/`, `images/artworks/{webp,json}`, `terms/`.

## npm audit (sin `--force` ni `fix`)

| Carpeta | Resultado |
|---|---|
| `app/` | found 0 vulnerabilities |
| `e2e/` | found 0 vulnerabilities |

Tests ejecutados (no destructivos): `vitest run` sobre `src/security`, `src/media`, `src/terms`, `data/featured.test.ts` y `publish/preview.test.ts`: 6 archivos, 71 tests PASS.

## Riesgos aceptados

- I4A-SEC-01 (owner no verificado en la vista previa), I4A-SEC-02 (JSON público) e I4A-SEC-03 (imagen local muy grande).
- Heredados: I3-DEP-01, I3-SEC-11. Pendientes: I3-DEP-02 (prueba manual con Freighter real) e I3-SEC-01.
- Límite del alcance: revisión estática y tests unitarios; no se revisó el render real en navegador ni se reconstruyó `dist/`.

## Delta FE-02 (INC4A-SEC-02)

Revisión estática por agente de IA (no es una auditoría profesional) de los archivos del delta, leídos en su estado actual. No se construyó `dist/`, no se firmó nada y no se leyeron `.env` ni claves.

| Punto | Resultado |
|---|---|
| Ciclo de vida del object URL (`PublishWizard.tsx:110-127`) | OK. `createObjectURL` solo en `selectFile` (manejador), tras revocar el URL previo; el ref es la fuente de verdad. Cambio rápido de archivo: cada selección revoca el anterior antes de crear el nuevo, sin fugas. StrictMode: el cleanup simulado revoca un ref nulo y no deja un URL revocado en uso (el URL se crea en el manejador, no en el efecto). Desmontaje y cambio de cuenta (`key` remonta) revocan. `another()` llama `selectFile(null)` y revoca. |
| Filtro de tipos y tope | OK. `previewKind` (`preview.ts:3-11`) sigue limitando a png/jpeg/webp/gif por `file.type`, SVG rechazado y más de 25 MB sin vista previa (`too-big`, no se crea URL). |
| `hasPreview` / `resolvePreview` | OK. `hasPreview` es `previewForWork(...) !== null` y solo etiqueta/ordena. `resolvePreview` (`demoAssets.ts:64-73`) conserva las 4 condiciones (red testnet de app y assets, contractId, workId, `content_hash === originalSha256`); `previewSha256` no se compara ni habilita. Ruta del preview validada por regex estricta, solo `.webp` bajo `/images/artworks/`. |
| Header reordenado (`Layout.tsx`) | OK. Insignia Testnet (`network-badge`) fuera del `nav` colapsable, siempre renderizada; `WalletBox` fuera del menú y con una sola instancia; `VerifyForm` con una sola instancia (el footer dispara un evento, no duplica el formulario). Todo el texto va como nodos React (escapado). `Layout.test.tsx` cubre unicidad y posición. |
| Barrido de patrones | Sin `innerHTML`, `dangerouslySetInnerHTML`, `eval`, `new Function`, `document.write` ni `javascript:` en el código de producción del delta (solo aparecen en tests negativos). Sin `url(`, `@import` remoto ni `http(s)://` nuevos en `index.css` y componentes del delta; el único `@import` es local (`./styles/tokens.css`). Sin recursos remotos nuevos: logos e isotipo desde `/brand/`. |
| Secretos | Sin coincidencias de claves secretas Stellar, `api_key`, `password` ni tokens en los archivos del delta. |

### Hallazgos

- **I4A-SEC-04 (Baja/Info, no bloquea).** `onFile` (`PublishWizard.tsx:236-252`) no descarta el hash de un archivo anterior si el usuario elige otro mientras el primero se está hasheando: el último `hashFile` en resolver gana y `hashHex` podría no corresponder al archivo mostrado en la vista previa. Es un defecto de coherencia de UI, ya presente antes del delta y autoinfligido (el creador firma su propia obra, y el hash se muestra). Recomendación: comparar contra un token o el `File` vigente antes de `setHashHex`, o deshabilitar el input mientras `hashing`. Se remite a FE por el orquestador si hay tiempo; no condiciona G5.

Sin hallazgos Críticos, Altos ni Medios nuevos.

**Veredicto SEC final para G5 tras FE-02: GO.**

## Delta FE-03 (INC4A-SEC-03)

Revisión estática por agente de IA (no es una auditoría profesional) de `index.css` (header), `WalletBox.tsx`, `PublishWizard.tsx` (~71 y ~238-256), `Layout.tsx` (verificación de header) y `latestToken.ts` con su test. No se construyó `dist/`, no se firmó nada y no se leyeron `.env` ni claves.

**Corrección de id:** la carrera que en el delta FE-02 se registró como «I4A-SEC-04» pasa a llamarse **I4A-SEC-05** (renombrada por el orquestador porque I4A-SEC-04 ya estaba en uso).

| Punto | Resultado |
|---|---|
| Carrera de hash (I4A-SEC-05) | **Cerrada.** `onFile` incrementa el token (`hashToken.current.next()`) al inicio, antes de cualquier `await`, y limpia `hashHex`, `dup`, `fileErr` y `hashing`. Tras `await hashFile`, tanto el éxito (`setHashHex`), como el error (`setFileErr('pub.file.error')`) y el `finally` (`setHashing(false)`) están condicionados a `isCurrent(tok)`. Un hash o error de un archivo viejo no pisa al vigente. Coherencia: un resultado obsoleto no apaga `hashing` del archivo nuevo; las ramas sin archivo y de tamaño excesivo también invalidan el token, así que un hash en vuelo no revive tras quitar o rechazar el archivo. El envío exige `hashHex && !hashing` (líneas 263 y 494). `createLatestToken` es un contador mínimo, sin estado compartido; test presente. |
| `title` del saldo | OK. `title={t('wallet.balance', { amount: formatXlm(...) })}` es un atributo JSX (React lo escapa); el valor es numérico formateado por `formatXlm`, sin HTML. |
| Insignia Testnet y wallet | OK. `network-badge` (`Layout.tsx:108`) fuera del `nav` colapsable y siempre renderizada; `WalletBox` en `header__wallet` (`Layout.tsx:166-168`), fuera del `nav`, instancia única. El CSS solo oculta con `display: none` el `.menu-btn` en banda ancha, el `nav[hidden]` y el popover; no oculta `.header__net` ni `.header__wallet`. |
| Barrido de patrones | Sin `innerHTML`, `dangerouslySetInnerHTML`, `javascript:`, `url(`, `@import` ni `http(s)://` en `index.css`, `WalletBox.tsx`, `PublishWizard.tsx` ni `latestToken.ts`. Sin recursos remotos nuevos. |
| Secretos | Sin claves secretas Stellar (`S` + 55 caracteres base32) ni credenciales en los archivos del delta. |

### Hallazgos

- **I4A-SEC-05 (Baja/Info): CERRADO** (ver arriba). Sin hallazgos nuevos.

Sin hallazgos Críticos, Altos, Medios ni Bajos abiertos en este delta. Límite del alcance: revisión estática; el render real del header no se verificó en navegador.

**Veredicto SEC final para G5 tras FE-03: GO.**

## Veredicto SEC para G5: **GO**

Sin hallazgos Críticos ni Altos abiertos. La condición heredada del Inc 3 (evidencia manual con Freighter real, I3-DEP-02) sigue pendiente y no la modifica este incremento.
