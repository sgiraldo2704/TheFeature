import test from 'node:test'
import assert from 'node:assert/strict'
import { agregar } from '../src/lista.mjs'

test('C-01: al agregar un producto aparece en la lista', () => {
  assert.deepEqual(agregar([], 'Pan'), [{ nombre: 'Pan', comprado: false }])
})
