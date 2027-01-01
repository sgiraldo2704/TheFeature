# TheFeature

Plugin propio de Claude Code: el ciclo de desarrollo que se reutiliza para crear cada aplicación, del requerimiento a la publicación. Meta: que funcione de principio a fin con la mayor autonomía posible y produzca aplicaciones confiables, con gran experiencia de usuario y sin gastar de más.

Esta carpeta es para **mejorar TheFeature**. Las aplicaciones se crean en su propia carpeta con `/thefeature:crear-proyecto`, nunca aquí.

## Dónde está cada cosa
- `skills/`: los pasos del ciclo. `agents/`: los especialistas. `skills/crear-proyecto/plantillas/`: lo que recibe cada proyecto.
- `scripts/`: capturas, medidas e identidad visual. `panel/`: vista de los proyectos. `evals/`: casos que prueban las skills.
- `docs/FLUJO.md`: el ciclo completo. Léelo antes de cambiar una skill o un agente.

## Reparto de trabajo
- Claude orquesta: entiende el pedido, escribe las instrucciones (skills, agentes, plantillas y documentos) y verifica.
- Codex escribe todo el código (`scripts/`, `panel/` y pruebas), una tarea a la vez: dos en paralelo pueden bloquear su cuenta aislada en Windows. Máximo 2 rondas de corrección por tarea; después, preguntar.

## Al cambiar algo
- Un cambio de comportamiento toca todo lo que lo menciona: skill, agente, plantilla, `docs/FLUJO.md` y `README.md`. Busca contradicciones con `grep` antes de terminar.
- Instrucciones cortas: cada línea se paga en tokens en todos los proyectos. Si se agrega una regla, mira si otra sobra.
- Antes de agregar o cambiar una regla, skill o agente, pide su veredicto al agente `juez` (`.claude/agents/`) con la versión anterior, la propuesta y la evidencia. Es solo de este repositorio: no llega a los proyectos.
- Las decisiones de alcance, gasto y publicación son del usuario; las de diseño las toma el agente de UX.
- Ideas de otras skills: se escriben con palabras propias y se respeta su licencia.
- Comprueba con `node --test`; si tocaste una skill o un agente, también con los casos de `evals/` (comando en `README.md`), y prueba lo cambiado con un caso real en una carpeta temporal, no en las aplicaciones del usuario.
- Antes de dar algo por terminado, ejecuta la revisión de Codex.
- Sube la versión en `.claude-plugin/plugin.json`. Las sesiones ya abiertas siguen con la versión anterior: hay que abrir una nueva.

## Git
- Commit y push solo cuando el usuario lo pida, con mensaje en español y sin secretos.
