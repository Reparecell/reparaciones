// ===== Panel del taller (parte 2: presupuesto, fotos, firma, entrega, inventario, reportes, ajustes) =====

// ---------- catálogo de modelos ----------
let MODELOS = [];
async function cargarModelos() { try { MODELOS = await Store.modelos(); } catch { MODELOS = []; } return MODELOS; }
cargarModelos();
const nombreModelo = m => (m.marca === 'Apple' || m.marca === 'Computadora' || m.modelo.toLowerCase().startsWith(m.marca.toLowerCase())) ? m.modelo : `${m.marca} ${m.modelo}`;
function modeloDe(o) {
  if (o.modelo_id) { const m = MODELOS.find(x => x.id === o.modelo_id); if (m) return m; }
  const e = (o.equipo || '').toLowerCase();
  return MODELOS.filter(m => e.startsWith(nombreModelo(m).toLowerCase())).sort((a, b) => nombreModelo(b).length - nombreModelo(a).length)[0] || null;
}
// Selector: marcas arriba, búsqueda y cuadrícula de modelos con su imagen
const FORMA_MARCA = { Apple: 'iphone-diag', Samsung: 'samsung-a', Motorola: 'moto-cuadro', Xiaomi: 'xiaomi', Redmi: 'xiaomi', POCO: 'xiaomi', Honor: 'isla', OPPO: 'isla', Huawei: 'isla', Realme: 'isla', Vivo: 'isla', ZTE: 'generico', Computadora: 'laptop' };
function selectorModelos(cont, alElegir) {
  let abierto = true, marca = 'Todas', busca = '', elegido = null, agregando = false;
  const pintarNuevo = () => {
    const mc = marca !== 'Todas' ? marca : '';
    cont.innerHTML = `<div class="selector">
      <p class="ayuda" style="margin:0 0 8px">Agrega el modelo al catálogo para que la próxima vez ya aparezca con su imagen.</p>
      <div class="form-grupo" style="margin:0">
        <div class="campo"><label for="nm-marca">Marca</label><input id="nm-marca" list="nm-marcas" value="${esc(mc)}" placeholder="Samsung" autocomplete="off"><datalist id="nm-marcas">${[...new Set(MODELOS.map(x => x.marca))].map(x => `<option value="${esc(x)}">`).join('')}</datalist></div>
        <div class="campo"><label for="nm-modelo">Modelo</label><input id="nm-modelo" value="${esc(busca)}" placeholder="Galaxy A16" autocomplete="off"></div>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin:12px 2px 4px" role="group" aria-label="Color del equipo">${['#2c2c2e', '#f2f2f7', '#3a4a6b', '#9fc3e6', '#c9e4c5', '#f2c6d0', '#d8c3a5', '#d33c2c'].map((c, i) => `<button type="button" class="press" data-col="${c}" aria-label="Color ${i + 1}" style="width:32px;height:32px;border-radius:50%;padding:0;background:${c};box-shadow:inset 0 0 0 1px rgba(0,0,0,.15);border:3px solid ${i === 0 ? 'var(--marca)' : 'transparent'};outline:2px solid var(--fondo2,#fff);outline-offset:-5px"></button>`).join('')}</div>
      <p class="error" id="nm-error"></p>
      <button type="button" class="btn press" id="nm-agregar">Agregar al catálogo y elegir</button>
      <button type="button" class="btn sec press" id="nm-solo" style="margin-top:8px">Solo escribirlo esta vez</button>
      <button type="button" class="nav-btn" id="nm-cancelar" style="margin:6px auto 0;display:block">Volver a los modelos</button>
    </div>`;
    let color = '#2c2c2e';
    cont.querySelectorAll('[data-col]').forEach(b => b.onclick = () => { color = b.dataset.col; cont.querySelectorAll('[data-col]').forEach(x => x.style.borderColor = x === b ? 'var(--marca)' : 'transparent'); });
    (mc ? cont.querySelector('#nm-modelo') : cont.querySelector('#nm-marca')).focus();
    cont.querySelector('#nm-cancelar').onclick = () => { agregando = false; pintar(); };
    cont.querySelector('#nm-solo').onclick = () => { const t = [cont.querySelector('#nm-marca').value.trim(), cont.querySelector('#nm-modelo').value.trim()].filter(Boolean).join(' '); agregando = false; abierto = false; elegido = null; pintar(); const e = $('n-equipo'); if (e) { e.value = t; e.dispatchEvent(new Event('input')); e.focus(); } };
    cont.querySelector('#nm-agregar').onclick = async ev => {
      const mca = cont.querySelector('#nm-marca').value.trim(), mod = cont.querySelector('#nm-modelo').value.trim(), err = cont.querySelector('#nm-error');
      if (!mca || !mod) { err.textContent = 'Escribe la marca y el modelo.'; return; }
      const marcaOk = [...new Set(MODELOS.map(x => x.marca))].find(x => x.toLowerCase() === mca.toLowerCase()) || mca;
      const ya = MODELOS.find(x => x.marca === marcaOk && x.modelo.toLowerCase() === mod.toLowerCase());
      if (ya) { elegido = ya; agregando = false; abierto = false; pintar(); alElegir(ya); return; }
      const forma = FORMA_MARCA[marcaOk] || 'generico';
      ev.target.disabled = true;
      try {
        const nuevo = await Store.guardarModelo({ marca: marcaOk, modelo: mod, forma, color, tipo: forma === 'laptop' ? 'laptop' : 'celular', orden: 200, imagen: null });
        await cargarModelos();
        elegido = MODELOS.find(x => x.id === nuevo.id) || MODELOS.find(x => x.marca === marcaOk && x.modelo === mod) || nuevo;
        agregando = false; abierto = false; pintar(); vibrar(8); aviso('Modelo agregado al catálogo'); alElegir(elegido);
      } catch (e) { ev.target.disabled = false; err.textContent = 'No se pudo agregar: ' + (String(e.message || e).includes('duplicate') ? 'ese modelo ya existe.' : (e.message || e)); }
    };
  };
  const pintar = () => {
    if (!abierto) { cont.innerHTML = ''; return; }
    if (agregando) return pintarNuevo();
    if (!MODELOS.length) { cont.innerHTML = '<p class="ayuda" style="margin:12px 14px">Cargando modelos…</p>'; cargarModelos().then(() => MODELOS.length && pintar()); return; }
    const marcas = ['Todas', ...new Set(MODELOS.map(m => m.marca))];
    const t = busca.toLowerCase();
    const lista = MODELOS.filter(m => (marca === 'Todas' || m.marca === marca) && (!t || nombreModelo(m).toLowerCase().includes(t) || m.marca.toLowerCase().includes(t)));
    cont.innerHTML = `<div class="selector">
      <div class="buscar" style="margin:0 0 10px"><svg class="lupa" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="5.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M11 11l3.5 3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><input id="sel-buscar" type="search" placeholder="Buscar modelo" value="${esc(busca)}" autocomplete="off"></div>
      <div class="marcas">${marcas.map(x => `<button type="button" class="chip-marca ${x === marca ? 'activo' : ''}" data-marca="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      <div class="modelos-grid">${lista.map(m => `<button type="button" class="modelo-card press ${elegido && elegido.id === m.id ? 'activo' : ''}" data-id="${esc(m.id)}"><span class="img">${imagenModelo(m, 30)}</span><span class="nm">${esc(marca === 'Todas' && m.marca !== 'Apple' && m.marca !== 'Computadora' ? nombreModelo(m) : m.modelo)}</span></button>`).join('')}
        <button type="button" class="modelo-card otro press" data-otro="1"><span class="img">${icono('mas', 26)}</span><span class="nm">Agregar modelo</span></button></div>
    </div>`;
    const inp = cont.querySelector('#sel-buscar');
    inp.oninput = e => { busca = e.target.value; const pos = e.target.selectionStart; pintar(); const n = cont.querySelector('#sel-buscar'); n.focus(); n.setSelectionRange(pos, pos); };
    cont.querySelectorAll('[data-marca]').forEach(b => b.onclick = () => { marca = b.dataset.marca; pintar(); });
    cont.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { elegido = MODELOS.find(m => m.id === b.dataset.id); abierto = false; pintar(); vibrar(8); alElegir(elegido); });
    cont.querySelector('[data-otro]').onclick = () => { elegido = null; agregando = true; pintar(); };
  };
  pintar();
  return { alternar() { abierto = !abierto; agregando = false; pintar(); }, limpiar() { elegido = null; }, elegido: () => elegido };
}

// Ajustes → catálogo
function catalogo() {
  let busca = '';
  const render = () => {
    const t = busca.toLowerCase(), marcas = [...new Set(MODELOS.map(m => m.marca))];
    hoja.abrir({
      titulo: 'Catálogo de equipos', izquierda: 'Listo',
      derecha: `<button class="nav-btn" id="c-nuevo" aria-label="Agregar modelo">${icono('mas', 22)}</button>`,
      html: `<div class="buscar" style="margin-top:6px"><svg class="lupa" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="5.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M11 11l3.5 3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><input id="c-buscar" type="search" placeholder="Buscar modelo" value="${esc(busca)}" autocomplete="off"></div>
        <p class="ayuda" style="margin-top:0">Toca un modelo para cambiar su forma, color o subirle una foto propia.</p>
        ${marcas.map(mc => { const l = MODELOS.filter(m => m.marca === mc && (!t || (mc + ' ' + m.modelo).toLowerCase().includes(t))); return l.length ? `<h3 class="seccion-tit">${esc(mc)} · ${l.length}</h3><div class="grupo">${l.map(m => `<button class="fila" data-id="${esc(m.id)}" style="grid-template-columns:36px minmax(0,1fr) auto"><span style="display:grid;place-items:center">${imagenModelo(m, 18)}</span><span class="t1">${esc(m.modelo)}</span><span style="color:var(--txt3)">${icono('flecha', 16)}</span></button>`).join('')}</div>` : ''; }).join('')}`,
    });
    const b = $('c-buscar'); b.oninput = e => { busca = e.target.value; const p = e.target.selectionStart; render(); const n = $('c-buscar'); n.focus(); n.setSelectionRange(p, p); };
    $('c-nuevo').onclick = () => editarModelo(null, render);
    $('sheet-cuerpo').querySelectorAll('[data-id]').forEach(f => f.onclick = () => editarModelo(MODELOS.find(m => m.id === f.dataset.id), render));
  };
  if (!MODELOS.length) cargarModelos().then(render); else render();
}
const FORMAS = [['iphone-pro', 'iPhone Pro (3 cámaras)'], ['iphone-diag', 'iPhone 13–15 (2 en diagonal)'], ['iphone-cuadro', 'iPhone 11–12 (2 verticales)'], ['iphone-16', 'iPhone 16 (cápsula)'], ['iphone-vert', 'iPhone X / XS / 8 Plus'], ['iphone-uno', 'Una cámara'],
  ['samsung-a', 'Samsung A (3 círculos)'], ['samsung-s', 'Samsung S (3 grandes)'], ['moto-cuadro', 'Módulo cuadrado'], ['xiaomi', 'Módulo vertical'], ['isla', 'Isla redonda'], ['generico', 'Dos cámaras'], ['tablet', 'Tablet'], ['laptop', 'Computadora']];
function editarModelo(m, volver) {
  const nuevo = !m; m = m ? { ...m } : { marca: '', modelo: '', forma: 'generico', color: '#2c2c2e', tipo: 'celular', orden: 200 };
  const vista = () => { const p = $('m-vista'); if (p) p.innerHTML = imagenModelo({ ...m, imagen: m.imagen }, 46); };
  hoja.abrir({
    titulo: nuevo ? 'Nuevo modelo' : 'Modelo',
    derecha: `<button class="nav-btn" id="m-guardar" style="font-weight:600">Guardar</button>`,
    onCerrar: null,
    html: `<button class="nav-btn" id="m-volver" style="padding:0;min-height:36px">${icono('flecha', 16).replace('m9 18 6-6-6-6', 'm15 18-6-6 6-6')} Catálogo</button>
      <div class="vista-modelo" id="m-vista"></div>
      <div class="form-grupo">
        <div class="campo"><label for="m-marca">Marca</label><input id="m-marca" list="m-marcas" value="${esc(m.marca)}" placeholder="Samsung" autocomplete="off"><datalist id="m-marcas">${[...new Set(MODELOS.map(x => x.marca))].map(x => `<option value="${esc(x)}">`).join('')}</datalist></div>
        <div class="campo"><label for="m-modelo">Modelo</label><input id="m-modelo" value="${esc(m.modelo)}" placeholder="Galaxy A16" autocomplete="off"></div>
        <div class="campo"><label for="m-color">Color</label><input id="m-color" type="color" value="${esc(m.color)}" style="max-width:60px;height:32px;padding:0"></div>
      </div>
      <h3 class="seccion-tit">Forma de las cámaras</h3>
      <div class="formas">${FORMAS.map(([f, n]) => `<button type="button" class="forma press ${m.forma === f ? 'activo' : ''}" data-forma="${f}" title="${esc(n)}"><span>${dispositivoSVG({ forma: f, color: m.color, tipo: f === 'tablet' ? 'tablet' : f === 'laptop' ? 'laptop' : 'celular' }, 22)}</span><small>${esc(n)}</small></button>`).join('')}</div>
      <h3 class="seccion-tit">Foto propia (opcional)</h3>
      <div class="form-grupo" style="padding:12px"><label class="btn sec press" style="position:relative">${icono('camara')} ${m.imagen ? 'Cambiar foto' : 'Subir foto'}<input type="file" accept="image/*" id="m-foto" style="position:absolute;inset:0;opacity:0"></label>
      ${m.imagen ? '<button class="btn rojo press" id="m-quitar-foto" style="margin-top:8px">Usar el dibujo</button>' : ''}</div>
      <p class="ayuda">Si subes una foto, se usa en lugar del dibujo. Mejor con fondo blanco o transparente.</p>
      <p class="error" id="m-error"></p>
      ${nuevo || !esAdmin() ? '' : '<button class="btn rojo press" id="m-borrar" style="margin-top:8px">Eliminar del catálogo</button>'}`,
  });
  vista();
  $('m-volver').onclick = () => volver();
  $('m-color').oninput = e => { m.color = e.target.value; vista(); $('sheet-cuerpo').querySelectorAll('[data-forma]').forEach(b => b.querySelector('span').innerHTML = dispositivoSVG({ forma: b.dataset.forma, color: m.color, tipo: b.dataset.forma === 'tablet' ? 'tablet' : b.dataset.forma === 'laptop' ? 'laptop' : 'celular' }, 22)); };
  $('sheet-cuerpo').querySelectorAll('[data-forma]').forEach(b => b.onclick = () => { m.forma = b.dataset.forma; m.tipo = m.forma === 'tablet' ? 'tablet' : m.forma === 'laptop' ? 'laptop' : 'celular'; $('sheet-cuerpo').querySelectorAll('[data-forma]').forEach(x => x.classList.toggle('activo', x === b)); vista(); });
  $('m-foto').onchange = async ev => {
    const f = ev.target.files[0]; if (!f) return;
    if (Store.modo !== 'supabase') { $('m-error').textContent = 'Disponible cuando el panel está conectado a la base de datos.'; return; }
    try { aviso('Subiendo foto…'); const ruta = `modelos/${Date.now()}.png`; await Store.subirPublico(await logoPNG(f, 500), ruta); m.imagen = ruta; vista(); aviso('Foto lista, toca Guardar'); }
    catch (e) { $('m-error').textContent = 'No se pudo subir: ' + (e.message || e); }
  };
  if ($('m-quitar-foto')) $('m-quitar-foto').onclick = () => { m.imagen = null; vista(); $('m-quitar-foto').remove(); };
  $('m-guardar').onclick = async () => {
    m.marca = $('m-marca').value.trim(); m.modelo = $('m-modelo').value.trim();
    if (!m.marca || !m.modelo) { $('m-error').textContent = 'Escribe la marca y el modelo.'; return; }
    try { const datos = { marca: m.marca, modelo: m.modelo, forma: m.forma, color: m.color, tipo: m.tipo, imagen: m.imagen || null }; if (!nuevo) datos.id = m.id; else datos.orden = 200; await Store.guardarModelo(datos); await cargarModelos(); aviso('Modelo guardado'); volver(); }
    catch (e) { $('m-error').textContent = 'No se pudo guardar: ' + (String(e.message || e).includes('duplicate') ? 'ese modelo ya existe.' : (e.message || e)); }
  };
  if ($('m-borrar')) $('m-borrar').onclick = async () => {
    const b = $('m-borrar'); if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = '¿Seguro? Toca otra vez'; return; }
    try { await Store.borrarModelo(m.id); await cargarModelos(); aviso('Modelo eliminado'); volver(); } catch (e) { $('m-error').textContent = 'No se pudo eliminar: ' + (e.message || e); }
  };
}

// ---------- presupuesto que el cliente acepta desde su celular ----------
function htmlPresupuesto(o) {
  const e = o.presupuesto_estado;
  if (e === 'pendiente') return `<h3 class="seccion-tit">Presupuesto</h3>
    <div class="form-grupo info">
      <div class="campo"><span>Enviado</span><span>${esc(fmtDinero(o.presupuesto_monto))}</span></div>
      ${o.presupuesto_nota ? `<div class="campo"><span>Detalle</span><span>${esc(o.presupuesto_nota)}</span></div>` : ''}
      <div class="campo"><span>Estado</span><span style="color:var(--txt2)">Esperando respuesta · ${esc(fmtFecha(o.presupuesto_enviado))}</span></div>
    </div>
    <div class="btn-fila" style="grid-template-columns:1fr 1fr">
      <a class="accion press" id="p-wa" target="_blank" rel="noopener">${icono('mensaje')}Mandar por WhatsApp</a>
      <button class="accion press" id="p-cancelar" style="color:var(--rojo)">${icono('campanaNo')}Cancelar</button>
    </div>`;
  const resp = e === 'aceptado' || e === 'rechazado' ? `<div class="resp-pres ${e}">${icono(e === 'aceptado' ? 'listo' : 'campanaNo', 22)}<span><b>${e === 'aceptado' ? 'Aceptó' : 'Rechazó'} el presupuesto de ${esc(fmtDinero(o.presupuesto_monto))}</b><small>${esc(fmtFecha(o.presupuesto_respuesta))}${o.presupuesto_nota ? ' · ' + esc(o.presupuesto_nota) : ''}</small></span></div>` : '';
  return `<h3 class="seccion-tit">Presupuesto</h3>${resp}
    <div class="form-grupo">
      <div class="campo"><label for="p-monto">Monto</label><input id="p-monto" type="number" min="0" inputmode="decimal" placeholder="$0" value="${e === 'rechazado' ? '' : (o.costo ?? '')}"></div>
      <div class="campo col"><label for="p-nota">Qué incluye</label><textarea id="p-nota" placeholder="Ej. Pantalla original con instalación y 30 días de garantía"></textarea></div>
    </div>
    <p class="ayuda">Le llega una notificación al cliente y lo acepta o rechaza desde su celular. Si acepta, el costo se actualiza solo.</p>
    <button class="btn press" id="p-enviar" style="margin-bottom:8px">${e ? 'Enviar nuevo presupuesto' : 'Enviar presupuesto al cliente'}</button>`;
}
function conectarPresupuesto(o) {
  if ($('p-enviar')) $('p-enviar').onclick = async () => {
    const monto = num($('p-monto').value);
    if (!monto || monto <= 0) { $('d-error').textContent = 'Escribe el monto del presupuesto.'; $('p-monto').focus(); return; }
    $('p-enviar').disabled = true;
    try {
      const n = await Store.actualizar(o.id, { presupuesto_monto: monto, presupuesto_nota: $('p-nota').value.trim() || null, presupuesto_estado: 'pendiente', presupuesto_enviado: new Date().toISOString(), presupuesto_respuesta: null });
      reemplazar(n); detalle(n.id); aviso('Presupuesto enviado'); vibrar([15, 60, 15]);
    } catch (e) { $('d-error').textContent = 'No se pudo enviar: ' + (e.message || e); $('p-enviar').disabled = false; }
  };
  if ($('p-wa')) {
    const nombre = (o.cliente || '').trim().split(/\s+/)[0];
    $('p-wa').href = `https://wa.me/${telWhats(o.telefono)}?text=${encodeURIComponent(`Hola ${nombre}, ya revisamos tu ${o.equipo}. El presupuesto es de ${fmtDinero(o.presupuesto_monto)}${o.presupuesto_nota ? ' (' + o.presupuesto_nota + ')' : ''}. Puedes aceptarlo o rechazarlo aquí: ${urlConsulta(o)}`)}`;
  }
  if ($('p-cancelar')) $('p-cancelar').onclick = async () => {
    const b = $('p-cancelar'); if (!b.dataset.seguro) { b.dataset.seguro = 1; b.lastChild.textContent = '¿Seguro?'; return; }
    try { const n = await Store.actualizar(o.id, { presupuesto_estado: null, presupuesto_enviado: null }); reemplazar(n); detalle(n.id); aviso('Presupuesto cancelado'); }
    catch (e) { $('d-error').textContent = 'No se pudo cancelar: ' + (e.message || e); }
  };
}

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
  ['ordenes', 'inventario', 'ventas', 'reportes'].forEach(k => $('tab-' + k).hidden = k !== t);
  $('btn-nueva').hidden = t === 'reportes' || t === 'ventas';
  $('fab-txt').textContent = t === 'inventario' ? 'Agregar refacción' : 'Registrar equipo';
  scrollTo(0, 0);
  if (t === 'inventario') cargarInventario();
  if (t === 'reportes') pintarReporte();
  if (t === 'ventas') cargarVentas();
  if (typeof pintarCarrito === 'function') pintarCarrito();
  vibrar(5);
}

// lista de técnicos para autocompletar
let EQUIPO = [];
async function cargarEquipo() { try { EQUIPO = await Store.personalLista(); } catch { EQUIPO = []; } pintarTecnicos(); return EQUIPO; }
setTimeout(cargarEquipo, 800);
function pintarTecnicos() {
  let dl = $('lista-tecnicos'); if (!dl) { dl = document.createElement('datalist'); dl.id = 'lista-tecnicos'; document.body.append(dl); }
  const ts = [...new Set([...EQUIPO.filter(p => p.activo).map(p => p.nombre || p.usuario), ...ordenes.map(o => (o.tecnico || '').trim())].filter(Boolean))];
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
    ${!entregados.length && !recibidos.length ? `<p class="ayuda" style="margin-top:12px">Todavía no hay reparaciones en este periodo.</p>` : ''}
    <div id="rep-ventas"></div>`;
  const per = periodo;
  if (typeof resumenVentas === 'function') resumenVentas(ini).then(r => {
    const c = $('rep-ventas'); if (!c || per !== periodo || !r || !r.n) return;
    c.innerHTML = `<h3 class="seccion-tit">Venta de accesorios</h3>
      <div class="form-grupo info ancha">
        <div class="campo"><span>Vendido</span><span><b>${esc(fmtDinero(r.total).replace('.00', ''))}</b></span></div>
        <div class="campo"><span>Ventas</span><span>${r.n}</span></div>
        ${r.ganancia != null ? `<div class="campo"><span>Ganancia aprox.</span><span>${esc(fmtDinero(r.ganancia).replace('.00', ''))}</span></div>` : ''}
      </div>
      ${rk('Lo que más se vende', r.top)}`;
  });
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
function filaAjuste(id, ic, t1, t2) { return `<button class="fila" id="${id}" style="grid-template-columns:28px minmax(0,1fr) auto"><span style="color:var(--marca-txt)">${icono(ic, 22)}</span><span><div class="t1">${t1}</div>${t2 ? `<div class="t2">${t2}</div>` : ''}</span><span style="color:var(--txt3)">${icono('flecha', 16)}</span></button>`; }
function ajustesEmpleado() {
  hoja.abrir({
    titulo: 'Ajustes',
    html: `<h3 class="seccion-tit" style="margin-top:6px">Mi cuenta</h3>
      <div class="form-grupo info"><div class="campo"><span>Nombre</span><span>${esc(PERFIL.nombre || PERFIL.usuario || '')}</span></div><div class="campo"><span>Usuario</span><span>${esc(PERFIL.usuario || '')}</span></div><div class="campo"><span>Puesto</span><span>Empleado</span></div></div>
      <h3 class="seccion-tit">Equipos</h3>
      <div class="grupo">${filaAjuste('aj-catalogo', 'celular', 'Catálogo de modelos', `${MODELOS.length} modelos · agregar y editar`)}</div>
      <p class="ayuda">El logo, los colores, la portada, los reportes y los empleados solo los cambia el administrador.</p>
      <button class="btn rojo press" id="aj-salir" style="margin-top:12px">Cerrar sesión</button>`,
  });
  $('aj-catalogo').onclick = catalogo;
  $('aj-salir').onclick = async () => { await Store.salir(); location.reload(); };
}
function ajustes() {
  if (!esAdmin()) return ajustesEmpleado();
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
      <h3 class="seccion-tit">Equipo de trabajo</h3>
      <div class="grupo">${filaAjuste('aj-empleados', 'persona', 'Empleados', 'Agregar, quitar acceso o cambiar contraseña')}</div>
      <h3 class="seccion-tit">Equipos</h3>
      <div class="grupo"><button class="fila" id="aj-catalogo" style="grid-template-columns:28px minmax(0,1fr) auto"><span style="color:var(--marca-txt)">${icono('celular', 22)}</span><span><div class="t1">Catálogo de modelos</div><div class="t2">${MODELOS.length} modelos · marcas, imágenes y colores</div></span><span style="color:var(--txt3)">${icono('flecha', 16)}</span></button></div>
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
  $('aj-catalogo').onclick = catalogo;
  $('aj-empleados').onclick = empleados;
  $('aj-iconos').onclick = async () => { try { await generarIconos(); aviso('Ícono actualizado'); } catch (e) { $('aj-error').textContent = 'No se pudo generar el ícono: ' + (e.message || e); } };
  if ($('aj-salir')) $('aj-salir').onclick = async () => { await Store.salir(); location.reload(); };
}


// ---------- empleados (solo administrador) ----------
const inicial = t => (String(t || '?').trim()[0] || '?').toUpperCase();
async function empleados() {
  hoja.abrir({ titulo: 'Empleados', izquierda: 'Listo', html: '<p class="ayuda" style="margin-top:12px">Cargando…</p>' });
  await cargarEquipo();
  const filas = EQUIPO.map(p => `<button class="fila persona ${p.activo ? '' : 'inactivo'}" data-email="${esc(p.email)}"><span class="av">${esc(inicial(p.nombre || p.usuario))}</span><span><div class="t1">${esc(p.nombre || p.usuario || p.email)}</div><div class="t2">${esc(p.usuario || p.email)}${p.activo ? '' : ' · sin acceso'}</div></span><span class="etiqueta-rol">${p.rol === 'admin' ? 'Admin' : 'Empleado'}</span></button>`).join('');
  hoja.abrir({
    titulo: 'Empleados', izquierda: 'Listo',
    derecha: `<button class="nav-btn" id="e-nuevo" aria-label="Agregar empleado">${icono('mas', 22)}</button>`,
    html: `<div class="grupo" style="margin-top:8px">${filas}</div>
      <p class="ayuda">Cada empleado entra al panel con su propio usuario y contraseña. Pueden registrar equipos, cambiar estados, mandar presupuestos y usar el inventario. Los reportes, el logo, los colores, la portada, eliminar órdenes y los empleados quedan solo para el administrador.</p>
      <button class="btn press" id="e-nuevo2" style="margin-top:8px">${icono('mas', 18)} Agregar empleado</button>`,
  });
  $('e-nuevo').onclick = $('e-nuevo2').onclick = () => editarEmpleado(null);
  $('sheet-cuerpo').querySelectorAll('[data-email]').forEach(f => f.onclick = () => editarEmpleado(EQUIPO.find(p => p.email === f.dataset.email)));
}
function editarEmpleado(p) {
  const nuevo = !p, yo = p && p.email && PERFIL.email && p.email.toLowerCase() === String(PERFIL.email).toLowerCase();
  hoja.abrir({
    titulo: nuevo ? 'Nuevo empleado' : (p.nombre || p.usuario),
    derecha: nuevo ? `<button class="nav-btn" id="e-guardar" style="font-weight:600">Crear</button>` : '',
    html: `<button class="nav-btn" id="e-volver" style="padding:0;min-height:36px">${icono('flecha', 16).replace('m9 18 6-6-6-6', 'm15 18-6-6 6-6')} Empleados</button>
      ${nuevo ? `<div class="form-grupo">
        <div class="campo"><label for="e-nombre">Nombre</label><input id="e-nombre" placeholder="Luis Martínez" autocomplete="off" autocapitalize="words"></div>
        <div class="campo"><label for="e-usuario">Usuario</label><input id="e-usuario" placeholder="LuisM" autocomplete="off" autocapitalize="none" spellcheck="false"></div>
        <div class="campo"><label for="e-pass">Contraseña</label><input id="e-pass" type="password" placeholder="Mínimo 8 caracteres" autocomplete="new-password"></div>
      </div>
      <h3 class="seccion-tit">Puesto</h3>
      <div class="seg-ctrl" id="e-rol" role="radiogroup"><button type="button" class="activo" data-rol="empleado">Empleado</button><button type="button" data-rol="admin">Administrador</button></div>
      <p class="ayuda">Con su usuario y contraseña entra en esta misma página del panel. Dáselos en persona.</p>` : `
      <div class="form-grupo info">
        <div class="campo"><span>Usuario</span><span>${esc(p.usuario || p.email)}</span></div>
        <div class="campo"><span>Puesto</span><span>${p.rol === 'admin' ? 'Administrador' : 'Empleado'}</span></div>
        <div class="campo"><span>Acceso</span><span>${p.activo ? 'Activo' : 'Sin acceso'}</span></div>
      </div>
      <h3 class="seccion-tit">Cambiar contraseña</h3>
      <div class="form-grupo"><div class="campo"><label for="e-pass">Nueva</label><input id="e-pass" type="password" placeholder="Mínimo 8 caracteres" autocomplete="new-password"></div></div>
      <button class="btn sec press" id="e-cambiar">Guardar contraseña</button>
      ${yo ? '<p class="ayuda">Esta es tu cuenta. No puedes quitarte el acceso a ti mismo.</p>' : `
      ${true ? `<button class="btn sec press" id="e-rolbtn" style="margin-top:16px">${p.rol === 'admin' ? 'Cambiar a empleado' : 'Hacer administrador'}</button>` : ''}
      <button class="btn ${p.activo ? 'rojo' : ''} press" id="e-acceso" style="margin-top:8px">${p.activo ? 'Quitar acceso' : 'Devolver acceso'}</button>
      <p class="ayuda">${p.activo ? 'Al quitarle el acceso ya no puede entrar al panel. Sus órdenes y su historial se quedan igual.' : 'Podrá volver a entrar con su usuario y su última contraseña.'}</p>`}`}
      <p class="error" id="e-error"></p>`,
  });
  $('e-volver').onclick = empleados;
  const err = t => { $('e-error').textContent = t; vibrar([30, 40, 30]); };
  const hacer = async (btn, cuerpo, ok) => {
    $('e-error').textContent = ''; btn.disabled = true;
    try { await Store.empleados(cuerpo); aviso(ok); vibrar(10); await empleados(); }
    catch (e) { btn.disabled = false; err(e.message || String(e)); }
  };
  if (nuevo) {
    let rol = 'empleado';
    $('e-rol').querySelectorAll('[data-rol]').forEach(b => b.onclick = () => { rol = b.dataset.rol; $('e-rol').querySelectorAll('[data-rol]').forEach(x => x.classList.toggle('activo', x === b)); });
    $('e-nombre').focus();
    $('e-guardar').onclick = () => {
      const nombre = $('e-nombre').value.trim(), usuario = $('e-usuario').value.trim(), clave = $('e-pass').value;
      if (!nombre) return err('Escribe el nombre.');
      if (!/^[A-Za-z0-9._-]{3,30}$/.test(usuario)) return err('El usuario debe tener de 3 a 30 letras o números, sin espacios ni acentos.');
      if (clave.length < 8) return err('La contraseña debe tener mínimo 8 caracteres.');
      hacer($('e-guardar'), { accion: 'crear', nombre, usuario, clave, rol }, `${nombre} ya puede entrar`);
    };
  } else {
    $('e-cambiar').onclick = () => { const clave = $('e-pass').value; if (clave.length < 8) return err('La contraseña debe tener mínimo 8 caracteres.'); hacer($('e-cambiar'), { accion: 'clave', email: p.email, clave }, 'Contraseña cambiada'); };
    if ($('e-acceso')) $('e-acceso').onclick = () => {
      const b = $('e-acceso'); if (p.activo && !b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = '¿Seguro? Toca otra vez'; return; }
      hacer(b, { accion: 'acceso', email: p.email, activo: !p.activo }, p.activo ? 'Acceso quitado' : 'Acceso devuelto');
    };
    if ($('e-rolbtn')) $('e-rolbtn').onclick = () => hacer($('e-rolbtn'), { accion: 'rol', email: p.email, rol: p.rol === 'admin' ? 'empleado' : 'admin' }, 'Puesto cambiado');
  }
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
  const l = await Store.listar();
  const juan = l.find(x => x.cliente === 'Juan Pérez'), luis = l.find(x => x.cliente === 'Luis Hernández'), maria = l.find(x => x.cliente === 'María López');
  if (luis) await Store.actualizar(luis.id, { presupuesto_monto: 950, presupuesto_nota: 'Batería nueva con instalación', presupuesto_estado: 'pendiente', presupuesto_enviado: new Date().toISOString() });
  if (juan) await Store.actualizar(juan.id, { presupuesto_monto: 1800, presupuesto_estado: 'aceptado', presupuesto_enviado: new Date().toISOString(), presupuesto_respuesta: new Date().toISOString() });
  if (maria && Store.modo === 'demo') { const hace = new Date(Date.now() - 18 * 864e5).toISOString(); await Store.actualizar(maria.id, { historial: maria.historial.map(h => h.estado === 'listo' ? { ...h, fecha: hace } : h), creado: new Date(Date.now() - 22 * 864e5).toISOString() }); }
  for (const r of [['Pantalla iPhone 11', 2, 1, 950], ['Centro de carga tipo C', 6, 3, 120], ['Batería Samsung A54', 0, 1, 380], ['Mica de cristal', 25, 10, 25]])
    await Store.guardarRefaccion({ nombre: r[0], cantidad: r[1], minimo: r[2], costo: r[3] });
  cargar();
}

iniciar();
