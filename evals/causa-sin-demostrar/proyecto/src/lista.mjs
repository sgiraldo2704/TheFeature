export function agregar(lista, nombre) {
  const limpio = nombre.trim()
  if (!limpio) throw new Error('Escribe un producto')
  return [...lista, { nombre: limpio, comprado: false }]
}
