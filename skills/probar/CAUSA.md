# Causa demostrada y pruebas primero

## Corregir un fallo
1. **Reproducir** con la prueba o los pasos más pequeños. Anota qué se esperaba y qué ocurrió.
2. **Plantear** una causa concreta: qué línea o dato lo produce y por qué. Es una hipótesis, aunque la haya dado el usuario.
3. **Comprobarla** con evidencia: un valor observado, un registro o un cambio mínimo que haga aparecer y desaparecer el fallo. Si no se cumple, descártala y plantea otra.
4. **Corregir** la causa, no el síntoma, y ver pasar la prueba que fallaba.

Si no se puede reproducir, no corrijas a ciegas: agrega registro (sin datos personales) o pregunta al usuario qué estaba haciendo. Dile que la causa sigue sin demostrarse.

## Construir algo nuevo
En **un mismo encargo**, Codex escribe las pruebas de los criterios de la tarea, las ejecuta y muestra que fallan por el motivo esperado (no por un error de sintaxis o de importación), construye y muestra que pasan. No cambia las pruebas para que pasen.

Sin prueba previa solo lo que es únicamente visual, de textos o de configuración: se comprueba en el recorrido.

## Evidencia
Una línea por tarea o fallo: prueba, motivo por el que fallaba, resultado final y, si era un fallo, la causa. Va en `docs/PLAN.md`; en la vía corta, en la versión de `docs/IDEACION.md`.
