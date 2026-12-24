---
name: publicar
description: Despliega un proyecto en Cloudflare, creando la base de datos D1 cuando la necesita. Es el único camino para publicar. Úsala solo cuando el usuario diga "publica" o "despliega".
---

# Desplegar en Cloudflare

Solo cuando el usuario lo pida.

1. **Aprobación.** Lee el commit de `docs/APROBACION.md` y comprueba que no cambió nada desde entonces: `git diff <hash> -- . ":!docs" ":!tests/REPORTE.md" ":!thefeature.json"` vacío y sin archivos nuevos en `git status` fuera de esas rutas. Si falta el archivo o hay cambios, ejecuta `thefeature:revisar-antes-de-publicar` antes de seguir.
2. **Sesión.** `npx wrangler whoami`. Si no hay sesión, pide al usuario ejecutar `npx wrangler login`; no introduzcas credenciales.
3. **Base de datos**, solo si el proyecto la usa y `database_id` falta o es de ejemplo: revisa `npx wrangler d1 list`. Si ya existe una con ese nombre, pregunta antes de usarla. Si no, `npx wrangler d1 create <nombre>` y pon el identificador en `wrangler.toml`.
4. **Migraciones.** `npx wrangler d1 migrations apply <nombre> --remote`. Si una migración borra o altera datos existentes, explícalo y pide confirmación antes.
5. **Confirmar.** Di qué se va a publicar y que quedará accesible en internet; espera el sí.
6. **Desplegar**, por una sola vía:
   - Si el repositorio está conectado a Workers Builds (un push a `main` despliega solo; lo indica su `CLAUDE.md` o el usuario): haz push a `main` y comprueba con `npx wrangler deployments list` que salió una versión nueva. No ejecutes además `wrangler deploy`.
   - Si no: `npx wrangler deploy`.
   Nunca hagas push a `main` en un proyecto conectado sin haber pasado los pasos 1 a 5.
7. **Secretos.** Si el proyecto necesita una clave, pide al usuario ejecutar `npx wrangler secret put <NOMBRE>` y escribirla él mismo.
8. **Verificar** que la URL responde, sin crear datos reales.
9. Anota la URL en `thefeature.json`, commit y push de la configuración, y regenera el panel: `node "${CLAUDE_SKILL_DIR}/../../panel/generar.mjs"`. En un proyecto conectado a Workers Builds, cada push a `main` vuelve a desplegar: incluye `wrangler.toml` y la URL conocida en el push del paso 6, y lo que anotes después déjalo en un commit local.
10. **Mejoras.** Con el despliegue verificado, pasa la ruta del proyecto al agente `thefeature:asesor-mejoras`. Escribe su reporte en `docs/MEJORAS.md` (una versión por despliegue: fecha, commit y las 5 propuestas con estado `propuesta`, `elegida`, `hecha` o `descartada`) en un commit local, y muéstraselas al usuario. No implementes ninguna: las que elija entran por `thefeature:agregar-cambio`.
