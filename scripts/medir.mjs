// Se serializa completa para ejecutarla en Chrome.
export function medir() {
  const datos = { totales: {} }
  for (const clave of ['contraste', 'toque', 'recortado', 'sinNombre', 'sinAlt', 'toquePequeno', 'sinMedir']) {
    datos[clave] = []
    datos.totales[clave] = 0
  }
  const tamanos = new Set(), familias = new Set(), radios = new Set(), objetivos = []
  let h1 = 0
  const limpiar = s => s?.trim().replace(/\s+/g, ' ') || ''
  function anotar(clave, el, texto = '', extra = {}) {
    if (++datos.totales[clave] > 20) return
    const selector = el.id ? '#' + CSS.escape(el.id) : el.localName +
      (el.classList.length ? '.' + CSS.escape(el.classList[0]) : '') +
      ':nth-child(' + (Array.prototype.indexOf.call(el.parentNode.children, el) + 1) + ')'
    datos[clave].push({ selector, texto: limpiar(texto).slice(0, 40), ...extra })
  }

  const colores = new Map()
  let ctx
  function color(s) {
    if (colores.has(s)) return colores.get(s)
    let rgba
    if (/^rgba?\(/.test(s)) {
      rgba = s.match(/[\d.]+/g).map(Number)
      rgba[3] ??= 1
    } else if (CSS.supports('color', s)) {
      try {
        ctx ??= new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true })
        ctx.clearRect(0, 0, 1, 1)
        ctx.fillStyle = '#000'
        ctx.fillStyle = s
        const prueba = ctx.fillStyle
        ctx.fillStyle = '#fff'
        ctx.fillStyle = s
        if (ctx.fillStyle === prueba) {
          ctx.fillRect(0, 0, 1, 1)
          rgba = [...ctx.getImageData(0, 0, 1, 1).data]
          rgba[3] /= 255
        }
      } catch {}
    }
    colores.set(s, rgba)
    return rgba
  }
  const mezclar = (base, tinta, alfa) => base.map((v, i) => v + (tinta[i] - v) * alfa)
  function luz(rgb) {
    return rgb.reduce((suma, v, i) => {
      const x = v / 255
      return suma + [0.2126, 0.7152, 0.0722][i] * (x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)
    }, .05)
  }
  function contraste(el, texto, estilo, fondo, local, opacidad) {
    tamanos.add(estilo.fontSize)
    familias.add(estilo.fontFamily)
    const tinta = color(estilo.webkitTextFillColor || estilo.color)
    if (!fondo || !tinta) return anotar('sinMedir', el, texto)
    const frente = fondo.map((v, i) => v + (tinta[i] - local[i]) * tinta[3] * opacidad)
    const factor = luz(frente) / luz(fondo)
    const relacion = Math.max(factor, 1 / factor)
    const px = parseFloat(estilo.fontSize)
    const exigida = px >= 24 || px >= 18.66 && +estilo.fontWeight >= 700 ? 3 : 4.5
    if (relacion < exigida) anotar('contraste', el, texto, { relacion, exigida, color: frente, fondo })
  }

  const autor = '[role=textbox],[role=searchbox],[role=combobox],[role=spinbutton],[role=slider],' +
    '[role=listbox],[role=radiogroup],[role=tree],[role=grid],[role=treegrid]'
  const control = autor + ',a[href],button,input,select,textarea,summary,[tabindex]:not([tabindex="-1"]),' +
    '[role=button],[role=link],[role=checkbox],[role=radio],[role=switch],[role=tab],[role=menuitem]'
  const grande = (r, n) => r.width >= n && r.height >= n
  function contenido(el, referencia = false, excluir) {
    if (el === excluir || el.matches('script,style,template')) return false
    if (!referencia) {
      if (el.matches('[aria-hidden="true"]')) return false
      if (el.matches('svg > title')) return limpiar(el.textContent)
      const s = getComputedStyle(el)
      if (s.display === 'none' || s.visibility !== 'visible' || s.contentVisibility === 'hidden') return false
    }
    return limpiar(el.getAttribute('aria-label')) || (el.matches('img,input[type=image]') && limpiar(el.getAttribute('alt'))) ||
      [...el.childNodes].some(n => n.nodeType === 3 ? limpiar(n.data) :
        n.nodeType === 1 && contenido(n, referencia, excluir))
  }
  function enlaceEnTexto(el) {
    if (!el.matches('a') || getComputedStyle(el).display !== 'inline') return false
    let bloque = el.parentElement
    while (bloque && ['inline', 'contents'].includes(getComputedStyle(bloque).display)) bloque = bloque.parentElement
    if (!bloque || bloque.matches('nav,[role=navigation]')) return false
    function hayTexto(n) {
      if (n.nodeType === 1 && !n.matches(control) && getComputedStyle(n).display === 'inline')
        return [...n.childNodes].some(hayTexto)
      if (n.nodeType !== 3 || !n.data.trim()) return false
      rango.selectNodeContents(n)
      return rango.getBoundingClientRect().width > 0
    }
    return [...bloque.childNodes].some(hayTexto)
  }
  function oculto(el) {
    if (getComputedStyle(el).visibility !== 'visible') return true
    for (let p = el; p; p = p.parentElement) {
      const s = getComputedStyle(p)
      if (p.matches('[aria-hidden=true]') || s.display === 'none' || s.contentVisibility === 'hidden') return true
    }
    return false
  }
  function nombre(el) {
    const ids = limpiar(el.getAttribute('aria-labelledby')).split(' ')
    return limpiar(el.getAttribute('aria-label')) || limpiar(el.title) ||
      ids.some(id => {
        const ref = id && el.getRootNode().getElementById(id)
        return ref && contenido(ref, oculto(ref))
      }) || [...el.labels || []].some(label => !oculto(label) && contenido(label, false, el)) ||
      (!el.isContentEditable && !el.matches('input,textarea,select,' + autor) && contenido(el)) ||
      (el.matches('input') && (el.type === 'image' && limpiar(el.alt) || ['button', 'submit', 'reset'].includes(el.type) &&
        (limpiar(el.value) || el.type !== 'button' && !el.hasAttribute('value'))))
  }
  const recorta = x => x === 'hidden' || x === 'clip'
  const rango = document.createRange()
  const desplaza = x => x === 'auto' || x === 'scroll'
  function visitar(el, base, exterior, alfa, recorte, efectoGrupo = false, privado = false) {
    if (el.matches('script,style,template,head,option,:disabled,[aria-hidden="true"],[aria-disabled="true"]')) return
    const s = getComputedStyle(el)
    const opacidad = alfa * s.opacity
    if (!opacidad || s.display === 'none' || s.contentVisibility === 'hidden') return
    const r = el.getBoundingClientRect()
    if (r.width <= 2 && r.height <= 2 && (s.clip !== 'auto' || s.clipPath !== 'none' ||
        s.position === 'absolute' && recorta(s.overflowX))) return
    const visible = s.visibility === 'visible' && r.width > 0 && r.height > 0
    const bg = color(s.backgroundColor)
    // Dentro del grupo se pinta primero. La opacidad se aplica al grupo completo.
    const efecto = efectoGrupo || s.filter !== 'none' || s.backdropFilter !== 'none' ||
      s.mixBlendMode !== 'normal' || s.backgroundBlendMode !== 'normal'
    let local = null
    if (!efecto && bg && s.backgroundImage === 'none') {
      if (base) local = mezclar(base, bg, bg[3])
      else if (opacidad === 1 && bg[3] === 1) local = bg.slice(0, 3)
    }
    const fondo = local && base ? exterior.map((v, i) => v + (local[i] - base[i]) * opacidad) : local
    const campo = el.matches('input,textarea,select')
    const editor = el.isContentEditable && !el.parentElement?.isContentEditable
    privado ||= campo || editor || el.matches('[role=textbox],[role=searchbox],[role=combobox],[role=spinbutton]')
    let texto = ''
    const x = recorta(s.overflowX) && s.textOverflow !== 'ellipsis'
    const y = recorta(s.overflowY) && s.webkitLineClamp === 'none'
    const dx = desplaza(s.overflowX), dy = desplaza(s.overflowY)
    if (visible && !campo && (x || y || dx || dy) && s.display !== 'inline') {
      const left = r.left + el.clientLeft, top = r.top + el.clientTop
      recorte = { el, anterior: recorte, x, y, dx, dy, r, rtl: s.direction === 'rtl',
        left, top, right: left + el.clientWidth, bottom: top + el.clientHeight }
    }
    if (!campo && s.visibility === 'visible') {
      for (const nodo of el.childNodes) {
        if (nodo.nodeType !== 3 || !nodo.data.trim()) continue
        rango.selectNodeContents(nodo)
        if (rango.getBoundingClientRect().width) texto += nodo.data
        if (recorte) for (const t of rango.getClientRects()) {
          if (!t.width || !t.height) continue
          let { left, right, top, bottom } = t
          for (let c = recorte; c; c = c.anterior) {
            // Conserva lo que queda fuera incluso al llegar al inicio del desplazamiento.
            if (c.dx) {
              left = c.rtl ? c.r.left : Math.min(c.r.left, left + c.el.scrollLeft)
              right = c.rtl ? Math.max(c.r.right, right + c.el.scrollLeft) : c.r.right
            }
            if (c.dy) {
              top = Math.min(c.r.top, top + c.el.scrollTop)
              bottom = c.r.bottom
            }
            if (!c.visto && (c.x && (left < c.left - 1 || right > c.right + 1) ||
                c.y && (top < c.top - 1 || bottom > c.bottom + 1))) {
              anotar('recortado', c.el, privado ? '' : nodo.data)
              c.visto = true
            }
            // El ancestro solo puede recortar la parte que deja pasar este nivel.
            if (c.x) {
              left = Math.max(left, c.left)
              right = Math.min(right, c.right)
            }
            if (c.y) {
              top = Math.max(top, c.top)
              bottom = Math.min(bottom, c.bottom)
            }
          }
        }
      }
      if (texto) contraste(el, privado ? '' : texto, s, fondo, local, opacidad)
      if (privado) texto = ''
    }
    if (visible) {
      if (el.matches('h1')) h1++
      if (s.borderRadius !== '0px') radios.add(s.borderRadius)
      if (el.matches('img:not([alt]):not([role=none],[role=presentation])')) anotar('sinAlt', el)
      if (el.matches(':placeholder-shown') && el.placeholder) {
        const p = getComputedStyle(el, '::placeholder')
        if (+p.opacity && p.visibility === 'visible') contraste(el, el.placeholder, p, fondo, local, opacidad * p.opacity)
      }
      if (campo && !['checkbox','radio','range','color','file','hidden','image'].includes(el.type)) {
        const valor = el.matches('select') ? el.selectedOptions[0]?.label : el.value
        if (el.matches('select') && (el.multiple || el.size > 1)) {
          if ([...el.options].some(o => limpiar(o.label))) anotar('sinMedir', el)
        } else if (limpiar(valor) || ['submit','reset'].includes(el.type) && !el.hasAttribute('value')) {
          contraste(el, '', s, fondo, local, opacidad)
        }
      }
      if (editor || el.matches(control)) {
        if (!nombre(el)) anotar('sinNombre', el, texto)
        if (!enlaceEnTexto(el)) {
          objetivos.push({ el, texto, r, x: r.x + r.width / 2, y: r.y + r.height / 2 })
          if (innerWidth < 768 && !grande(r, 44)) anotar('toquePequeno', el, texto, { ancho: r.width, alto: r.height })
        }
      }
    }
    if (campo) return
    const hijos = el.localName === 'slot' && el.assignedElements().length ? el.assignedElements() :
      el.shadowRoot?.children || el.children
    for (const hijo of hijos) visitar(hijo, local, fondo, opacidad, recorte, efecto, privado)
  }
  const blanco = [255, 255, 255]
  visitar(document.documentElement, blanco, blanco, 1)
  // Barrido vertical para comparar solo objetivos en filas cercanas.
  const filas = objetivos.slice().sort((a, b) => a.r.top - b.r.top)
  const fallos = new Set()
  for (let i = 0; i < filas.length; i++) {
    const a = filas[i]
    for (let j = i + 1; j < filas.length && filas[j].r.top <= a.r.bottom + 24; j++) {
      const b = filas[j]
      const pequeño = !grande(a.r, 24), otro = !grande(b.r, 24)
      if (!pequeño && !otro) continue
      const { x, y } = pequeño ? a : b
      const r = pequeño ? b.r : a.r
      if (pequeño && otro ? Math.hypot(x - b.x, y - b.y) < 24 :
          Math.hypot(Math.max(r.left - x, x - r.right, 0), Math.max(r.top - y, y - r.bottom, 0)) < 12) {
        if (pequeño) fallos.add(a)
        if (otro) fallos.add(b)
      }
    }
  }
  for (const o of objetivos) if (fallos.has(o))
    anotar('toque', o.el, o.texto, { ancho: o.r.width, alto: o.r.height })
  datos.resumen = { tamanos: [...tamanos], familias: [...familias], radios: [...radios], h1 }
  return JSON.stringify(datos)
}
