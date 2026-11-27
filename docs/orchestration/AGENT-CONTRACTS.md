# Contratos de comunicación entre agentes

Todo intercambio orquestador ↔ especialista usa estos dos formatos. Un retorno que no los respete se trata como **FAIL** de formato y vuelve al agente (cuenta como una ronda de corrección).

## 1. Tarea delegada (orquestador → especialista)

```markdown
### TASK <ID>   (formato: INC<n>-<AGENTE>-<nn>, ej. INC1-BC-01; smoke tests: SMOKE-nn)
- **Incremento:** <0A | 0B | 1 | …>
- **Agente responsable:** <nombre exacto del agente>
- **Objetivo:** <una frase>
- **Dependencias:** <Task IDs que deben estar en PASS, o "ninguna">
- **Contexto necesario:** <lo mínimo; rutas + secciones, no documentos enteros>
- **Archivos de entrada (solo lectura):** <rutas>
- **Archivos autorizados para modificación:** <rutas exactas o globs dentro del ownership del agente>
- **Entregables:** <lista>
- **Criterios de aceptación:** <lista verificable>
- **Restricciones:** <p. ej. sin consultas a Raven, sin instalar dependencias, solo testnet>
- **Criterio de finalización:** <cuándo debe detenerse y devolver>
```

## 2. Retorno (especialista → orquestador)

```markdown
### RESULT <Task ID>
- **Estado:** PASS | FAIL | BLOCKED   (estado de ejecución de la tarea; ningún otro valor es válido)
- **Veredicto de gate:** GO | NO-GO | N/A   (solo qa-sdet y security-reviewer cuando la tarea lo pide; independiente del Estado)
- **Resumen:** <2–5 líneas>
- **Archivos creados/modificados:** <rutas, o "ninguno">
- **Decisiones tomadas:** <decisión + motivo>
- **Comandos ejecutados:** <comando exacto → resultado resumido>  (solo los que realmente corrieron)
- **Comandos propuestos (no ejecutados):** <si aplica>
- **Resultados verificables:** <salidas, hashes de tx, archivo:línea, URLs>
- **Riesgos:** <lista>
- **Bloqueos:** <lista, o "ninguno">
- **Dependencias pendientes:** <lista>
- **Recomendaciones de handoff:** <a qué agente y qué>
```

## 3. Reglas
1. **Ejecutado ≠ propuesto.** Los comandos que no corrieron van en "Comandos propuestos".
2. Cada afirmación factual lleva su evidencia o se etiqueta como hipótesis.
3. Un agente solo edita los "archivos autorizados" de su tarea. Si necesita tocar otro archivo, devuelve BLOCKED explicando qué y por qué.
4. Cuando hay dos tareas concurrentes, sus "archivos autorizados" deben ser disjuntos (lo verifica el orquestador antes de delegar).
5. Los reviewers (security-reviewer, qa-sdet) no corrigen el código revisado: reportan el defecto y la corrección vuelve al dueño.
6. PASS exige que **todos** los criterios de aceptación estén cubiertos con evidencia. Si falta alguno, el estado es FAIL o BLOCKED.
7. El orquestador registra cada RESULT resumido en `EXECUTION-STATE.md`.
8. El Estado describe la ejecución de la tarea; el Veredicto de gate describe el producto revisado. Una revisión completa que encuentra defectos bloqueantes es `Estado: PASS` + `Veredicto: NO-GO`.
9. Los comandos Bash y PowerShell pasan por el hook `.claude/hooks/guard-commands.mjs`. Si el hook bloquea un comando, no intentes evadirlo con variantes: devuelve BLOCKED con el mensaje del hook.
10. **Pruebas de mutación solo sobre copias.** Se hacen en una copia del workspace fuera del repo (scratchpad), con `CARGO_TARGET_DIR` separado. Está prohibido mutar archivos del repo aunque se restauren después: restaurar con un mtime anterior deja binarios de test viejos en `target/` (incidente del Inc 1, ver EXECUTION-STATE). Antes de aprobar un gate, el orquestador fuerza la recompilación del crate (`touch` sobre los fuentes) y vuelve a correr la suite.
