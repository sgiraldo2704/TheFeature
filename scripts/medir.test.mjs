import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chrome, configurar, ejecutar } from './capturar.mjs'

const casos = `<!doctype html><meta name="viewport" content="width=device-width"><style>
  body{font:16px Arial;color:black;background:white}
  input,textarea,select,[contenteditable]{background:black;color:#333}
  .caja{width:100px;height:50px;overflow:hidden;white-space:nowrap}
  .lista{width:80px;height:40px;overflow:auto}
</style>
<li><strong>Ver</strong> <a id="enLinea" href="/">A</a></li>
<li><a id="aislado" href="/">A</a></li>
<input id="valor" value="secreto">
<textarea id="area">secreto</textarea>
<select id="elegido"><option value="">secreto</option></select>
<select><option value="secreto"></option></select>
<div contenteditable id="editable">secreto</div>
<div contenteditable style="color:white"><b id="rico" style="color:#333">secreto</b></div>
<div contenteditable><br></div>
<input><textarea></textarea><input value="secreto" disabled>
<input value="secreto" style="color:white">
<input id="relleno" value="secreto" style="color:white;-webkit-text-fill-color:#333">
<input id="incierto" style="background:linear-gradient(red,blue)" value="secreto">
${['checkbox','radio','range','color','file','hidden','image','submit','button','reset'].map(tipo =>
  `<input type="${tipo}" id="${tipo}" value="secreto" aria-label="Control">`).join('')}
<div role="textbox" id="texto">secreto</div>
<div role="combobox" id="combo">secreto</div>
<div role="searchbox" id="buscar">secreto</div>
<div role="slider" id="rango">10</div>
<div role="textbox" aria-label="Nombre">secreto</div>
<div role="button" id="accion">Guardar</div>
<button id="opaco"><span style="opacity:0">Guardar</span></button>
<button id="oculto"><span hidden>A</span><span aria-hidden="true">B</span><span style="visibility:hidden">C</span></button>
<div hidden><label for="sinEtiqueta">Oculta</label></div><input id="sinEtiqueta">
<input id="altInvalido" alt="No aplica">
<div class="caja"><div class="lista" id="soloY" style="overflow-x:auto;overflow-y:hidden">Demasiado largo para la lista<br>B<br>C<br>D</div></div>
<div class="caja"><div class="lista" id="soloX" style="overflow-x:hidden;overflow-y:auto">Demasiado largo para la lista<br>B<br>C<br>D</div></div>
<div class="caja"><div class="lista">Demasiado largo para la lista</div></div>
<div class="caja"><div class="lista" style="overflow:scroll">A<br>B<br>C<br>D</div></div>
<div class="caja" id="parcial"><div class="lista" style="width:140px">A</div></div>
<div class="caja" id="alto"><div class="lista" style="height:80px">A</div></div>
<div class="caja" id="inalcanzable"><div class="lista"><span style="position:relative;left:-30px">Texto</span></div></div>
<select multiple id="multiple" aria-label="Lista"><option>secreto</option></select>
<button id="referencia" aria-labelledby="visible"></button><span id="visible"><span hidden>Oculto</span></span>
<div class="caja" id="eje" style="text-overflow:ellipsis">Demasiado largo para la lista<br>B<br>C<br>D</div>`

test('mide en Chrome sin alterar el resultado de las fotos', { skip: !chrome() }, async t => {
  const salida = mkdtempSync(join(tmpdir(), 'medir-'))
  t.after(() => rmSync(salida, { recursive: true, force: true }))
  const servidor = createServer((req, res) => res.end(req.url === '/casos' ? casos : `<!doctype html>
    <meta name="viewport" content="width=device-width"><style>
    body{background:white;font:16px Arial} .gris{color:#777}
    button{height:16px;width:16px;border:0;padding:0}
    input:not([type]){height:28px}
    input::placeholder{color:#aaa} img{width:30px;height:30px;display:block}
    .corte{overflow:hidden;white-space:nowrap;width:30px}
    .fila{display:flex;align-items:center;margin:48px 0}
    .fila a{width:16px;height:16px}
    .grande{width:48px;height:48px}
    </style><body>
    ${req.url === '/error' ? '<script>window.getComputedStyle=null</script>' : ''}
    <h1>Hola</h1><span id="gris" class="gris">Mal</span>
    <b class="gris" style="font-size:19px">Bien</b><span style="color:#767676">Bien</span>
    <span id="moderno" style="color:oklch(90% 0 0)">Mal</span>
    <div style="background:black"><span style="background:#ffffff20;color:white">Bien</span></div>
    <div style="opacity:.4"><span id="tenue">Mal</span></div>
    <div style="opacity:.7;background:black;color:white">Bien</div>
    <span id="limite" style="color:rgb(12 119 218)">Mal</span>
    <div id="filtro" style="filter:blur(1px)">Duda</div>
    <div style="display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden">A<br>B</div>
    <div id="degradado" style="background:linear-gradient(red,blue);color:#ddd">Duda
      <div style="background:white"><span id="tarjeta">Mal</span></div>
      <div id="transparente" style="background:#ffffff80">Duda</div>
      <div style="opacity:.8"><div id="opacidad" style="background:white">Duda</div></div>
      <div style="filter:blur(1px)"><div id="borroso" style="background:white">Duda</div></div>
      <div style="mix-blend-mode:multiply"><div id="mezcla" style="background:white">Duda</div></div>
    </div>
    <div aria-hidden="true" class="gris">Oculto<button></button></div>
    <input id="campo" placeholder="Buscar"><input aria-label="Clave" value="privado" placeholder="Clave">
    <button disabled class="gris">X</button>
    <p>Texto con <a href="/">a</a> y <a href="/">b</a></p>
    <div><button id="a"></button><button id="b" title="Bien"></button></div>
    <button style="display:block;margin:50px" aria-labelledby="gris"></button>
    <label style="display:block;width:60px;height:50px"><input type="checkbox" style="opacity:0">Bien</label>
    <div id="corte" class="corte">Demasiado</div>
    <div class="corte" style="text-overflow:ellipsis">Demasiado</div>
    <div class="corte" style="position:absolute;width:1px;height:1px;clip-path:inset(50%)">Oculto</div>
    <nav class="fila"><a id="nav1" href="/">A</a><a id="nav2" href="/">B</a></nav>
    <div class="fila"><p><a id="solo" href="/">C</a></p><a id="suelto" href="/">D</a></div>
    <li>Ver <a id="lista" href="/">E</a> <a id="otra" href="/">F</a></li>
    <dd>Ver <a id="def" href="/">G</a></dd>
    <div class="fila" style="gap:8px"><button id="exacto" title="A"></button><button title="B"></button></div>
    <div class="fila" style="gap:4px"><button id="doce" title="A"></button><button class="grande" title="B"></button></div>
    <div class="fila" style="gap:3px"><button id="once" title="A"></button><button class="grande" title="B"></button></div>
    <div class="fila">
      <button class="grande" id="icono"><span aria-hidden="true">×</span></button>
      <button class="grande" id="css"><span hidden>X</span><span style="visibility:hidden">X</span></button>
      <button class="grande"><img alt="Foto"></button>
      <button class="grande"><span aria-label="Cerrar"></span></button>
      <button class="grande"><svg width="10" height="10"><title>Abrir</title></svg></button>
      <button class="grande" aria-labelledby="ref"></button><span hidden id="ref">Texto</span>
    </div>
    <div id="adorno" class="corte">Sí<div style="width:90px"></div></div>
    <div id="vertical" style="overflow:hidden;height:10px"><span>Texto</span></div>
    <div id="margen" class="corte"><span style="position:relative;left:-1px">A</span><div style="width:90px"></div></div>
    <img alt=""><img role="presentation">${'<img>'.repeat(23)}
    <div contenteditable="false" role="button" class="grande" id="lector"><span id="hijo" class="gris">Mal</span></div>
    <div contenteditable class="grande gris" id="editor">Valor</div>
    <div contenteditable="plaintext-only" id="plano" class="grande gris" aria-label="Notas">Valor</div>
    <label><select class="grande" id="sinCiudad"><option>Elige</option></select></label>
    <label>Ciudad <select class="grande" id="ciudad"><option>Elige</option></select></label>
    <label><span><textarea id="sinNotas">Inicial</textarea></span></label>
    <label>Notas <textarea id="notas">Inicial</textarea></label>
    <div><template shadowrootmode="open"><span id="sombra" style="color:#ddd">Mal</span></template></div>`))
  await new Promise(ok => servidor.listen(0, '127.0.0.1', ok))
  t.after(() => servidor.close())
  const base = 'http://127.0.0.1:' + servidor.address().port
  const viejo = join(salida, 'error-375.json')
  writeFileSync(viejo, 'anterior')
  const avisos = t.mock.method(console, 'error', () => {})
  const opciones = process.platform === 'win32' && process.env.CODEX_SANDBOX_NETWORK_DISABLED
    ? ['--no-sandbox', '--disable-gpu'] : []
  assert.equal(await ejecutar(configurar({ base, salida, anchos: [375, 768], pantallas: [
    { nombre: 'inicio', ruta: '/' }, { nombre: 'error', ruta: '/error' }, { nombre: 'casos', ruta: '/casos' }
  ] }), opciones), 0)
  const leer = ancho => JSON.parse(readFileSync(join(salida, 'inicio-' + ancho + '.json')))
  const m = leer(375)
  const ids = clave => m[clave].map(x => x.selector)
  const informe = readFileSync(join(salida, 'casos-375.json'), 'utf8')
  const c = JSON.parse(informe)
  await t.test('valores y fondo propio', () => {
    assert.deepEqual(c.contraste.map(x => x.selector), ['#valor','#area','#elegido','#editable','#rico','#relleno','#submit','#button','#reset'])
    assert.deepEqual(c.contraste[0].fondo, [0, 0, 0])
  })
  await t.test('privacidad', () => {
    assert.doesNotMatch(informe, /secreto/)
    assert.deepEqual(c.sinMedir.map(x => x.selector), ['#incierto','#multiple'])
    assert.ok([...c.contraste, ...c.sinMedir].every(x => !x.texto))
  })
  await t.test('nombres', () => {
    const sin = c.sinNombre.map(x => x.selector)
    const esperados = ['#texto','#combo','#buscar','#rango','#oculto','#sinEtiqueta','#altInvalido','#referencia']
    const controles = [...esperados,'#opaco','#accion','#submit','#button','#reset']
    assert.deepEqual(sin.filter(id => controles.includes(id)), esperados)
  })
  await t.test('listas y tarjetas', () => {
    assert.deepEqual(c.recortado.map(x => x.selector), ['#soloY','#soloX','#parcial','#alto','#inalcanzable','#eje'])
  })
  await t.test('enlaces', () => {
    const pequenos = c.toquePequeno.map(x => x.selector)
    assert.ok(!pequenos.includes('#enLinea') && pequenos.includes('#aislado'))
  })
  assert.deepEqual(ids('contraste'), ['#gris', '#moderno', '#tenue', '#limite', '#tarjeta', '#campo', '#hijo', '#editor', '#plano', '#sombra'])
  assert.ok(m.contraste[3].relacion > 4.499 && m.contraste[3].relacion < 4.5)
  assert.deepEqual({
    toque: ids('toque'), enlaces: ids('toquePequeno').filter(id => /^#(nav|solo|suelto|lista|otra|def)/.test(id)),
    sinNombre: ids('sinNombre'), recortado: ids('recortado')
  }, {
    toque: ['#a', '#b', '#nav1', '#nav2', '#solo', '#suelto', '#once'],
    enlaces: ['#nav1', '#nav2', '#solo', '#suelto'],
    sinNombre: ['#campo', '#a', '#icono', '#css', '#editor', '#sinCiudad', '#sinNotas'],
    recortado: ['#corte', '#vertical']
  })
  assert.deepEqual(ids('sinMedir'), ['#filtro', '#degradado', '#transparente', '#opacidad', '#borroso', '#mezcla'])
  assert.equal(m.sinAlt.length, 20)
  assert.equal(m.totales.sinAlt, 23)
  assert.equal(m.resumen.h1, 1)
  assert.ok(m.toquePequeno.length)
  assert.equal(leer(768).toquePequeno.length, 0)
  assert.doesNotMatch(JSON.stringify(m), /privado/)
  assert.ok(!existsSync(viejo) && existsSync(join(salida, 'error-375.png')))
  assert.match(avisos.mock.calls[0].arguments[0], /medición no disponible/)
})
