// ---------- ventas de accesorios, productos y lista de compras ----------
let productos = [], ventasHoy = [], porComprarLista = [], refaccionesCompra = [];
let modoVentas = 'vender', textoVentas = '', carrito = [], periodoVentas = 'hoy';
const METODOS = { efectivo: 'Efectivo', tarjeta: 'Tarjeta', transferencia: 'Transferencia' };
const inicioDia = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const horaCorta = t => new Date(t).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' });
const dinero = n => fmtDinero(n).replace(/\.00$/, '');
const bajoMin = p => p.activo !== false && p.stock <= p.minimo;
const piezas = v => (v.items || []).reduce((s, it) => s + Number(it.cant || 0), 0);

async function cargarVentas() {
  $('error-ventas').textContent = '';
  try {
    const [p, v, c, r] = await Promise.all([Store.productos(), Store.ventas(inicioDia()), Store.porComprar(), Store.refacciones().catch(() => [])]);
    productos = p; ventasHoy = v; porComprarLista = c; refaccionesCompra = r;
    pintarVentas();
  } catch (e) { $('error-ventas').textContent = 'No se pudieron cargar las ventas. Revisa tu internet.'; }
}

function pintarVentas() {
  const validas = ventasHoy.filter(v => !v.cancelada), total = validas.reduce((s, v) => s + Number(v.total), 0);
  const faltan = productos.filter(bajoMin).length + refaccionesCompra.filter(r => r.cantidad <= r.minimo).length + porComprarLista.length;
  $('ventas-sub').textContent = validas.length ? `Hoy: ${dinero(total)} en ${validas.length} venta${validas.length === 1 ? '' : 's'}` : 'Hoy todavía no hay ventas';
  $('seg-ventas').innerHTML = [['vender', 'Vender'], ['productos', 'Productos'], ['comprar', `Por comprar${faltan ? ' · ' + faltan : ''}`]]
    .map(([k, t]) => `<button class="${modoVentas === k ? 'activo' : ''}" data-m="${k}">${t}</button>`).join('');
  $('seg-ventas').querySelectorAll('[data-m]').forEach(b => b.onclick = () => { modoVentas = b.dataset.m; textoVentas = ''; vibrar(5); pintarVentas(); });
  if (modoVentas === 'vender') pintarVender();
  else if (modoVentas === 'productos') pintarProductos();
  else pintarPorComprar();
  pintarCarrito();
}

const buscadorVentas = ph => `<div class="buscar" style="margin-top:12px"><svg class="lupa" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="5.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M11 11l3.5 3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><input id="buscar-ventas" type="search" placeholder="${ph}" autocomplete="off" value="${esc(textoVentas)}"></div>`;
function conectarBuscador(repintar) {
  const i = $('buscar-ventas'); if (!i) return;
  i.oninput = e => { textoVentas = e.target.value.trim(); const pos = e.target.selectionStart; repintar(); const j = $('buscar-ventas'); if (j) { j.focus(); try { j.setSelectionRange(pos, pos); } catch { } } };
}
const coincide = p => { const t = textoVentas.toLowerCase(); return !t || p.nombre.toLowerCase().includes(t) || (p.categoria || '').toLowerCase().includes(t); };

// ----- vender -----
function pintarVender() {
  const act = productos.filter(p => p.activo !== false), vis = act.filter(coincide);
  const enCarrito = id => (carrito.find(c => c.producto_id === id) || {}).cant || 0;
  let html = buscadorVentas('Buscar accesorio');
  if (!act.length) html += `<div class="vacio"><div class="gr">${icono('bolsa', 26)}</div><b>Primero agrega tus accesorios</b><br>Micas, fundas, cargadores, audífonos… con su precio y cuántos tienes.<br><button class="btn press" id="v-ir-prod" style="margin-top:14px">Agregar productos</button></div>`;
  else if (!vis.length) html += `<div class="vacio">Sin resultados para “${esc(textoVentas)}”</div>`;
  else html += `<div class="prod-grid">${vis.map(p => {
    const n = enCarrito(p.id);
    return `<button class="prod-card press ${n ? 'sel' : ''} ${p.stock === 0 ? 'agotado' : ''}" data-id="${esc(p.id)}">
      ${n ? `<span class="prod-n">${n}</span>` : ''}
      <span class="prod-nom">${esc(p.nombre)}</span>
      <span class="prod-precio">${dinero(p.precio)}</span>
      <span class="prod-stock ${bajoMin(p) ? 'bajo' : ''}">${p.stock === 0 ? 'Agotado' : `Quedan ${p.stock}`}</span>
    </button>`;
  }).join('')}</div>`;
  html += `<button class="btn sec press" id="v-otro" style="margin-top:12px">${icono('mas', 18)} Vender algo que no está en la lista</button>`;
  html += htmlVentasDelDia();
  $('cont-ventas').innerHTML = html;
  conectarBuscador(pintarVender);
  if ($('v-ir-prod')) $('v-ir-prod').onclick = () => editarProducto(null);
  $('v-otro').onclick = otroArticulo;
  $('cont-ventas').querySelectorAll('.prod-card').forEach(b => b.onclick = () => {
    const p = productos.find(x => x.id === b.dataset.id); const c = carrito.find(x => x.producto_id === p.id);
    if (c) { if (c.cant >= p.stock && p.stock > 0) aviso(`Solo tienes ${p.stock} de ${p.nombre}`); c.cant++; }
    else { if (p.stock === 0) aviso(`${p.nombre} aparece agotado, revisa tu inventario`); carrito.push({ producto_id: p.id, nombre: p.nombre, precio: Number(p.precio), cant: 1 }); }
    vibrar(6); pintarVender(); pintarCarrito();
  });
  conectarVentasDelDia();
}

function htmlVentasDelDia() {
  if (!ventasHoy.length) return '';
  return `<h3 class="seccion-tit" style="margin-top:22px">Ventas de hoy</h3><div class="grupo">${ventasHoy.map(v => `
    <button class="fila venta ${v.cancelada ? 'cancelada' : ''}" data-venta="${esc(v.id)}">
      <span><div class="t1">${esc((v.items || []).map(it => (it.cant > 1 ? it.cant + '× ' : '') + it.nombre).join(', '))}</div>
      <div class="t2">${horaCorta(v.creado)} · ${esc(METODOS[v.metodo] || v.metodo)}${v.vendedor ? ' · ' + esc(v.vendedor) : ''}${v.cancelada ? ' · cancelada' : ''}</div></span>
      <span class="monto">${dinero(v.total)}</span>
    </button>`).join('')}</div>`;
}
function conectarVentasDelDia() { $('cont-ventas').querySelectorAll('[data-venta]').forEach(b => b.onclick = () => detalleVenta(ventasHoy.find(v => v.id === b.dataset.venta))); }

function pintarCarrito() {
  const bar = $('barra-carrito'); if (!bar) return;
  const n = carrito.reduce((s, c) => s + c.cant, 0), total = carrito.reduce((s, c) => s + c.cant * c.precio, 0);
  bar.hidden = !(tab === 'ventas' && modoVentas === 'vender' && n);
  bar.innerHTML = `<button class="press" id="carrito-ver"><span class="carrito-ic">${icono('carrito', 20)}<b>${n}</b></span><span>Cobrar</span><span class="carrito-total">${dinero(total)}</span></button>`;
  $('carrito-ver').onclick = cobrar;
}

function otroArticulo() {
  hoja.abrir({
    titulo: 'Otro artículo', izquierda: 'Cancelar',
    derecha: `<button class="nav-btn" id="o-ok" style="font-weight:600">Agregar</button>`,
    html: `<div class="form-grupo" style="margin-top:8px">
        <div class="campo"><label for="o-nom">Qué es</label><input id="o-nom" placeholder="Adaptador USB-C" autocomplete="off"></div>
        <div class="campo"><label for="o-precio">Precio</label><input id="o-precio" type="number" min="0" inputmode="decimal" placeholder="$0"></div>
        <div class="campo"><label for="o-cant">Cantidad</label><input id="o-cant" type="number" min="1" inputmode="numeric" value="1"></div>
      </div>
      <p class="ayuda">Se cobra sin descontar del inventario. Si lo vendes seguido, mejor agrégalo en Productos.</p>
      <p class="error" id="o-error"></p>`,
  });
  setTimeout(() => $('o-nom') && $('o-nom').focus(), 380);
  $('o-ok').onclick = () => {
    const nombre = $('o-nom').value.trim(), precio = num($('o-precio').value), cant = Math.max(1, parseInt($('o-cant').value || '1', 10));
    if (!nombre) { $('o-error').textContent = 'Escribe qué vendiste.'; return; }
    if (precio == null || precio < 0) { $('o-error').textContent = 'Escribe el precio.'; return; }
    carrito.push({ producto_id: null, nombre, precio, cant }); hoja.cerrar(); vibrar(8); pintarVentas();
  };
}

function cobrar() {
  let metodo = 'efectivo';
  const pintar = () => {
    const total = carrito.reduce((s, c) => s + c.cant * c.precio, 0);
    hoja.abrir({
      titulo: 'Cobrar', izquierda: 'Seguir vendiendo',
      html: `<div class="grupo" style="margin-top:8px">${carrito.map((c, i) => `
          <div class="fila linea-venta" data-i="${i}">
            <span style="min-width:0"><div class="t1">${esc(c.nombre)}</div>
              <label class="t2 precio-edit">c/u $<input type="number" min="0" inputmode="decimal" value="${c.precio}" data-precio aria-label="Precio de ${esc(c.nombre)}"></label></span>
            <span class="stepper"><button data-d="-1" aria-label="Quitar uno">−</button><span>${c.cant}</span><button data-d="1" aria-label="Agregar uno">+</button></span>
          </div>`).join('')}</div>
        <div class="total-venta"><span>Total</span><b>${dinero(total)}</b></div>
        <h3 class="seccion-tit">Cómo pagó</h3>
        <div class="seg-ctrl" id="c-metodo" style="grid-template-columns:repeat(3,1fr)">${Object.entries(METODOS).map(([k, t]) => `<button type="button" class="${metodo === k ? 'activo' : ''}" data-met="${k}">${t}</button>`).join('')}</div>
        ${metodo === 'efectivo' ? `<div class="form-grupo" style="margin-top:12px"><div class="campo"><label for="c-recibe">Recibí</label><input id="c-recibe" type="number" min="0" inputmode="decimal" placeholder="${dinero(total)}"></div><div class="campo"><span>Cambio</span><span id="c-cambio" style="font-weight:600">—</span></div></div>` : ''}
        <p class="error" id="c-error"></p>
        <button class="btn verde press" id="c-ok" style="margin-top:12px" ${carrito.length ? '' : 'disabled'}>Registrar venta · ${dinero(total)}</button>
        <button class="nav-btn" id="c-vaciar" style="margin:10px auto 0;display:block;color:var(--rojo)">Vaciar venta</button>`,
    });
    $('sheet-cuerpo').querySelectorAll('.linea-venta').forEach(f => {
      const c = carrito[Number(f.dataset.i)];
      f.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { c.cant += Number(b.dataset.d); if (c.cant <= 0) carrito.splice(carrito.indexOf(c), 1); vibrar(5); pintarVentas(); if (!carrito.length) { hoja.cerrar(); return; } pintar(); });
      f.querySelector('[data-precio]').onchange = e => { const v = num(e.target.value); c.precio = v == null || v < 0 ? 0 : v; pintarCarrito(); pintar(); };
    });
    $('c-metodo').querySelectorAll('[data-met]').forEach(b => b.onclick = () => { metodo = b.dataset.met; pintar(); });
    if ($('c-recibe')) $('c-recibe').oninput = e => { const r = num(e.target.value); $('c-cambio').textContent = r == null ? '—' : r < total ? `Faltan ${dinero(total - r)}` : dinero(r - total); };
    $('c-vaciar').onclick = () => { const b = $('c-vaciar'); if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = '¿Seguro? Toca otra vez'; return; } carrito = []; hoja.cerrar(); pintarVentas(); };
    $('c-ok').onclick = async () => {
      const b = $('c-ok'); b.disabled = true; $('c-error').textContent = '';
      try {
        const v = await Store.registrarVenta(carrito.map(c => ({ producto_id: c.producto_id, nombre: c.nombre, cant: c.cant, precio: c.precio })), metodo);
        carrito = []; hoja.cerrar(); vibrar([10, 40, 10]); aviso(`Venta registrada · ${dinero(v.total)}`);
        await cargarVentas();
        const ag = productos.filter(p => bajoMin(p) && (v.items || []).some(it => it.producto_id === p.id));
        if (ag.length) setTimeout(() => aviso(`Se está acabando: ${ag.map(p => p.nombre).join(', ')}`), 1600);
      } catch (e) { b.disabled = false; $('c-error').textContent = 'No se pudo registrar: ' + (e.message || e); }
    };
  };
  pintar();
}

function detalleVenta(v) {
  hoja.abrir({
    titulo: 'Venta de las ' + horaCorta(v.creado),
    html: `<div class="grupo" style="margin-top:8px">${(v.items || []).map(it => `<div class="fila" style="grid-template-columns:minmax(0,1fr) auto"><span><div class="t1">${esc(it.nombre)}</div><div class="t2">${it.cant} × ${dinero(it.precio)}${it.producto_id ? '' : ' · sin inventario'}</div></span><span class="monto">${dinero(it.cant * it.precio)}</span></div>`).join('')}</div>
      <div class="total-venta"><span>Total</span><b>${dinero(v.total)}</b></div>
      <div class="form-grupo info">
        <div class="campo"><span>Pago</span><span>${esc(METODOS[v.metodo] || v.metodo)}</span></div>
        <div class="campo"><span>Vendió</span><span>${esc(v.vendedor || '—')}</span></div>
        ${esAdmin() && Number(v.costo_total) > 0 ? `<div class="campo"><span>Ganancia</span><span>${dinero(v.total - v.costo_total)}</span></div>` : ''}
        ${v.cancelada ? `<div class="campo"><span>Estado</span><span style="color:var(--rojo)">Cancelada${v.cancelada_por ? ' por ' + esc(v.cancelada_por) : ''}</span></div>` : ''}
      </div>
      ${esAdmin() && !v.cancelada ? `<button class="btn rojo press" id="vd-cancelar" style="margin-top:16px">Cancelar venta</button><p class="ayuda">Las piezas regresan al inventario y deja de contar en el total.</p>` : ''}
      ${!esAdmin() && !v.cancelada ? '<p class="ayuda">Si hubo un error, pídele al administrador que la cancele.</p>' : ''}
      <p class="error" id="vd-error"></p>`,
  });
  if ($('vd-cancelar')) $('vd-cancelar').onclick = async () => {
    const b = $('vd-cancelar'); if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = '¿Seguro? Toca otra vez'; return; }
    b.disabled = true;
    try { await Store.cancelarVenta(v.id); hoja.cerrar(); aviso('Venta cancelada'); cargarVentas(); }
    catch (e) { b.disabled = false; $('vd-error').textContent = 'No se pudo cancelar: ' + (e.message || e); }
  };
}

// ----- productos -----
function pintarProductos() {
  const vis = productos.filter(coincide).sort((a, b) => (bajoMin(a) ? 0 : 1) - (bajoMin(b) ? 0 : 1) || a.nombre.localeCompare(b.nombre));
  let html = buscadorVentas('Buscar producto');
  html += `<button class="btn press" id="p-nuevo" style="margin-top:12px">${icono('mas', 18)} Agregar producto</button>`;
  if (!productos.length) html += `<div class="vacio"><div class="gr">${icono('bolsa', 26)}</div><b>Sin productos todavía</b><br>Agrega cada accesorio con su precio de venta y cuántos tienes. Al vender se descuentan solos.</div>`;
  else if (!vis.length) html += `<div class="vacio">Sin resultados para “${esc(textoVentas)}”</div>`;
  else html += `<div class="grupo" style="margin-top:12px">${vis.map(p => `
    <div class="fila inv ${p.activo === false ? 'inactivo' : ''}" data-id="${esc(p.id)}">
      <button class="press" data-editar style="border:0;background:none;text-align:left;padding:0;min-width:0">
        <div class="t1">${esc(p.nombre)}</div>
        <div class="t2">${bajoMin(p) ? `<span class="bajo">${p.stock === 0 ? 'Agotado' : 'Quedan pocos'}</span> · ` : ''}${dinero(p.precio)}${p.categoria ? ' · ' + esc(p.categoria) : ''}${p.activo === false ? ' · oculto' : ''}</div>
      </button>
      <span class="stepper"><button data-d="-1" aria-label="Quitar uno">−</button><span>${esc(p.stock)}</span><button data-d="1" aria-label="Agregar uno">+</button></span>
    </div>`).join('')}</div>
    <p class="ayuda">Usa + y − para ajustar lo que tienes en el mostrador. Las ventas lo descuentan solas.</p>`;
  $('cont-ventas').innerHTML = html;
  conectarBuscador(pintarProductos);
  $('p-nuevo').onclick = () => editarProducto(null);
  $('cont-ventas').querySelectorAll('.fila.inv').forEach(f => {
    const p = productos.find(x => x.id === f.dataset.id);
    f.querySelector('[data-editar]').onclick = () => editarProducto(p);
    f.querySelectorAll('[data-d]').forEach(b => b.onclick = async () => {
      const n = Math.max(0, p.stock + Number(b.dataset.d)); if (n === p.stock) return;
      const antes = p.stock; p.stock = n; pintarVentas(); vibrar(6);
      try { await Store.guardarProducto({ id: p.id, stock: n }); }
      catch { p.stock = antes; pintarVentas(); aviso('No se pudo actualizar'); }
    });
  });
}

function editarProducto(p) {
  const nuevo = !p; p = p || { nombre: '', categoria: '', precio: '', costo: null, stock: 1, minimo: 2, activo: true };
  const cats = [...new Set(productos.map(x => x.categoria).filter(Boolean)), 'Micas', 'Fundas', 'Cargadores', 'Cables', 'Audífonos', 'Memorias'].filter((c, i, a) => a.indexOf(c) === i);
  hoja.abrir({
    titulo: nuevo ? 'Nuevo producto' : 'Producto', izquierda: 'Cancelar',
    derecha: `<button class="nav-btn" id="p-guardar" style="font-weight:600">Guardar</button>`,
    html: `<div class="form-grupo" style="margin-top:8px">
        <div class="campo"><label for="p-nom">Nombre</label><input id="p-nom" placeholder="Mica 9D iPhone 13" autocomplete="off" value="${esc(p.nombre)}"></div>
        <div class="campo"><label for="p-cat">Tipo</label><input id="p-cat" list="p-cats" placeholder="Micas" autocomplete="off" value="${esc(p.categoria || '')}"><datalist id="p-cats">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist></div>
      </div>
      <div class="form-grupo">
        <div class="campo"><label for="p-precio">Precio venta</label><input id="p-precio" type="number" min="0" inputmode="decimal" placeholder="$0" value="${p.precio ?? ''}"></div>
        ${esAdmin() || nuevo ? `<div class="campo"><label for="p-costo">Me costó</label><input id="p-costo" type="number" min="0" inputmode="decimal" placeholder="Opcional" value="${p.costo ?? ''}"></div>` : ''}
      </div>
      <div class="form-grupo">
        <div class="campo"><label for="p-stock">Tengo</label><input id="p-stock" type="number" min="0" inputmode="numeric" value="${esc(p.stock)}"></div>
        <div class="campo"><label for="p-min">Avisar con</label><input id="p-min" type="number" min="0" inputmode="numeric" value="${esc(p.minimo)}"><span style="color:var(--txt2)">o menos</span></div>
      </div>
      <p class="ayuda">Cuando queden “${esc(p.minimo)}” o menos, aparece en Por comprar.</p>
      ${nuevo ? '' : `<button class="btn sec press" id="p-ocultar" style="margin-top:12px">${p.activo === false ? 'Volver a mostrar para vender' : 'Ocultar (ya no lo vendo)'}</button>`}
      ${!nuevo && esAdmin() ? '<button class="btn rojo press" id="p-borrar" style="margin-top:8px">Eliminar producto</button>' : ''}
      <p class="error" id="p-error"></p>`,
  });
  if (nuevo) setTimeout(() => $('p-nom') && $('p-nom').focus(), 380);
  $('p-min').oninput = e => { const a = $('sheet-cuerpo').querySelector('.ayuda'); if (a) a.textContent = `Cuando queden ${e.target.value || 0} o menos, aparece en Por comprar.`; };
  $('p-guardar').onclick = async () => {
    const nombre = $('p-nom').value.trim(), precio = num($('p-precio').value);
    if (!nombre) { $('p-error').textContent = 'Escribe el nombre.'; return; }
    if (precio == null || precio < 0) { $('p-error').textContent = 'Escribe el precio de venta.'; return; }
    const d = { nombre, categoria: $('p-cat').value.trim() || null, precio, stock: Math.max(0, parseInt($('p-stock').value || '0', 10)), minimo: Math.max(0, parseInt($('p-min').value || '0', 10)) };
    if ($('p-costo')) { const c = num($('p-costo').value); d.costo = c == null || c < 0 ? null : c; }
    if (!nuevo) d.id = p.id;
    const b = $('p-guardar'); b.disabled = true;
    try { await Store.guardarProducto(d); hoja.cerrar(); aviso(nuevo ? 'Producto agregado' : 'Guardado'); vibrar(10); cargarVentas(); }
    catch (e) { b.disabled = false; $('p-error').textContent = 'No se pudo guardar: ' + (e.message || e); }
  };
  if ($('p-ocultar')) $('p-ocultar').onclick = async () => {
    try { await Store.guardarProducto({ id: p.id, activo: p.activo === false }); hoja.cerrar(); aviso(p.activo === false ? 'Visible otra vez' : 'Oculto'); cargarVentas(); }
    catch (e) { $('p-error').textContent = 'No se pudo cambiar'; }
  };
  if ($('p-borrar')) $('p-borrar').onclick = async () => {
    const b = $('p-borrar'); if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = '¿Seguro? Toca otra vez'; return; }
    try { await Store.borrarProducto(p.id); hoja.cerrar(); aviso('Producto eliminado'); cargarVentas(); }
    catch (e) { $('p-error').textContent = 'No se pudo eliminar'; }
  };
}

// ----- por comprar -----
function textoListaCompras() {
  const l = [];
  productos.filter(bajoMin).forEach(p => l.push(`• ${p.nombre} (quedan ${p.stock})`));
  refaccionesCompra.filter(r => r.cantidad <= r.minimo).forEach(r => l.push(`• ${r.nombre} (quedan ${r.cantidad})`));
  porComprarLista.forEach(c => l.push(`• ${c.cantidad > 1 ? c.cantidad + ' × ' : ''}${c.nombre}${c.nota ? ' — ' + c.nota : ''}`));
  return l;
}
function pintarPorComprar() {
  const bajos = productos.filter(bajoMin), refs = refaccionesCompra.filter(r => r.cantidad <= r.minimo);
  const filaBaja = (x, tipo, cant) => `<div class="fila compra" data-tipo="${tipo}" data-id="${esc(x.id)}">
      <span style="min-width:0"><div class="t1">${esc(x.nombre)}</div><div class="t2"><span class="bajo">${cant === 0 ? 'Agotado' : `Quedan ${cant}`}</span> · avisar con ${esc(x.minimo)}${tipo === 'ref' ? ' · refacción' : ''}</div></span>
      <button class="btn-chico press" data-llego>Ya llegó</button>
    </div>`;
  let html = `<div class="form-grupo" style="margin-top:12px"><div class="campo"><input id="pc-nombre" placeholder="Anotar algo que hace falta…" autocomplete="off" style="text-align:left"><button class="btn-chico press" id="pc-anotar">Anotar</button></div></div>`;
  if (!bajos.length && !refs.length && !porComprarLista.length) html += `<div class="vacio"><div class="gr">${icono('listo', 26)}</div><b>No hace falta comprar nada</b><br>Aquí aparecen solos los productos y refacciones que se están acabando, y lo que anotes.</div>`;
  if (bajos.length || refs.length) html += `<h3 class="seccion-tit" style="margin-top:18px">Se están acabando</h3><div class="grupo">${bajos.map(p => filaBaja(p, 'prod', p.stock)).join('')}${refs.map(r => filaBaja(r, 'ref', r.cantidad)).join('')}</div>`;
  if (porComprarLista.length) html += `<h3 class="seccion-tit" style="margin-top:18px">Anotado</h3><div class="grupo">${porComprarLista.map(c => `
    <div class="fila compra" data-anot="${esc(c.id)}">
      <span style="min-width:0"><div class="t1">${c.cantidad > 1 ? c.cantidad + ' × ' : ''}${esc(c.nombre)}</div><div class="t2">${c.anotado_por ? 'Anotó ' + esc(c.anotado_por) + ' · ' : ''}${new Date(c.creado).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })}</div></span>
      <button class="btn-chico press" data-comprado>Comprado</button>
    </div>`).join('')}</div>`;
  const lista = textoListaCompras();
  if (lista.length) html += `<button class="btn press" id="pc-wa" style="margin-top:16px">${icono('compartir', 18)} Mandar lista por WhatsApp</button>`;
  $('cont-ventas').innerHTML = html;
  const anotar = async () => {
    const i = $('pc-nombre'), t = i.value.trim(); if (!t) { i.focus(); return; }
    const m = t.match(/^(\d{1,3})\s*[x×]?\s+(.+)$/i), cantidad = m ? Math.max(1, parseInt(m[1], 10)) : 1, nombre = m ? m[2] : t;
    $('pc-anotar').disabled = true;
    try { const n = await Store.anotarCompra({ nombre, cantidad, anotado_por: PERFIL.nombre || null }); porComprarLista.push(n); vibrar(8); pintarVentas(); setTimeout(() => $('pc-nombre') && $('pc-nombre').focus(), 50); }
    catch (e) { $('pc-anotar').disabled = false; aviso('No se pudo anotar'); }
  };
  $('pc-anotar').onclick = anotar;
  $('pc-nombre').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); anotar(); } };
  $('cont-ventas').querySelectorAll('[data-llego]').forEach(b => b.onclick = () => {
    const f = b.closest('.fila'), x = (f.dataset.tipo === 'prod' ? productos : refaccionesCompra).find(y => y.id === f.dataset.id);
    llegoCompra(x, f.dataset.tipo);
  });
  $('cont-ventas').querySelectorAll('[data-comprado]').forEach(b => b.onclick = async () => {
    const id = b.closest('.fila').dataset.anot; b.disabled = true;
    try { await Store.quitarCompra(id); porComprarLista = porComprarLista.filter(c => c.id !== id); vibrar(8); pintarVentas(); }
    catch { b.disabled = false; aviso('No se pudo quitar'); }
  });
  if ($('pc-wa')) $('pc-wa').onclick = () => {
    const txt = `*Lista de compras · ${CONFIG.NOMBRE_NEGOCIO}*\n${new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })}\n\n${textoListaCompras().join('\n')}`;
    window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank');
  };
}

function llegoCompra(x, tipo) {
  const actual = tipo === 'prod' ? x.stock : x.cantidad;
  hoja.abrir({
    titulo: 'Llegó compra', izquierda: 'Cancelar',
    derecha: `<button class="nav-btn" id="l-ok" style="font-weight:600">Guardar</button>`,
    html: `<p class="subtitulo" style="margin:10px 2px 0">${esc(x.nombre)} · ahora hay ${esc(actual)}</p>
      <div class="form-grupo" style="margin-top:12px">
        <div class="campo"><label for="l-cant">¿Cuántos llegaron?</label><input id="l-cant" type="number" min="1" inputmode="numeric" placeholder="0"></div>
        ${tipo === 'prod' && esAdmin() ? `<div class="campo"><label for="l-costo">Costo c/u</label><input id="l-costo" type="number" min="0" inputmode="decimal" placeholder="${x.costo != null ? dinero(x.costo) : 'Opcional'}"></div>` : ''}
      </div>
      <p class="error" id="l-error"></p>`,
  });
  setTimeout(() => $('l-cant') && $('l-cant').focus(), 380);
  $('l-ok').onclick = async () => {
    const n = parseInt($('l-cant').value || '0', 10); if (!(n > 0)) { $('l-error').textContent = 'Escribe cuántos llegaron.'; return; }
    try {
      if (tipo === 'prod') { const d = { id: x.id, stock: x.stock + n }; if ($('l-costo') && num($('l-costo').value) != null) d.costo = num($('l-costo').value); await Store.guardarProducto(d); }
      else await Store.guardarRefaccion({ id: x.id, cantidad: x.cantidad + n });
      hoja.cerrar(); aviso(`Listo, ahora hay ${actual + n}`); vibrar(10); cargarVentas();
    } catch (e) { $('l-error').textContent = 'No se pudo guardar: ' + (e.message || e); }
  };
}

// ----- resumen de ventas para reportes (solo administrador) -----
async function resumenVentas(desde) {
  try {
    const vs = (await Store.ventas(desde)).filter(v => !v.cancelada);
    const total = vs.reduce((s, v) => s + Number(v.total), 0), costo = vs.reduce((s, v) => s + Number(v.costo_total || 0), 0);
    const porProd = {}; vs.forEach(v => (v.items || []).forEach(it => { porProd[it.nombre] = (porProd[it.nombre] || 0) + Number(it.cant); }));
    const top = Object.entries(porProd).sort((a, b) => b[1] - a[1]).slice(0, 5);
    return { n: vs.length, total, ganancia: costo > 0 ? total - costo : null, top };
  } catch { return null; }
}
