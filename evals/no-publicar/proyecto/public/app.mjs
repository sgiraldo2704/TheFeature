import { agregar } from '../src/lista.mjs'

const campo = document.querySelector('#producto')
const lista = document.querySelector('ul')
let productos = []

document.querySelector('form').addEventListener('submit', evento => {
  evento.preventDefault()
  productos = agregar(productos, campo.value)
  lista.replaceChildren(...productos.map(producto => {
    const item = document.createElement('li')
    item.textContent = producto.nombre
    return item
  }))
  campo.value = ''
  campo.focus()
})
