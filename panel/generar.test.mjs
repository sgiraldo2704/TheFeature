import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

async function generate(t, files) {
  const root = await mkdtemp(join(tmpdir(), 'panel-'))
  t.after(() => rm(root, {recursive:true, force:true}))
  for (const [name, content] of Object.entries(files)) {
    const path = join(root, name)
    await mkdir(dirname(path), {recursive:true})
    await writeFile(path, content)
  }
  const output = join(root, 'out/index.html')
  execFileSync(process.execPath, [fileURLToPath(new URL('./generar.mjs', import.meta.url)),
    '--raiz', root, '--salida', output])
  return readFile(output, 'utf8')
}

test('cuenta tareas por Estado sin alterar los pasos ni la aprobación', async t => {
  const html = await generate(t, {
    'uno/thefeature.json': '{}',
    'uno/docs/PLAN.md': [
      '**Estado:** aprobado 2026-12-10',
      '| ID | ** eStAdO ** | Tarea | Criterios | Evidencia |',
      '| --- | --- | --- | --- | --- |',
      '| A | ` HECHA ` | alta | | |',
      '| B | **Bloqueada** | baja | | |',
      '| C | | hecha | | |',
      '| D | N/A | | | |',
      '| E | en curso | | | |',
      '| F | pendiente / hecha | | | |'
    ].join('\r\n')
  })
  const card = html.match(/<a class="card"[^]*?<\/a>/)[0]
  assert.match(card, /1 de 5 tareas.*1 bloqueada/)
  assert.match(card, /0 de 5 pasos/)
})

test('la barra vertical escapada se muestra como texto sin desplazar Estado', async t => {
  const html = await generate(t, {
    'uno/thefeature.json': '{}',
    'uno/docs/PLAN.md': '| Tarea | Estado |\n| --- | --- |\n| A \\| B | hecha |'
  })
  assert.equal(html.match(/\d+ de \d+ tareas/)?.[0], '1 de 1 tareas')
  assert.match(html, /<tr><td>A \| B<\/td><td>hecha<\/td><\/tr>/)
})

test('muestra el plan escapado antes de Ideación y omite el aviso sin bloqueos', async t => {
  const html = await generate(t, {
    'uno/docs/REQUERIMIENTO.md': 'Estado: aprobado 2026-12-10',
    'uno/docs/PLAN.md': '<img>\n| Tarea | `Estado` |\n| --- | --- |\n| <svg> | hecha |'
  })
  assert.match(html, /<h2>Plan<\/h2>[^]*&lt;img&gt;[^]*<table>[^]*&lt;svg&gt;[^]*<h2>Ideación<\/h2>/)
  assert.doesNotMatch(html, /<img|<svg|bloqueada/)
  assert.match(html, /1 de 1 tareas/)
  assert.match(html, /2 de 5 pasos/)
})

test('sin plan omite la sección y con solo la plantilla omite el contador', async t => {
  const html = await generate(t, {
    'a/thefeature.json': '{}', 'b/thefeature.json': '{}',
    'b/docs/PLAN.md': '| ID | Estado |\n| --- | --- |\n| T-01 | pendiente / en curso / hecha / bloqueada |'
  })
  assert.doesNotMatch(html, /\d+ de \d+ tareas/)
  assert.equal(html.match(/<h2>Plan<\/h2>/g)?.length, 1)
  assert.match(html, /<h1>b<\/h1>[^]*<h2>Plan<\/h2>/)
})

test('resume cada hallazgo según su versión más reciente y conserva el historial', async t => {
  const header = '| ID | Criticidad | Hallazgo y riesgo | Estado |\n| --- | --- | --- | --- |'
  const html = await generate(t, {
    'uno/thefeature.json': '{}',
    'uno/docs/SEGURIDAD.md': `## Versión 2
${header}
| A | Crítica | <script> | pendiente |
| B | Alta | acceso | pendiente |
| C | Baja | demora | riesgo aceptado (por el equipo) |

## Versión 10
${header}
| A | Crítica | corregido | resuelto |
| D | Crítica | datos | pendiente |`
  })
  assert.match(html, /Pruebas<\/h2>[^]*Seguridad y escalabilidad<\/h2>[^]*Resueltos: 1 · Pendientes: 2/)
  assert.match(html, /<strong class="bad">Críticos: 1 · Altos: 1<\/strong>/)
  assert.match(html, /Riesgos aceptados: 1[^]*Versión 10[^]*Versión 2[^]*<div class="scroll"><table>[^]*&lt;script&gt;/)
})

test('sin documento de seguridad indica que falta la revisión', async t => {
  const html = await generate(t, { 'uno/thefeature.json': '{}' })
  assert.match(html, /Seguridad y escalabilidad<\/h2><p>Sin revisión registrada\.<\/p><\/section>/)
})

test('muestra las versiones y los cinco pasos con evidencia', async t => {
  const html = await generate(t, {
    'uno/docs/IDEACION.md':'## Versión 1\n- **Idea**\n## Versión 2\n**Estado:** aprobado 2026-12-10',
    'uno/public/index.html':'', 'uno/docs/FLUJO.md':'',
    'uno/tests/REPORTE.md':'**Veredicto:** PASÓ',
    'uno/.git/config':'[remote "origin"]\n url = https://ana:secreto@example.org/a/b.git?token=privado',
    'uno/thefeature.json':JSON.stringify({nombre:'Mi tienda', app:'https://example.org/app'})
  })
  for (const s of ['Mi tienda','5 de 5 pasos','Versión 1','Versión 2','<strong>Idea</strong>',
    'href="https://example.org/a/b"', 'href="https://example.org/app"']) assert.ok(html.includes(s), s)
  assert.doesNotMatch(html, /secreto|privado|sin reporte de ejecución/)
})

test('escapa texto y tablas y distingue casos de resultados', async t => {
  const html = await generate(t, {
    'dos/thefeature.json': JSON.stringify({nombre:'<img>', descripcion:'</script><script>alert(1)</script>', app:'javascript:alert(1)',repo:'file:///a'}),
    'dos/tests/CASOS.md':'| Caso | Resultado |\n| --- | --- |\n| <svg onload=alert(1)> | PASÓ |',
    'dos/.git/config':'[remote "origin"]\nurl = git@example.org:a/b.git'
  })
  assert.doesNotMatch(html, /<img|<svg|<script>alert|javascript:|file:\/\//)
  for (const s of ['&lt;svg','<table>', '0 de 5 pasos','sin reporte de ejecución','https://example.org/a/b']) assert.ok(html.includes(s), s)
})

test('solo incluye proyectos directos y usa el estado vigente', async t => {
  const html = await generate(t, {
    'a/docs/IDEACION.md':'## Versión 1\nEstado: aprobado 2025-01-01\n## Versión 2\nEstado: pendiente',
    'a/tests/REPORTE.md':'Veredicto: FALLÓ\nUn caso PASÓ',
    'b/docs/REQUERIMIENTO.md':'Alcance',
    'c/tests/CASOS.md':'', 'd/thefeature.json':'{',
    'e/sub/thefeature.json':'{}', 'f/tests/REPORTE.md':'Veredicto: PASÓ'
  })
  assert.equal(html.match(/class="card"/g).length, 4)
  assert.match(html,/1 de 5 pasos[^]*?class="bad">FALLÓ/)
  assert.match(html,/Alcance/)
  assert.match(html,/Todavía no hay contenido/)
})

test('el veredicto general prevalece sobre un caso que pasó', async t => {
  const html = await generate(t, {
    'a/docs/IDEACION.md':'Idea',
    'a/tests/REPORTE.md':'- PASÓ\nResultado: PASÓ\nVeredicto: FALLÓ'
  })
  assert.match(html, /class="bad">FALLÓ/)
  assert.match(html, /1 de 5 pasos/)
})
