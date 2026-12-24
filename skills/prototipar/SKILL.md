---
name: prototipar
description: Crea un prototipo web navegable y rápido, sin integraciones, para ver la estructura y la experiencia antes de construir, y lo hace revisar por el agente de UX/UI. Úsala al definir un proyecto con pantallas o cuando el usuario pida un prototipo, wireframe o boceto.
argument-hint: <qué pantallas o idea>
---

# Prototipo rápido

Pedido: $ARGUMENTS

1. Parte de `docs/IDEACION.md` si existe; si no, pregunta solo quién lo usa, desde qué dispositivo y el recorrido principal.
2. Lista las pantallas del recorrido principal (máximo 5 salvo que pida más).
3. Pide a Codex (`codex:codex-rescue`) el prototipo en `prototipo/`: HTML y CSS simples, sin dependencias, sin backend, sin peticiones de red, navegable entre pantallas, pensado primero para celular, con datos inventados evidentes y los estados vacío, error y éxito. Marca visible "Prototipo". Nunca en `public/` ni desplegado.
4. Ábrelo en el navegador y toma capturas en celular y escritorio.
5. Pasa al agente `thefeature:revisor-ux-ui` la ruta del proyecto, las capturas y la ideación. Él decide, aplica las mejoras y escribe `docs/UX.md`, sin consultar al usuario.
6. Vuelve a tomar las capturas y compruébalas. Si algo quedó roto o sin aplicar, pásaselo otra vez al agente (máximo 1 vez más).
7. Muestra el prototipo ya mejorado y un resumen de lo que cambió. No pidas aprobar los cambios de UX; si el usuario pide otros, aplícalos.
