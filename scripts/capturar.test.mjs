import test from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chrome, configurar, seguimientoNavegacion } from './capturar.mjs'

test('navigate sin loaderId no necesita otro load al cambiar de fragmento', () => {
  const nav = seguimientoNavegacion('principal')
  const marco = { frameId: 'principal' }
  nav.evento('Page.frameStartedLoading', marco)
  nav.iniciar(marco)
  assert.equal(nav.lista(), false)
  nav.evento('Page.navigatedWithinDocument', marco)
  assert.equal(nav.lista(), true)
})

test('un load anterior o de un iframe no completa el destino activo', () => {
  const nav = seguimientoNavegacion('principal')
  nav.evento('Page.frameNavigated', { frame: { id: 'principal', loaderId: 'nuevo' } })
  nav.iniciar({ frameId: 'principal', loaderId: 'anterior' })
  const carga = { name: 'load', frameId: 'principal', loaderId: 'nuevo' }
  nav.evento('Page.lifecycleEvent', { ...carga, loaderId: 'anterior' })
  nav.evento('Page.lifecycleEvent', { ...carga, frameId: 'hijo' })
  assert.equal(nav.lista(), false)
  nav.evento('Page.lifecycleEvent', carga)
  assert.equal(nav.lista(), true)
})

const config = { base: 'http://localhost', salida: 'png', pantallas: [
  { nombre: 'inicio', ruta: '/' }, { nombre: 'otra', ruta: '/otra' }
] }

test('valida destinos, archivos y límites', () => {
  assert.deepEqual(configurar(config).anchos, [375, 768, 1280])
  configurar({ ...config, base: 'http://[::1]:8080' })
  for (const cambio of [{ base: 'https://localhost.example' }, { base: 'file://localhost/x' },
    { anchos: [0] }, { capturaMs: -1 }, { totalMs: 0 }, { pantallas: [] },
    { pantallas: [{ nombre: '../x', ruta: '/' }] }, { pantallas: [{ nombre: 'x', ruta: '//example.org' }] }])
    assert.throws(() => configurar({ ...config, ...cambio }))
})

test('--solo rechaza nombres desconocidos y conserva las pantallas pedidas', () => {
  assert.throws(() => configurar(config, ['--solo', 'inicio,falta']), /inexistente/)
  assert.deepEqual(configurar(config, ['--solo', 'otra']).pantallas, config.pantallas.slice(1))
})

function ejecutar(t, opciones, argsExtra = [], previas = []) {
  const dir = mkdtempSync(join(tmpdir(), 'prueba-captura-'))
  for (const nombre of previas) writeFileSync(join(dir, nombre), 'anterior')
  t.after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 6 }))
  const archivo = join(dir, 'config.json')
  writeFileSync(archivo, JSON.stringify({ ...config, salida: dir, ...opciones }))
  const script = new URL('./capturar.mjs', import.meta.url)
  // El entorno restringido de Codex en Windows impide iniciar los subprocesos de Chrome.
  // Solo para este servidor de prueba controlado, sin cambiar el CLI del plugin.
  const args = process.platform === 'win32' && process.env.CODEX_SANDBOX_NETWORK_DISABLED
    ? ['--input-type=module', '-e', `
        import { configurar, ejecutar } from '${script.href}'
        import { readFileSync } from 'node:fs'
        process.exit(await ejecutar(configurar(JSON.parse(readFileSync(process.argv[1])), process.argv.slice(2)), ['--no-sandbox', '--disable-gpu']))
      `, archivo]
    : [fileURLToPath(script), archivo]
  return new Promise(ok => execFile(process.execPath, [...args, ...argsExtra],
    { timeout: 20000, env: { ...process.env, TEMP: dir, TMPDIR: dir } },
    (error, stdout, stderr) => {
      assert.ok(!error?.killed, 'El script se quedó colgado')
      assert.ok(!readdirSync(dir).some(n => n.startsWith('thefeature-')))
      ok({ dir, error, stdout, stderr })
    }))
}

test('límite total durante el arranque borra solo las salidas seleccionadas', { skip: !chrome() }, async t => {
  const r = await ejecutar(t, { totalMs: 1 }, ['--solo', 'inicio'],
    ['inicio-375.png', 'inicio-768.png', 'otra-375.png'])
  assert.equal(r.error?.code, 1)
  assert.match(r.stderr, /total agotado/)
  assert.deepEqual(readdirSync(r.dir).filter(n => n.endsWith('.png')), ['otra-375.png'])
})

async function servir(t, responder) {
  const servidor = createServer(responder)
  await new Promise(ok => servidor.listen(0, '127.0.0.1', ok))
  t.after(() => { servidor.closeAllConnections(); servidor.close() })
  return 'http://127.0.0.1:' + servidor.address().port
}

test('fallos HTTP y de conexión locales conservan el PNG incompleto', { skip: !chrome() }, async t => {
  const base = await servir(t, (req, res) => {
    if (req.url === '/') return res.end(`<!doctype html>
      <link rel="stylesheet" href="/estilo.css?privado">
      <style>@font-face{font-family:prueba;src:url(/fuente.woff)}body{font-family:prueba}</style>
      <script src="/app.js"></script><img src="/foto.png">Texto`)
    if (req.url === '/otra') return res.end('<!doctype html><link rel="icon" href="/favicon.ico">')
    if (req.url === '/foto.png') return res.destroy()
    res.writeHead(req.url === '/app.js' ? 503 : 404).end()
  })
  const r = await ejecutar(t, { base, anchos: [375] })
  assert.equal(r.error?.code, 1)
  assert.match(r.stdout, /Hechas: 1. Fallidas: 0. Incompletas: 1/)
  for (const ruta of ['/estilo.css', '/app.js', '/foto.png', '/fuente.woff'])
    assert.equal(r.stderr.split(ruta).length, 2, r.stderr)
  assert.doesNotMatch(r.stderr, /privado|favicon|otra-375/)
  assert.equal(readFileSync(join(r.dir, 'inicio-375.png')).toString('ascii', 1, 4), 'PNG')
})

test('redirección antes de load cancela la imagen y espera el destino completo', { skip: !chrome() }, async t => {
  const base = await servir(t, (req, res) => {
    if (req.url === '/pendiente') return
    if (req.url === '/destino') return res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><script src="/fin.js"></script>')
    if (req.url === '/fin.js') return setTimeout(() => res.end('document.body.style.height="1700px"'), 300)
    if (req.url === '/favicon.ico') return res.writeHead(404).end()
    res.end('<!doctype html><img src="/pendiente"><script>setTimeout(() => location.replace("/destino"), 100)</script>')
  })
  const r = await ejecutar(t, { base, anchos: [375], capturaMs: 5000,
    pantallas: [{ nombre: 'entrada', ruta: '/' }] })
  assert.ifError(r.error)
  assert.equal(readFileSync(join(r.dir, 'entrada-375.png')).readUInt32BE(20), 1700)
})

test('cada ancho y pantalla recibe almacenamiento limpio', { skip: !chrome() }, async t => {
  const base = await servir(t, (req, res) => res.end('<!doctype html><body>'))
  const pasos = [`(async () => {
    if (document.cookie || localStorage.length || (await indexedDB.databases()).length)
      throw Error('Estado heredado')
    document.cookie = 'dato=1'
    localStorage.dato = '1'
    await new Promise(ok => { indexedDB.open('dato').onsuccess = ok })
  })()`]
  const r = await ejecutar(t, { base, anchos: [375, 768],
    pantallas: config.pantallas.map(p => ({ ...p, pasos })) })
  assert.ifError(r.error)
  assert.match(r.stdout, /Hechas: 4/)
})

test('un clic espera la carga completa antes del paso siguiente y de capturar', { skip: !chrome() }, async t => {
  const base = await servir(t, (req, res) => {
    if (req.url === '/destino')
      return setTimeout(() => res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;height:1600px" onload="document.body.id=\'listo\'">'), 300)
    res.end('<!doctype html><a href="/destino">Ir</a>')
  })
  const clic = 'document.querySelector("a").click()'
  const r = await ejecutar(t, { base, anchos: [375], capturaMs: 5000, pantallas: [
    { nombre: 'paso', ruta: '/', pasos: [clic, 'document.querySelector("#listo").className="fin"'], esperar: '.fin' },
    { nombre: 'directa', ruta: '/', pasos: [clic] }
  ] })
  assert.ifError(r.error)
  assert.equal(readFileSync(join(r.dir, 'directa-375.png')).readUInt32BE(20), 1600)
})

test('Chrome captura la página completa y corta una navegación colgada', { skip: !chrome() }, async t => {
  const servidor = createServer((req, res) => {
    if (req.url === '/lenta') return
    if (req.url === '/salir') return res.writeHead(302, { Location: 'https://example.org/' }).end()
    res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;width:420px;height:1800px">')
  })
  await new Promise(ok => servidor.listen(0, '127.0.0.1', ok))
  t.after(() => { servidor.closeAllConnections(); servidor.close() })
  const base = 'http://127.0.0.1:' + servidor.address().port
  const r = await ejecutar(t, { base, anchos: [375], pantallas: [
    { nombre: 'inicio', ruta: '/', pasos: ['document.body.id="listo"'], esperar: '#listo' }
  ] })
  assert.ifError(r.error)
  assert.match(r.stdout, /desplazamiento horizontal 45 px/, r.stderr)
  assert.match(r.stdout, /Hechas: 1. Fallidas: 0/)
  const png = readFileSync(join(r.dir, 'inicio-375.png'))
  assert.equal(png.readUInt32BE(16), 420)
  assert.equal(png.readUInt32BE(20), 1800)
  const fallos = await ejecutar(t, { base, capturaMs: 5000, anchos: [375], pantallas: [
    { nombre: 'externa', ruta: '/salir' }, { nombre: 'lenta', ruta: '/lenta' }
  ] })
  assert.equal(fallos.error?.code, 1)
  assert.match(fallos.stdout, /Hechas: 0. Fallidas: 2/)
  assert.match(fallos.stderr, /externa-375: Destino no local/)
  assert.match(fallos.stderr, /lenta-375: tiempo agotado/)
})

test('esperar sigue al clic por una API lenta y una navegación completa', { skip: !chrome() }, async t => {
  const base = await servir(t, (req, res) => {
    if (req.url === '/api') return setTimeout(() => res.end('ok'), 300)
    if (req.url === '/destino') return res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><main id="destino"></main>')
    res.end(`<!doctype html><button onclick="fetch('/api').then(() => location.href='/destino')">Ir</button>`)
  })
  const pasos = [
    { js: 'document.querySelector("button").click()', esperar: '#destino' },
    'document.querySelector("#destino").style.height="1600px"'
  ]
  const r = await ejecutar(t, { base, anchos: [375], capturaMs: 5000,
    pantallas: [{ nombre: 'api', ruta: '/', pasos }] })
  assert.ifError(r.error)
  assert.ok(readFileSync(join(r.dir, 'api-375.png')).readUInt32BE(20) >= 1600)
})

test('recursos externos dejan un PNG incompleto y un aviso por host', { skip: !chrome() }, async t => {
  const base = await servir(t, (req, res) => res.end(req.url === '/' ?
    '<!doctype html><link rel="stylesheet" href="https://cdn.invalid/a.css"><img src="https://cdn.invalid/b.png">' :
    '<!doctype html><main>Local</main>'))
  const r = await ejecutar(t, { base, anchos: [375] })
  assert.equal(r.error?.code, 1)
  assert.match(r.stderr, /inicio-375: incompleta.*bloqueados.*cdn\.invalid/)
  assert.equal(r.stderr.match(/cdn\.invalid/g).length, 1)
  assert.doesNotMatch(r.stderr, /a\.css|b\.png|otra-375/)
  assert.match(r.stdout, /Hechas: 1. Fallidas: 0. Incompletas: 1/)
  assert.equal(readFileSync(join(r.dir, 'inicio-375.png')).toString('ascii', 1, 4), 'PNG')
})

test('sin meta viewport solo el celular usa layout amplio y tacto', { skip: !chrome() }, async t => {
  const base = await servir(t, (req, res) => res.end('<!doctype html><body style="margin:0;height:3920px">'))
  const r = await ejecutar(t, { base, anchos: [375, 768], pantallas: [
    { nombre: 'layout', ruta: '/', pasos: [`if (screen.width === 375
      ? innerWidth < 980 || !navigator.maxTouchPoints
      : innerWidth !== 768 || navigator.maxTouchPoints) throw Error('Emulación incorrecta')`] }
  ] })
  assert.ifError(r.error)
  assert.doesNotMatch(r.stdout, /desplazamiento/)
  for (const [ancho, alto] of [[375, 1500], [768, 3920]]) {
    const png = readFileSync(join(r.dir, 'layout-' + ancho + '.png'))
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [ancho, alto])
  }
})

test('espera imágenes tardías, lazy fuera de pantalla sin esperar sondeos', { skip: !chrome() }, async t => {
  const base = await servir(t, (req, res) => {
    if (req.url === '/sondeo' || req.url === '/oculta') return
    if (req.url === '/') return res.end(`<!doctype html><body style="margin:0">
      <img hidden loading="lazy" src="/oculta"><main style="height:4000px"></main>`)
    setTimeout(() => res.writeHead(200, { 'Content-Type': 'image/svg+xml' })
      .end('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="250"/>'), 700)
  })
  const pasos = [`fetch('/sondeo'); document.body.id='listo'
    setTimeout(() => {
      const img = new Image()
      img.loading = 'lazy'
      img.style.display = 'block'
      img.src = '/tarde'
      document.body.append(img)
    }, 180)`]
  const r = await ejecutar(t, { base, anchos: [768], capturaMs: 3500, pantallas: [
    { nombre: 'foto', ruta: '/', pasos, esperar: '#listo' }
  ] })
  assert.ifError(r.error)
  assert.equal(readFileSync(join(r.dir, 'foto-768.png')).readUInt32BE(20), 4250)
})

test('conserva PNG incompletos por imagen inválida, fondo fallido y petición colgada', { skip: !chrome() }, async t => {
  const base = await servir(t, (req, res) => {
    if (req.url === '/pendiente') return
    if (req.url === '/inicial') return res.end('<!doctype html><main><img src=/pendiente></main>')
    if (req.url === '/fondo') return setTimeout(() => res.writeHead(404).end(), 750)
    res.end('<!doctype html><body>Texto')
  })
  const r = await ejecutar(t, { base, anchos: [768], capturaMs: 3000, pantallas: [
    { nombre: 'inicial', ruta: '/inicial', esperar: 'main' },
    { nombre: 'rota', ruta: '/', pasos: ['document.body.innerHTML = "<img src=/rota?privado>"'] },
    { nombre: 'css', ruta: '/', pasos: ['document.body.style.backgroundImage = "url(/fondo)"'] },
    { nombre: 'lenta', ruta: '/', pasos: ['document.body.innerHTML = "<img src=/pendiente>"'] }
  ] })
  assert.equal(r.error?.code, 1)
  assert.match(r.stdout, /Hechas: 0. Fallidas: 0. Incompletas: 4/, r.stderr)
  assert.doesNotMatch(r.stderr, /privado/)
  for (const nombre of ['inicial', 'rota', 'css', 'lenta'])
    assert.equal(readFileSync(join(r.dir, nombre + '-768.png')).toString('ascii', 1, 4), 'PNG')
})
