---
name: iterar-proyecto
description: Agrega o cambia funcionalidad en un proyecto existente siguiendo el ciclo, y registra la nueva versión en docs/IDEACION.md. Úsala cuando el usuario pida una función nueva o un cambio de requerimiento.
argument-hint: <cambio>
---

# Iterar un proyecto

Cambio pedido: $ARGUMENTS

1. Lee `docs/IDEACION.md`. Si no existe, créalo con la plantilla `${CLAUDE_SKILL_DIR}/../nuevo-proyecto/plantillas/IDEACION.md` a partir de lo que haya en el proyecto, y marca como reconstruido lo que no conste.
2. Pregunta solo lo que cambie el diseño (máximo 4 preguntas).
3. Agrega al final una versión nueva, con fecha: **Idea inicial** (el pedido tal como llegó), **Qué cambia respecto a la versión anterior** (se agrega, se modifica, se quita) y **Refinamiento con Claude**, con la misma estructura de la plantilla. No reescribas versiones anteriores.
4. Propón el plan y espera el visto bueno. Al aprobarse, cambia el estado a `aprobado AAAA-MM-DD`.
5. Delega el código a `codex:codex-rescue` y verifica.
6. Skill `thefeature:ciclo-desarrollo`.
7. Si lo construido difiere de lo aprobado, anótalo en esa versión.
