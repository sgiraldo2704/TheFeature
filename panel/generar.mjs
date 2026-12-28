import { readFile, readdir, mkdir, writeFile, stat, realpath } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const base = dirname(fileURLToPath(import.meta.url))
const { values } = parseArgs({ options: { raiz: { type: 'string' }, salida: { type: 'string' } } })
const root = resolve(values.raiz ?? resolve(base, '../..'))
const output = resolve(values.salida ?? resolve(base, 'salida/index.html'))
const self = await realpath(resolve(base, '..'))

const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&#39;')
const inline = s => escape(s).replace(/`([^`]+)`|\*\*(.+?)\*\*/g,
  (_, code, bold) => code ? '<code>' + code + '</code>' : '<strong>' + bold + '</strong>')

function markdown(source, onRow) {
  if (!source?.trim()) return '<p>Todavía no hay contenido para mostrar.</p>'
  const lines = source.split(/\r?\n/).map(s => s.trim())
  const cells = line => line.replace(/^\||(?<!\\)\|$/g, '')
    .split(/(?<!\\)\|/).map(s => s.trim().replaceAll('\\|', '|'))
  const row = (line, tag) => '<tr>' + cells(line).map(s => `<${tag}>${inline(s)}</${tag}>`).join('') + '</tr>'
  let html = ''
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (!line) continue
    const heading = line.match(/^(#{1,6})\s+(.+)/)
    const list = /^([-*+]|\d+\.)\s+/.exec(line)
    if (line.startsWith('```')) {
      const block = []
      while (++i < lines.length && !lines[i].startsWith('```')) block.push(lines[i])
      html += '<pre><code>' + escape(block.join('\n')) + '</code></pre>'
    } else if (heading) {
      const level = Math.min(6, heading[1].length + 2)
      html += `<h${level}>${inline(heading[2])}</h${level}>`
    } else if (line.includes('|') && cells(lines[i+1] ?? '').every(s => /^:?-{3,}:?$/.test(s))) {
      html += '<div class="scroll"><table><thead>' + row(line, 'th') + '</thead><tbody>'
      i++
      while (lines[i+1]?.includes('|')) {
        html += row(lines[++i], 'td')
        onRow?.(cells(line), cells(lines[i]))
      }
      html += '</tbody></table></div>'
    } else if (list) {
      const ordered = /\d/.test(list[1])
      const tag = ordered ? 'ol' : 'ul'
      const marker = ordered ? /^\d+\.\s+/ : /^[-*+]\s+/
      html += '<' + tag + '>'
      do {
        html += '<li>' + inline(lines[i++].replace(marker, '')) + '</li>'
      } while (marker.test(lines[i] ?? ''))
      i--
      html += '</' + tag + '>'
    } else html += '<p>' + inline(line) + '</p>'
  }
  return html
}

function taskPlan(source) {
  if (source === null) return { progress: '', section: '' }
  const normalize = s => s.replace(/\*\*|`/g, '').trim().toLowerCase()
  let total = 0, done = 0, blocked = 0
  const content = markdown(source, (header, row) => {
    const index = header.findIndex(cell => normalize(cell) === 'estado')
    if (index < 0 || !row.some(Boolean)) return
    const state = normalize(row[index] ?? '')
    const options = state.split('/').map(s => s.trim())
    if (options.length > 1 && options.every(s => ['pendiente', 'en curso', 'hecha', 'bloqueada'].includes(s))) return
    total++
    if (state === 'hecha') done++
    if (state === 'bloqueada') blocked++
  })
  const warning = blocked ? ` · ${blocked} bloqueada${blocked === 1 ? '' : 's'}` : ''
  return {
    progress: total ? `<div>${done} de ${total} tareas${warning}</div>` : '',
    section: `<section><h2>Plan</h2>${content}</section>`
  }
}

function securityReview(source) {
  if (!source?.trim()) return '<p>Sin revisión registrada.</p>'
  const [intro, ...versions] = ('\n' + source).replace(/^# Seguridad y escalabilidad[ \t]*$/im, '')
    .split(/(?=^##[ \t]+Versión[ \t]+\d+)/im)
  const number = block => Number(block.match(/\d+/)[0])
  versions.sort((a, b) => number(b) - number(a))
  const latest = new Map()
  const content = markdown([intro, ...versions].join('\n\n'), (header, row) => {
    const fields = header.map(s => s.toLowerCase())
    const field = name => row[fields.indexOf(name)]?.replace(/\*\*|`/g, '').trim()
    const id = field('id')
    const state = field('estado')?.toLowerCase().match(/^(resuelto|pendiente|riesgo aceptado)\b/)?.[1]
    if (id && state && !latest.has(id)) latest.set(id, { state, severity: field('criticidad') })
  })
  const findings = [...latest.values()]
  const pending = findings.filter(f => f.state === 'pendiente')
  const critical = pending.filter(f => /^cr[ií]tic[oa]$/i.test(f.severity)).length
  const high = pending.filter(f => /^alt[oa]$/i.test(f.severity)).length
  const priority = `Críticos: ${critical} · Altos: ${high}`
  return `<p>Resueltos: ${findings.filter(f => f.state === 'resuelto').length} · Pendientes: ${pending.length}
    (${critical || high ? `<strong class="bad">${priority}</strong>` : priority}) ·
    Riesgos aceptados: ${findings.filter(f => f.state === 'riesgo aceptado').length}</p>` + content
}

function web(value) {
  if (typeof value !== 'string' || !/^https?:\/\//i.test(value.trim())) return ''
  try {
    const url = new URL(value)
    url.username = url.password = ''
    return escape(url.href)
  } catch { return '' }
}

function origin(config) {
  const section = config?.split(/(?=^\s*\[)/m).find(s => /^\s*\[remote\s+"origin"\]/i.test(s))
  const raw = section?.match(/^\s*url\s*=\s*"?([^"\s]+)/im)?.[1]
  if (!raw) return ''
  const address = raw.replace(/^(?:[^@/:]+@)([\w.-]+):(?!\/\/)/, 'https://$1/')
    .replace(/^(?:ssh|git):\/\//i, 'https://').split(/[?#]/)[0].replace(/\.git\/?$/, '')
  return web(address)
}

async function project(folder) {
  const path = name => resolve(root, folder, name)
  const read = async name => {
    try { return await readFile(path(name), 'utf8') }
    catch { return null }
  }
  const directory = name => stat(path(name)).then(s => s.isDirectory(), () => false)
  const [json, idea, plan, cases] = await Promise.all(
    ['thefeature.json','docs/IDEACION.md','docs/REQUERIMIENTO.md','tests/CASOS.md'].map(read))
  if ([json, idea, plan, cases].every(v => v === null)) return
  let data = {}
  try { data = JSON.parse(json) ?? {} } catch { /* Use folder defaults. */ }
  const field = key => typeof data[key] === 'string' ? data[key].trim() : ''
  const report = await read('tests/REPORTE.md')
  const clean = s => (s ?? '').replace(/```[\s\S]*?(?:```|$)/g, '').replace(/\*\*|`/g, '')
  const latest = clean(idea).split(/^#{1,6}\s+versión\b/im).at(-1)
  const state = s => [...s.matchAll(/^[ \t#>-]*estado[ \t]*:[ \t]*(.*)$/gim)].at(-1)?.[1].trim()
  const approved = /^aprobado \d{4}-\d{2}-\d{2}\.?$/i.test(state(latest) ?? state(clean(plan)))
  const summary = clean(report).trim()
  const result = summary.match(/^[ \t#-]*veredicto[ \t]*:[ \t]*(.*)$/im)?.[1]
    ?? summary.match(/^[ \t#-]*resultado(?: general)?[ \t]*:[ \t]*(.*)$/im)?.[1]
    ?? summary
  const verdict = result.trim().match(/^(PASÓ|FALLÓ|NO EJECUTADO)\.?$/i)?.[1].toUpperCase()
    ?? (report?.trim() ? 'Sin veredicto' : 'Sin reporte')
  const steps = [
    ['Idea', idea !== null || plan !== null], ['Plan aprobado', approved],
    ['Construcción', await directory('src') || await directory('public')],
    ['Pruebas', verdict === 'PASÓ'], ['Documentación', await read('docs/FLUJO.md') !== null]
  ]
  const links = [[web(data.app), 'Abrir aplicación'], [web(data.repo) || origin(await read('.git/config')), 'Ver repositorio']]
    .filter(([url]) => url).map(([url, label]) => `<a href="${url}">${label} ↗</a>`).join(' ')
  const tests = report?.trim() ? markdown(report) : '<p>Casos previstos · sin reporte de ejecución</p>' + markdown(cases)
  return { name: escape(field('nombre') || folder), description: escape(field('descripcion')),
    verdict, steps, links, tests, security: securityReview(await read('docs/SEGURIDAD.md')),
    tasks: taskPlan(await read('docs/PLAN.md')), idea: markdown(idea?.trim() ? idea : plan) }
}

const projects = []
for (const entry of await readdir(root, { withFileTypes: true })) {
  if (!entry.isDirectory() || await realpath(resolve(root, entry.name)) === self) continue
  const item = await project(entry.name)
  if (item) projects.push(item)
}
projects.sort((a,b) => a.name.localeCompare(b.name, 'es'))

const cards = projects.map(({name, steps, verdict, tasks}, i) => {
  const count = steps.filter(([,done]) => done).length
  const tone = verdict === 'PASÓ' ? 'good' : verdict === 'FALLÓ' ? 'bad' : ''
  return `<a class="card" href="#p${i}"><span class="arrow">↗</span><h2>${name}</h2>
    ${count} de 5 pasos <progress aria-label="Avance" max="5" value="${count}"></progress>
    ${tasks.progress}
    Pruebas · <b class="${tone}">${verdict}</b></a>`
}).join('')
const details = projects.map(({name, description, steps, links, tests, security, tasks, idea}, i) => `
  <article id="p${i}" hidden>
    <a href="#inicio">← Todos los proyectos</a>
    <h1>${name}</h1><p>${description}</p>
    <section><h2>Avance</h2>${steps.map(([label, done]) =>
      `<div class="step">${label}<b class="${done ? 'good' : ''}">${done ? '✓ Listo' : 'Pendiente'}</b></div>`).join('')}</section>
    ${tasks.section}
    <section><h2>Ideación</h2>${idea}</section>
    <section><h2>Pruebas</h2>${tests}</section>
    <section><h2>Seguridad y escalabilidad</h2>${security}</section>
    <section><h2>Enlaces</h2>${links || 'Todavía no hay enlaces disponibles.'}</section>
  </article>`).join('')

const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'">
<title>Mis proyectos</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f4f5ef;color:#1c3432;font:16px/1.55 system-ui;overflow-wrap:anywhere}
main{width:min(1060px,92%);margin:6vh auto}article{max-width:800px;margin:auto}
h1{font-size:clamp(2rem,6vw,3.6rem);letter-spacing:-.045em;line-height:1.1;margin:.6em 0}
h2{margin:0 0 1rem;line-height:1.25}h3,h4,h5,h6{font-size:1.1rem;margin-bottom:.4rem}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr));gap:16px}
.card,section{background:white;padding:clamp(16px,3vw,28px);border:1px solid #dce2da;border-radius:18px;min-width:0}
.card{color:inherit;text-decoration:none}.card:hover,.card:focus-visible{border-color:#087368}
.arrow{float:right;color:#087368;font-size:1.4rem}progress{display:block;width:100%;height:14px;margin:6px 0 20px;accent-color:#087368}
section{margin:18px 0}a,.good{color:#006959}a{font-weight:600}section a{display:inline-block;margin-right:20px}
b{color:#59656a}.bad{color:#ac3521}.step{display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-top:1px solid #eee}
.scroll,pre{overflow:auto}table{border-collapse:collapse;width:100%;overflow-wrap:normal}td,th{padding:10px;text-align:left;border:1px solid #dde3df}
th,code,pre{background:#eef4f1}pre{padding:12px}
</style></head><body><main>
<div id="inicio"><h1>Mis proyectos</h1><div class="grid">${cards || 'Todavía no hay proyectos para mostrar.'}</div></div>
${details}</main>
<script>
function show() {
  const current = document.getElementById(location.hash.slice(1)) || document.getElementById('inicio')
  for (const page of document.querySelectorAll('main > *')) page.hidden = page !== current
  window.scrollTo(0,0)
}
window.addEventListener('hashchange', show)
show()
</script></body></html>`
await mkdir(dirname(output), { recursive: true })
await writeFile(output, html)
console.log(`Proyectos encontrados: ${projects.length}. ${output}`)
