---
name: revisar-antes-de-publicar
description: Revisión completa de un proyecto (recorrido como usuario, UX, pruebas, Codex, QA, arquitectura, seguridad, documentación). Úsala al terminar de construir o cambiar algo. No publica; para eso está la skill publicar.
---

# Ciclo de desarrollo

Claude orquesta y verifica; Codex escribe el código.

**Base de comparación:** el `Commit aprobado` de `docs/APROBACION.md`; si no existe, todo el proyecto. No compares contra `main`: trabajando en `main` deja por fuera lo que ya tiene commit. Pasa esa base a las skills y agentes.

**Sin PRD:** si falta `docs/PRD.md`, antes de revisar pide al agente `thefeature:analista-de-negocio` que lo reconstruya a partir del código y la ideación, escríbelo marcado como reconstruido con la plantilla `${CLAUDE_SKILL_DIR}/../crear-proyecto/plantillas/PRD.md` y pide al usuario que confirme los criterios.

**Aplica a las dos vías:** todo recorrido o prueba de la aplicación es en local, con datos de prueba y sin llamadas pagadas ni que gasten cupo (usa el modo o proveedor de prueba; si no hay, pregunta).

**Vía corta**, solo si `docs/APROBACION.md` ya registra una `Última revisión completa` (la define `thefeature:agregar-cambio`): solo pasos 2, 3, 4, 9 y 10 (la aprobación dice "vía corta"). En `tests/REPORTE.md` conserva los resultados de recorrido anteriores de los criterios no afectados, con su fecha y commit, y vuelve a recorrer en el navegador los que el arreglo toque. Si al revisar resulta que tocó algo de lo que la excluye, haz la revisión completa.

1. **Como usuario.** Ejecuta la aplicación. Comprueba cada criterio de `docs/PRD.md`: los que se ven en pantalla, recorriéndolos en el navegador con captura de cada pantalla y estado a 375, 768 y 1280 px; los demás (API, procesos de fondo, datos), con una petición, un comando o una prueba local, anotando qué se ejecutó y qué salió. Si hay pantallas, pasa capturas y registro al agente `thefeature:revisor-ux-ui` en modo revisión, sobre la aplicación real; repite hasta que todo tenga 4 o más (máximo 3 rondas de cambios). Después del último cambio, vuelve a capturar y pide una calificación final **sin modificar nada**: esas son las notas que valen. Lo que quede por debajo, muéstraselo al usuario; sus sugerencias de alcance van a `docs/MEJORAS.md`.
2. Skill `thefeature:probar`. Anota en `tests/REPORTE.md` el resultado de cada criterio recorrido.
3. **Codex.** `/codex:review` solo lo puede escribir el usuario; tú ejecuta desde la carpeta del proyecto `node "$(ls -d ~/.claude/plugins/cache/openai-codex/codex/*/scripts/codex-companion.mjs | tail -1)" review --wait` (Bash): sin más revisa lo que no tiene commit; con `--base <commit aprobado>`, lo que sí. Ejecuta las que apliquen. **Si no hay aprobación previa**, esas dos no cubren el código con commit: pide además una revisión de todo el proyecto con el mismo script, `task "Revisa todo el código del proyecto en busca de fallos, con prioridad P0 a P3. No modifiques archivos."` (sin `--write`). Lo grave (P0 y P1, y P2 que afecte datos, seguridad o un criterio) vuelve a Codex antes de seguir; el resto queda pendiente. **Después de cualquier corrección** repite el paso 2, y el recorrido de los criterios afectados, antes de seguir: ningún reporte anterior a la corrección vale. Si falla la revisión, dilo en el reporte.
4. Agente `thefeature:qa-revisor`.
Si QA bloquea: Codex corrige y se repite (máximo 2 rondas; después pregunta al usuario). Si una corrección cambia una pantalla, repite el paso 1 para lo afectado.
5. Con QA aprobado, el agente `thefeature:arquitecto` en modo revisión.
   - Documento atrasado: actualiza `docs/ARQUITECTURA.md` sin preguntar y anótalo en "Cambios". Si no existe, créalo con la plantilla `${CLAUDE_SKILL_DIR}/../crear-proyecto/plantillas/ARQUITECTURA.md` y márcalo como reconstruido, sin aprobar.
   - Desvío de lo aprobado: muéstraselo al usuario y que decida antes de dar el veredicto. Si lo acepta, actualiza el documento y anótalo en "Cambios"; si lo rechaza, Codex lo corrige y se comprueba como cualquier hallazgo alto.
   - Agrega la línea en "Revisiones".
6. Luego el agente asesor `thefeature:revisor-seguridad-escala`. Los hallazgos críticos y altos de arquitectura y de seguridad vuelven a Codex con la solución propuesta; después se repiten las pruebas, QA, el arquitecto y el asesor sobre lo cambiado (una corrección de un área puede afectar la otra) (máximo 2 rondas; después pregunta al usuario). Los medios y bajos se reportan como pendientes, con su solución.
7. Deja constancia en `docs/SEGURIDAD.md` con la plantilla `${CLAUDE_SKILL_DIR}/SEGURIDAD.md`. El asesor no escribe archivos: lo haces tú con su reporte.
   - Una versión por revisión, con todos los hallazgos, lo que de verdad se implementó (archivos o commit) y la prueba que lo comprueba. No marques "resuelto" sin esa comprobación.
   - Si no hubo hallazgos, registra igual la versión con lo que se revisó.
   - Al resolver un pendiente de una versión anterior, actualiza su estado e indica en qué versión se resolvió. Conserva el mismo ID.
   - Riesgo aceptado solo si el usuario lo dice. No copies claves ni datos personales en el documento.
   Luego la skill `thefeature:documentar`.
8. Actualiza el panel: `node "${CLAUDE_SKILL_DIR}/../../panel/generar.mjs"`. Si hay una URL nueva de la aplicación, anótala antes en `thefeature.json`.
9. **Veredicto.** Aprobado solo con pruebas en verde, los criterios del PRD cumplidos (o aceptados por el usuario), ninguna pantalla por debajo de 4 sin que el usuario lo sepa, QA APROBADO y sin hallazgos críticos o altos y con cada desvío de arquitectura aceptado por el usuario o corregido y comprobado. Si no, explica por qué.
10. **Registrar la aprobación.** Si está aprobado, haz el commit local de lo revisado (sin push, comprobando que no haya secretos) y escribe `docs/APROBACION.md` (conserva tal cual la línea `Publicado y verificado` si existe; solo `publicar` la cambia) con la fecha, `Commit aprobado: <hash>`, `Última revisión completa: <hash>` (la vía corta conserva la anterior) y el resultado de pruebas, Codex, QA, arquitectura y seguridad. Haz commit de ese archivo. Publicar es siempre aparte, con la skill `thefeature:publicar`.
