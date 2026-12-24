---
name: actualizar-pruebas
description: Actualiza el catálogo de casos de uso y las pruebas automatizadas del proyecto. Úsala siempre que se agregue o cambie una funcionalidad, se corrija un error, y antes de publicar o desplegar.
---

# Actualizar pruebas

1. Mira qué cambió: `git diff main` más los archivos nuevos de `git status`. Si el repositorio aún no tiene commits, revisa todo el proyecto.
2. Actualiza `tests/CASOS.md`: tabla con ID, caso de uso, resultado esperado y archivo de prueba. Cubre el camino feliz, las entradas inválidas, los límites, los permisos y las fallas de dependencias. No borres un caso salvo que la funcionalidad haya desaparecido.
   - Antes de cambiar el caso o su resultado esperado, copia la versión que había a la sección `## Historial` del mismo archivo: ID, fecha del cambio, caso y resultado anteriores, y motivo.
   - Guarda solo las 2 versiones anteriores de cada ID, la más reciente primero; al entrar una tercera, quita la más antigua.
   - Si la funcionalidad desaparece, quita el caso de la tabla y déjalo en el historial marcado como eliminado.
   - Los casos nuevos y los cambios de redacción que no alteran el comportamiento no generan historial.
3. Pide a Codex (subagente `codex:codex-rescue`) las pruebas que falten, con el ID del caso en el nombre. Claude no escribe el código.
4. Si el proyecto no tiene `npm test` (o su equivalente) ni `.github/workflows/pruebas.yml`, pide a Codex que los cree.
5. Ejecuta las pruebas. No debilites ni borres una prueba para que pase: si falla por un error real, repórtalo.
6. Entrega un reporte corto: casos nuevos o cambiados (con el antes y el después de cada cambio), pruebas que pasan y fallan, y casos sin prueba.
