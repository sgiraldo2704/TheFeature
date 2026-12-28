// Node 22+. node identidades.mjs [--proyecto carpeta] [--raiz carpeta]
import { lstatSync, readdirSync, readFileSync, realpathSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'

const { values } = parseArgs({ options: { proyecto: { type: 'string' }, raiz: { type: 'string' } } })
const propio = realpathSync(values.proyecto || process.cwd())
const raiz = resolve(values.raiz || dirname(propio))
const ignorar = /^(node_modules|dist|build|\.git)$/i
function estado(ruta) {
  try { return lstatSync(ruta) } catch {}
}
function archivos(dir) {
  try { return readdirSync(dir).sort((a, b) => a.localeCompare(b, 'es')) } catch { return [] }
}
function* estilos(dir) {
  if (!estado(dir)?.isDirectory()) return
  for (const nombre of archivos(dir)) {
    if (ignorar.test(nombre)) continue
    const ruta = join(dir, nombre)
    const info = estado(ruta)
    if (info?.isDirectory()) yield* estilos(ruta)
    if (!info?.isFile() || info.size > 512 * 1024 || !/\.(css|html)$/i.test(nombre)) continue
    try {
      const texto = readFileSync(ruta, 'utf8')
      if (/\.css$/i.test(nombre)) yield texto
      else for (const m of texto.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)) yield m[1]
    } catch {}
  }
}

function frecuentes(lista, n) {
  const veces = new Map()
  for (const valor of lista) veces.set(valor, (veces.get(valor) || 0) + 1)
  return [...veces.keys()].sort((a, b) => veces.get(b) - veces.get(a) || a.localeCompare(b, 'es'))
    .slice(0, n).join(', ') || '—'
}
function normalizar(c) {
  c = c.toLowerCase()
  return /^#(?:...|....)$/.test(c) ? c.replace(/[\da-f]/g, x => x + x) : c
}
function resumen(dir) {
  const variables = new Map(), reglas = [], letras = new Set(), colores = [], radios = []
  let fondo
  for (const carpeta of ['public', 'src', 'app', 'prototipo']) {
    for (const css of estilos(join(dir, carpeta))) {
      const limpio = css.replace(/\/\*[\s\S]*?\*\/|url\((?:[^()"']|"[^"]*"|'[^']*')*\)/gi, '')
      for (const [, selector, bloque] of limpio.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
        for (const parte of bloque.split(';')) {
          const m = parte.trim().match(/^([\w-]+)\s*:\s*(.+)$/s)
          if (!m) continue
          const valor = m[2].replace(/!important\s*$/i, '').replace(/\s+/g, ' ').trim()
          if (m[1].startsWith('--')) variables.set(m[1], valor)
          else reglas.push([selector, m[1].toLowerCase(), valor])
        }
      }
    }
  }
  if (!reglas.length && !variables.size) return '  Sin estilos'
  for (const [selector, propiedad, original] of reglas) {
    const valor = original.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^)]*))?\)/g,
      (_, clave, defecto) => variables.get(clave) || defecto || '')
    if (!valor) continue
    if (propiedad === 'font-family' || propiedad === 'font') {
      const lista = propiedad === 'font-family' ? valor : valor.match(/[\d.]+(?:px|rem|em|%|pt)(?:\s*\/\s*\S+)?\s+(.+)$/i)?.[1]
      for (const letra of lista?.split(',') || []) {
        const nombre = letra.trim().replace(/^['"]|['"]$/g, '')
        if (/^[\p{L}\d _.-]+$/u.test(nombre)) letras.add(nombre)
      }
    }
    if (propiedad === 'border-radius' && /^[\d.\s%a-z/+-]+$/i.test(valor)) radios.push(valor)
    if (!/color|background|border|shadow|outline|^(fill|stroke)$/.test(propiedad)) continue
    const tonos = (valor.match(/#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})\b|(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\([\w\s.,%/+_-]+\)|\b(?:white|black|red|blue|gray|grey|green|yellow|orange|purple|pink|navy|teal|silver|maroon|lime|aqua|olive|fuchsia)\b/gi) || []).map(normalizar)
    colores.push(...tonos)
    if (/^background(-color)?$/.test(propiedad) && /(?:^|[,\s>])(html|body)(?=$|[\s,.#:[])/i.test(selector.trim()) && tonos.length)
      fondo = tonos[0]
  }
  return '  Letras: ' + ([...letras].sort().join(', ') || '—') + ' · Fondo: ' + (fondo || '—') +
    '\n  Colores: ' + frecuentes(colores, 6) + ' · Radios: ' + frecuentes(radios, 3)
}

let cantidad = 0
for (const nombre of archivos(raiz)) {
  const dir = join(raiz, nombre)
  if (ignorar.test(nombre) || !estado(dir)?.isDirectory()) continue
  try {
    if (realpathSync(dir) === propio) continue
    const docs = estado(join(dir, 'docs'))?.isDirectory()
    const documento = n => docs && estado(join(dir, 'docs', n + '.md'))?.isFile()
    const casos = estado(join(dir, 'tests'))?.isDirectory() && estado(join(dir, 'tests', 'CASOS.md'))?.isFile()
    if (!estado(join(dir, 'thefeature.json'))?.isFile() && !documento('IDEACION') && !documento('REQUERIMIENTO') && !casos) continue
    console.log(nombre + '\n' + resumen(dir))
    if (documento('DISENO')) console.log('  ' + join(dir, 'docs', 'DISENO.md'))
    cantidad++
  } catch {}
}
if (!cantidad) console.log('No hay otros proyectos.')
