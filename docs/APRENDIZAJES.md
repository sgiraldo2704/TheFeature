# Cuaderno de aprendizajes

Una entrada por aprendizaje, máximo 40 activas; al llegar al tope, unir o archivar. Este repositorio es público: sin claves, datos personales ni contenido privado de las aplicaciones.

**Prioridades:** 1 tokens sin bajar calidad · 2 calidad de los agentes · 3 tiempos.
**Estados:** `hallazgo` · `probado` · `descartado` (con el motivo) · `aplicado` (con su PR).

| ID | Prioridad | Aprendizaje | Evidencia o fuente | Estado |
| --- | --- | --- | --- | --- |
| F1 | 2 | Un agente que aprueba o rechaza debe calibrarse con ejemplos etiquetados, buenos y malos, antes de usarse | En un proyecto real rechazó las 11 tomas buenas de una ejecución; tras calibrarlo con 27 ejemplos aprobó las 17 buenas y detectó 9 de 10 malas | hallazgo |
| F2 | 2 | Las pruebas simuladas no bastan para programas externos: hace falta una ejecución real corta | Un formato de salida mal pedido pasó las pruebas y fallaba siempre en la realidad | hallazgo |
| F3 | 2 | Una instrucción ambigua en una corrección puede quitar algo aprobado; conviene citar el criterio que debe conservarse | Una tanda de corrección eliminó un aviso requerido y los revisores lo detectaron | hallazgo |
| F4 | 1 | Dividir el trabajo de IA en lotes guardados evita pagarlo otra vez al continuar | Proyecto real, con prueba automática | hallazgo |
