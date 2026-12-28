# Requerimientos del producto

- **Estado:** aprobado 2026-12-20

## Problema, usuarios y objetivo
Una familia comparte una lista de compras y quiere llevarla a una hoja de cálculo.

## Criterios funcionales
| ID | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| F-01 | una lista abierta | agrega un producto | aparece en la lista |
| F-02 | una lista con productos | toca "Exportar" | descarga un CSV con nombre y estado |
| F-03 | una lista vacía | mira "Exportar" | el botón está desactivado y dice por qué |

## Necesario y no dicho
| Propuesta | Por qué | Costo | Decisión del usuario |
| --- | --- | --- | --- |
| Guardar un historial de exportaciones | Saber quién exportó y cuándo | Una tabla nueva |  |
