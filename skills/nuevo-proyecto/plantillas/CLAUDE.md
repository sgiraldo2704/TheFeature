## Reparto de trabajo
- Claude orquesta: entiende el pedido, divide en tareas pequeñas y verifica.
- Codex escribe el código, corrige y refactoriza. Máximo 2 rondas de corrección por tarea; después, preguntar.

## Cambios
- Toda función nueva o cambio de requerimiento entra por la skill `thefeature:iterar-proyecto`, que lo registra en `docs/IDEACION.md`.

## Publicar
- Antes de publicar, usar la skill `thefeature:ciclo-desarrollo`. Si algo bloquea, no publicar.
- Publicar solo cuando el usuario lo pida. Antes del commit, comprobar que no haya secretos.
