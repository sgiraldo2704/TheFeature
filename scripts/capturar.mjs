// Node 22+. node capturar.mjs config.json [--solo inicio,vacio]
// Junto a cada PNG se guarda un JSON de diseño. Los hallazgos son informativos.
// {"base":"http://localhost:3000","salida":"capturas","pantallas":[
//   {"nombre":"inicio","ruta":"/","pasos":["document.querySelector('button').click()"],"esperar":"main"}],
//   "anchos":[375,768,1280],"capturaMs":30000,"totalMs":300000}
// Opcionales: pasos (JS de confianza), esperar (selector final), anchos y tiempos.
// Cada paso admite un string JS o {"js":"...","esperar":"#destino"}.
// Todo paso que cambie de pantalla de forma asíncrona debe usar esperar
// con un selector del estado destino que no exista antes del paso.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as pausa } from 'node:timers/promises'
import { medir } from './medir.mjs'

export function chrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH
  const { PROGRAMFILES, LOCALAPPDATA } = process.env
  return [
    ...[PROGRAMFILES, process.env['PROGRAMFILES(X86)'], LOCALAPPDATA].filter(Boolean)
      .map(dir => join(dir, 'Google/Chrome/Application/chrome.exe')),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    join(process.env.HOME || '/', 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),
    ...process.env.PATH.split(delimiter).flatMap(dir =>
      ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].map(n => join(dir, n)))
  ].find(p => existsSync(p))
}

function local(url) {
  return ['http:', 'https:'].includes(url.protocol) &&
    ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) && !url.username && !url.password
}

export function configurar({ base, salida, pantallas, anchos = [375, 768, 1280],
  capturaMs = 30000, totalMs = 300000 }, args = []) {
  if (!local(new URL(base))) throw Error('Base no local')
  if (typeof salida !== 'string' || !salida.trim()) throw Error('Falta salida')
  if (!Array.isArray(pantallas) || !pantallas.length) throw Error('Faltan pantallas')
  const positivo = n => Number.isInteger(n) && n > 0 && n <= 2147483647
  if (![capturaMs, totalMs].every(positivo)) throw Error('Tiempo inválido')
  if (!Array.isArray(anchos) || !anchos.length || !anchos.every(positivo)) throw Error('Anchos inválidos')
  const nombres = new Set()
  for (const { nombre, ruta, pasos = [], esperar } of pantallas) {
    if (typeof nombre !== 'string' || !/^[\p{L}\d_-]+$/u.test(nombre) || nombres.has(nombre.toLowerCase()))
      throw Error('Nombre inválido o duplicado: ' + nombre)
    nombres.add(nombre.toLowerCase())
    if (typeof ruta !== 'string' || !local(new URL(ruta, base))) throw Error('Ruta inválida o no local: ' + nombre)
    const selector = s => typeof s === 'string' && s.trim()
    if (!Array.isArray(pasos) || pasos.some(p => typeof p !== 'string' &&
        (typeof p?.js !== 'string' || !selector(p.esperar))) ||
        (esperar !== undefined && !selector(esperar)))
      throw Error('Pasos o selector inválidos: ' + nombre)
  }
  if (args.length) {
    if (args.length !== 2 || args[0] !== '--solo') throw Error('Uso: config.json [--solo nombre1,nombre2]')
    const solo = args[1].split(',')
    for (const n of solo) if (!pantallas.some(p => p.nombre === n)) throw Error('Pantalla inexistente: ' + n)
    pantallas = pantallas.filter(p => solo.includes(p.nombre))
  }
  return { base, salida, pantallas, anchos: [...new Set(anchos)], capturaMs, totalMs }
}

async function conectar(perfil, proceso, signal) {
  let fallo
  proceso.once('error', e => { fallo = e })
  const archivo = join(perfil, 'DevToolsActivePort')
  while (!existsSync(archivo)) {
    await pausa(50, null, { signal })
    if (fallo || proceso.exitCode !== null) throw fallo || Error('Chrome terminó al iniciar')
  }
  const puerto = readFileSync(archivo, 'utf8').split(/\r?\n/)[0]
  const api = 'http://127.0.0.1:' + puerto + '/json/'
  return (await fetch(api + 'version', { signal })).json()
}

export function seguimientoNavegacion(marco) {
  let activo, cargado, dom, cargando = false
  return {
    iniciar(nav) {
      // frameNavigated puede llegar antes de la respuesta de navigate.
      activo ??= nav.loaderId
    },
    evento(method, params) {
      if (method === 'Page.frameNavigated' && params.frame.id === marco)
        activo = params.frame.loaderId
      if (params?.frameId !== marco) return
      if (method === 'Page.frameStartedLoading' ||
          (method === 'Page.frameRequestedNavigation' && params.disposition === 'currentTab'))
        cargando = true
      if (method === 'Page.frameStoppedLoading' || method === 'Page.navigatedWithinDocument')
        cargando = false
      if (method === 'Page.lifecycleEvent' && params.name === 'load' && params.loaderId === activo)
        cargado = activo
      if (method === 'Page.lifecycleEvent' && params.name === 'DOMContentLoaded') dom = params.loaderId
    },
    tieneDOM: () => !!activo && dom === activo,
    lista: () => !cargando && activo === cargado
  }
}

const tipos = new Set(['Stylesheet', 'Script', 'Image', 'Font'])

// Se ejecuta en Chrome. También se fotografían las imágenes debajo del pliegue.
function revisarImagenes() {
  const pendientes = [], rotas = []
  for (const img of document.images) {
    if (!img.currentSrc && !img.getAttribute('src') && !img.srcset) continue
    if (img.loading === 'lazy' && !img.complete) {
      if (!img.getClientRects().length) continue
      img.loading = 'eager'
    }
    const src = img.currentSrc || img.src
    if (!img.complete) pendientes.push(src)
    else if (!img.naturalWidth) rotas.push(src)
  }
  return JSON.stringify({ pendientes, rotas, fuentes: document.fonts.status })
}

async function capturar(webSocketDebuggerUrl, url, pantalla, width, archivo, signal, limite) {
  const ws = new WebSocket(webSocketDebuggerUrl)
  let secuencia = 0
  const pendientes = new Map()
  const recursos = new Map()
  const visuales = new Map()
  let actividad = 0
  const fallos = new Set()
  const bloqueados = new Set()
  let error, browserContextId, sessionId, navegacion
  function enviar(method, params = {}) {
    return new Promise((ok, mal) => {
      if (error) return mal(error)
      pendientes.set(++secuencia, { ok, mal })
      ws.send(JSON.stringify({ id: secuencia, method, params, sessionId }))
    })
  }
  function fallar(e) {
    error = e
    for (const p of pendientes.values()) p.mal(e)
    pendientes.clear()
  }
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data)
    navegacion?.evento(m.method, m.params)
    // Chrome puede abandonar peticiones sin emitir loadingFailed al redirigir.
    if (m.method === 'Page.frameNavigated' && !m.params.frame.parentId) {
      visuales.clear()
      actividad++
    }
    if (m.method === 'Network.requestWillBeSent') {
      const { requestId, request } = m.params
      const destino = new URL(request.url)
      // Las redirecciones reutilizan el identificador de la petición.
      recursos.delete(requestId)
      visuales.delete(requestId)
      if (local(destino) && destino.pathname !== '/favicon.ico')
        recursos.set(requestId, destino.pathname)
      if (recursos.has(requestId) && tipos.has(m.params.type) && m.params.type !== 'Script') {
        visuales.set(requestId, destino.pathname)
        actividad++
      }
    }
    if (m.method === 'Network.responseReceived' || m.method === 'Network.loadingFailed' ||
        m.method === 'Network.loadingFinished') {
      const { requestId, type, response, canceled, errorText } = m.params
      const ruta = recursos.get(requestId)
      const fallo = response ? response.status >= 400 :
        m.method === 'Network.loadingFailed' && !canceled && errorText !== 'net::ERR_ABORTED'
      if (ruta && tipos.has(type) && fallo) fallos.add(ruta)
      if (!response) recursos.delete(requestId)
      if (!response && visuales.delete(requestId)) actividad++
    }
    if (m.method === 'Fetch.requestPaused') {
      const { requestId, request, resourceType } = m.params
      const destino = new URL(request.url)
      if (local(destino)) enviar('Fetch.continueRequest', { requestId }).catch(fallar)
      else {
        enviar('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' }).catch(fallar)
        if (resourceType === 'Document') fallar(Error('Destino no local'))
        else bloqueados.add(destino.host)
      }
    }
    if (m.method === 'Network.responseReceived' && m.params.type === 'Document' && m.params.response.status >= 400)
      fallar(Error('HTTP ' + m.params.response.status))
    const p = pendientes.get(m.id)
    if (p) {
      pendientes.delete(m.id)
      if (m.error) p.mal(Error(m.error.message))
      else p.ok(m.result)
    }
  }
  async function evaluar(expression) {
    const { result, exceptionDetails } = await enviar('Runtime.evaluate', { expression, awaitPromise: true })
    if (exceptionDetails) throw Error(exceptionDetails.exception?.description || exceptionDetails.text)
    return result.value
  }
  async function esperarEstado(selector, final = false) {
    while (true) {
      if (error) throw error
      // Una imagen pendiente puede impedir incluso el evento load del destino.
      const parcial = final && performance.now() >= limite && visuales.size && navegacion.tieneDOM()
      if (navegacion.lista() || parcial) {
        try {
          if (!selector || (await evaluar('!!document.querySelector(' + JSON.stringify(selector) + ')') && (navegacion.lista() || parcial))) return
        } catch (e) {
          // Al cambiar de documento Chrome puede destruir el contexto durante la consulta.
          if (!/Execution context was destroyed|Cannot find context with specified id/.test(e.message)) throw e
        }
      }
      await pausa(40, null, { signal })
    }
  }
  try {
    signal.throwIfAborted()
    await new Promise((ok, mal) => {
      ws.onopen = ok
      ws.onerror = ws.onclose = () => {
        const e = Error('Conexión con Chrome cerrada')
        fallar(e)
        mal(e)
      }
      signal.addEventListener('abort', () => { fallar(signal.reason); mal(signal.reason) }, { once: true })
    })
    const contexto = await enviar('Target.createBrowserContext', { disposeOnDetach: true })
    browserContextId = contexto.browserContextId
    const { targetId } = await enviar('Target.createTarget', { url: 'about:blank', browserContextId })
    sessionId = (await enviar('Target.attachToTarget', { targetId, flatten: true })).sessionId
    await enviar('Page.enable')
    await enviar('Network.enable')
    await enviar('Fetch.enable', { patterns: [{ urlPattern: 'http://*' }, { urlPattern: 'https://*' }] })
    await enviar('Page.setLifecycleEventsEnabled', { enabled: true })
    const mobile = width < 768
    await enviar('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile })
    await enviar('Emulation.setTouchEmulationEnabled', { enabled: mobile })
    const { frameTree } = await enviar('Page.getFrameTree')
    navegacion = seguimientoNavegacion(frameTree.frame.id)
    const nav = await enviar('Page.navigate', { url })
    if (nav.errorText) throw Error(nav.errorText)
    navegacion.iniciar(nav)
    const pasos = pantalla.pasos ?? []
    await esperarEstado(undefined, !pasos.length)
    for (const [i, paso] of pasos.entries()) {
      if (typeof paso === 'string') {
        await evaluar(paso)
        // El inicio de la navegación puede llegar después de la respuesta de evaluate.
        await pausa(40, null, { signal })
      } else {
        await evaluar(paso.js)
      }
      await esperarEstado(paso.esperar, i === pasos.length - 1)
    }
    if (pantalla.esperar) await esperarEstado(pantalla.esperar, true)
    // Una pausa breve sin actividad visual permite que los pasos inserten imágenes.
    // No esperamos la inactividad de Fetch, XHR, EventSource ni WebSocket.
    let estable = performance.now(), anterior = actividad
    while (true) {
      const estado = JSON.parse(await evaluar(`(${revisarImagenes})()`))
      const faltan = [...visuales.values()]
      if (estado.fuentes === 'loading') faltan.push('fuentes')
      const ahora = performance.now()
      if (faltan.length || estado.pendientes.length || anterior !== actividad) estable = ahora
      anterior = actividad
      if (ahora >= limite || ahora - estable >= 500) {
        for (const ruta of faltan) fallos.add(ruta)
        for (const src of [...estado.pendientes, ...estado.rotas]) {
          const url = URL.parse(src)
          if (url && local(url)) fallos.add(url.pathname)
          else if (!bloqueados.has(url?.host)) fallos.add('imagen')
        }
        break
      }
      await pausa(Math.min(40, limite - ahora), null, { signal })
    }
    let informe
    try {
      informe = JSON.parse(await evaluar(`(${medir})()`))
    } catch {
      signal.throwIfAborted()
    }
    const dx = await evaluar('document.documentElement.scrollWidth - document.documentElement.clientWidth')
    const { cssContentSize: clip, cssVisualViewport: { scale } } = await enviar('Page.getLayoutMetrics')
    // Al convertir a píxeles CSS Chrome puede redondear hacia arriba una fracción de píxel.
    const exceso = Math.round(dx * scale) ? dx : 0
    const { data } = await enviar('Page.captureScreenshot', { captureBeyondViewport: true, clip: { ...clip, scale } })
    writeFileSync(archivo, Buffer.from(data, 'base64'))
    return { exceso, bloqueados: [...bloqueados], fallos: [...fallos], informe }
  } finally {
    if (browserContextId && ws.readyState === WebSocket.OPEN)
      ws.send(JSON.stringify({ id: ++secuencia, method: 'Target.disposeBrowserContext', params: { browserContextId } }))
    ws.close()
  }
}

export async function ejecutar({ base, salida, pantallas, anchos, capturaMs, totalMs }, opcionesChrome = []) {
  for (const { nombre } of pantallas) for (const ancho of anchos)
    for (const ext of ['.png', '.json']) rmSync(join(salida, nombre + '-' + ancho + ext), { force: true })
  const bin = chrome()
  if (!bin) throw Error('No se encontró Chrome. Define CHROME_PATH')
  mkdirSync(salida, { recursive: true })
  const perfil = mkdtempSync(join(tmpdir(), 'thefeature-'))
  const total = AbortSignal.timeout(totalMs)
  const finTotal = performance.now() + totalMs
  let proceso, navegador, hechas = 0, fallidas = 0, incompletas = 0
  const fin = new AbortController()
  const cancelar = () => fin.abort(Error('Interrumpido'))
  process.once('SIGINT', cancelar)
  process.once('SIGTERM', cancelar)
  try {
    proceso = spawn(bin, ['--user-data-dir=' + perfil, '--remote-debugging-port=0', '--headless',
      ...opcionesChrome, '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--disable-background-networking', 'about:blank'],
      { stdio: 'ignore', windowsHide: true })
    const { webSocketDebuggerUrl } = await conectar(perfil, proceso, AbortSignal.any([total, fin.signal, AbortSignal.timeout(capturaMs)]))
    navegador = new WebSocket(webSocketDebuggerUrl)
    navegador.onerror = () => {}
    for (const pantalla of pantallas) for (const ancho of anchos) {
      const nombre = pantalla.nombre + '-' + ancho
      const signal = AbortSignal.any([total, fin.signal, AbortSignal.timeout(capturaMs)])
      // Reservar parte del tiempo restante para generar y guardar el PNG.
      const ahora = performance.now()
      const presupuesto = Math.min(capturaMs, finTotal - ahora)
      const limite = ahora + presupuesto - Math.min(1000, presupuesto / 4)
      try {
        signal.throwIfAborted()
        const { exceso: dx, bloqueados, fallos, informe } = await capturar(webSocketDebuggerUrl, new URL(pantalla.ruta, base).href, pantalla, ancho,
          join(salida, nombre + '.png'), signal, limite)
        try {
          const t = informe.totales
          writeFileSync(join(salida, nombre + '.json'), JSON.stringify(informe, null, 2))
          if (Object.values(t).some(Boolean)) {
            const linea = Object.entries(t).map(([k, n]) =>
              k.replace(/[A-Z]/g, c => ' ' + c.toLowerCase()).replace('pequeno', 'pequeño') + ' ' + n)
            console.log(nombre + ': ' + linea.join(', ') + ' (' + nombre + '.json)')
          }
        } catch {
          console.error(nombre + ': medición no disponible')
        }
        if (bloqueados.length || fallos.length) {
          incompletas++
          const resumen = lista => lista.slice(0, 5).join(', ') + (lista.length > 5 ? ' y ' + (lista.length - 5) + ' más' : '')
          const avisos = []
          if (bloqueados.length) avisos.push('recursos bloqueados de ' + resumen(bloqueados))
          if (fallos.length) avisos.push('recursos locales fallidos: ' + resumen(fallos))
          console.error(nombre + ': incompleta, ' + avisos.join(', '))
        } else hechas++
        if (dx > 0) console.log(nombre + ': desplazamiento horizontal ' + dx + ' px')
      } catch (e) {
        if (total.aborted || fin.signal.aborted) throw e
        fallidas++
        console.error(nombre + ': ' + (signal.aborted ? 'tiempo agotado' : e.message.split('\n')[0]))
      }
    }
  } catch (e) {
    fallidas = pantallas.length * anchos.length - hechas - incompletas
    console.error(total.aborted ? 'Tiempo total agotado' : fin.signal.aborted ? 'Interrumpido' :
      /timeout|abort/i.test(e.name) ? 'Tiempo agotado al iniciar Chrome' : e.message)
  } finally {
    if (proceso?.pid && proceso.exitCode === null) {
      const salida = new Promise(ok => proceso.once('exit', ok))
      if (navegador?.readyState === WebSocket.OPEN) {
        navegador.send(JSON.stringify({ id: 1, method: 'Browser.close' }))
        await Promise.race([salida, pausa(1000, null, { ref: false })])
      }
      if (proceso.exitCode === null) proceso.kill('SIGKILL')
      await Promise.race([salida, pausa(2000, null, { ref: false })])
    }
    process.off('SIGINT', cancelar)
    process.off('SIGTERM', cancelar)
    rmSync(perfil, { recursive: true, force: true, maxRetries: 6 })
  }
  console.log('Hechas: ' + hechas + '. Fallidas: ' + fallidas + '. Incompletas: ' + incompletas)
  return fallidas || incompletas ? 1 : 0
}

if (resolve(process.argv[1] || '') === fileURLToPath(import.meta.url)) {
  try {
    const [, , archivo, ...args] = process.argv
    process.exit(await ejecutar(configurar(JSON.parse(readFileSync(archivo, 'utf8').replace(/^\uFEFF/, '')), args)))
  } catch (e) {
    console.error(e.message)
    process.exit(1)
  }
}
