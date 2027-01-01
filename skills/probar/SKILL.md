---
name: probar
description: Actualiza el catálogo de casos de uso y las pruebas automatizadas del proyecto. Úsala siempre que se agregue o cambie una funcionalidad, se corrija un error, y antes de publicar o desplegar.
---

# Actualizar pruebas

1. Mira qué cambió: `git diff <commit aprobado de docs/APROBACION.md>` más los archivos nuevos de `git status`. Si no hay aprobación previa, revisa todo el proyecto.
2. Actualiza `tests/CASOS.md`: tabla con ID, caso de uso, resultado esperado y archivo de prueba. Cubre el camino feliz, las entradas inválidas, los límites, los permisos y las fallas de dependencias. No borres un caso salvo que la funcionalidad haya desaparecido.
   - Antes de cambiar el caso o su resultado esperado, copia la versión que había a la sección `## Historial` del mismo archivo: ID, fecha del cambio, caso y resultado anteriores, y motivo.
   - Guarda solo las 2 versiones anteriores de cada ID, la más reciente primero; al entrar una tercera, quita la más antigua.
   - Si la funcionalidad desaparece, quita el caso de la tabla y déjalo en el historial marcado como eliminado.
   - Los casos nuevos y los cambios de redacción que no alteran el comportamiento no generan historial.
3. Pide a Codex (subagente `codex:codex-rescue`) las pruebas que falten (las de cada tarea ya se escribieron al construirla), con el ID del caso en el nombre. Claude no escribe el código.
4. Si el proyecto no tiene `npm test` (o su equivalente) ni `.github/workflows/pruebas.yml`, pide a Codex que los cree.
5. Comprueba que `npm test` no llame de verdad a servicios externos; si lo hace, no lo ejecutes: pide a Codex que pase esas pruebas a un comando aparte. Luego ejecuta las pruebas con la salida a un archivo fuera del proyecto (`f=$(mktemp); npm test >"$f" 2>&1; echo "salida $? $f"`). Con `grep` o `tail` en Bash, lee los totales y busca los ID de los casos sin abrirlo entero; un ID que no aparezca no se da por pasado (repite con un reporte que muestre los nombres). Si la salida no es 0, lee el bloque de cada fallo, y más solo si no basta. No debilites, borres ni marques como pendiente una prueba para que pase: si falla por un error real, demuestra la causa con `${CLAUDE_SKILL_DIR}/CAUSA.md` y repórtala. Un fallo solo queda como aceptado si el usuario lo dice; anótalo en `tests/CASOS.md` con la fecha.
6. Una llamada externa solo simulada no está comprobada: hazla una vez de verdad, a través del código y con datos y recursos de prueba. Si gasta, envía algo o puede cambiar datos reales, di cuánto o qué y espera el sí. Anota en el reporte servicio, operación, versión y resultado, o que quedó no comprobada. Repítela solo si cambia su código, configuración o versión.
7. Escribe `tests/REPORTE.md` a partir de la salida real de la ejecución, reemplazando el anterior (el historial queda en git). Conserva las secciones de recorridos como usuario y de llamadas externas, con la fecha y el commit de cada resultado, salvo lo que se volvió a comprobar:
   - Fecha, commit (o "sin commit"), comando ejecutado y veredicto: PASÓ o FALLÓ.
   - Totales: pasan, fallan, pendientes y casos sin prueba.
   - Tabla de cada caso de `tests/CASOS.md`: ID, escenario y resultado.
   - Por cada fallo: qué se esperaba, qué ocurrió y archivo y línea.
   - Qué no se probó (por ejemplo, la interfaz en un navegador).
   Si las pruebas no se pudieron ejecutar, el veredicto es NO EJECUTADO, con el motivo.
8. Entrega un resumen corto: veredicto, fallos y casos nuevos o cambiados (con el antes y el después de cada cambio).
