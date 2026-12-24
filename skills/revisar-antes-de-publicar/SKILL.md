---
name: revisar-antes-de-publicar
description: Revisión completa de un proyecto (pruebas, Codex, QA, seguridad y escalabilidad, documentación). Úsala al terminar de construir o cambiar algo. No publica; para eso está la skill publicar.
---

# Ciclo de desarrollo

Claude orquesta y verifica; Codex escribe el código.

1. Skill `thefeature:probar`.
2. Revisión de Codex. `/codex:review` solo lo puede escribir el usuario; tú ejecuta desde la carpeta del proyecto: `node "$(ls -d ~/.claude/plugins/cache/openai-codex/codex/*/scripts/codex-companion.mjs | tail -1)" review --wait` (Bash). Para revisar una rama ya con commits, agrega `--base main`. Si falla, dilo en el reporte. Luego el agente `thefeature:qa-revisor`.
3. Si QA bloquea: Codex corrige y se repite (máximo 2 rondas; después pregunta al usuario).
4. Con QA aprobado, el agente asesor `thefeature:revisor-seguridad-escala`. Los hallazgos críticos y altos vuelven a Codex con la solución propuesta; después se repiten las pruebas, QA y el asesor sobre lo cambiado (máximo 2 rondas; después pregunta al usuario). Los medios y bajos se reportan como pendientes, con su solución.
5. Deja constancia en `docs/SEGURIDAD.md` con la plantilla `${CLAUDE_SKILL_DIR}/SEGURIDAD.md`. El asesor no escribe archivos: lo haces tú con su reporte.
   - Una versión por revisión, con todos los hallazgos, lo que de verdad se implementó (archivos o commit) y la prueba que lo comprueba. No marques "resuelto" sin esa comprobación.
   - Si no hubo hallazgos, registra igual la versión con lo que se revisó.
   - Al resolver un pendiente de una versión anterior, actualiza su estado e indica en qué versión se resolvió. Conserva el mismo ID.
   - Riesgo aceptado solo si el usuario lo dice. No copies claves ni datos personales en el documento.
   Luego la skill `thefeature:documentar`.
6. Actualiza el panel: `node "${CLAUDE_SKILL_DIR}/../../panel/generar.mjs"`. Si hay una URL nueva de la aplicación, anótala antes en `thefeature.json`.
7. **Veredicto.** Aprobado solo con pruebas en verde, QA APROBADO y sin hallazgos críticos o altos pendientes. Si no, explica por qué.
8. **Registrar la aprobación.** Si está aprobado, haz el commit local de lo revisado (sin push, comprobando que no haya secretos) y escribe `docs/APROBACION.md` con la fecha, `Commit aprobado: <hash>` y el resultado de pruebas, Codex, QA y asesor. Haz commit de ese archivo. Publicar es siempre aparte, con la skill `thefeature:publicar`.
