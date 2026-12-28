# Flujo

1. **Tú:** entregas el requerimiento (`crear-proyecto`).
2. **Claude y tú:** refinan la idea con un discovery de hasta 15 preguntas, cierran una visión de MVP y una escalable, y lo registran en `docs/IDEACION.md`. El **analista de negocio** lo desarrolla en `docs/PRD.md` (criterios funcionales y de experiencia); tú decides qué entra. El **agente arquitecto** evalúa las opciones, sus cupos y costos y los riesgos; tú eliges, lo riesgoso se prueba y Claude propone el plan. Si hay pantallas, la **skill `prototipar`** con el **agente de UX/UI** define el diseño (`docs/DISENO.md`): parte del mundo del producto y de tus gustos, compara tres direcciones, fija una firma y evita repetir tus otros proyectos (`scripts/identidades.mjs`). Luego arma el prototipo y lo mejora por su cuenta, antes de que apruebes el plan.
3. **Tú:** apruebas el plan.
4. **Claude:** prepara la carpeta del proyecto, git y las plantillas.
5. **Codex:** construye; Claude verifica.
6. **Recorrido y pruebas:** Claude comprueba los criterios en local y ejecuta `probar`. Registra los resultados en `tests/REPORTE.md`. En prototipo y aplicación, `scripts/capturar.mjs` captura cada estado a 375, 768 y 1280 px y mide contraste, tamaño de controles, texto recortado, nombres y descripciones. Un fallo medido impide el 4 en accesibilidad. Los fallos se diagnostican de inmediato.
7. **Revisión en paralelo:** con el código congelado, Claude pasa rutas y base de comparación a Codex, QA, arquitectura, seguridad y UX si hay pantallas. Solo lee código para verificar hallazgos o correcciones. UX entrega solo informe. QA aprueba o bloquea. Tú decides los desvíos de arquitectura.
8. **Corrección:** Claude consolida los hallazgos y Codex corrige en una tanda. Se repiten pruebas y recorrido afectado. Codex y los revisores afectados verifican en paralelo solo lo cambiado. Máximo dos tandas; después se te pregunta.
9. **UX:** diseño y primera revisión en Opus. En prototipo y aplicación, cada recalificación abre una llamada nueva en Sonnet con notas previas y capturas de lo afectado (`--solo`), incluidos cambios compartidos. Se conservan las demás notas. Meta de 4/5 en todo.
10. **Skill `documentar`:** documenta el flujo en el proyecto y la revisión registra el commit aprobado en `docs/APROBACION.md`.
11. **Claude:** crea el repositorio privado en GitHub, sube el proyecto y entrega qué se construyó, cómo probarlo, revisiones y pendientes.
12. **Tú:** decides si se publica.
13. **Skill `publicar`:** único camino para publicar. Comprueba que el código sea el aprobado, crea la base de datos si hace falta, guarda un punto de regreso, aplica migraciones, despliega, comprueba y anota la URL. Las claves las escribes tú.
14. **Agente asesor de mejoras:** propone 5 mejoras o funciones para la siguiente versión. Tú eliges.

Un arreglo pequeño va por la **vía corta**: prueba que reproduce el fallo, corrección, pruebas, Codex y QA en paralelo.

## Documentos de cada proyecto
- `docs/IDEACION.md`: qué se quiere y por qué. Nace en el paso 2; cada iteración (`agregar-cambio`) agrega una versión con lo que cambió.
- `docs/PRD.md`: recorridos y criterios de aceptación.
- `docs/DISENO.md`: identidad, guía visual, estados y recorridos.
- `~/.thefeature/GUSTOS.md` (en tu equipo, fuera de los proyectos): tus preferencias de diseño, válidas para todos.
- `docs/ARQUITECTURA.md`: opciones, arquitectura elegida, módulos, cupos y costos, riesgos probados, escalabilidad y revisiones.
- `docs/UX.md`: decisiones de UX y cambios aplicados al prototipo y a la aplicación.
- `docs/MEJORAS.md`: propuestas por versión desplegada y su estado.
- `docs/FLUJO.md`: cómo se trabaja.
- `docs/SEGURIDAD.md`: hallazgos por versión, qué se implementó y qué queda pendiente.
- `tests/CASOS.md`: qué se prueba.
- `tests/REPORTE.md`: cómo salió la última ejecución y qué escenarios fallaron.

## Panel
`panel/salida/index.html`: vista sencilla de tus proyectos (avance, ideación, pruebas y enlaces). Se regenera al final de cada ciclo, o con `node panel/generar.mjs`.

## Qué bloquea un despliegue
- **Instrucción:** `publicar` compara el código con el commit aprobado; no se publica sin pruebas en verde, QA en APROBADO y sin hallazgos críticos o altos y con cada desvío de arquitectura aceptado o corregido. Depende de que Claude la siga.
- **GitHub Actions:** `pruebas.yml` avisa si fallan las pruebas, pero por sí solo no detiene un despliegue.
- **Bloqueo real (manual, por proyecto):** en Cloudflare Workers Builds, poner `npm test` como comando de compilación.
