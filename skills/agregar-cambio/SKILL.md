---
name: agregar-cambio
description: Agrega o cambia funcionalidad, o corrige un fallo, en un proyecto existente siguiendo el ciclo, y registra la nueva versión en docs/IDEACION.md. Úsala cuando el usuario pida una función nueva, un cambio de requerimiento o la corrección de un error.
argument-hint: <cambio>
---

# Iterar un proyecto

Cambio pedido: $ARGUMENTS

Si viene de `docs/MEJORAS.md`, márcala como `elegida` y, al terminar, como `hecha`.

1. Lee `docs/IDEACION.md`. Si no existe, créalo con la plantilla `${CLAUDE_SKILL_DIR}/../crear-proyecto/plantillas/IDEACION.md` a partir de lo que haya en el proyecto, y marca como reconstruido lo que no conste.
2. Pregunta solo lo que cambie el diseño (máximo 4 preguntas).
3. Agrega al final una versión nueva, con fecha: **Idea inicial** (el pedido tal como llegó), **Qué cambia respecto a la versión anterior** (se agrega, se modifica, se quita) y **Refinamiento con Claude**, con la misma estructura de la plantilla. No reescribas versiones anteriores.
4. Antes del plan:
   - Si el cambio agrega una **pieza, servicio, dependencia o dato nuevo**, o cambia cuánto se consume de un cupo o costo, consulta al agente `thefeature:arquitecto` en modo diseño. Prueba lo riesgoso que señale (di cuánto gasta y espera el sí). Ante la duda, consúltalo.
   - Si agrega o modifica pantallas, usa la skill `thefeature:prototipar`.
5. Propón el plan y espera el visto bueno. Al aprobarse, cambia el estado a `aprobado AAAA-MM-DD` y, si se consultó al arquitecto, actualiza `docs/ARQUITECTURA.md` (con su línea en "Cambios").
6. Delega el código a `codex:codex-rescue` y verifica.
7. Skill `thefeature:revisar-antes-de-publicar`.
8. Si lo construido difiere de lo aprobado, anótalo en esa versión.
