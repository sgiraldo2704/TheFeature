---
name: ciclo-desarrollo
description: Ciclo de desarrollo completo antes de publicar o desplegar (pruebas, QA, seguridad y escalabilidad, documentación). Úsala cuando el usuario diga "publica" o "despliega", o para montar el ciclo en un proyecto nuevo.
---

# Ciclo de desarrollo

Claude orquesta y verifica; Codex escribe el código.

1. Skill `thefeature:actualizar-pruebas`.
2. Revisión de Codex (`/codex:review`); si no puedes invocarla, dilo en el reporte. Luego, en paralelo, los agentes `thefeature:qa-revisor` y `thefeature:revisor-seguridad-escala`.
3. Si alguno bloquea: Codex corrige (máximo 2 rondas; después pregunta al usuario) y se repite la revisión.
4. Skill `thefeature:documentar-flujo`.
5. Actualiza el panel: `node "${CLAUDE_SKILL_DIR}/../../panel/generar.mjs"`. Si hay una URL nueva de la aplicación, anótala antes en `thefeature.json`.
6. Solo con pruebas en verde y ambos APROBADO, sigue la publicación que indique el `CLAUDE.md` del proyecto. Si no, no publiques y explica por qué.

En un proyecto nuevo: ejecuta los pasos 1 y 4 y agrega a su `CLAUDE.md` que antes de publicar se usa esta skill.
