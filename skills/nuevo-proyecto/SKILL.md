---
name: nuevo-proyecto
description: Punto de entrada del ciclo de desarrollo. Convierte un requerimiento en un proyecto nuevo, probado, revisado y documentado. Úsala cuando el usuario entregue un requerimiento o pida crear un proyecto, app o microapp nueva.
argument-hint: <requerimiento>
---

# De requerimiento a proyecto

Requerimiento: $ARGUMENTS

Claude orquesta y verifica; Codex (plugin `codex`) escribe el código. Si Codex no está disponible, avisa y pregunta antes de seguir.

1. **Entender.** Pregunta solo lo que cambie el diseño (máximo 4 preguntas). Lo demás decídelo y anótalo como supuesto.
2. **Definir.** Pregunta la carpeta si no está dada; no escribas sobre un proyecto existente. Crea `docs/REQUERIMIENTO.md`: objetivo, usuarios, alcance, fuera de alcance, criterios de aceptación y supuestos.
3. **Planear.** Propón arquitectura y tareas pequeñas. Sin otra preferencia: Cloudflare Workers con D1. Espera el visto bueno.
4. **Preparar.** `git init` y copia de `${CLAUDE_SKILL_DIR}/plantillas/`: `CLAUDE.md` en la raíz, `CASOS.md` en `tests/`, `pruebas.yml` en `.github/workflows/`. Incluye un `.gitignore` sin secretos.
5. **Construir.** Delega cada tarea a `codex:codex-rescue` y verifica el resultado.
6. **Validar.** Skill `ciclo-desarrollo`. Cada criterio de aceptación debe tener al menos un caso en `tests/CASOS.md`.
7. **Entregar.** Qué se construyó, cómo probarlo, resultado de las revisiones y pendientes. No crees repositorios remotos, hagas push ni despliegues sin que el usuario lo pida.
