---
name: agregar-cambio
description: Agrega o cambia funcionalidad, corrige un fallo o retoma un plan a medias en un proyecto existente siguiendo el ciclo, y registra la versión en docs/IDEACION.md. Úsala cuando el usuario pida una función nueva, un cambio de requerimiento, la corrección de un error, seguir donde quedó o dar el siguiente paso de una versión, siempre antes de tocar el código.
argument-hint: <cambio>
---

# Iterar un proyecto

Cambio pedido: $ARGUMENTS

Si viene de `docs/MEJORAS.md`, márcala como `elegida` y, al terminar, como `hecha`.

**Retomar.** Si `docs/PLAN.md` está `propuesto`, muéstralo y espera el visto bueno (paso 6), sin crear otra versión ni otro plan. Si está `aprobado` (no `terminado`), aunque todo figure hecho, comprueba primero en el código y las pruebas qué está hecho de verdad: una tarea `hecha` sin evidencia o que no se sostiene vuelve a `pendiente`. Si falta algo de la preparación (paso 4 de `${CLAUDE_SKILL_DIR}/../crear-proyecto/SKILL.md`), complétalo sin sobrescribir lo que exista. Di en una línea dónde quedó y sigue desde la primera sin terminar (paso 7), sin pedir otra aprobación si el alcance es el mismo. Si está todo hecho, sigue en el paso 8. Si es la versión 1 de un proyecto nuevo, tras la aprobación termina con los pasos 7 y 8 de esa misma skill `crear-proyecto` (subir a GitHub y entregar). Si el usuario pide otra cosa con un plan a medias, pregunta si va después o lo reemplaza. Solo se hace antes si cabe en la vía corta y el plan aún no ha cambiado código desde el commit aprobado; si no, se aprobaría también lo que está sin terminar.

**Primero elige la vía** y dila.
- **Corta** (solo si ya existe `docs/PRD.md`; si falta, va la completa): un fallo o ajuste pequeño, sin pieza, servicio, dependencia, dato, pantalla ni consumo nuevo, y que no toque inicio de sesión, permisos, datos personales ni pagos. Anota el cambio en `docs/IDEACION.md`; si es un fallo, demuestra la causa. Encarga el cambio a `codex:codex-rescue` con la prueba primero (`${CLAUDE_SKILL_DIR}/../probar/CAUSA.md`), verifica que quedó hecho y anota ahí mismo la evidencia; no abre `docs/PLAN.md`. Después, la vía corta de `thefeature:revisar-antes-de-publicar`. Ante la duda, o si el cambio crece, usa la completa.
- **Completa:** todo lo demás, con los pasos siguientes. Si corrige un fallo, demuestra la causa antes del plan.

**En las dos vías:** si Codex falla, reinténtalo una vez (el error 1909 de Windows es un bloqueo de unos 10 minutos: espera antes); si sigue igual, avisa y pregunta: no escribas tú el código.

1. Lee `docs/IDEACION.md` y `docs/PRD.md`. Si faltan, créalos con las plantillas de `${CLAUDE_SKILL_DIR}/../crear-proyecto/plantillas/` a partir de lo que haya en el proyecto, y marca como reconstruido lo que no conste. Si el `CLAUDE.md` del proyecto no tiene las secciones de la plantilla de esa misma carpeta, agrégalas sin tocar lo demás: es lo que hace que cada sesión siga el ciclo.
2. Pregunta solo lo que cambie el diseño (máximo 4 preguntas).
3. Agrega al final de `docs/IDEACION.md` una versión nueva, con fecha: **Idea inicial** (el pedido tal como llegó), **Qué cambia respecto a la versión anterior** y **Refinamiento con Claude**. No reescribas versiones anteriores.
4. El agente `thefeature:analista-de-negocio` devuelve el PRD actualizado y **tú lo escribes** en `docs/PRD.md`. Lo que proponga añadir entra solo con el sí del usuario; anota cada decisión.
5. Antes del plan:
   - Si el cambio agrega una **pieza, servicio, dependencia o dato nuevo**, o cambia cuánto se consume de un cupo o costo, consulta al agente `thefeature:arquitecto` en modo diseño. Prueba lo riesgoso que señale (di cuánto gasta y espera el sí). Ante la duda, consúltalo.
   - Si agrega o modifica pantallas, usa la skill `thefeature:prototipar`.
6. Escribe el plan en `docs/PLAN.md` con la plantilla `${CLAUDE_SKILL_DIR}/../crear-proyecto/plantillas/PLAN.md`, en estado `propuesto`. Reemplaza el anterior solo si está `terminado` o si el usuario decidió abandonarlo; en ese caso, anota antes en su versión de `docs/IDEACION.md` la decisión, qué quedó hecho y qué no. Si dejó código sin aprobar, pregunta antes qué hacer con él: **conservarlo**, como tareas del plan nuevo con sus pruebas, o **apartarlo** en una rama propia con commit y dejar la carpeta como estaba antes de ese plan. Aparta solo lo de ese plan, no borres nada y comprueba con `git diff` que no quedó nada suyo. Incluye solo lo que el usuario decidió y los topes y demás requisitos de consumo del arquitecto, muéstralo y espera el visto bueno. Al aprobarse, cambia el estado del plan y de la versión a `aprobado AAAA-MM-DD` y, si se consultó al arquitecto, actualiza `docs/ARQUITECTURA.md` (con su línea en "Cambios").
7. Una tarea a la vez: `en curso`, encargo a `codex:codex-rescue` con las pruebas primero (`${CLAUDE_SKILL_DIR}/../probar/CAUSA.md`), verificación y solo entonces `hecha` con su evidencia. Si algo se detiene, anótalo en "Para retomar".
8. Skill `thefeature:revisar-antes-de-publicar`.
9. Si lo construido difiere de lo aprobado, anótalo en esa versión.
