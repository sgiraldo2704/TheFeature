---
name: agregar-cambio
description: Agrega o cambia funcionalidad, o corrige un fallo, en un proyecto existente siguiendo el ciclo, y registra la nueva versión en docs/IDEACION.md. Úsala cuando el usuario pida una función nueva, un cambio de requerimiento o la corrección de un error.
argument-hint: <cambio>
---

# Iterar un proyecto

Cambio pedido: $ARGUMENTS

Si viene de `docs/MEJORAS.md`, márcala como `elegida` y, al terminar, como `hecha`.

**Primero elige la vía** y dila.
- **Corta** (solo si ya existe `docs/PRD.md`; si falta, va la completa): un fallo o ajuste pequeño, sin pieza, servicio, dependencia, dato, pantalla ni consumo nuevo, y que no toque inicio de sesión, permisos, datos personales ni pagos. Anota el cambio en `docs/IDEACION.md`; Codex escribe primero una prueba que reproduzca el fallo (debe fallar) y luego lo corrige; sigue la vía corta de `thefeature:revisar-antes-de-publicar`. Ante la duda, o si el cambio crece, usa la completa.
- **Completa:** todo lo demás, con los pasos siguientes. Si corrige un fallo, también con su prueba primero.

1. Lee `docs/IDEACION.md` y `docs/PRD.md`. Si faltan, créalos con las plantillas de `${CLAUDE_SKILL_DIR}/../crear-proyecto/plantillas/` a partir de lo que haya en el proyecto, y marca como reconstruido lo que no conste.
2. Pregunta solo lo que cambie el diseño (máximo 4 preguntas).
3. Agrega al final de `docs/IDEACION.md` una versión nueva, con fecha: **Idea inicial** (el pedido tal como llegó), **Qué cambia respecto a la versión anterior** y **Refinamiento con Claude**. No reescribas versiones anteriores.
4. El agente `thefeature:analista-de-negocio` devuelve el PRD actualizado y **tú lo escribes** en `docs/PRD.md`. Lo que proponga añadir entra solo con el sí del usuario; anota cada decisión.
5. Antes del plan:
   - Si el cambio agrega una **pieza, servicio, dependencia o dato nuevo**, o cambia cuánto se consume de un cupo o costo, consulta al agente `thefeature:arquitecto` en modo diseño. Prueba lo riesgoso que señale (di cuánto gasta y espera el sí). Ante la duda, consúltalo.
   - Si agrega o modifica pantallas, usa la skill `thefeature:prototipar`.
6. Propón el plan y espera el visto bueno. Al aprobarse, cambia el estado a `aprobado AAAA-MM-DD` y, si se consultó al arquitecto, actualiza `docs/ARQUITECTURA.md` (con su línea en "Cambios").
7. Delega el código a `codex:codex-rescue` y verifica.
8. Skill `thefeature:revisar-antes-de-publicar`.
9. Si lo construido difiere de lo aprobado, anótalo en esa versión.
