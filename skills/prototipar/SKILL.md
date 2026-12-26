---
name: prototipar
description: Diseña y crea un prototipo web navegable, sin integraciones, para ver la estructura y la experiencia antes de construir; el agente de UX/UI lo diseña, lo revisa y lo mejora. Úsala al definir un proyecto con pantallas o cuando el usuario pida un prototipo, wireframe o boceto.
argument-hint: <qué pantallas o idea>
---

# Prototipo

Pedido: $ARGUMENTS

1. Parte de `docs/PRD.md` y `docs/IDEACION.md`; si no existen, pregunta solo quién lo usa, desde qué dispositivo, el recorrido principal y qué estilo le gusta o le disgusta.
2. **Diseñar.** Agente `thefeature:revisor-ux-ui` en modo diseño (Opus), con la plantilla `${CLAUDE_SKILL_DIR}/../crear-proyecto/plantillas/DISENO.md`. Escribe `docs/DISENO.md` sin consultar al usuario.
3. **Construir.** Codex (`codex:codex-rescue`) hace `prototipo/` siguiendo `docs/DISENO.md` al detalle: todas las pantallas de los recorridos principales, con su acabado visual, navegación, estados de carga, vacío, error y éxito, y datos inventados evidentes. Sin backend, red ni dependencias. Marca visible "Prototipo". Nunca en `public/` ni desplegado.
4. **Capturar.** Sirve `prototipo/` en localhost, recorre cada tarea y anota pasos y tropiezos. Usa `node "${CLAUDE_SKILL_DIR}/../../scripts/capturar.mjs" capturas.json` (formato en la cabecera, un nombre por pantalla y estado, 375/768/1280 px). No escribas scripts de captura. Ante un error o tiempo agotado, diagnostica de inmediato y repite solo lo fallido con `--solo nombre1,nombre2`, sin esperar.
5. **Revisar.** Primera revisión en Opus con capturas y registro. El agente mejora el prototipo con Codex hasta lograr 4 o más en todo (máximo 3 rondas de cambios). Para cada recalificación, nueva llamada a `thefeature:revisor-ux-ui` con `model: sonnet` (no `SendMessage`, conserva el modelo). Pasa las notas anteriores y solo las capturas y el registro de lo afectado (`--solo`), incluidas todas las pantallas y estados que usen estilos o componentes modificados. Conserva las demás notas. Tras el último cambio recaptura y pide la nota final sin modificar nada.
6. Muestra el prototipo, el antes y el después, y lo que quedó por debajo de 4. No pidas aprobar cambios de UX; si el usuario pide otros, aplícalos.
