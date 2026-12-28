## Reparto de trabajo
- Claude orquesta: entiende el pedido, divide en tareas pequeñas y verifica.
- Codex escribe el código, corrige y refactoriza. Máximo 2 rondas de corrección por tarea; después, preguntar.

## Cambios
- Toda función nueva o cambio de requerimiento entra por la skill `thefeature:agregar-cambio`, que lo registra en `docs/IDEACION.md`.

## Retomar
- Si `docs/PLAN.md` está `propuesto` o `aprobado` (no `terminado`), sigue desde ahí con la skill `thefeature:agregar-cambio`.

## Publicar
- "Publica" o "despliega" va siempre por la skill `thefeature:publicar`. No hacer push a `main` ni `wrangler deploy` por fuera de ella.
- Antes del commit, comprobar que no haya secretos.
