---
name: crear-proyecto
description: Punto de entrada del ciclo de desarrollo. Convierte un requerimiento en un proyecto nuevo, probado, revisado y documentado. Úsala cuando el usuario entregue un requerimiento o pida crear un proyecto, app o microapp nueva.
argument-hint: <requerimiento>
---

# De requerimiento a proyecto

Requerimiento: $ARGUMENTS

Claude orquesta y verifica; Codex (plugin `codex`) escribe el código. Si Codex no está disponible, avisa y pregunta antes de seguir.

Si la carpeta ya tiene un `docs/PLAN.md` sin terminar (`propuesto` o `aprobado`), no empieces de nuevo: sigue "Retomar" de `thefeature:agregar-cambio`.

1. **Refinar la idea.** Lee `${CLAUDE_SKILL_DIR}/discovery.md` y sigue su discovery (máximo 15 preguntas) antes de escribir el requerimiento o proponer el plan.
2. **Definir.** Pregunta la carpeta si no está dada; no escribas sobre un proyecto existente. Mueve la sesión a esa carpeta, o usa rutas absolutas y pásasela a Codex y a los agentes. Antes de crear nada más, `git init` y un `.gitignore` que excluya secretos, datos locales y dependencias. Crea `docs/IDEACION.md` con la plantilla `${CLAUDE_SKILL_DIR}/plantillas/IDEACION.md`: en la versión 1, la idea inicial textual y el refinamiento (cada pregunta, respuesta, consenso y dependencias, y el requerimiento refinado).
   - **PRD.** El agente `thefeature:analista-de-negocio` desarrolla el pedido. Escribe `docs/PRD.md` con la plantilla `${CLAUDE_SKILL_DIR}/plantillas/PRD.md`. Muestra al usuario los criterios y, aparte, lo que propone añadir con su costo: **nada de eso entra al alcance sin su sí**. Anota cada decisión y, al aprobarse, el estado. Si el supuesto más riesgoso se puede comprobar barato, propón hacerlo antes de construir y anota el resultado.
3. **Arquitectura y plan.**
   - El agente `thefeature:arquitecto` en modo diseño (pásale la ruta del proyecto). Muestra al usuario su recomendación, la comparación y los cupos y costos; el usuario elige.
   - **Prueba lo riesgoso** que señaló, con el experimento más pequeño (Codex escribe lo que haga falta, fuera de la aplicación). Antes de gastar cupo o dinero, di cuánto y espera el sí. Si un riesgo se confirma, vuelve al agente antes de seguir.
   - Escribe `docs/ARQUITECTURA.md` con la plantilla `${CLAUDE_SKILL_DIR}/plantillas/ARQUITECTURA.md`, con los resultados de las pruebas; en `docs/IDEACION.md` anota solo la opción elegida, por qué y el enlace.
   - Si el proyecto tiene pantallas, ejecuta la skill `thefeature:prototipar`.
   - Escribe `docs/PLAN.md` con la plantilla `${CLAUDE_SKILL_DIR}/plantillas/PLAN.md` en estado `propuesto`: tareas pequeñas que sigan la organización del código, cubran los criterios del PRD e incluyan los topes y demás requisitos de consumo del arquitecto. Muéstralo, espera el visto bueno y cambia el estado del plan, de la versión y de la arquitectura a `aprobado AAAA-MM-DD`.
4. **Preparar.** Copia de `${CLAUDE_SKILL_DIR}/plantillas/`: `CLAUDE.md` en la raíz, `CASOS.md` en `tests/`, `pruebas.yml` en `.github/workflows/`. Crea `thefeature.json` con `nombre`, `descripcion`, `app` (URL, vacía hasta desplegar) y `repo`. El proyecto necesita `npm test` y `package-lock.json`, o el workflow fallará.
5. **Construir.** Una tarea del plan a la vez: márcala `en curso`, delégala a `codex:codex-rescue` con las pruebas primero (`${CLAUDE_SKILL_DIR}/../probar/CAUSA.md`), verifica el resultado y solo entonces márcala `hecha` con su evidencia. Si algo se detiene, anótalo en "Para retomar". Si Codex falla, reinténtalo una vez (el error 1909 de Windows es un bloqueo de unos 10 minutos: espera antes); si sigue igual, avisa y pregunta: no escribas tú el código.
6. **Validar.** Skill `revisar-antes-de-publicar`. Cada criterio de `docs/PRD.md` debe tener al menos un caso en `tests/CASOS.md`.
7. **Subir a GitHub.** Solo con el ciclo aprobado. Comprueba que no haya secretos, haz el commit y ejecuta `gh repo create <nombre> --private --source . --remote origin --push` (en Windows, si `gh` no está en el PATH: `C:\Program Files\GitHub CLI\gh.exe`). El repositorio siempre es privado. Si ya existe un remoto o un repositorio con ese nombre, pregunta. Si `gh` no está instalado o sin sesión, dilo y sigue.
8. **Entregar.** Qué se construyó, cómo probarlo, qué falta para que un fallo bloquee el despliegue (en Workers Builds, `npm test` como comando de compilación), resultado de las revisiones y pendientes. No despliegues ni cambies la visibilidad del repositorio sin que el usuario lo pida.
