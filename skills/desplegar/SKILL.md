---
name: desplegar
description: Despliega un proyecto en Cloudflare, creando la base de datos D1 cuando la necesita. Úsala solo cuando el usuario pida desplegar o publicar un proyecto en internet.
---

# Desplegar en Cloudflare

Solo cuando el usuario lo pida.

1. **Ciclo.** `thefeature:ciclo-desarrollo` debe estar aprobado para el código que se va a desplegar.
2. **Sesión.** `npx wrangler whoami`. Si no hay sesión, pide al usuario ejecutar `npx wrangler login`; no introduzcas credenciales.
3. **Base de datos**, solo si el proyecto la usa y `database_id` falta o es de ejemplo: revisa `npx wrangler d1 list`. Si ya existe una con ese nombre, pregunta antes de usarla. Si no, `npx wrangler d1 create <nombre>` y pon el identificador en `wrangler.toml`.
4. **Migraciones.** `npx wrangler d1 migrations apply <nombre> --remote`. Si una migración borra o altera datos existentes, explícalo y pide confirmación antes.
5. **Confirmar.** Di qué se va a publicar y que quedará accesible en internet; espera el sí.
6. **Desplegar.** `npx wrangler deploy`.
7. **Secretos.** Si el proyecto necesita una clave, pide al usuario ejecutar `npx wrangler secret put <NOMBRE>` y escribirla él mismo.
8. **Verificar** que la URL responde, sin crear datos reales.
9. Anota la URL en `thefeature.json`, commit y push de la configuración, y regenera el panel: `node "${CLAUDE_SKILL_DIR}/../../panel/generar.mjs"`.
