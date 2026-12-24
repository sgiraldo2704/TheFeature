---
name: crear-proyecto
description: Punto de entrada del ciclo de desarrollo. Convierte un requerimiento en un proyecto nuevo, probado, revisado y documentado. Úsala cuando el usuario entregue un requerimiento o pida crear un proyecto, app o microapp nueva.
argument-hint: <requerimiento>
---

# De requerimiento a proyecto

Requerimiento: $ARGUMENTS

Claude orquesta y verifica; Codex (plugin `codex`) escribe el código. Si Codex no está disponible, avisa y pregunta antes de seguir.

1. **Refinar la idea.** Lee `${CLAUDE_SKILL_DIR}/discovery.md` y sigue su discovery (máximo 15 preguntas) antes de escribir el requerimiento o proponer el plan.
2. **Definir.** Pregunta la carpeta si no está dada; no escribas sobre un proyecto existente. Mueve la sesión a esa carpeta, o usa rutas absolutas y pásasela a Codex y a los agentes. Crea `docs/IDEACION.md` con la plantilla `${CLAUDE_SKILL_DIR}/plantillas/IDEACION.md`: en la versión 1, la idea inicial textual y el refinamiento (cada pregunta, respuesta, consenso y dependencias, y el requerimiento refinado).
3. **Planear.** Primero el agente `thefeature:arquitecto` evalúa la arquitectura (pásale la ruta del proyecto). Muestra al usuario su recomendación y la comparación, y con la arquitectura elegida propón tareas pequeñas. Escribe `docs/ARQUITECTURA.md` con la plantilla `${CLAUDE_SKILL_DIR}/plantillas/ARQUITECTURA.md` a partir del reporte del agente y la opción que elija el usuario; en `docs/IDEACION.md` anota solo la opción elegida, por qué y el enlace a ese documento. Si el proyecto tiene pantallas, ejecuta antes la skill `thefeature:prototipar` y ajusta el plan con lo aprobado. Espera el visto bueno y entonces cambia el estado de la versión a `aprobado AAAA-MM-DD`.
4. **Preparar.** `git init` y copia de `${CLAUDE_SKILL_DIR}/plantillas/`: `CLAUDE.md` en la raíz, `CASOS.md` en `tests/`, `pruebas.yml` en `.github/workflows/`. Crea `thefeature.json` con `nombre`, `descripcion`, `app` (URL, vacía hasta desplegar) y `repo`. Crea un `.gitignore` que excluya secretos y dependencias. El proyecto necesita `npm test` y `package-lock.json`, o el workflow fallará.
5. **Construir.** Delega cada tarea a `codex:codex-rescue` y verifica el resultado.
6. **Validar.** Skill `revisar-antes-de-publicar`. Cada criterio de aceptación debe tener al menos un caso en `tests/CASOS.md`.
7. **Subir a GitHub.** Solo con el ciclo aprobado. Comprueba que no haya secretos, haz el commit y ejecuta `gh repo create <nombre> --private --source . --remote origin --push` (en Windows, si `gh` no está en el PATH: `C:\Program Files\GitHub CLI\gh.exe`). El repositorio siempre es privado. Si ya existe un remoto o un repositorio con ese nombre, pregunta. Si `gh` no está instalado o sin sesión, dilo y sigue.
8. **Entregar.** Qué se construyó, cómo probarlo, qué falta para que un fallo bloquee el despliegue (en Workers Builds, `npm test` como comando de compilación), resultado de las revisiones y pendientes. No despliegues ni cambies la visibilidad del repositorio sin que el usuario lo pida.
