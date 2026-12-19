// ===== Panel del taller =====
{
const $ = id => document.getElementById(id);
const COLOR = { recibido: 'var(--gris)', diagnostico: 'var(--azul)', esperando_pieza: 'var(--naranja)', reparando: 'var(--indigo)', listo: 'var(--verde)', entregado: 'var(--teal)' };
const CORTO = { recibido: 'Recibido', diagnostico: 'En revisión', esperando_pieza: 'Esperando pieza', reparando: 'Reparando', listo: 'Listo', entregado: 'Entregado' };
const ORDEN_SECCION = ['listo', 'reparando', 'esperando_pieza', 'diagnostico', 'recibido', 'entregado'];
const SIGUIENTE = { recibido: 'diagnostico', diagnostico: 'reparando', esperando_pieza: 'reparando', reparando: 'listo', listo: 'entregado' };
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

let ordenes = [], filtro = 'taller', texto = '', abierta = null, tab = 'ordenes';

document.querySelectorAll('.negocio').forEach(el => el.textContent = CONFIG.NOMBRE_NEGOCIO);
$('fab-ic').outerHTML = icono('mas', 20);
cargarLogo();
cargarTema();
if (Store.modo === 'demo') { $('banner').hidden = false; }

// ---------- utilidades ----------
const num = v => (v === '' || v == null) ? null : Number(v);
const resta = o => (o.costo != null && o.costo !== '') ? Math.max(0, Number(o.costo) - Number(o.anticipo || 0)) : 0;
const dias = o => Math.floor((Date.now() - new Date(o.creado).getTime()) / 864e5);
const textoDias = d => d <= 0 ? 'Hoy' : d === 1 ? 'Ayer' : `${d} días`;
const iniciales = s => (s || '?').trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase();
const pill = e => `<span class="pill" style="color:${COLOR[e]};background:color-mix(in srgb, ${COLOR[e]} 15%, transparent)">${esc(CORTO[e] || e)}</span>`;
const vibrar = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };

// ---------- resorte (spring) estilo Apple: amortiguamiento + respuesta ----------
function resorte({ desde, hasta, velocidad = 0, amortiguamiento = 1, respuesta = 0.35, alCambiar, alTerminar }) {
  if (reduceMotion) { alCambiar(hasta); alTerminar && alTerminar(); return { parar() {} }; }
  const k = Math.pow(2 * Math.PI / respuesta, 2), c = 4 * Math.PI * amortiguamiento / respuesta;
  let x = desde, v = velocidad, ultimo = performance.now(), id, vivo = true;
  const paso = ahora => {
    if (!vivo) return;
    let dt = Math.min(0.064, (ahora - ultimo) / 1000); ultimo = ahora;
    const n = 4, h = dt / n;
    for (let i = 0; i < n; i++) { const a = -k * (x - hasta) - c * v; v += a * h; x += v * h; }
    if (Math.abs(x - hasta) < 0.5 && Math.abs(v) < 8) { alCambiar(hasta); vivo = false; alTerminar && alTerminar(); return; }
    alCambiar(x); id = requestAnimationFrame(paso);
  };
  id = requestAnimationFrame(paso);
  return { parar() { vivo = false; cancelAnimationFrame(id); } };
}
const proyectar = (v, d = 0.998) => (v / 1000) * d / (1 - d);
const liga = (sobra, dim, cte = 0.55) => (sobra * dim * cte) / (dim + cte * Math.abs(sobra));

// ---------- hoja deslizable ----------
const hoja = (() => {
  const el = $('sheet'), scrim = $('scrim'), cab = $('sheet-cab');
  let y = 0, alto = 0, anim = null, abiertaH = false, alCerrar = null, foco = null;
  const pintar = v => { y = v; el.style.transform = `translateY(${Math.max(v, -40)}px)`; scrim.style.opacity = String(Math.max(0, Math.min(1, 1 - v / alto))); };
  function abrir({ titulo, html, derecha = '', izquierda = 'Cerrar', onCerrar }) {
    $('sheet-titulo').textContent = titulo;
    $('sheet-izq').textContent = izquierda;
    $('sheet-der').innerHTML = derecha;
    $('sheet-cuerpo').innerHTML = html;
    $('sheet-cuerpo').scrollTop = 0;
    alCerrar = onCerrar || null;
    if (abiertaH) return;
    foco = document.activeElement;
    el.hidden = false; scrim.hidden = false; abiertaH = true;
    document.body.style.overflow = 'hidden';
    alto = el.getBoundingClientRect().height || innerHeight;
    anim && anim.parar();
    anim = resorte({ desde: alto, hasta: 0, amortiguamiento: 1, respuesta: 0.38, alCambiar: pintar });
    setTimeout(() => $('sheet-izq').focus({ preventScroll: true }), 50);
  }
  function cerrar(velocidad = 0) {
    if (!abiertaH) return;
    abiertaH = false; anim && anim.parar();
    alto = el.getBoundingClientRect().height || innerHeight;
    anim = resorte({ desde: y, hasta: alto + 20, velocidad, amortiguamiento: 1, respuesta: 0.32, alCambiar: pintar,
      alTerminar: () => { el.hidden = true; scrim.hidden = true; document.body.style.overflow = ''; abierta = null; alCerrar && alCerrar(); foco && foco.focus && foco.focus({ preventScroll: true }); } });
  }
  // Arrastre 1:1 con proyección de impulso
  let arrastrando = false, inicioY = 0, base = 0, hist = [];
  cab.addEventListener('pointerdown', e => {
    if (e.target.closest('button, a')) return;
    arrastrando = true; cab.setPointerCapture(e.pointerId);
    anim && anim.parar(); alto = el.getBoundingClientRect().height;
    inicioY = e.clientY; base = y; hist = [{ y: e.clientY, t: e.timeStamp }];
  });
  cab.addEventListener('pointermove', e => {
    if (!arrastrando) return;
    let v = base + (e.clientY - inicioY);
    if (v < 0) v = -liga(-v, alto);
    pintar(v);
    hist.push({ y: e.clientY, t: e.timeStamp }); if (hist.length > 6) hist.shift();
  });
  const soltar = e => {
    if (!arrastrando) return; arrastrando = false;
    const a = hist[0], b = hist[hist.length - 1];
    const vel = b && a && b.t > a.t ? (b.y - a.y) / ((b.t - a.t) / 1000) : 0;
    const destino = y + proyectar(vel);
    if (destino > alto * 0.45) cerrar(vel);
    else anim = resorte({ desde: y, hasta: 0, velocidad: vel, amortiguamiento: Math.abs(vel) > 300 ? 0.8 : 1, respuesta: 0.3, alCambiar: pintar });
  };
  cab.addEventListener('pointerup', soltar); cab.addEventListener('pointercancel', soltar);
  scrim.addEventListener('click', () => cerrar());
  $('sheet-izq').addEventListener('click', () => cerrar());
  addEventListener('keydown', e => { if (e.key === 'Escape' && abiertaH) cerrar(); });
  return { abrir, cerrar, get abierta() { return abiertaH; } };
})();

// ---------- aviso con deshacer ----------
let toastTimer = null;
function aviso(txt, deshacer) {
  const t = $('toast'), b = $('toast-btn');
  $('toast-txt').textContent = txt;
  b.hidden = !deshacer; b.onclick = () => { ocultar(); deshacer && deshacer(); };
  t.classList.add('ver');
  clearTimeout(toastTimer);
  const ocultar = () => { t.classList.remove('ver'); clearTimeout(toastTimer); };
  toastTimer = setTimeout(ocultar, deshacer ? 5000 : 2400);
}

// ---------- sesión ----------
async function iniciar() {
  try {
    const s = await Store.sesion();
    $('vista-login').hidden = !!s; $('vista-app').hidden = !s;
    if (s) { saludar(); cargar(); revisarIconos(); }
    else $('email').focus();
  } catch (e) { $('vista-login').hidden = false; $('error-login').textContent = e.message; }
}
function saludar() {
  const h = new Date().getHours();
  const f = new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
  $('saludo').textContent = (h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches') + ' · ' + f;
}
$('form-login').onsubmit = async ev => {
  ev.preventDefault(); $('error-login').textContent = ''; $('btn-entrar').disabled = true;
  try { await Store.entrar($('email').value, $('pass').value); $('pass').value = ''; iniciar(); }
  catch (e) { $('error-login').textContent = 'Usuario o contraseña incorrectos'; vibrar([30, 40, 30]); }
  finally { $('btn-entrar').disabled = false; }
};


// ---------- datos ----------
async function cargar(silencioso) {
  $('error-lista').textContent = '';
  try { ordenes = await Store.listar(); pintar(); if (abierta && hoja.abierta) { const o = ordenes.find(x => x.id === abierta); if (o && !silencioso) detalle(o.id); } }
  catch (e) { $('error-lista').textContent = 'No se pudo cargar la lista. Revisa tu conexión.'; if (!ordenes.length) $('lista').innerHTML = ''; }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('vista-app').hidden && !hoja.abierta) cargar(true); });
setInterval(() => { if (!document.hidden && !$('vista-app').hidden && !hoja.abierta) cargar(true); }, 60000);

// ---------- barra que se compacta al hacer scroll ----------
addEventListener('scroll', () => $('nav').classList.toggle('compacta', scrollY > 40), { passive: true });

// ---------- resumen y filtros ----------
const FILTROS = {
  taller: { n: 'En taller', f: o => o.estado !== 'entregado' },
  listo: { n: 'Para recoger', f: o => o.estado === 'listo' },
  atrasados: { n: 'Más de 7 días', f: o => o.estado !== 'entregado' && o.estado !== 'listo' && dias(o) > 7 },
  todos: { n: 'Todos', f: () => true },
  recibido: { n: 'Recibidos', f: o => o.estado === 'recibido' },
  diagnostico: { n: 'En revisión', f: o => o.estado === 'diagnostico' },
  esperando_pieza: { n: 'Esperando pieza', f: o => o.estado === 'esperando_pieza' },
  reparando: { n: 'Reparando', f: o => o.estado === 'reparando' },
  entregado: { n: 'Entregados', f: o => o.estado === 'entregado' },
};

function pintarResumen() {
  const activos = ordenes.filter(FILTROS.taller.f);
  const porCobrar = activos.reduce((s, o) => s + resta(o), 0);
  const tiles = [
    ['taller', 'llave', 'var(--marca-vivo)', activos.length, 'En taller'],
    ['listo', 'listo', 'var(--verde)', ordenes.filter(FILTROS.listo.f).length, 'Para recoger'],
    ['atrasados', 'reloj', 'var(--naranja)', ordenes.filter(FILTROS.atrasados.f).length, 'Más de 7 días'],
    [null, 'cartera', 'var(--indigo)', fmtDinero(porCobrar).replace('.00', ''), 'Por cobrar'],
  ];
  $('resumen').innerHTML = tiles.map(([f, ic, c, n, l]) => `
    <button class="tile press ${f && filtro === f ? 'activo' : ''}" ${f ? `data-f="${f}"` : 'disabled style="cursor:default"'}>
      <span class="ic" style="--c:${c}">${icono(ic, 22)}</span><span class="num">${esc(n)}</span><span class="lbl">${esc(l)}</span>
    </button>`).join('');
  $('resumen').querySelectorAll('[data-f]').forEach(b => b.onclick = () => { filtro = b.dataset.f; pintar(); });
}

function pintarSegmentos() {
  const ks = ['taller', 'todos', 'recibido', 'diagnostico', 'esperando_pieza', 'reparando', 'listo', 'entregado'];
  $('segmentos').innerHTML = ks.map(k => `<button class="seg press ${filtro === k ? 'activo' : ''}" data-f="${k}">${esc(FILTROS[k].n)}<span class="c">${ordenes.filter(FILTROS[k].f).length}</span></button>`).join('');
  $('segmentos').querySelectorAll('.seg').forEach(b => b.onclick = () => { filtro = b.dataset.f; pintar(); });
}

function fila(o) {
  const d = dias(o), tarde = o.estado !== 'entregado' && o.estado !== 'listo' && d > 7;
  return `<button class="fila" data-id="${esc(o.id)}">
    <span class="avatar" style="background:${COLOR[o.estado]}">${esc(iniciales(o.cliente))}</span>
    <span style="min-width:0"><div class="t1">${esc(o.equipo)}</div><div class="t2">${esc(o.cliente)} · <span class="folio">${esc(o.folio)}</span></div></span>
    <span class="der">${pill(o.estado)}<span class="dias ${tarde ? 'tarde' : ''}">${esc(textoDias(d))}</span></span>
  </button>`;
}

function pintar() {
  pintarResumen(); pintarSegmentos(); pintarTecnicos(); if (tab === 'reportes') pintarReporte();
  const t = texto.toLowerCase(), td = soloDigitos(texto);
  const vis = ordenes.filter(o => FILTROS[filtro].f(o) && (!t ||
    [o.folio, o.cliente, o.equipo, o.falla].some(v => String(v || '').toLowerCase().includes(t)) ||
    (td.length >= 3 && soloDigitos(o.telefono).includes(td))));
  if (!ordenes.length) {
    $('lista').innerHTML = `<div class="vacio"><div class="gr">${icono('celular', 26)}</div><b>Aún no hay equipos</b><br>Toca “Registrar equipo” cuando llegue el primero.${Store.modo === 'demo' ? '<br><br><button class="btn sec press" id="btn-ej" style="max-width:240px;margin:0 auto">Cargar ejemplos</button>' : ''}</div>`;
    if ($('btn-ej')) $('btn-ej').onclick = cargarEjemplos;
    return;
  }
  if (!vis.length) { $('lista').innerHTML = `<div class="vacio"><div class="gr">${icono('buscar', 26)}</div>${texto ? 'Sin resultados para “' + esc(texto) + '”' : 'No hay equipos aquí'}</div>`; return; }
  const agrupar = !texto && (filtro === 'taller' || filtro === 'todos');
  if (agrupar) {
    $('lista').innerHTML = ORDEN_SECCION.map(e => {
      const g = vis.filter(o => o.estado === e); if (!g.length) return '';
      return `<h3 class="seccion-tit">${esc(estadoInfo(e).nombre.replace(/[¡!]/g, ''))} · ${g.length}</h3><div class="grupo">${g.map(fila).join('')}</div>`;
    }).join('');
  } else $('lista').innerHTML = `<div class="grupo" style="margin-top:8px">${vis.map(fila).join('')}</div>`;
  $('lista').querySelectorAll('.fila').forEach(b => b.onclick = () => detalle(b.dataset.id));
}

$('buscar').oninput = e => { texto = e.target.value.trim(); $('limpiar').hidden = !texto; pintar(); };
$('limpiar').onclick = () => { $('buscar').value = ''; texto = ''; $('limpiar').hidden = true; pintar(); $('buscar').focus(); };

// ---------- detalle ----------
function detalle(id) {
  const o = ordenes.find(x => x.id === id); if (!o) return;
  abierta = id;
  const nivel = NIVEL[o.estado] ?? 0, sig = SIGUIENTE[o.estado], r = resta(o);
  const hist = (o.historial || []).slice().reverse().map(h => `<li><i style="background:${COLOR[h.estado]}"></i><span>${esc(CORTO[h.estado] || h.estado)}</span><small>${esc(fmtFecha(h.fecha))}</small></li>`).join('');
  hoja.abrir({
    titulo: 'Folio ' + o.folio,
    derecha: `<button class="nav-btn" id="d-guardar" style="font-weight:600">Guardar</button>`,
    html: `
      <div class="cabecera">
        <span class="avatar" style="background:${COLOR[o.estado]}">${esc(iniciales(o.cliente))}</span>
        <div style="min-width:0"><h3>${esc(o.equipo)}</h3><p>${esc(o.cliente)} · ${esc(textoDias(dias(o)))} en el taller</p></div>
      </div>

      <div class="progreso">
        <div class="estado-actual"><b style="color:${COLOR[o.estado]}">${esc(estadoInfo(o.estado).nombre)}</b>${o.estado === 'entregado' ? '' : ''}</div>
        <div class="prog-barras">${[0, 1, 2, 3].map(i => `<span style="${i <= nivel - (o.estado === 'entregado' ? 0 : 0) && i <= nivel ? `background:${COLOR[o.estado]}` : ''}"></span>`).join('')}</div>
        <div class="prog-et"><span>Recibido</span><span>Revisión</span><span>Reparación</span><span>Listo</span></div>
        ${sig ? `<button class="btn press ${sig === 'listo' || sig === 'entregado' ? 'verde' : ''}" id="d-avanzar" style="margin-top:14px">${sig === 'entregado' ? 'Entregar al cliente' + (r ? ' · cobrar ' + esc(fmtDinero(r)) : '') : 'Pasar a “' + esc(CORTO[sig]) + '”'}</button>` : ''}
      </div>

      <h3 class="seccion-tit">Cambiar estado</h3>
      <div class="estados">${ESTADOS.map(e => `<button class="est press ${o.estado === e.id ? 'activo' : ''}" style="--c:${COLOR[e.id]}" data-e="${e.id}"><span class="p" style="background:${COLOR[e.id]}"></span>${esc(CORTO[e.id])}</button>`).join('')}</div>

      <div class="btn-fila">
        <a class="accion press" href="tel:${esc(o.telefono)}">${icono('telefono')}Llamar</a>
        <a class="accion press" id="d-wa" target="_blank" rel="noopener">${icono('mensaje')}WhatsApp</a>
        <button class="accion press" id="d-ticket">${icono('ticket')}Ticket / QR</button>
      </div>

      <h3 class="seccion-tit">Para el cliente</h3>
      <div class="form-grupo">
        <div class="campo col"><label for="d-nota">Nota que verá en su consulta</label><textarea id="d-nota" placeholder="Ej. Se cambió la pantalla. 30 días de garantía.">${esc(o.nota_cliente || '')}</textarea></div>
        <div class="campo"><label for="d-costo">Costo</label><input id="d-costo" type="number" min="0" inputmode="decimal" placeholder="$0" value="${o.costo ?? ''}"></div>
        <div class="campo"><label for="d-anticipo">Anticipo</label><input id="d-anticipo" type="number" min="0" inputmode="decimal" placeholder="$0" value="${o.anticipo ?? ''}"></div>
      </div>
      <p class="ayuda" id="d-resta">${r ? 'Por cobrar: <b>' + esc(fmtDinero(r)) + '</b>' : ''}</p>

      <h3 class="seccion-tit">Taller</h3>
      <div class="form-grupo">
        <div class="campo"><label for="d-tecnico">Técnico</label><input id="d-tecnico" list="lista-tecnicos" autocomplete="off" placeholder="¿Quién lo repara?" value="${esc(o.tecnico || '')}"></div>
        <div class="campo"><label for="d-garantia">Garantía</label><input id="d-garantia" type="number" min="0" inputmode="numeric" value="${o.garantia_dias ?? 30}"><span style="color:var(--txt2)">días</span></div>
      </div>
      ${o.estado === 'entregado' && o.entregado_en ? `<p class="ayuda garantia" style="margin-top:6px">${garantiaTexto(o)}</p>` : ''}

      <h3 class="seccion-tit">Fotos del equipo</h3>
      <div class="form-grupo"><div class="fotos" id="d-fotos">${(o.fotos || []).map(r => `<button class="foto" data-ruta="${esc(r)}"><img alt="Foto del equipo"></button>`).join('')}
        <label class="foto agregar" aria-label="Agregar fotos">${icono('camara', 26)}<input type="file" accept="image/*" capture="environment" multiple id="d-mas-fotos"></label></div></div>

      ${o.firma_recibe || o.firma_entrega ? `<h3 class="seccion-tit">Firmas del cliente</h3>
      <div class="form-grupo"><div class="fotos" style="grid-template-columns:1fr 1fr">
        ${o.firma_recibe ? `<div><img class="firma-img" data-ruta="${esc(o.firma_recibe)}" alt="Firma al dejar"><p class="ayuda" style="margin:4px 0 0">Al dejarlo</p></div>` : ''}
        ${o.firma_entrega ? `<div><img class="firma-img" data-ruta="${esc(o.firma_entrega)}" alt="Firma al recoger"><p class="ayuda" style="margin:4px 0 0">Al recogerlo</p></div>` : ''}
      </div></div>` : ''}

      <h3 class="seccion-tit">Datos del equipo</h3>
      <div class="form-grupo info">
        <div class="campo"><span>Celular</span><span><a href="tel:${esc(o.telefono)}">${esc(o.telefono)}</a></span></div>
        ${o.falla ? `<div class="campo"><span>Falla</span><span>${esc(o.falla)}</span></div>` : ''}
        ${o.accesorios ? `<div class="campo"><span>Accesorios</span><span>${esc(o.accesorios)}</span></div>` : ''}
        <div class="campo"><span>Recibido</span><span>${esc(fmtFecha(o.creado))}</span></div>
      </div>

      ${hist ? `<h3 class="seccion-tit">Historial</h3><div class="form-grupo"><ul class="historial">${hist}</ul></div>` : ''}
      <p class="error" id="d-error"></p>
      <button class="btn rojo press" id="d-borrar" style="margin-top:16px">Eliminar orden</button>`,
  });
  $('d-wa').href = linkWhats(o);
  const calcResta = () => { const x = resta({ costo: num($('d-costo').value), anticipo: num($('d-anticipo').value) }); $('d-resta').innerHTML = x ? 'Por cobrar: <b>' + esc(fmtDinero(x)) + '</b>' : ''; };
  $('d-costo').oninput = calcResta; $('d-anticipo').oninput = calcResta;
  if ($('d-avanzar')) $('d-avanzar').onclick = () => sig === 'entregado' ? entrega(o) : cambiarEstado(o, sig);
  $('sheet-cuerpo').querySelectorAll('.est').forEach(b => b.onclick = () => { if (b.dataset.e === o.estado) return; b.dataset.e === 'entregado' ? entrega(o) : cambiarEstado(o, b.dataset.e); });
  cargarImagenes($('sheet-cuerpo'));
  $('d-mas-fotos').onchange = async ev => {
    const files = [...ev.target.files]; if (!files.length) return;
    try {
      aviso('Subiendo fotos…');
      const nuevas = await subirFotos(o.id, files, (o.fotos || []).length);
      const n = await Store.actualizar(o.id, { fotos: [...(o.fotos || []), ...nuevas] });
      reemplazar(n); detalle(n.id); aviso(nuevas.length === 1 ? 'Foto agregada' : nuevas.length + ' fotos agregadas'); vibrar(10);
    } catch (e) { $('d-error').textContent = 'No se pudieron subir las fotos: ' + (e.message || e); }
  };
  $('d-ticket').onclick = () => ticket(o);
  $('d-guardar').onclick = async () => {
    $('d-guardar').disabled = true;
    try {
      const n = await Store.actualizar(o.id, { nota_cliente: $('d-nota').value.trim(), costo: num($('d-costo').value), anticipo: num($('d-anticipo').value),
        tecnico: $('d-tecnico').value.trim() || null, garantia_dias: Math.max(0, parseInt($('d-garantia').value || '0', 10)) });
      reemplazar(n); hoja.cerrar(); aviso('Cambios guardados'); vibrar(10);
    } catch (e) { $('d-error').textContent = 'No se pudo guardar: ' + (e.message || e); $('d-guardar').disabled = false; }
  };
  $('d-borrar').onclick = () => borrar(o);
}

function reemplazar(n) { ordenes = ordenes.map(x => x.id === n.id ? n : x); pintar(); }

async function cambiarEstado(o, nuevo) {
  const anterior = o.estado;
  try {
    const n = await Store.actualizar(o.id, { estado: nuevo });
    reemplazar(n); vibrar(12);
    detalle(n.id);
    aviso(`${o.equipo}: ${CORTO[nuevo]}`, async () => { try { const r = await Store.actualizar(o.id, { estado: anterior }); reemplazar(r); if (hoja.abierta && abierta === o.id) detalle(o.id); } catch {} });
    if (nuevo === 'listo') setTimeout(() => aviso('Avísale al cliente por WhatsApp'), 5200);
  } catch (e) { const el = $('d-error'); if (el) el.textContent = 'No se pudo cambiar: ' + (e.message || e); }
}

// Borrar con deshacer: se quita de la lista y se borra de verdad a los 5 segundos
function borrar(o) {
  ordenes = ordenes.filter(x => x.id !== o.id); pintar(); hoja.cerrar();
  let cancelado = false;
  const t = setTimeout(async () => { if (cancelado) return; try { await Store.eliminar(o.id); } catch { ordenes.unshift(o); pintar(); aviso('No se pudo eliminar'); } }, 5200);
  aviso(`Orden ${o.folio} eliminada`, () => { cancelado = true; clearTimeout(t); ordenes.push(o); ordenes.sort((a, b) => String(b.creado).localeCompare(String(a.creado))); pintar(); });
}

function linkWhats(o) {
  const nombre = (o.cliente || '').trim().split(/\s+/)[0];
  const url = urlConsulta(o), r = resta(o);
  const msg = o.estado === 'listo'
    ? `Hola ${nombre}, tu ${o.equipo} ya está listo para recoger en ${CONFIG.NOMBRE_NEGOCIO}.${r ? ' Resta por pagar: ' + fmtDinero(r) + '.' : ''} Folio: ${o.folio}. ${url}`
    : `Hola ${nombre}, aquí puedes ver cómo va la reparación de tu ${o.equipo} (folio ${o.folio}): ${url}`;
  return `https://wa.me/${telWhats(o.telefono)}?text=${encodeURIComponent(msg)}`;
}

// ---------- ticket ----------
function ticket(o) {
  abierta = o.id;
  const url = urlConsulta(o), qr = qrSVG(url);
  const u = new URL(url), corto = u.host + u.pathname.replace(/index\.html$/, '');
  hoja.abrir({
    titulo: 'Ticket',
    izquierda: 'Cerrar',
    html: `
      <div class="ticket" id="ticket">
        <div class="logo-ticket" data-logo></div>
        <h2>${esc(CONFIG.NOMBRE_NEGOCIO)}</h2>
        ${CONFIG.DIRECCION ? `<div class="peq">${esc(CONFIG.DIRECCION)}</div>` : ''}
        ${CONFIG.WHATSAPP_NEGOCIO ? `<div class="peq">Tel. ${esc(CONFIG.WHATSAPP_NEGOCIO.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3'))}</div>` : ''}
        <div class="peq" style="margin-top:10px">FOLIO</div>
        <div class="folio folio-big">${esc(o.folio)}</div>
        <div class="qr">${qr || '<p class="peq">Usa el folio para consultar</p>'}</div>
        <p class="peq"><b>Escanea el código</b> para ver cómo va tu reparación,<br>o entra a <b>${esc(corto)}</b> con tu folio y los últimos 4 dígitos de tu celular.</p>
        <div class="det">
          <div><span>Cliente</span><span>${esc(o.cliente)}</span></div>
          <div><span>Equipo</span><span>${esc(o.equipo)}</span></div>
          ${o.falla ? `<div><span>Falla</span><span>${esc(o.falla)}</span></div>` : ''}
          ${o.accesorios ? `<div><span>Accesorios</span><span>${esc(o.accesorios)}</span></div>` : ''}
          ${o.costo != null ? `<div><span>Costo estimado</span><span>${esc(fmtDinero(o.costo))}</span></div>` : ''}
          ${Number(o.anticipo) ? `<div><span>Anticipo</span><span>${esc(fmtDinero(o.anticipo))}</span></div>` : ''}
          <div><span>Fecha</span><span>${esc(fmtFecha(o.creado))}</span></div>
        </div>
      </div>
      <div class="btn-fila" style="grid-template-columns:repeat(3,minmax(0,1fr))">
        <a class="accion press" id="t-wa" target="_blank" rel="noopener">${icono('mensaje')}WhatsApp</a>
        <button class="accion press" id="t-imprimir">${icono('impresora')}Imprimir</button>
        <button class="accion press" id="t-copiar">${icono('enlace')}Copiar link</button>
      </div>
      <button class="btn sec press" id="t-detalle">Ver la orden</button>`,
  });
  pintarLogo($('ticket'));
  $('t-wa').href = linkWhats(o);
  $('t-imprimir').onclick = () => { try { window.print(); } catch {} };
  $('t-copiar').onclick = async () => { try { await navigator.clipboard.writeText(url); aviso('Link copiado'); vibrar(10); } catch { aviso(url); } };
  $('t-detalle').onclick = () => detalle(o.id);
}

// ---------- nueva orden ----------
$('btn-nueva').onclick = () => {
  if (tab === 'inventario') return editarRefaccion();
  hoja.abrir({
    titulo: 'Registrar equipo',
    izquierda: 'Cancelar',
    derecha: `<button class="nav-btn" id="n-guardar" style="font-weight:600">Guardar</button>`,
    html: `
      <h3 class="seccion-tit" style="margin-top:6px">Cliente</h3>
      <div class="form-grupo">
        <div class="campo"><label for="n-cliente">Nombre</label><input id="n-cliente" autocomplete="off" placeholder="Juan Pérez" enterkeyhint="next"></div>
        <div class="campo"><label for="n-tel">Celular</label><input id="n-tel" inputmode="tel" autocomplete="off" placeholder="10 dígitos" enterkeyhint="next"></div>
      </div>
      <h3 class="seccion-tit">Equipo</h3>
      <div class="form-grupo">
        <div class="campo"><label for="n-equipo">Modelo</label><input id="n-equipo" autocomplete="off" placeholder="iPhone 11 negro" enterkeyhint="next"></div>
        <div class="campo"><label for="n-acc">Accesorios</label><input id="n-acc" autocomplete="off" placeholder="Funda, sin chip"></div>
        <div class="campo col"><label for="n-falla">Falla que reporta</label><textarea id="n-falla" placeholder="Pantalla estrellada, no da touch"></textarea></div>
      </div>
      <h3 class="seccion-tit">Fotos de cómo llega</h3>
      <div class="form-grupo"><div class="fotos" id="n-fotos"><label class="foto agregar" aria-label="Tomar fotos">${icono('camara', 26)}<input type="file" accept="image/*" capture="environment" multiple id="n-input-fotos"></label></div></div>
      <p class="ayuda">Toma fotos de rayones, golpes o pantalla rota. Sirven como prueba si hay algún reclamo.</p>
      <h3 class="seccion-tit">Taller</h3>
      <div class="form-grupo">
        <div class="campo"><label for="n-tecnico">Técnico</label><input id="n-tecnico" list="lista-tecnicos" autocomplete="off" placeholder="¿Quién lo repara?"></div>
        <div class="campo"><label for="n-garantia">Garantía</label><input id="n-garantia" type="number" min="0" inputmode="numeric" value="30"><span style="color:var(--txt2)">días</span></div>
      </div>
      <h3 class="seccion-tit">Cobro</h3>
      <div class="form-grupo">
        <div class="campo"><label for="n-costo">Costo</label><input id="n-costo" type="number" min="0" inputmode="decimal" placeholder="$0"></div>
        <div class="campo"><label for="n-anticipo">Anticipo</label><input id="n-anticipo" type="number" min="0" inputmode="decimal" placeholder="$0"></div>
      </div>
      <h3 class="seccion-tit">Firma del cliente al dejar el equipo</h3>
      <div class="form-grupo" style="padding-top:12px">${htmlFirma('n-firma')}</div>
      <p class="ayuda">Con su firma acepta las condiciones y el presupuesto.</p>
      <p class="error" id="n-error"></p>
      <button class="btn press" id="n-guardar2">Guardar y ver ticket</button>`,
  });
  const pad = firmaPad($('n-firma'));
  const fotosNuevas = [];
  const pintarFotos = () => {
    const cont = $('n-fotos'), add = cont.querySelector('.agregar');
    cont.querySelectorAll('.foto:not(.agregar)').forEach(x => x.remove());
    fotosNuevas.forEach((f, i) => { const b = document.createElement('div'); b.className = 'foto'; const im = document.createElement('img'); im.src = f.url; im.alt = 'Foto ' + (i + 1);
      const q = document.createElement('button'); q.className = 'quitar'; q.textContent = '✕'; q.setAttribute('aria-label', 'Quitar foto'); q.onclick = () => { URL.revokeObjectURL(f.url); fotosNuevas.splice(i, 1); pintarFotos(); };
      b.append(im, q); cont.insertBefore(b, add); });
  };
  $('n-input-fotos').onchange = ev => { [...ev.target.files].forEach(f => fotosNuevas.push({ file: f, url: URL.createObjectURL(f) })); ev.target.value = ''; pintarFotos(); };
  Store.usuario().then(u => { if ($('n-tecnico') && !$('n-tecnico').value && u !== 'Demo') $('n-tecnico').value = u; }).catch(() => {});
  setTimeout(() => $('n-cliente') && $('n-cliente').focus(), 380);
  const guardar = async () => {
    const err = m => { $('n-error').textContent = m; vibrar([30, 40, 30]); };
    const cliente = $('n-cliente').value.trim(), tel = soloDigitos($('n-tel').value), equipo = $('n-equipo').value.trim();
    if (!cliente) return err('Escribe el nombre del cliente.');
    if (tel.length < 10) return err('Escribe el celular completo (10 dígitos).');
    if (!equipo) return err('Escribe el modelo del equipo.');
    $('n-guardar').disabled = $('n-guardar2').disabled = true;
    try {
      let o = await Store.crear({ cliente, telefono: tel, equipo, falla: $('n-falla').value.trim(), accesorios: $('n-acc').value.trim(), costo: num($('n-costo').value), anticipo: num($('n-anticipo').value),
        tecnico: $('n-tecnico').value.trim() || null, garantia_dias: Math.max(0, parseInt($('n-garantia').value || '0', 10)) });
      ordenes.unshift(o); pintar();
      const extra = {};
      try {
        if (fotosNuevas.length) { $('n-guardar2').textContent = 'Subiendo fotos…'; extra.fotos = await subirFotos(o.id, fotosNuevas.map(f => f.file), 0); }
        if (!pad.vacia()) extra.firma_recibe = await Store.subirArchivo(await pad.blob(), `${o.id}/firma-recibe.png`);
        if (Object.keys(extra).length) { o = await Store.actualizar(o.id, extra); reemplazar(o); }
      } catch (e2) { aviso('Se guardó la orden, pero no las fotos o la firma'); }
      fotosNuevas.forEach(f => URL.revokeObjectURL(f.url));
      vibrar(15); ticket(o); aviso('Equipo registrado');
    } catch (e) { err('No se pudo guardar: ' + (e.message || e)); $('n-guardar').disabled = $('n-guardar2').disabled = false; }
  };
  $('n-guardar').onclick = guardar; $('n-guardar2').onclick = guardar;
};


// ---------- garantía ----------
function garantiaHasta(o) { if (!o.entregado_en) return null; const d = new Date(o.entregado_en); d.setDate(d.getDate() + Number(o.garantia_dias || 0)); return d; }
function garantiaTexto(o) {
  const h = garantiaHasta(o); if (!h || !Number(o.garantia_dias)) return 'Sin garantía';
  const vig = h > new Date();
  return `<span class="p" style="background:${vig ? 'var(--verde)' : 'var(--gris)'}"></span>Garantía ${vig ? 'vigente hasta' : 'venció el'} <b>${esc(h.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }))}</b>`;
}

// ---------- fotos ----------
async function subirFotos(id, files, desde) {
  const rutas = [];
  for (let i = 0; i < files.length; i++) {
    const blob = await comprimirFoto(files[i]);
    rutas.push(await Store.subirArchivo(blob, `${id}/foto-${Date.now()}-${desde + i}.jpg`));
  }
  return rutas;
}
async function cargarImagenes(cont) {
  const els = [...cont.querySelectorAll('[data-ruta]')]; if (!els.length) return;
  try {
    const urls = await Store.urlsArchivos(els.map(e => e.dataset.ruta));
    els.forEach(e => { const u = urls[e.dataset.ruta]; if (!u) return; const img = e.tagName === 'IMG' ? e : e.querySelector('img'); img.src = u;
      if (e.tagName === 'BUTTON') e.onclick = () => verFoto(u); });
  } catch { }
}
function verFoto(url) {
  const v = document.createElement('div'); v.className = 'visor'; v.setAttribute('role', 'dialog');
  const img = document.createElement('img'); img.src = url; img.alt = 'Foto del equipo';
  const x = document.createElement('button'); x.textContent = '✕'; x.setAttribute('aria-label', 'Cerrar');
  v.append(img, x); document.body.append(v);
  const cerrar = () => { v.remove(); removeEventListener('keydown', esc_); };
  const esc_ = e => { if (e.key === 'Escape') cerrar(); };
  v.onclick = cerrar; addEventListener('keydown', esc_);
}

// ---------- firma ----------
function htmlFirma(id) { return `<div class="firma"><canvas id="${id}" aria-label="Espacio para firmar"></canvas><div class="linea-firma"></div><span class="x">✕</span><button type="button" class="borrar-firma" data-borra="${id}">Borrar</button></div>`; }
function firmaPad(canvas) {
  const dpr = Math.max(1, devicePixelRatio || 1), ctx = canvas.getContext('2d');
  let trazos = 0, dibujando = false, ult = null;
  const ajustar = () => { const r = canvas.getBoundingClientRect(); canvas.width = r.width * dpr; canvas.height = r.height * dpr; ctx.scale(dpr, dpr); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#111'; trazos = 0; };
  requestAnimationFrame(ajustar);
  const pos = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, t: e.timeStamp }; };
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); dibujando = true; ult = pos(e); ctx.beginPath(); ctx.arc(ult.x, ult.y, 1.2, 0, 7); ctx.fillStyle = '#111'; ctx.fill(); trazos++; });
  canvas.addEventListener('pointermove', e => {
    if (!dibujando) return; const p = pos(e);
    const v = Math.hypot(p.x - ult.x, p.y - ult.y) / Math.max(1, p.t - ult.t);
    ctx.lineWidth = Math.max(1.4, Math.min(3.2, 3.4 - v * 1.2));
    ctx.beginPath(); ctx.moveTo(ult.x, ult.y); ctx.lineTo(p.x, p.y); ctx.stroke(); ult = p;
  });
  const fin = () => { dibujando = false; };
  canvas.addEventListener('pointerup', fin); canvas.addEventListener('pointercancel', fin);
  const b = document.querySelector(`[data-borra="${canvas.id}"]`);
  if (b) b.onclick = () => { ctx.clearRect(0, 0, canvas.width, canvas.height); trazos = 0; };
  return { vacia: () => trazos === 0, blob: () => new Promise(ok => canvas.toBlob(ok, 'image/png')) };
}

// ---------- entregar al cliente ----------
function entrega(o) {
  abierta = o.id;
  const r = resta(o);
  hoja.abrir({
    titulo: 'Entregar equipo',
    izquierda: 'Cancelar',
    html: `
      <div class="cabecera">
        <span class="avatar" style="background:${COLOR.entregado}">${esc(iniciales(o.cliente))}</span>
        <div style="min-width:0"><h3>${esc(o.equipo)}</h3><p>${esc(o.cliente)} · <span class="folio">${esc(o.folio)}</span></p></div>
      </div>
      <div class="form-grupo info">
        ${o.costo != null ? `<div class="campo"><span>Costo</span><span>${esc(fmtDinero(o.costo))}</span></div>` : ''}
        ${Number(o.anticipo) ? `<div class="campo"><span>Anticipo</span><span>− ${esc(fmtDinero(o.anticipo))}</span></div>` : ''}
        <div class="campo"><span>Cobrar ahora</span><span style="font-size:22px;font-weight:700;color:var(--marca)">${esc(fmtDinero(r))}</span></div>
        <div class="campo"><span>Garantía</span><span>${Number(o.garantia_dias) ? esc(o.garantia_dias + ' días') : 'Sin garantía'}</span></div>
      </div>
      <h3 class="seccion-tit">Firma de quien recoge</h3>
      <div class="form-grupo" style="padding-top:12px">${htmlFirma('e-firma')}</div>
      <p class="ayuda">Con su firma confirma que recibe su equipo funcionando.</p>
      <p class="error" id="e-error"></p>
      <button class="btn verde press" id="e-ok">Confirmar entrega${r ? ' · ' + esc(fmtDinero(r)) : ''}</button>`,
  });
  const pad = firmaPad($('e-firma'));
  $('e-ok').onclick = async () => {
    $('e-ok').disabled = true;
    try {
      const cambios = { estado: 'entregado' };
      if (!pad.vacia()) cambios.firma_entrega = await Store.subirArchivo(await pad.blob(), `${o.id}/firma-entrega-${Date.now()}.png`);
      const n = await Store.actualizar(o.id, cambios);
      reemplazar(n); vibrar([15, 60, 15]); hoja.cerrar();
      aviso(`${o.equipo} entregado`, async () => { try { const x = await Store.actualizar(o.id, { estado: o.estado }); reemplazar(x); } catch {} });
    } catch (e) { $('e-error').textContent = 'No se pudo entregar: ' + (e.message || e); $('e-ok').disabled = false; }
  };
}

// ---------- pestañas ----------
document.querySelectorAll('.tab').forEach(b => b.onclick = () => b.dataset.tab === 'ajustes' ? ajustes() : cambiarTab(b.dataset.tab));
function cambiarTab(t) {
  tab = t;
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('activo', b.dataset.tab === t));
  ['ordenes', 'inventario', 'reportes'].forEach(k => $('tab-' + k).hidden = k !== t);
  $('btn-nueva').hidden = t === 'reportes';
  $('fab-txt').textContent = t === 'inventario' ? 'Agregar refacción' : 'Registrar equipo';
  scrollTo(0, 0);
  if (t === 'inventario') cargarInventario();
  if (t === 'reportes') pintarReporte();
  vibrar(5);
}

// lista de técnicos para autocompletar
function pintarTecnicos() {
  let dl = $('lista-tecnicos'); if (!dl) { dl = document.createElement('datalist'); dl.id = 'lista-tecnicos'; document.body.append(dl); }
  const ts = [...new Set(ordenes.map(o => (o.tecnico || '').trim()).filter(Boolean))];
  dl.innerHTML = ts.map(t => `<option value="${esc(t)}">`).join('');
}

// ---------- inventario ----------
let refacciones = [], textoInv = '';
async function cargarInventario() {
  $('error-inv').textContent = '';
  try { refacciones = await Store.refacciones(); pintarInventario(); }
  catch (e) { $('error-inv').textContent = 'No se pudo cargar el inventario.'; $('lista-inv').innerHTML = ''; }
}
function pintarInventario() {
  const bajos = refacciones.filter(r => r.cantidad <= r.minimo);
  $('inv-sub').innerHTML = refacciones.length ? `${refacciones.length} refacciones${bajos.length ? ` · <span class="bajo">${bajos.length} por acabarse</span>` : ''}` : 'Refacciones del taller';
  const t = textoInv.toLowerCase();
  const vis = refacciones.filter(r => !t || r.nombre.toLowerCase().includes(t)).sort((a, b) => (a.cantidad <= a.minimo ? 0 : 1) - (b.cantidad <= b.minimo ? 0 : 1) || a.nombre.localeCompare(b.nombre));
  if (!refacciones.length) { $('lista-inv').innerHTML = `<div class="vacio"><div class="gr">${icono('paquete', 26)}</div><b>Sin refacciones todavía</b><br>Agrega pantallas, centros de carga, baterías… y te aviso cuando se estén acabando.</div>`; return; }
  if (!vis.length) { $('lista-inv').innerHTML = `<div class="vacio">Sin resultados para “${esc(textoInv)}”</div>`; return; }
  $('lista-inv').innerHTML = `<div class="grupo" style="margin-top:8px">${vis.map(r => `
    <div class="fila inv" data-id="${esc(r.id)}">
      <button class="press" data-editar style="border:0;background:none;text-align:left;padding:0;min-width:0">
        <div class="t1">${esc(r.nombre)}</div>
        <div class="t2">${r.cantidad <= r.minimo ? `<span class="bajo">${r.cantidad === 0 ? 'Agotado' : 'Quedan pocas'}</span> · ` : ''}mínimo ${esc(r.minimo)}${r.costo != null ? ' · ' + esc(fmtDinero(r.costo)) : ''}</div>
      </button>
      <span class="stepper"><button data-d="-1" aria-label="Quitar una">−</button><span>${esc(r.cantidad)}</span><button data-d="1" aria-label="Agregar una">+</button></span>
    </div>`).join('')}</div>`;
  $('lista-inv').querySelectorAll('.fila').forEach(f => {
    const r = refacciones.find(x => x.id === f.dataset.id);
    f.querySelector('[data-editar]').onclick = () => editarRefaccion(r);
    f.querySelectorAll('[data-d]').forEach(b => b.onclick = async () => {
      const n = Math.max(0, r.cantidad + Number(b.dataset.d)); if (n === r.cantidad) return;
      const antes = r.cantidad; r.cantidad = n; pintarInventario(); vibrar(6);
      try { await Store.guardarRefaccion({ id: r.id, cantidad: n }); if (n <= r.minimo && antes > r.minimo) aviso(`Se está acabando: ${r.nombre}`); }
      catch { r.cantidad = antes; pintarInventario(); aviso('No se pudo actualizar'); }
    });
  });
}
$('buscar-inv').oninput = e => { textoInv = e.target.value.trim(); pintarInventario(); };
function editarRefaccion(r) {
  const nueva = !r; r = r || { nombre: '', cantidad: 1, minimo: 1, costo: null };
  hoja.abrir({
    titulo: nueva ? 'Nueva refacción' : 'Refacción',
    izquierda: 'Cancelar',
    derecha: `<button class="nav-btn" id="r-guardar" style="font-weight:600">Guardar</button>`,
    html: `
      <div class="form-grupo" style="margin-top:8px">
        <div class="campo"><label for="r-nombre">Nombre</label><input id="r-nombre" autocomplete="off" placeholder="Pantalla iPhone 11" value="${esc(r.nombre)}"></div>
        <div class="campo"><label for="r-cant">En existencia</label><input id="r-cant" type="number" min="0" inputmode="numeric" value="${esc(r.cantidad)}"></div>
        <div class="campo"><label for="r-min">Avisar con</label><input id="r-min" type="number" min="0" inputmode="numeric" value="${esc(r.minimo)}"><span style="color:var(--txt2)">o menos</span></div>
        <div class="campo"><label for="r-costo">Costo c/u</label><input id="r-costo" type="number" min="0" inputmode="decimal" placeholder="$0" value="${r.costo ?? ''}"></div>
      </div>
      <p class="error" id="r-error"></p>
      ${nueva ? '' : '<button class="btn rojo press" id="r-borrar" style="margin-top:16px">Eliminar refacción</button>'}`,
  });
  if (nueva) setTimeout(() => $('r-nombre') && $('r-nombre').focus(), 380);
  $('r-guardar').onclick = async () => {
    const nombre = $('r-nombre').value.trim(); if (!nombre) { $('r-error').textContent = 'Escribe el nombre.'; return; }
    const datos = { nombre, cantidad: Math.max(0, parseInt($('r-cant').value || '0', 10)), minimo: Math.max(0, parseInt($('r-min').value || '0', 10)), costo: num($('r-costo').value) };
    if (!nueva) datos.id = r.id;
    try { await Store.guardarRefaccion(datos); hoja.cerrar(); aviso(nueva ? 'Refacción agregada' : 'Guardado'); vibrar(10); cargarInventario(); }
    catch (e) { $('r-error').textContent = 'No se pudo guardar: ' + (e.message || e); }
  };
  if (!nueva) $('r-borrar').onclick = async () => {
    const b = $('r-borrar'); if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = '¿Seguro? Toca otra vez'; return; }
    try { await Store.borrarRefaccion(r.id); hoja.cerrar(); aviso('Refacción eliminada'); cargarInventario(); } catch (e) { $('r-error').textContent = 'No se pudo eliminar'; }
  };
}

// ---------- reportes ----------
let periodo = '7d';
const PERIODOS = { hoy: 'Hoy', '7d': '7 días', mes: 'Mes', anio: 'Año' };
const CATEGORIAS = [
  ['Pantalla', /pantalla|display|touch|mica|cristal|estrell/i], ['Centro de carga', /carga|no carga|puerto|pin/i], ['Batería', /bater|pila|descarga/i],
  ['Equipo mojado', /moj|agua|humedad|liquido|líquido/i], ['Desbloqueo / liberación', /desbloq|liber|cuenta|icloud|frp|contraseña|patr[oó]n/i],
  ['Software', /software|sistema|reinicia|lento|actualiz|virus/i], ['Bocina / micrófono', /bocina|micr|audio|sonido|auricular/i], ['Cámara', /c[aá]mara/i],
];
function categoria(o) { const t = (o.falla || '') + ' ' + (o.nota_cliente || ''); const c = CATEGORIAS.find(([, re]) => re.test(t)); return c ? c[0] : 'Otras'; }
function rango(p) {
  const fin = new Date(), ini = new Date(); ini.setHours(0, 0, 0, 0);
  if (p === '7d') ini.setDate(ini.getDate() - 6);
  if (p === 'mes') ini.setDate(1);
  if (p === 'anio') { ini.setMonth(0, 1); }
  return [ini, fin];
}
function pintarReporte() {
  $('periodos').innerHTML = Object.entries(PERIODOS).map(([k, n]) => `<button class="${periodo === k ? 'activo' : ''}" data-p="${k}">${n}</button>`).join('');
  $('periodos').querySelectorAll('button').forEach(b => b.onclick = () => { periodo = b.dataset.p; pintarReporte(); vibrar(5); });
  const [ini, fin] = rango(periodo), en = f => f && new Date(f) >= ini && new Date(f) <= fin;
  const entregados = ordenes.filter(o => o.estado === 'entregado' && en(o.entregado_en || (o.historial || []).filter(h => h.estado === 'entregado').pop()?.fecha));
  const fechaEnt = o => o.entregado_en || (o.historial || []).filter(h => h.estado === 'entregado').pop()?.fecha;
  const recibidos = ordenes.filter(o => en(o.creado));
  const cobrado = entregados.reduce((s, o) => s + Number(o.costo || 0), 0);
  const anticipos = recibidos.filter(o => o.estado !== 'entregado').reduce((s, o) => s + Number(o.anticipo || 0), 0);
  const promedio = entregados.length ? cobrado / entregados.length : 0;
  // barras
  let cubetas = [];
  if (periodo === 'anio') { for (let m = 0; m <= fin.getMonth(); m++) cubetas.push({ k: m, l: new Date(2000, m, 1).toLocaleDateString('es-MX', { month: 'short' }).replace('.', ''), v: 0 }); entregados.forEach(o => { const d = new Date(fechaEnt(o)); const c = cubetas[d.getMonth()]; if (c) c.v += Number(o.costo || 0); }); }
  else if (periodo !== 'hoy') { const d = new Date(ini); while (d <= fin) { cubetas.push({ k: d.toDateString(), l: periodo === '7d' ? d.toLocaleDateString('es-MX', { weekday: 'short' }).replace('.', '') : String(d.getDate()), v: 0 }); d.setDate(d.getDate() + 1); }
    entregados.forEach(o => { const c = cubetas.find(x => x.k === new Date(fechaEnt(o)).toDateString()); if (c) c.v += Number(o.costo || 0); }); }
  const max = Math.max(1, ...cubetas.map(c => c.v));
  const etiq = (c, i) => periodo === 'mes' && cubetas.length > 12 && i % 5 !== 0 && i !== cubetas.length - 1 ? '' : c.l;
  // rankings
  const contar = (lista, f) => { const m = {}; lista.forEach(o => { const k = f(o); if (k) m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 5); };
  const rk = (tit, filas) => filas.length ? `<h3 class="seccion-tit">${tit}</h3><div class="form-grupo ranking">${filas.map(([n, v]) => `<div class="campo"><div class="nm">${esc(n)}<div class="barra-h" style="width:${Math.round(v / filas[0][1] * 100)}%"></div></div><span class="vl">${esc(v)}</span></div>`).join('')}</div>` : '';
  const porTec = {}; entregados.forEach(o => { const t = o.tecnico || 'Sin asignar'; porTec[t] = porTec[t] || { n: 0, $: 0 }; porTec[t].n++; porTec[t].$ += Number(o.costo || 0); });
  const quePeriodo = { hoy: 'Hoy', '7d': 'En los últimos 7 días', mes: 'Este mes', anio: 'Este año' }[periodo];
  $('reporte').innerHTML = `
    <p class="frase">${quePeriodo} cobraste <b>${esc(fmtDinero(cobrado).replace('.00', ''))}</b> por ${entregados.length} equipo${entregados.length === 1 ? '' : 's'} entregado${entregados.length === 1 ? '' : 's'}.</p>
    <div class="form-grupo info ancha">
      <div class="campo"><span>Recibidos</span><span>${recibidos.length}</span></div>
      <div class="campo"><span>Promedio por equipo</span><span>${esc(fmtDinero(promedio).replace('.00', ''))}</span></div>
      <div class="campo"><span>Anticipos en taller</span><span>${esc(fmtDinero(anticipos).replace('.00', ''))}</span></div>
    </div>
    ${cubetas.length ? `<h3 class="seccion-tit">Cobrado por ${periodo === 'anio' ? 'mes' : 'día'}</h3>
    <div class="barras entra">${cubetas.map((c, i) => `<div class="col" title="${esc(c.l)}: ${esc(fmtDinero(c.v))}"><div class="b ${c.v ? '' : 'cero'}" style="height:${c.v ? Math.max(4, c.v / max * 100) : 2}%;animation-delay:${Math.min(i * 30, 300)}ms"></div><small>${esc(etiq(c, i))}</small></div>`).join('')}</div>` : ''}
    ${rk('Reparaciones más comunes', contar(recibidos, categoria))}
    ${rk('Marcas que más llegan', contar(recibidos, o => { const m = (o.equipo || '').trim().split(/\s+/)[0]; if (!m) return ''; const l = m.toLowerCase(); return l === 'iphone' ? 'iPhone' : l === 'ipad' ? 'iPad' : l[0].toUpperCase() + l.slice(1); }))}
    ${Object.keys(porTec).length ? `<h3 class="seccion-tit">Por técnico</h3><div class="form-grupo info">${Object.entries(porTec).sort((a, b) => b[1].$ - a[1].$).map(([t, x]) => `<div class="campo"><span>${esc(t)}</span><span>${x.n} equipo${x.n === 1 ? '' : 's'} · <b>${esc(fmtDinero(x.$))}</b></span></div>`).join('')}</div>` : ''}
    ${!entregados.length && !recibidos.length ? `<div class="vacio"><div class="gr">${icono('grafica', 26)}</div>Todavía no hay movimientos en este periodo.</div>` : ''}`;
}



// ---------- personalización ----------
let borrador = null;
function pintarPersonal() {
  if (!borrador) borrador = { ...TEMA.actual };
  const t = borrador, cont = $('aj-personal'); if (!cont) return;
  if (!document.getElementById('fuentes-muestra')) {
    const l = document.createElement('link'); l.id = 'fuentes-muestra'; l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?' + Object.values(FUENTES).filter(f => f.g).map(f => 'family=' + encodeURIComponent(f.g) + ':wght@700').join('&') + '&display=swap';
    document.head.append(l);
  }
  const enLista = COLORES.some(([, c]) => c.toLowerCase() === String(t.acento).toLowerCase());
  const opciones = (clave, lista) => `<div class="opciones" role="radiogroup">${lista.map(([v, n]) => `<button type="button" role="radio" aria-checked="${t[clave] === v}" class="${t[clave] === v ? 'activo' : ''}" data-clave="${clave}" data-valor="${v}">${n}</button>`).join('')}</div>`;
  const cambiado = JSON.stringify(t) !== JSON.stringify({ ...TEMA_DEFECTO, ...TEMA.actual });
  cont.innerHTML = `
    <div class="opcion-tit"><span>Color principal</span></div>
    <div class="form-grupo"><div class="muestras">
      ${COLORES.map(([n, c]) => `<button type="button" class="muestra ${c === t.acento ? 'activa' : ''}" style="--m:${c}" data-color="${c}" aria-label="${n}" title="${n}"></button>`).join('')}
      <label class="muestra otro ${enLista ? '' : 'activa'}" style="--m:${esc(t.acento)}" title="Otro color"><input type="color" id="aj-color" value="${esc(t.acento)}" aria-label="Elegir otro color"></label>
    </div>
    <div class="vista-previa"><button type="button" class="btn">Botón</button><a href="#" onclick="return false" style="font-weight:600">Enlace</a><span class="pill" style="color:var(--marca-txt);background:color-mix(in srgb, var(--marca-vivo) 15%, transparent)">Etiqueta</span></div></div>
    <p class="ayuda">Si el color es muy claro, lo oscurecemos un poco en botones y textos para que siempre se lea bien.</p>

    <div class="opcion-tit"><span>Tipografía</span></div>
    <div class="form-grupo fuentes">${Object.entries(FUENTES).map(([k, f]) => `
      <div class="campo ${t.fuente === k ? 'activa' : ''}" data-fuente="${k}" role="button" tabindex="0">
        <span class="aa" style="font-family:${f.g ? `'${f.g}', ` : ''}${FUENTES.sistema.css}">Aa</span><span class="nm" style="font-family:${f.g ? `'${f.g}', ` : ''}${FUENTES.sistema.css}">${esc(f.n)}</span><span class="ok">${icono('entregado', 18)}</span>
      </div>`).join('')}</div>

    <div class="opcion-tit"><span>Bloques</span></div>
    ${opciones('bloques', [['planos', 'Planos'], ['sombra', 'Con sombra'], ['borde', 'Con borde']])}

    <div class="opcion-tit"><span>Esquinas</span><span>${t.radio}px</span></div>
    ${opciones('radio', [[4, 'Rectas'], [10, 'Suaves'], [14, 'Normales'], [22, 'Redondas']])}

    <div class="opcion-tit"><span>Barras de arriba y abajo</span></div>
    ${opciones('barras', [['cristal', 'Cristal'], ['sutil', 'Sutil'], ['solido', 'Sólidas']])}

    <div class="opcion-tit"><span>Apariencia</span></div>
    ${opciones('modo', [['auto', 'Automática'], ['claro', 'Clara'], ['oscuro', 'Oscura']])}

    <div class="botones" style="margin-top:16px">
      <button type="button" class="btn sec press" id="aj-restablecer">Restablecer</button>
      <button type="button" class="btn press" id="aj-guardar-tema" ${cambiado ? '' : 'disabled'}>Guardar para todos</button>
    </div>
    <p class="ayuda" style="margin-top:8px">Se aplica al panel y a la página de tus clientes.</p>`;
  const cambiar = (k, v) => { borrador = { ...borrador, [k]: v }; aplicarTema(borrador); pintarPersonal(); };
  cont.querySelectorAll('[data-color]').forEach(b => b.onclick = () => cambiar('acento', b.dataset.color));
  $('aj-color').oninput = e => { borrador = { ...borrador, acento: e.target.value }; aplicarTema(borrador); };
  $('aj-color').onchange = e => cambiar('acento', e.target.value);
  cont.querySelectorAll('[data-fuente]').forEach(f => { f.onclick = () => cambiar('fuente', f.dataset.fuente); f.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f.click(); } }; });
  cont.querySelectorAll('[data-clave]').forEach(b => b.onclick = () => cambiar(b.dataset.clave, b.dataset.clave === 'radio' ? Number(b.dataset.valor) : b.dataset.valor));
  $('aj-restablecer').onclick = () => { borrador = { ...TEMA_DEFECTO }; aplicarTema(borrador); pintarPersonal(); };
  $('aj-guardar-tema').onclick = async () => {
    const b = $('aj-guardar-tema'); b.disabled = true; b.textContent = 'Guardando…';
    try {
      const antes = TEMA.actual.acento;
      await Store.guardarTema(borrador);
      TEMA.actual = { ...borrador };
      try { localStorage.setItem('tema_v1', JSON.stringify(TEMA.actual)); } catch { }
      if (Store.modo === 'supabase' && antes !== TEMA.actual.acento && !LOGO.url) generarIconos().catch(() => {});
      pintarPersonal(); aviso('Diseño guardado'); vibrar([15, 60, 15]);
    } catch (e) { b.disabled = false; b.textContent = 'Guardar para todos'; $('aj-error').textContent = 'No se pudo guardar: ' + (e.message || e); }
  };
}

// ---------- ajustes: logo, portada e íconos de la app ----------
async function dibujarIcono(tam, recortar = true) {
  const c = document.createElement('canvas'); c.width = c.height = tam; const x = c.getContext('2d');
  let img = null;
  if (LOGO.url) img = await new Promise(ok => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = LOGO.url; });
  x.fillStyle = img ? '#ffffff' : colorTema(TEMA.actual.acento).btn;
  if (recortar) { const r = tam * 0.22; x.beginPath(); x.moveTo(r, 0); x.arcTo(tam, 0, tam, tam, r); x.arcTo(tam, tam, 0, tam, r); x.arcTo(0, tam, 0, 0, r); x.arcTo(0, 0, tam, 0, r); x.fill(); }
  else x.fillRect(0, 0, tam, tam);
  if (img) {
    const m = tam * (recortar ? 0.12 : 0.2), w = tam - m * 2, s = Math.min(w / img.naturalWidth, w / img.naturalHeight);
    const iw = img.naturalWidth * s, ih = img.naturalHeight * s;
    x.drawImage(img, (tam - iw) / 2, (tam - ih) / 2, iw, ih);
  } else {
    const f = tam * (recortar ? 0.42 : 0.34);
    x.font = `800 ${f}px ${getComputedStyle(document.body).fontFamily}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#ffffff'; x.fillText(inicialesNegocio(), tam / 2, tam / 2 + f * 0.04);
  }
  return new Promise(ok => c.toBlob(ok, 'image/png'));
}
async function generarIconos() {
  for (const [n, t, r] of [['icon-180.png', 180, false], ['icon-192.png', 192, true], ['icon-512.png', 512, true], ['icon-512-maskable.png', 512, false]])
    await Store.subirPublico(await dibujarIcono(t, r), n);
}
async function revisarIconos() {
  if (Store.modo !== 'supabase') return;
  try { const r = await fetch(Store.urlPublica('icon-192.png'), { method: 'HEAD', cache: 'no-store' }); if (!r.ok) await generarIconos(); } catch { }
}
async function logoPNG(file, max = 600) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = url; });
    const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return await new Promise(ok => c.toBlob(ok, 'image/png'));
  } finally { URL.revokeObjectURL(url); }
}
function ajustes() {
  borrador = { ...TEMA.actual };
  const url = Store.urlPublica('portada.jpg');
  hoja.abrir({
    titulo: 'Ajustes',
    onCerrar: () => { TEMA.actual = aplicarTema(TEMA.actual); },
    html: `
      <h3 class="seccion-tit" style="margin-top:6px">Personalización</h3>
      <div id="aj-personal"></div>
      <h3 class="seccion-tit">Logo del negocio</h3>
      <div class="form-grupo" style="padding:12px">
        <div style="height:120px;border-radius:12px;background:#fff;display:grid;place-items:center;padding:14px;box-shadow:inset 0 0 0 1px var(--sep)">
          ${LOGO.url ? `<img src="${esc(LOGO.url)}" alt="Logo actual" style="max-width:100%;max-height:100%;object-fit:contain">` : `<span style="color:#8e8e93;text-align:center">Sin logo todavía<br><small>Mientras, se usan las iniciales “${esc(inicialesNegocio())}”</small></span>`}
        </div>
        <label class="btn sec press" style="margin-top:12px;position:relative">${icono('imagen')} ${LOGO.url ? 'Cambiar logo' : 'Subir logo'}<input type="file" accept="image/png,image/jpeg,image/webp" id="aj-logo" style="position:absolute;inset:0;opacity:0"></label>
        ${LOGO.url ? '<button class="btn rojo press" id="aj-quitar-logo" style="margin-top:8px">Quitar logo</button>' : ''}
      </div>
      <p class="ayuda">Aparece en el panel, en los tickets, en la página de tus clientes y en el ícono de su app. De preferencia PNG con fondo transparente.</p>
      <h3 class="seccion-tit">Foto de portada</h3>
      <div class="form-grupo" style="padding:12px">
        <div style="aspect-ratio:4/3;border-radius:12px;overflow:hidden;background:#232323;display:grid;place-items:center">
          ${url ? `<img id="aj-img" src="${esc(url)}?v=${Date.now()}" alt="Portada actual" style="width:100%;height:100%;object-fit:cover" onerror="this.replaceWith(Object.assign(document.createElement('span'),{textContent:'Sin foto todavía',style:'color:#aaa'}))">` : '<span style="color:#aaa">Disponible al conectar Supabase</span>'}
        </div>
        <label class="btn sec press" style="margin-top:12px;position:relative">${icono('camara')} Elegir foto<input type="file" accept="image/*" id="aj-foto" style="position:absolute;inset:0;opacity:0"></label>
      </div>
      <p class="ayuda">Es la foto grande que ven tus clientes al entrar a la página.</p>
      <h3 class="seccion-tit">App de los clientes</h3>
      <div class="form-grupo info"><div class="campo"><span>Ícono</span><span><button class="nav-btn" id="aj-iconos" style="min-height:0;padding:0">Volver a generar</button></span></div></div>
      <p class="ayuda">Es el ícono que aparece cuando el cliente guarda la página en su celular.</p>
      <p class="error" id="aj-error"></p>
      ${Store.modo === 'demo' ? '' : '<button class="btn rojo press" id="aj-salir" style="margin-top:12px">Cerrar sesión</button>'}`,
  });
  $('aj-foto').onchange = async ev => {
    const f = ev.target.files[0]; if (!f) return;
    $('aj-error').textContent = '';
    try { aviso('Subiendo foto…'); const blob = await comprimirFoto(f, 1400, 0.78); const u = await Store.subirPublico(blob, 'portada.jpg'); ajustes(); aviso(u ? 'Portada actualizada' : 'Disponible al conectar Supabase'); vibrar(10); }
    catch (e) { $('aj-error').textContent = 'No se pudo subir: ' + (e.message || e); }
  };
  pintarPersonal();
  $('aj-logo').onchange = async ev => {
    const f = ev.target.files[0]; if (!f) return;
    $('aj-error').textContent = '';
    if (Store.modo !== 'supabase') { $('aj-error').textContent = 'Disponible cuando el panel está conectado a la base de datos.'; return; }
    try {
      aviso('Subiendo logo…');
      await Store.subirPublico(await logoPNG(f), 'logo.png');
      await cargarLogo(true); await generarIconos();
      ajustes(); aviso('Logo actualizado en todos lados'); vibrar([15, 60, 15]);
    } catch (e) { $('aj-error').textContent = 'No se pudo subir el logo: ' + (e.message || e); }
  };
  if ($('aj-quitar-logo')) $('aj-quitar-logo').onclick = async () => {
    const b = $('aj-quitar-logo'); if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = '¿Seguro? Toca otra vez'; return; }
    try { await Store.borrarPublico('logo.png'); LOGO.url = null; await generarIconos(); location.reload(); }
    catch (e) { $('aj-error').textContent = 'No se pudo quitar: ' + (e.message || e); }
  };
  $('aj-iconos').onclick = async () => { try { await generarIconos(); aviso('Ícono actualizado'); } catch (e) { $('aj-error').textContent = 'No se pudo generar el ícono: ' + (e.message || e); } };
  if ($('aj-salir')) $('aj-salir').onclick = async () => { await Store.salir(); location.reload(); };
}


// ---------- ejemplos (solo demo) ----------
async function cargarEjemplos() {
  const ej = [
    ['Juan Pérez', '2221234567', 'iPhone 11 negro', 'Pantalla estrellada', 1800, 500, 'reparando'],
    ['María López', '2229876543', 'Samsung A54', 'No carga', 650, 0, 'listo'],
    ['Luis Hernández', '2225551234', 'Motorola G84', 'Batería se descarga rápido', 900, 300, 'recibido'],
    ['Ana Ruiz', '2224448821', 'Xiaomi Redmi 12', 'Se mojó', 700, 200, 'esperando_pieza'],
    ['Carlos Díaz', '2221112233', 'iPhone 12', 'Cambio de pantalla', 2200, 1000, 'entregado'],
    ['Sofía Ramos', '2223334455', 'Samsung A15', 'Centro de carga', 550, 0, 'entregado'],
  ];
  for (const [cliente, telefono, equipo, falla, costo, anticipo, estado] of ej) {
    const o = await Store.crear({ cliente, telefono, equipo, falla, costo, anticipo, tecnico: 'JavierSolis', garantia_dias: 30 });
    if (estado !== 'recibido') await Store.actualizar(o.id, { estado });
  }
  for (const r of [['Pantalla iPhone 11', 2, 1, 950], ['Centro de carga tipo C', 6, 3, 120], ['Batería Samsung A54', 0, 1, 380], ['Mica de cristal', 25, 10, 25]])
    await Store.guardarRefaccion({ nombre: r[0], cantidad: r[1], minimo: r[2], costo: r[3] });
  cargar();
}

iniciar();
}
