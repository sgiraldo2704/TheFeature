# Cuaderno de aprendizajes

Una entrada por aprendizaje, máximo 40 activas; al llegar al tope, unir o archivar. Este repositorio es público: sin claves, datos personales ni contenido privado de las aplicaciones.

**Prioridades:** 1 tokens sin bajar calidad · 2 calidad de los agentes · 3 tiempos.
**Estados:** `hallazgo` · `probado` · `descartado` (con el motivo) · `aplicado` (con su PR).

| ID | Prioridad | Aprendizaje | Evidencia o fuente | Estado |
| --- | --- | --- | --- | --- |
| F1 | 2 | Un agente que aprueba o rechaza debe calibrarse con ejemplos etiquetados, buenos y malos, antes de usarse | En un proyecto real rechazó las 11 tomas buenas de una ejecución; tras calibrarlo con 27 ejemplos aprobó las 17 buenas y detectó 9 de 10 malas | aplicado en 0.21.0, recortado; detalle abajo |
| F2 | 2 | Las pruebas simuladas no bastan para programas externos: hace falta una ejecución real corta | Un formato de salida mal pedido pasó las pruebas y fallaba siempre en la realidad | aplicado en 0.21.0, recortado; falta probarlo con un servicio opaco |
| F3 | 2 | Una instrucción ambigua en una corrección puede quitar algo aprobado; conviene citar el criterio que debe conservarse | Una tanda de corrección eliminó un aviso requerido y los revisores lo detectaron | descartado: las instrucciones actuales ya lo hacen; reabrir si se repite |
| F4 | 1 | Dividir el trabajo de IA en lotes guardados evita pagarlo otra vez al continuar | Proyecto real, con prueba automática | aplicado en 0.21.0, recortado; detalle abajo |
| F5 | 1 | Las salidas largas de pruebas y comandos deberían ir a un archivo, y a la conversación solo entrar los totales y los fallos | Repositorio `jueyi6/empstack`; detalle abajo | aplicado (PR #2) |
| F6 | 2 | Una prueba de medidas depende del equipo donde corre y falla en la nube | Comprobado el 2027-01-01 en `main`; detalle abajo | aplicado: altura fija en la prueba; pasa en la nube (48 de 48) |

## Detalle

### F1 a F4. Comparación de la versión anterior y la nueva (2027-01-01)
Agentes Sonnet en casos pequeños, 2 o 3 intentos por versión: sirve para ver daños, no para demostrar mejoras. Un agente independiente juzgó los textos en dos rondas.
- **F1:** la versión anterior ya pedía 100 a 200 ejemplos marcados. Exigir «unos 20» bajó la muestra, así que se quitó la cifra. Queda lo que sí faltaba: no inventarlos, que decida una persona mientras tanto y guardarlos como prueba.
- **F2:** las dos versiones hallaron siempre el fallo que la simulación ocultaba. Con una llamada de pago, la anterior pidió permiso para comprobarla 1 de 2 veces; la nueva, 2 de 2. Falta un servicio cuyo código no se pueda leer.
- **F3:** 3 encargos por versión conservaron todo lo aprobado, sin diferencia. No se midió lo que hace Codex con ellos.
- **F4:** la anterior casi siempre lo proponía como ahorro; ahora es requisito.
- **Revisión en el PC (2027-01-01):** Codex halló 2 P1 de permisos (gastar cupo dentro de `npm test` y alterar datos reales con una llamada gratuita); corregidos en dos tandas. Con una llamada gratuita que borra notas, `probar` pidió permiso sin llamar 2 de 2 veces; QA detectó el fallo y la prueba omitida 1 de 1. No se comparó con la versión anterior.
- **Agente `juez`:** probado con 3 casos ya resueltos: descartó F1 con cifra y F3, y recortó F5 por la ruta `/tmp` en Windows. Muestra pequeña.
- **Modelo del juez (2027-01-01):** 2 intentos por configuración, a ciegas, sobre la 0.21.0 sin corregir, con 6 fallos que Codex ya había señalado. Opus medio: 2 a 4, unos 0,47 USD por veredicto. Opus xhigh: 5 y 5, unos 0,76. Sonnet high: 5 y 5, unos 0,36, pero pidió más pruebas donde bastaba recortar. Fable: no corrió, exige créditos de uso. Se eligió Opus xhigh. Cinco de los 6 juicios hallaron además que el plan ya no exigía los topes de gasto; corregido.
- **Lección:** probar la versión anterior con el mismo caso antes de agregar una regla.

### F5. Salidas largas a un archivo
- **Idea:** una salida larga que se queda en la conversación se vuelve a pagar en cada paso siguiente. `empstack` guarda la salida completa aparte y deja una nota corta. Aquí bastaría una instrucción, sin instalar nada.
- **Dónde:** `skills/probar/SKILL.md` (paso 5) y `agents/qa-revisor.md` (paso 2): salida completa a un archivo; leer totales y, si algo falla, solo ese bloque.
- **Fuente:** https://github.com/jueyi6/empstack (`plugin/hooks/lib/tool-output-fold.mjs`, leído, no ejecutado). Licencia MIT. Activo esta semana.
- **Dice la fuente, sin comprobar:** su mecanismo automático bajó el costo entre 37 % y 76 % en tres tareas con salidas largas. No vale para una simple instrucción.
- **Medido aquí (2027-01-01, Node 22, en la nube):** `node --test` en este repositorio imprime 11.052 caracteres; las últimas 9 líneas (totales), 109; con `--test-reporter=dot`, 1.556.
- **Coste:** unas 40 palabras de instrucciones.
- **Riesgo:** recortar de más y ocultar un fallo. Conservar siempre el código de salida y abrir el archivo si no es 0.
- **Prueba (menos de 1 hora, gasta cupo):** en una carpeta temporal con una prueba que falla, correr `probar` antes y después; comparar tokens de entrada y comprobar que `tests/REPORTE.md` señala el mismo fallo.

### F6. La prueba de medidas fallaba en la nube (resuelto)
En el Chromium de la nube un campo sin estilos mide 21 px, menos que los 24 que exige la medida. Se fijó la altura en la página de ejemplo de `scripts/medir.test.mjs` (commit `c67d119`), sin tocar `medir()`.

Revisados el 2027-01-01 sin anotarlos: `mocasus/paleo` (su medición solo cuenta las respuestas, con 6 tareas y una ejecución) y `Nanako0129/sepia` (guía de estilo muy extensa).
