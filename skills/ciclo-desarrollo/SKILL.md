---
name: ciclo-desarrollo
description: Ciclo de desarrollo completo antes de publicar o desplegar (pruebas, QA, seguridad y escalabilidad, documentación). Úsala cuando el usuario diga "publica" o "despliega", o para montar el ciclo en un proyecto nuevo.
---

# Ciclo de desarrollo

Claude orquesta y verifica; Codex escribe el código.

1. Skill `thefeature:actualizar-pruebas`.
2. Revisión de Codex (`/codex:review`); si no puedes invocarla, dilo en el reporte. Luego el agente `thefeature:qa-revisor`.
3. Si QA bloquea: Codex corrige y se repite (máximo 2 rondas; después pregunta al usuario).
4. Con QA aprobado, el agente asesor `thefeature:revisor-seguridad-escala`. Los hallazgos críticos y altos vuelven a Codex con la solución propuesta; después se repiten las pruebas, QA y el asesor sobre lo cambiado (máximo 2 rondas; después pregunta al usuario). Los medios y bajos se reportan como pendientes, con su solución.
5. Deja constancia en `docs/SEGURIDAD.md` con la plantilla `${CLAUDE_SKILL_DIR}/SEGURIDAD.md`. El asesor no escribe archivos: lo haces tú con su reporte.
   - Una versión por revisión, con todos los hallazgos, lo que de verdad se implementó (archivos o commit) y la prueba que lo comprueba. No marques "resuelto" sin esa comprobación.
   - Si no hubo hallazgos, registra igual la versión con lo que se revisó.
   - Al resolver un pendiente de una versión anterior, actualiza su estado e indica en qué versión se resolvió. Conserva el mismo ID.
   - Riesgo aceptado solo si el usuario lo dice. No copies claves ni datos personales en el documento.
   Luego la skill `thefeature:documentar-flujo`.
6. Actualiza el panel: `node "${CLAUDE_SKILL_DIR}/../../panel/generar.mjs"`. Si hay una URL nueva de la aplicación, anótala antes en `thefeature.json`.
7. Solo con pruebas en verde, QA APROBADO y sin hallazgos críticos o altos pendientes, sigue la publicación que indique el `CLAUDE.md` del proyecto. Si no, no publiques y explica por qué.

En un proyecto nuevo: ejecuta los pasos 1 y 5 y agrega a su `CLAUDE.md` que antes de publicar se usa esta skill.
