import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';

const raizPlugin = resolve(import.meta.dirname, '..');
const tipos = new Set(['regex', 'tool_used', 'tool_order', 'file_exists', 'llm', 'baseline']);

function archivos(raiz, carpeta, recursive = true) {
  const base = join(raiz, carpeta);
  if (!existsSync(base)) return [];
  return readdirSync(base, { recursive })
    .filter(nombre => statSync(join(base, nombre)).isFile())
    .map(nombre => join(carpeta, nombre).split(sep).join('/'));
}

function leer(raiz, archivo) {
  return readFileSync(join(raiz, archivo), 'utf8').replace(/^\uFEFF/, '').replaceAll('\r\n', '\n');
}

function encabezado(texto) {
  return /^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(texto)?.[1];
}

// Solo necesitamos los campos escalares del formato usado por el plugin.
function campo(yaml, clave) {
  const lineas = yaml.split('\n');
  const linea = lineas.findIndex(l => l.startsWith(clave + ':'));
  if (linea < 0) return '';
  let valor = lineas[linea].slice(clave.length + 1).replace(/\s+#.*$/, '').trim();
  if (/^[>|][-+]?$/.test(valor)) {
    valor = '';
    for (const l of lineas.slice(linea + 1)) {
      if (/^\S/.test(l)) break;
      valor += l.trim();
    }
  }
  if (/^(null|~)$/i.test(valor)) return '';
  return valor.replace(/^(['"])(.*)\1$/, '$2').trim();
}

function revisarInstrucciones(raiz) {
  const errores = [];
  const documentos = ['skills', 'agents', 'docs', 'plantillas'].flatMap(dir => archivos(raiz, dir));
  if (existsSync(join(raiz, 'README.md'))) documentos.push('README.md');
  const nombres = new Set();
  for (const archivo of documentos) {
    if (/^skills\/[^/]+\/SKILL\.md$/.test(archivo)) nombres.add(basename(dirname(archivo)));
    if (/^agents\/[^/]+\.md$/.test(archivo)) nombres.add(basename(archivo, '.md'));
  }

  for (const archivo of documentos) {
    const texto = leer(raiz, archivo);
    const fallo = problema => errores.push(archivo + ': ' + problema);
    const skill = /^skills\/[^/]+\/SKILL\.md$/.test(archivo);
    if (skill || /^agents\/[^/]+\.md$/.test(archivo)) {
      const nombre = skill ? basename(dirname(archivo)) : basename(archivo, '.md');
      const yaml = encabezado(texto);
      if (yaml === undefined) fallo('falta el encabezado YAML delimitado por ---');
      else {
        if (campo(yaml, 'name') !== nombre) fallo('name debe ser ' + nombre);
        if (!campo(yaml, 'description')) fallo('description ausente o vacía');
      }
    }
    if (skill) {
      for (const [cita, ruta] of texto.matchAll(/\$\{CLAUDE_SKILL_DIR\}\/([\w./-]+)/g)) {
        if (!existsSync(join(raiz, dirname(archivo), ruta.replace(/\.$/, '')))) fallo('ruta inexistente ' + cita);
      }
    }
    for (const [cita, nombre] of texto.matchAll(/\bthefeature:([\w-]+)/g)) {
      if (!nombres.has(nombre)) fallo('skill o agente inexistente ' + cita);
    }
    // Los scripts de otros plugins instalados en la caché no pertenecen al repositorio.
    const local = texto.replace(/~\/\.claude\/plugins\/cache\/[^\s"']+/g, '');
    for (const [ruta] of local.matchAll(/\b(?:scripts|panel)\/[\w./-]+\.mjs\b/g)) {
      if (!statSync(join(raiz, ruta), { throwIfNoEntry: false })?.isFile()) fallo('archivo inexistente ' + ruta);
    }
  }
  return errores;
}

function revisarCasos(raiz) {
  const errores = [];
  for (const prompt of archivos(raiz, 'evals').filter(a => a.endsWith('/prompt.md'))) {
    const caso = dirname(prompt);
    const evaluadores = archivos(raiz, join(caso, 'graders'), false).filter(a => a.endsWith('.md'));
    if (!evaluadores.length) errores.push(prompt + ': falta un evaluador en graders/*.md');
    for (const archivo of evaluadores) {
      const tipo = campo(encabezado(leer(raiz, archivo)) ?? '', 'type');
      if (!tipos.has(tipo)) errores.push(archivo + ': type inválido o ausente ' + tipo);
    }
    const config = caso + '/case.yaml';
    if (existsSync(join(raiz, config))) {
      const script = campo(leer(raiz, config).replace(/^[ \t]+/gm, ''), 'scaffold_script');
      if (!script || !statSync(join(raiz, caso, script), { throwIfNoEntry: false })?.isFile()) {
        errores.push(config + ': scaffold_script ausente o inexistente ' + script);
      }
    }
  }
  return errores;
}

test('encabezados y referencias del plugin', () => assert.deepEqual(revisarInstrucciones(raizPlugin), []));
test('evaluadores y scripts de los casos', () => assert.deepEqual(revisarCasos(raizPlugin), []));

function temporal(t, archivo, contenido) {
  const raiz = mkdtempSync(join(tmpdir(), 'instrucciones-'));
  t.after(() => rmSync(raiz, { recursive: true, force: true }));
  mkdirSync(dirname(join(raiz, archivo)), { recursive: true });
  writeFileSync(join(raiz, archivo), contenido);
  return raiz;
}

test('detecta una ruta rota y admite BOM y CRLF', t => {
  const raiz = temporal(t, 'skills/demo/SKILL.md',
    '\uFEFF---\r\nname: demo\r\ndescription: Ejemplo\r\n---\r\n${CLAUDE_SKILL_DIR}/falta.md');
  assert.deepEqual(revisarInstrucciones(raiz), ['skills/demo/SKILL.md: ruta inexistente ${CLAUDE_SKILL_DIR}/falta.md']);
});

test('detecta una mención inexistente', t => {
  const raiz = temporal(t, 'docs/guia.md', '/thefeature:fantasma');
  assert.deepEqual(revisarInstrucciones(raiz), ['docs/guia.md: skill o agente inexistente thefeature:fantasma']);
});

test('distingue los scripts locales de los de otros plugins', t => {
  const raiz = temporal(t, 'README.md', '~/.claude/plugins/cache/otro/*/scripts/externo.mjs y panel/falta.mjs');
  assert.deepEqual(revisarInstrucciones(raiz), ['README.md: archivo inexistente panel/falta.mjs']);
});

test('detecta un encabezado inválido', t => {
  const raiz = temporal(t, 'agents/demo.md', '---\nname: otro\ndescription: ""\n---');
  assert.deepEqual(revisarInstrucciones(raiz), [
    'agents/demo.md: name debe ser demo', 'agents/demo.md: description ausente o vacía',
  ]);
});

test('detecta un caso sin evaluador', t => {
  const raiz = temporal(t, 'evals/demo/prompt.md', 'Ejemplo');
  assert.deepEqual(revisarCasos(raiz), ['evals/demo/prompt.md: falta un evaluador en graders/*.md']);
});
