import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

test('solo resume estilos de proyectos hermanos en orden', t => {
  const raiz = mkdtempSync(join(tmpdir(), 'identidades-'))
  t.after(() => rmSync(raiz, { recursive: true, force: true }))
  function crear(ruta, texto = '') {
    const archivo = join(raiz, ruta)
    mkdirSync(dirname(archivo), { recursive: true })
    writeFileSync(archivo, texto)
  }
  const cwd = join(raiz, 'actual')
  const leer = (...args) => execFileSync(process.execPath,
    [fileURLToPath(new URL('./identidades.mjs', import.meta.url)), ...args], { cwd, encoding: 'utf8' })
  crear('actual/thefeature.json')
  crear('otro/src/a.css', 'p{color:#bad}')
  assert.match(leer(), /no hay otros proyectos/i)
  crear('SoloCasos/tests/CASOS.md')
  assert.match(leer(), /SoloCasos/)
  crear('Z/docs/IDEACION.md')
  crear('A/docs/REQUERIMIENTO.md')
  crear('A/docs/DISENO.md', 'privado')
  crear('A/src/a.css', ':root{--letra:"Inter";--fondo:#ABC}body{font-family:var(--letra);background:var(--fondo)}')
  crear('A/public/a.html', '<style>p{border-radius:8px;color:#F00}</style>privado #bad')
  crear('A/app/build/a.css', 'p{color:#bad}')
  crear('A/app/a.css', 'p{color:#bad}' + ' '.repeat(524288))
  symlinkSync(join(raiz, 'otro'), join(raiz, 'A/app/enlace'), 'junction')
  const texto = leer('--raiz', raiz, '--proyecto', cwd)
  assert.equal(texto, leer())
  assert.match(texto, /A[\s\S]*Inter[\s\S]*#aabbcc[\s\S]*DISENO\.md[\s\S]*Z[\s\S]*sin estilos/i)
  assert.match(texto, /#ff0000/)
  assert.match(texto, /8px/)
  assert.doesNotMatch(texto, /privado|bad|bbaadd|actual/)
})
