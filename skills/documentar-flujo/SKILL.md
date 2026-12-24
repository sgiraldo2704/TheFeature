---
name: documentar-flujo
description: Mantiene docs/FLUJO.md, la documentación concisa del ciclo de desarrollo del proyecto. Úsala cuando cambie el flujo de trabajo, una skill, un agente, el CI o la forma de desplegar.
---

# Documentar el flujo

Actualiza `docs/FLUJO.md` (créalo si no existe) a partir de lo que de verdad hay en el repositorio y en el plugin `thefeature`, no de lo que se planeó.

Máximo una página, con estas secciones:
1. **Pasos:** del pedido al despliegue, numerados, con quién hace cada uno (usuario, Claude, Codex, agente, GitHub, plataforma).
2. **Piezas:** tabla de skills, agentes y automatizaciones: nombre, para qué sirve, dónde vive.
3. **Qué bloquea un despliegue:** solo lo que está realmente configurado. Lo pendiente va marcado como pendiente.
4. **Cambios:** una línea por cambio al flujo, con fecha.

Edita lo existente en vez de agregar texto repetido.
