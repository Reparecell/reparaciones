// ===== Panel del taller (parte 1: base, lista, detalle, ticket y registro) =====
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
let PERFIL = { rol: 'empleado', nombre: '' };
const esAdmin = () => PERFIL.rol === 'admin';
async function cargarPerfil() {
  try { PERFIL = await Store.perfil(); } catch { PERFIL = { rol: 'empleado', nombre: '' }; }
  if (PERFIL.activo === false) { await Store.salir(); location.reload(); return; }
  document.body.dataset.rol = PERFIL.rol;
  const t = document.querySelector('.tab[data-tab="reportes"]'); if (t) t.hidden = !esAdmin();
  if (typeof cargarEquipo === 'function') cargarEquipo();
}
async function iniciar() {
  try {
    const s = await Store.sesion();
    $('vista-login').hidden = !!s; $('vista-app').hidden = !s;
    if (s) { await cargarPerfil(); saludar(); cargar(); if (esAdmin()) revisarIconos(); }
    else $('email').focus();
  } catch (e) { $('vista-login').hidden = false; $('error-login').textContent = e.message; }
}
function saludar() {
  const h = new Date().getHours();
  const f = new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
  const n = (typeof PERFIL !== 'undefined' && PERFIL.nombre && PERFIL.nombre !== 'Demo') ? ', ' + PERFIL.nombre.split(' ')[0] : '';
  $('saludo').textContent = (h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches') + n + ' · ' + f;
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
  olvidados: { n: 'Sin recoger', f: o => o.estado === 'listo' && diasListo(o) >= DIAS_OLVIDADO },
  presupuestos: { n: 'Presupuestos', f: o => o.estado !== 'entregado' && !!o.presupuesto_estado },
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
  const ks = ['taller', 'todos', 'presupuestos', 'recibido', 'diagnostico', 'esperando_pieza', 'reparando', 'listo', 'olvidados', 'entregado'];
  $('segmentos').innerHTML = ks.map(k => `<button class="seg press ${filtro === k ? 'activo' : ''}" data-f="${k}">${esc(FILTROS[k].n)}<span class="c">${ordenes.filter(FILTROS[k].f).length}</span></button>`).join('');
  $('segmentos').querySelectorAll('.seg').forEach(b => b.onclick = () => { filtro = b.dataset.f; pintar(); });
}

const PRES = { pendiente: ['Presupuesto enviado', 'var(--gris)'], aceptado: ['Aceptó presupuesto', 'var(--verde)'], rechazado: ['Rechazó presupuesto', 'var(--rojo)'] };
function fila(o) {
  const d = dias(o), tarde = o.estado !== 'entregado' && o.estado !== 'listo' && d > 7;
  const dl = diasListo(o), olvidado = dl >= DIAS_OLVIDADO;
  const pr = o.estado !== 'entregado' && PRES[o.presupuesto_estado];
  const m = typeof modeloDe === 'function' ? modeloDe(o) : null;
  return `<button class="fila orden" data-id="${esc(o.id)}">
    <span class="miniatura" style="--c:${COLOR[o.estado]}">${imagenModelo(m || { forma: /mac|laptop|lenovo|hp |dell|asus|acer|compu/i.test(o.equipo || '') ? 'laptop' : 'generico', color: '#3a3a3c' }, 17)}<i></i></span>
    <span style="min-width:0"><div class="t1">${esc(o.equipo)}</div><div class="t2">${esc(o.cliente)} · <span class="folio">${esc(o.folio)}</span></div>${pr ? `<div class="t3" style="color:${pr[1]}">${pr[0]}</div>` : ''}</span>
    <span class="der">${pill(o.estado)}<span class="dias ${tarde || olvidado ? 'tarde' : ''}">${o.estado === 'listo' && dl ? esc('Listo hace ' + textoDias(dl).toLowerCase().replace('ayer', '1 día')) : esc(textoDias(d))}</span></span>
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
  const olv = ordenes.filter(FILTROS.olvidados.f);
  const avisoOlv = olv.length && filtro !== 'olvidados' && !texto ? `<button class="olvidados press" id="btn-olvidados">
      <span class="ic">${icono('reloj', 22)}</span>
      <span><b>${olv.length} equipo${olv.length === 1 ? '' : 's'} sin recoger</b><small>Llevan ${DIAS_OLVIDADO} días o más listos. Recuérdales a sus dueños.</small></span>
      ${icono('flecha', 18)}</button>` : '';
  const agrupar = !texto && (filtro === 'taller' || filtro === 'todos');
  if (agrupar) {
    $('lista').innerHTML = avisoOlv + ORDEN_SECCION.map(e => {
      const g = vis.filter(o => o.estado === e); if (!g.length) return '';
      return `<h3 class="seccion-tit">${esc(estadoInfo(e).nombre.replace(/[¡!]/g, ''))} · ${g.length}</h3><div class="grupo">${g.map(fila).join('')}</div>`;
    }).join('');
  } else $('lista').innerHTML = avisoOlv + `<div class="grupo" style="margin-top:8px">${vis.map(fila).join('')}</div>`;
  if ($('btn-olvidados')) $('btn-olvidados').onclick = () => { filtro = 'olvidados'; pintar(); vibrar(5); };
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
        <div style="min-width:0;flex:1"><h3>${esc(o.equipo)}</h3><p>${esc(o.cliente)} · ${esc(textoDias(dias(o)))} en el taller</p></div>
        ${modeloDe(o) ? `<span class="eq-cab">${imagenModelo(modeloDe(o), 28)}</span>` : ''}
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

      ${o.estado === 'listo' && diasListo(o) >= 3 ? `<div class="olvidados" style="margin-top:4px">
        <span class="ic">${icono('reloj', 22)}</span>
        <span><b>Listo desde hace ${diasListo(o)} días</b><small>${o.recordatorio_en ? 'Último recordatorio: ' + esc(fmtFecha(o.recordatorio_en)) : 'Aún no se le ha recordado.'}</small></span>
      </div>
      <div class="btn-fila" style="grid-template-columns:1fr 1fr">
        <button class="accion press" id="d-recordar">${icono('campana')}Recordar en su app</button>
        <a class="accion press" id="d-recordar-wa" target="_blank" rel="noopener">${icono('mensaje')}Recordar por WhatsApp</a>
      </div>` : ''}

      ${['recibido', 'diagnostico', 'esperando_pieza', 'reparando'].includes(o.estado) || o.presupuesto_estado === 'pendiente' ? htmlPresupuesto(o) : ''}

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
      ${esAdmin() ? '<button class="btn rojo press" id="d-borrar" style="margin-top:16px">Eliminar orden</button>' : ''}`,
  });
  $('d-wa').href = linkWhats(o);
  if ($('d-recordar')) {
    const nombre = (o.cliente || '').trim().split(/\s+/)[0];
    $('d-recordar-wa').href = `https://wa.me/${telWhats(o.telefono)}?text=${encodeURIComponent(`Hola ${nombre}, te recordamos que tu ${o.equipo} está listo para recoger en ${CONFIG.NOMBRE_NEGOCIO} desde hace ${diasListo(o)} días.${resta(o) ? ' Resta por pagar: ' + fmtDinero(resta(o)) + '.' : ''} Folio: ${o.folio}. ${urlConsulta(o)}`)}`;
    $('d-recordar-wa').addEventListener('click', () => Store.actualizar(o.id, { recordatorio_en: new Date().toISOString() }).then(reemplazar).catch(() => {}));
    $('d-recordar').onclick = async () => {
      try { const n = await Store.actualizar(o.id, { recordatorio_en: new Date().toISOString() }); reemplazar(n); detalle(n.id); aviso('Recordatorio enviado a su app'); vibrar(12); }
      catch (e) { $('d-error').textContent = 'No se pudo enviar: ' + (e.message || e); }
    };
  }
  conectarPresupuesto(o);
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
  if ($('d-borrar')) $('d-borrar').onclick = () => borrar(o);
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
        <button type="button" class="campo elegido" id="n-elegir"><span class="eq-img" id="n-eq-img">${icono('celular', 26)}</span><span class="eq-txt"><b id="n-eq-txt">Elegir modelo</b><small id="n-eq-sub">Toca para ver marcas y modelos</small></span>${icono('flecha', 18)}</button>
        <div id="n-selector"></div>
        <div class="campo"><label for="n-equipo">Modelo</label><input id="n-equipo" autocomplete="off" placeholder="O escríbelo aquí" enterkeyhint="next"></div>
        <div class="campo"><label for="n-color">Color</label><input id="n-color" autocomplete="off" placeholder="Negro, azul…" enterkeyhint="next"></div>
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
  const sel = selectorModelos($('n-selector'), m => {
    $('n-equipo').value = nombreModelo(m); $('n-eq-txt').textContent = nombreModelo(m); $('n-eq-sub').textContent = 'Cambiar modelo';
    $('n-eq-img').innerHTML = imagenModelo(m, 22); $('n-color').focus();
  });
  $('n-elegir').onclick = () => sel.alternar();
  $('n-equipo').oninput = () => { sel.limpiar(); $('n-eq-txt').textContent = $('n-equipo').value || 'Elegir modelo'; $('n-eq-img').innerHTML = icono('celular', 26); };
  const fotosNuevas = [];
  const pintarFotos = () => {
    const cont = $('n-fotos'), add = cont.querySelector('.agregar');
    cont.querySelectorAll('.foto:not(.agregar)').forEach(x => x.remove());
    fotosNuevas.forEach((f, i) => { const b = document.createElement('div'); b.className = 'foto'; const im = document.createElement('img'); im.src = f.url; im.alt = 'Foto ' + (i + 1);
      const q = document.createElement('button'); q.className = 'quitar'; q.textContent = '✕'; q.setAttribute('aria-label', 'Quitar foto'); q.onclick = () => { URL.revokeObjectURL(f.url); fotosNuevas.splice(i, 1); pintarFotos(); };
      b.append(im, q); cont.insertBefore(b, add); });
  };
  $('n-input-fotos').onchange = ev => { [...ev.target.files].forEach(f => fotosNuevas.push({ file: f, url: URL.createObjectURL(f) })); ev.target.value = ''; pintarFotos(); };
  if ($('n-tecnico') && !$('n-tecnico').value && PERFIL.nombre && PERFIL.nombre !== 'Demo') $('n-tecnico').value = PERFIL.nombre;
  setTimeout(() => $('n-cliente') && $('n-cliente').focus(), 380);
  const guardar = async () => {
    const err = m => { $('n-error').textContent = m; vibrar([30, 40, 30]); };
    const color = $('n-color').value.trim(), equipo = [$('n-equipo').value.trim(), color.toLowerCase()].filter(Boolean).join(' ');
    const cliente = $('n-cliente').value.trim(), tel = soloDigitos($('n-tel').value);
    if (!cliente) return err('Escribe el nombre del cliente.');
    if (tel.length < 10) return err('Escribe el celular completo (10 dígitos).');
    if (!$('n-equipo').value.trim()) return err('Elige o escribe el modelo del equipo.');
    $('n-guardar').disabled = $('n-guardar2').disabled = true;
    try {
      let o = await Store.crear({ cliente, telefono: tel, equipo, modelo_id: sel.elegido() ? sel.elegido().id : null, falla: $('n-falla').value.trim(), accesorios: $('n-acc').value.trim(), costo: num($('n-costo').value), anticipo: num($('n-anticipo').value),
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



