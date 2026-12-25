// ===== Lógica compartida (panel del taller y página del cliente) =====

// Íconos de trazo (basados en Lucide, licencia ISC). Un solo grosor y estilo en toda la app.
const ICONOS = {
  bolsa: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  carrito: '<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/>',
  lista: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3 6 1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2"/>',
  persona: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  buscar: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  paquete: '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  llave: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  listo: '<circle cx="12" cy="12" r="10"/><path d="m8.5 12.5 2.5 2.5 5-5.5"/>',
  entregado: '<path d="M20 6 9 17l-5-5"/>',
  telefono: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  mensaje: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  ticket: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  camara: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  imagen: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
  campana: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  campanaNo: '<path d="M8.7 3A6 6 0 0 1 18 8a21.3 21.3 0 0 0 .6 5"/><path d="M17 17H3s3-2 3-9a4.67 4.67 0 0 1 .3-1.7"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/><path d="m2 2 20 20"/>',
  escudo: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  mas: '<path d="M5 12h14M12 5v14"/>',
  reloj: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  cartera: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  impresora: '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
  enlace: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  celular: '<rect x="5" y="2" width="14" height="20" rx="2.5"/><path d="M12 18h.01"/>',
  enchufe: '<path d="M12 22v-5M9 8V2M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>',
  gota: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
  candado: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
  senal: '<path d="M2 20h.01M7 20v-4M12 20v-8M17 20V8M22 4v16"/>',
  laptop: '<path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"/>',
  flecha: '<path d="m9 18 6-6-6-6"/>',
  compartir: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v15"/>',
  grafica: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
  fijar: '<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
};
function icono(n, t = 20) {
  return `<svg class="icono" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS[n] || ''}</svg>`;
}

const ESTADOS = [
  { id: 'recibido',        nombre: 'Recibido',              icono: 'inbox', desc: 'Ya tenemos tu equipo. Está en fila para revisarse.' },
  { id: 'diagnostico',     nombre: 'En revisión',           icono: 'buscar', desc: 'El técnico está revisando qué tiene tu equipo.' },
  { id: 'esperando_pieza', nombre: 'Esperando refacción',   icono: 'paquete', desc: 'Pedimos la pieza que necesita. En cuanto llegue seguimos.' },
  { id: 'reparando',       nombre: 'En reparación',         icono: 'llave', desc: 'Ya lo estamos componiendo.' },
  { id: 'listo',           nombre: '¡Listo para recoger!',  icono: 'listo', desc: 'Tu equipo está terminado. Ya puedes pasar por él.' },
  { id: 'entregado',       nombre: 'Entregado',             icono: 'entregado', desc: 'El equipo ya fue entregado. ¡Gracias por tu confianza!' },
];
const PASOS = ['Recibido', 'Revisión', 'Reparación', 'Listo'];
const NIVEL = { recibido: 0, diagnostico: 1, esperando_pieza: 1, reparando: 2, listo: 3, entregado: 4 };

function estadoInfo(id) { return ESTADOS.find(e => e.id === id) || ESTADOS[0]; }
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function soloDigitos(s) { return String(s || '').replace(/\D/g, ''); }
function aleatorio(n, alf) { const a = new Uint32Array(n); crypto.getRandomValues(a); return Array.from(a, x => alf[x % alf.length]).join(''); }
const ALF_FOLIO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sin 0/O, 1/I/L para no confundir
function nuevoFolio() { return aleatorio(6, ALF_FOLIO); }
function nuevoToken() { return aleatorio(24, 'abcdefghijkmnpqrstuvwxyz23456789ABCDEFGHJKLMNPQRSTUVWXYZ'); }
function fmtFecha(f) { try { return new Date(f).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch { return ''; } }
function fmtDinero(n) { if (n === null || n === undefined || n === '' || isNaN(Number(n))) return ''; return Number(n).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' }); }
function telWhats(t) { const d = soloDigitos(t); return d.length === 10 ? '52' + d : d; }

function urlConsulta(o) {
  const base = CONFIG.URL_PUBLICA
    ? new URL('index.html', CONFIG.URL_PUBLICA.replace(/\/?$/, '/'))
    : new URL('index.html', location.href);
  base.search = '';
  base.searchParams.set('f', o.folio);
  base.searchParams.set('t', o.token);
  return base.toString();
}

function qrSVG(texto, celda = 4) {
  try {
    if (!window.qrcode) return '';
    const qr = qrcode(0, 'M'); qr.addData(texto); qr.make();
    return qr.createSvgTag({ cellSize: celda, margin: 2, scalable: true });
  } catch { return ''; }
}

// ===== Almacenamiento: Supabase (real) o navegador (demo) =====
const Store = (() => {
  const configurado = !!(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY);
  const sb = configurado && window.supabase ? window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY) : null;
  const modo = !configurado ? 'demo' : (sb ? 'supabase' : 'error');

  const KEY = 'reparaciones_demo_v1';
  let memoria = null;
  const leer = () => { if (memoria) return memoria; try { memoria = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { memoria = []; } return memoria; };
  const guardar = () => { try { localStorage.setItem(KEY, JSON.stringify(memoria)); } catch { } };
  const revisar = () => { if (modo === 'error') throw new Error('No se pudo cargar la conexión con la base de datos. Revisa tu internet.'); };
  const publico = o => ({ folio: o.folio, equipo: o.equipo, estado: o.estado, nota_cliente: o.nota_cliente, costo: o.costo, anticipo: o.anticipo, creado: o.creado, actualizado: o.actualizado, historial: o.historial, nombre: (o.cliente || '').trim().split(/\s+/)[0], garantia_dias: o.garantia_dias, entregado_en: o.entregado_en, token: o.token, presupuesto_monto: o.presupuesto_monto, presupuesto_nota: o.presupuesto_nota, presupuesto_estado: o.presupuesto_estado, presupuesto_enviado: o.presupuesto_enviado, presupuesto_respuesta: o.presupuesto_respuesta });

  return {
    modo,
    async sesion() { revisar(); if (!sb) return { demo: true }; const { data } = await sb.auth.getSession(); return data.session; },
    async entrar(email, password) { revisar(); email = String(email || '').trim(); if (!email.includes('@')) email = email.toLowerCase() + '@reparecell.app'; const { error } = await sb.auth.signInWithPassword({ email, password }); if (error) throw new Error('Correo o contraseña incorrectos'); },
    async salir() { if (sb) await sb.auth.signOut(); },

    async listar() {
      revisar();
      if (sb) { const { data, error } = await sb.from('ordenes').select('*').order('creado', { ascending: false }).limit(1000); if (error) throw error; return data; }
      return [...leer()].sort((a, b) => String(b.creado).localeCompare(String(a.creado))).map(o => ({ ...o }));
    },

    async crear(datos) {
      revisar();
      for (let i = 0; i < 4; i++) {
        const fila = { ...datos, estado: datos.estado || 'recibido', folio: nuevoFolio(), token: nuevoToken() };
        if (sb) {
          const { data, error } = await sb.from('ordenes').insert(fila).select().single();
          if (!error) return data;
          if (error.code !== '23505') throw error; // 23505 = folio repetido, reintenta
        } else {
          const l = leer();
          if (l.some(x => x.folio === fila.folio)) continue;
          const ahora = new Date().toISOString();
          const n = { id: (crypto.randomUUID ? crypto.randomUUID() : nuevoToken()), garantia_dias: 30, fotos: [], ...fila, creado: ahora, actualizado: ahora, historial: [{ estado: fila.estado, fecha: ahora }] };
          l.push(n); guardar(); return { ...n };
        }
      }
      throw new Error('No se pudo generar un folio, intenta de nuevo.');
    },

    async actualizar(id, cambios) {
      revisar();
      if (sb) { const { data, error } = await sb.from('ordenes').update(cambios).eq('id', id).select().single(); if (error) throw error; return data; }
      const o = leer().find(x => x.id === id); if (!o) throw new Error('La orden ya no existe');
      const ahora = new Date().toISOString();
      if (cambios.estado && cambios.estado !== o.estado) { o.historial = [...(o.historial || []), { estado: cambios.estado, fecha: ahora }]; o.entregado_en = cambios.estado === 'entregado' ? ahora : null; }
      Object.assign(o, cambios, { actualizado: ahora }); guardar(); return { ...o };
    },

    async eliminar(id) {
      revisar();
      if (sb) { const { error } = await sb.from('ordenes').delete().eq('id', id); if (error) throw error; return; }
      memoria = leer().filter(x => x.id !== id); guardar();
    },


    // ---------- usuario ----------
    async usuario() {
      if (!sb) return 'Demo';
      const { data } = await sb.auth.getUser();
      const e = data && data.user && data.user.email || '';
      return e.endsWith('@reparecell.app') ? e.split('@')[0] : e.split('@')[0];
    },


    async perfil() {
      if (!sb) return { rol: 'admin', nombre: 'Demo', usuario: 'Demo', email: 'demo' };
      const { data: u } = await sb.auth.getUser(); const e = (u && u.user && u.user.email || '').toLowerCase();
      const { data } = await sb.from('personal').select('email,nombre,usuario,rol,activo').eq('email', e).maybeSingle();
      return data || { rol: 'empleado', nombre: e.split('@')[0], usuario: e.split('@')[0], email: e };
    },
    async personalLista() {
      if (!sb) return [{ email: 'demo', nombre: 'Demo', usuario: 'Demo', rol: 'admin', activo: true }];
      const { data, error } = await sb.from('personal').select('email,nombre,usuario,rol,activo,creado').order('creado'); if (error) throw error; return data || [];
    },
    async empleados(cuerpo) {
      revisar(); if (!sb) throw new Error('Disponible cuando el panel está conectado a la base de datos.');
      const { data, error } = await sb.functions.invoke('empleados', { body: cuerpo });
      if (error) { let m = error.message; try { const j = await error.context.json(); m = j.error || m; } catch { } throw new Error(m); }
      if (data && data.error) throw new Error(data.error); return data;
    },


    // ---------- avisos (notificaciones push) ----------
    async suscribirPush(folio, token, sub) {
      revisar();
      const j = sub.toJSON();
      if (!sb) return true;
      const { data, error } = await sb.rpc('suscribir_push', { p_folio: folio, p_token: token, p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
      if (error) throw error; return !!data;
    },
    async desuscribirPush(folio, token, endpoint) {
      if (!sb) return true;
      const { error } = await sb.rpc('desuscribir_push', { p_folio: folio, p_token: token, p_endpoint: endpoint });
      if (error) throw error; return true;
    },

    // ---------- archivos públicos (portada e íconos) ----------
    urlPublica(nombre) { return CONFIG.SUPABASE_URL ? `${CONFIG.SUPABASE_URL}/storage/v1/object/public/publico/${nombre}` : ''; },
    async modelos() {
      if (!sb) return MODELOS_DEMO;
      const { data, error } = await sb.from('modelos').select('*').order('orden').order('modelo'); if (error) throw error; return data;
    },
    async guardarModelo(m) {
      revisar(); if (!sb) { const i = MODELOS_DEMO.findIndex(x => x.id === m.id); if (i >= 0) MODELOS_DEMO[i] = { ...MODELOS_DEMO[i], ...m }; else { const n = { ...m, id: nuevoToken() }; MODELOS_DEMO.push(n); return n; } return m; }
      const q = m.id ? sb.from('modelos').update(m).eq('id', m.id) : sb.from('modelos').insert(m);
      const { data, error } = await q.select().single(); if (error) throw error; return data;
    },
    async borrarModelo(id) {
      revisar(); if (!sb) { const i = MODELOS_DEMO.findIndex(x => x.id === id); if (i >= 0) MODELOS_DEMO.splice(i, 1); return; }
      const { error } = await sb.from('modelos').delete().eq('id', id); if (error) throw error;
    },
    async guardarTema(t) {
      const limpio = { acento: t.acento, fuente: t.fuente, radio: t.radio, bloques: t.bloques, barras: t.barras, modo: t.modo };
      if (!sb) { try { localStorage.setItem('tema_v1', JSON.stringify(limpio)); } catch { } return; }
      revisar();
      const { error } = await sb.storage.from('publico').upload('tema.json', new Blob([JSON.stringify(limpio)], { type: 'application/json' }), { contentType: 'application/json', upsert: true, cacheControl: '60' });
      if (error) throw error;
    },
    async borrarPublico(nombre) {
      revisar(); if (!sb) return;
      const { error } = await sb.storage.from('publico').remove([nombre]); if (error) throw error;
    },
    async subirPublico(blob, nombre) {
      revisar(); if (!sb) return '';
      const { error } = await sb.storage.from('publico').upload(nombre, blob, { contentType: blob.type, upsert: true, cacheControl: '300' });
      if (error) throw error; return this.urlPublica(nombre);
    },

    // ---------- archivos (fotos y firmas) ----------
    async subirArchivo(blob, ruta) {
      revisar();
      if (sb) {
        const { error } = await sb.storage.from('evidencias').upload(ruta, blob, { contentType: blob.type || 'image/jpeg', upsert: false });
        if (error) throw error; return ruta;
      }
      const url = await new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = mal; r.readAsDataURL(blob); });
      try { localStorage.setItem('archivo:' + ruta, url); } catch { throw new Error('No hay espacio en el navegador para más fotos (modo demo).'); }
      return ruta;
    },
    async urlsArchivos(rutas) {
      if (!rutas.length) return {};
      if (sb) {
        const { data, error } = await sb.storage.from('evidencias').createSignedUrls(rutas, 3600);
        if (error) throw error;
        return Object.fromEntries((data || []).map(d => [d.path, d.signedUrl]));
      }
      return Object.fromEntries(rutas.map(r => { try { return [r, localStorage.getItem('archivo:' + r)]; } catch { return [r, null]; } }));
    },
    async borrarArchivos(rutas) {
      if (!rutas.length) return;
      if (sb) { await sb.storage.from('evidencias').remove(rutas); return; }
      rutas.forEach(r => { try { localStorage.removeItem('archivo:' + r); } catch { } });
    },

    // ---------- inventario de refacciones ----------
    async refacciones() {
      revisar();
      if (sb) { const { data, error } = await sb.from('refacciones').select('*').order('nombre'); if (error) throw error; return data; }
      try { return JSON.parse(localStorage.getItem('refacciones_demo_v1') || '[]'); } catch { return []; }
    },
    async guardarRefaccion(r) {
      revisar();
      if (sb) {
        const q = r.id ? sb.from('refacciones').update(r).eq('id', r.id) : sb.from('refacciones').insert(r);
        const { data, error } = await q.select().single(); if (error) throw error; return data;
      }
      let l = await this.refacciones();
      if (r.id) l = l.map(x => x.id === r.id ? { ...x, ...r } : x);
      else { r = { ...r, id: crypto.randomUUID ? crypto.randomUUID() : nuevoToken(), creado: new Date().toISOString() }; l.push(r); }
      try { localStorage.setItem('refacciones_demo_v1', JSON.stringify(l)); } catch { }
      return l.find(x => x.id === r.id);
    },
    async borrarRefaccion(id) {
      revisar();
      if (sb) { const { error } = await sb.from('refacciones').delete().eq('id', id); if (error) throw error; return; }
      const l = (await this.refacciones()).filter(x => x.id !== id);
      try { localStorage.setItem('refacciones_demo_v1', JSON.stringify(l)); } catch { }
    },

    // ---------- ventas de accesorios ----------
    _demo(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || '[]'); localStorage.setItem(k, JSON.stringify(v)); } catch { return []; } },
    async productos() {
      revisar();
      if (sb) { const { data, error } = await sb.from('productos').select('*').order('nombre'); if (error) throw error; return data || []; }
      return this._demo('productos_demo_v1');
    },
    async guardarProducto(r) {
      revisar();
      if (sb) {
        const q = r.id ? sb.from('productos').update(r).eq('id', r.id) : sb.from('productos').insert(r);
        const { data, error } = await q.select().single(); if (error) throw error; return data;
      }
      let l = this._demo('productos_demo_v1');
      if (r.id) l = l.map(x => x.id === r.id ? { ...x, ...r } : x);
      else { r = { activo: true, ...r, id: nuevoToken(), creado: new Date().toISOString() }; l.push(r); }
      this._demo('productos_demo_v1', l); return l.find(x => x.id === r.id);
    },
    async borrarProducto(id) {
      revisar();
      if (sb) { const { error } = await sb.from('productos').delete().eq('id', id); if (error) throw error; return; }
      this._demo('productos_demo_v1', this._demo('productos_demo_v1').filter(x => x.id !== id));
    },
    async ventas(desde) {
      revisar();
      if (sb) { const { data, error } = await sb.from('ventas').select('*').gte('creado', desde.toISOString()).order('creado', { ascending: false }).limit(2000); if (error) throw error; return data || []; }
      return this._demo('ventas_demo_v1').filter(v => new Date(v.creado) >= desde).sort((a, b) => b.creado.localeCompare(a.creado));
    },
    async registrarVenta(items, metodo) {
      revisar();
      if (sb) { const { data, error } = await sb.rpc('registrar_venta', { p_items: items, p_metodo: metodo }); if (error) throw error; return data; }
      const prods = this._demo('productos_demo_v1'); let total = 0, costo = 0;
      const its = items.map(it => { const p = prods.find(x => x.id === it.producto_id); if (p) p.stock = Math.max(0, p.stock - it.cant); total += it.cant * it.precio; costo += it.cant * ((p && p.costo) || 0); return { ...it, nombre: p ? p.nombre : it.nombre, costo: p ? p.costo : null }; });
      this._demo('productos_demo_v1', prods);
      const v = { id: nuevoToken(), creado: new Date().toISOString(), vendedor: 'Demo', metodo, total, costo_total: costo, items: its, cancelada: false };
      this._demo('ventas_demo_v1', [v, ...this._demo('ventas_demo_v1')]); return v;
    },
    async cancelarVenta(id) {
      revisar();
      if (sb) { const { data, error } = await sb.rpc('cancelar_venta', { p_id: id }); if (error) throw error; return data; }
      const vs = this._demo('ventas_demo_v1'), v = vs.find(x => x.id === id); if (!v || v.cancelada) return v;
      const prods = this._demo('productos_demo_v1'); v.items.forEach(it => { const p = prods.find(x => x.id === it.producto_id); if (p) p.stock += it.cant; });
      v.cancelada = true; v.cancelada_por = 'Demo'; this._demo('productos_demo_v1', prods); this._demo('ventas_demo_v1', vs); return v;
    },
    async porComprar() {
      revisar();
      if (sb) { const { data, error } = await sb.from('por_comprar').select('*').order('creado'); if (error) throw error; return data || []; }
      return this._demo('porcomprar_demo_v1');
    },
    async anotarCompra(r) {
      revisar();
      if (sb) { const { data, error } = await sb.from('por_comprar').insert(r).select().single(); if (error) throw error; return data; }
      const n = { ...r, id: nuevoToken(), creado: new Date().toISOString() }; this._demo('porcomprar_demo_v1', [...this._demo('porcomprar_demo_v1'), n]); return n;
    },
    async quitarCompra(id) {
      revisar();
      if (sb) { const { error } = await sb.from('por_comprar').delete().eq('id', id); if (error) throw error; return; }
      this._demo('porcomprar_demo_v1', this._demo('porcomprar_demo_v1').filter(x => x.id !== id));
    },

    // Consulta pública: folio + últimos 4 del celular, o el código secreto del QR
    async consultar(folio, tel, token) {
      revisar();
      folio = String(folio || '').trim().toUpperCase();
      if (sb) {
        const { data, error } = await sb.rpc('consultar_orden_v4', { p_folio: folio, p_tel: tel || '', p_token: token || '' });
        if (error) throw error; return (data && data[0]) || null;
      }
      const o = leer().find(x => x.folio === folio); if (!o) return null;
      const t = soloDigitos(tel);
      const ok = (token && o.token === token) || (t.length >= 4 && soloDigitos(o.telefono).slice(-4) === t.slice(-4));
      return ok ? publico(o) : null;
    },

    // El cliente acepta o rechaza el presupuesto
    async responderPresupuesto(folio, token, acepta) {
      revisar();
      if (sb) { const { data, error } = await sb.rpc('responder_presupuesto', { p_folio: folio, p_token: token, p_acepta: !!acepta }); if (error) throw error; return data; }
      const o = leer().find(x => x.folio === folio && x.token === token); if (!o) return 'no_encontrado';
      if (o.presupuesto_estado !== 'pendiente') return o.presupuesto_estado || 'sin_presupuesto';
      o.presupuesto_estado = acepta ? 'aceptado' : 'rechazado'; o.presupuesto_respuesta = new Date().toISOString();
      if (acepta) o.costo = o.presupuesto_monto;
      guardar(); return o.presupuesto_estado;
    },
  };
})();

// Reduce una foto antes de subirla (máx. 1280 px, JPEG)
async function comprimirFoto(file, max = 1280, calidad = 0.72) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = url; });
    const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return await new Promise(ok => c.toBlob(ok, 'image/jpeg', calidad));
  } finally { URL.revokeObjectURL(url); }
}

// ===== Logo del negocio (lo sube el taller en Ajustes; si no hay, se usan sus iniciales) =====
const LOGO = { url: null };
function inicialesNegocio() {
  return (CONFIG.NOMBRE_NEGOCIO || '').split(/\s+/).filter(w => w.length > 2).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '·';
}
function pintarLogo(root = document) {
  root.querySelectorAll('.ini').forEach(e => { if (!e.textContent) e.textContent = inicialesNegocio(); });
  if (!LOGO.url) return;
  root.querySelectorAll('[data-logo]').forEach(el => {
    if (el.dataset.puesto === LOGO.url) return;
    el.dataset.puesto = LOGO.url; el.classList.add('con-logo');
    const i = new Image(); i.src = LOGO.url; i.alt = CONFIG.NOMBRE_NEGOCIO; i.crossOrigin = 'anonymous';
    el.replaceChildren(i);
  });
}
async function cargarLogo(forzar) {
  pintarLogo();
  const u = Store.urlPublica('logo.png'); if (!u) return null;
  const src = u + '?v=' + (forzar ? Date.now() : Math.floor(Date.now() / 12e4));
  const ok = await new Promise(r => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => r(true); i.onerror = () => r(false); i.src = src; });
  LOGO.url = ok ? src : null; pintarLogo(); return LOGO.url;
}

// ===== Tema personalizable (color, tipografía, esquinas, bloques, barras, modo) =====
const TEMA_DEFECTO = { acento: '#e4651a', fuente: 'sistema', radio: 14, bloques: 'planos', barras: 'cristal', modo: 'auto' };
const FUENTES = {
  sistema: { n: 'Sistema', css: '-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, "Segoe UI", Roboto, sans-serif' },
  inter: { n: 'Inter', g: 'Inter' }, dmsans: { n: 'DM Sans', g: 'DM Sans' }, manrope: { n: 'Manrope', g: 'Manrope' },
  poppins: { n: 'Poppins', g: 'Poppins' }, montserrat: { n: 'Montserrat', g: 'Montserrat' }, nunito: { n: 'Nunito', g: 'Nunito' },
  outfit: { n: 'Outfit', g: 'Outfit' }, space: { n: 'Space Grotesk', g: 'Space Grotesk' },
};
const COLORES = [['Naranja', '#e4651a'], ['Rojo', '#d92d20'], ['Rosa', '#d6336c'], ['Morado', '#7048e8'], ['Azul', '#1c7ed6'], ['Turquesa', '#0c8599'], ['Verde', '#2b8a3e']];
function _hex(h) { h = String(h || '').replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join(''); const n = parseInt(h, 16); return isNaN(n) ? [228, 101, 26] : [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function _aHex(r) { return '#' + r.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join(''); }
function _lum(r) { const f = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r[0]) + 0.7152 * f(r[1]) + 0.0722 * f(r[2]); }
function _contraste(a, b) { const x = _lum(a), y = _lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
function _mezcla(a, b, t) { return a.map((v, i) => v + (b[i] - v) * t); }
// Ajusta el color hasta que se lea bien sobre el fondo indicado (WCAG AA 4.5:1)
function _legible(color, fondo, haciaNegro) {
  const c = _hex(color), f = _hex(fondo), dest = haciaNegro ? [0, 0, 0] : [255, 255, 255];
  for (let t = 0; t <= 1; t += 0.02) { const m = _mezcla(c, dest, t); if (_contraste(m, f) >= 4.5) return _aHex(m); }
  return _aHex(dest);
}
function colorTema(acento) {
  return {
    acento, acentoD: _aHex(_mezcla(_hex(acento), [255, 255, 255], 0.12)),
    btn: _legible(acento, '#ffffff', true),           // botón con texto blanco
    txtL: _legible(acento, '#f2f2f7', true),          // texto sobre fondo claro
    txtD: _legible(acento, '#1c1c1e', false),         // texto sobre fondo oscuro
  };
}
function aplicarTema(t) {
  t = { ...TEMA_DEFECTO, ...(t || {}) };
  const r = document.documentElement, k = colorTema(t.acento);
  r.style.setProperty('--acento', k.acento); r.style.setProperty('--acento-d', k.acentoD);
  r.style.setProperty('--acento-btn', k.btn); r.style.setProperty('--acento-txt-l', k.txtL); r.style.setProperty('--acento-txt-d', k.txtD);
  r.style.setProperty('--radio', Math.max(0, Math.min(28, Number(t.radio) || 0)) + 'px');
  const f = FUENTES[t.fuente] || FUENTES.sistema;
  if (f.g) {
    const id = 'fuente-' + t.fuente;
    if (!document.getElementById(id)) { const l = document.createElement('link'); l.id = id; l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(f.g)}:wght@400;500;600;700;800&display=swap`; document.head.append(l); }
    r.style.setProperty('--fuente', `"${f.g}", ${FUENTES.sistema.css}`);
  } else r.style.removeProperty('--fuente');
  r.dataset.bloques = ['planos', 'sombra', 'borde'].includes(t.bloques) ? t.bloques : 'planos';
  r.dataset.barras = ['cristal', 'sutil', 'solido'].includes(t.barras) ? t.barras : 'cristal';
  if (t.modo === 'claro' || t.modo === 'oscuro') r.dataset.tema = t.modo; else delete r.dataset.tema;
  let m = document.querySelector('meta[name="theme-color"]:not([media])');
  if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.append(m); }
  const oscuro = t.modo === 'oscuro' || (t.modo !== 'claro' && matchMedia('(prefers-color-scheme: dark)').matches);
  m.content = oscuro ? '#000000' : '#f2f2f7';
  return t;
}
const TEMA = { actual: { ...TEMA_DEFECTO } };
// Primero el guardado en este navegador (sin parpadeo), luego el del taller
try { const g = JSON.parse(localStorage.getItem('tema_v1') || 'null'); if (g) TEMA.actual = aplicarTema(g); } catch { }
async function cargarTema() {
  const u = Store.urlPublica('tema.json');
  if (!u) return TEMA.actual;
  try {
    const r = await fetch(u + '?v=' + Math.floor(Date.now() / 6e4), { cache: 'no-store' });
    if (r.ok) { TEMA.actual = aplicarTema(await r.json()); try { localStorage.setItem('tema_v1', JSON.stringify(TEMA.actual)); } catch { } }
  } catch { }
  return TEMA.actual;
}

// Días desde que el equipo quedó listo (para detectar equipos olvidados)
function diasListo(o) {
  if (o.estado !== 'listo') return 0;
  const h = (o.historial || []).filter(x => x.estado === 'listo').pop();
  const f = h ? h.fecha : o.actualizado;
  return Math.floor((Date.now() - new Date(f).getTime()) / 864e5);
}
const DIAS_OLVIDADO = 15;

// ===== Dibujo de equipos (vista trasera según la forma de sus cámaras) =====
let _idDisp = 0;
function dispositivoSVG(m, ancho = 56) {
  m = m || {}; const id = 'd' + (++_idDisp);
  const base = m.color || '#2c2c2e', rgb = _hex(base), claro = _lum(rgb) > 0.45;
  const modulo = _aHex(_mezcla(rgb, claro ? [0, 0, 0] : [255, 255, 255], claro ? 0.10 : 0.12));
  const borde = _aHex(_mezcla(rgb, [0, 0, 0], 0.25));
  const lente = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#16161a" stroke="${_aHex(_mezcla(rgb, [0, 0, 0], .45))}" stroke-width="1"/><circle cx="${x}" cy="${y}" r="${r * .55}" fill="#25252d"/><circle cx="${x - r * .3}" cy="${y - r * .3}" r="${r * .18}" fill="#fff" opacity=".55"/>`;
  const flash = (x, y) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#f3ead2" opacity=".9"/>`;
  const grad = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient></defs>`;
  if (m.tipo === 'laptop' || m.forma === 'laptop')
    return `<svg width="${ancho}" height="${ancho * .7}" viewBox="0 0 120 84" aria-hidden="true">${grad}<rect x="14" y="4" width="92" height="62" rx="6" fill="${borde}"/><rect x="19" y="9" width="82" height="52" rx="2" fill="#1d2430"/><rect x="19" y="9" width="82" height="52" rx="2" fill="url(#${id})"/><path d="M4 70h112l-6 10H10z" fill="${base}"/><path d="M4 70h112l-6 10H10z" fill="url(#${id})"/><rect x="50" y="70" width="20" height="3" rx="1.5" fill="${borde}"/></svg>`;
  if (m.tipo === 'tablet' || m.forma === 'tablet')
    return `<svg width="${ancho}" height="${ancho * 1.3}" viewBox="0 0 92 120" aria-hidden="true">${grad}<rect x="2" y="2" width="88" height="116" rx="9" fill="${base}" stroke="${borde}" stroke-width="1.5"/><rect x="2" y="2" width="88" height="116" rx="9" fill="url(#${id})"/>${lente(14, 14, 5)}</svg>`;
  let cam = '';
  switch (m.forma) {
    case 'iphone-pro': cam = `<rect x="6" y="6" width="27" height="27" rx="8" fill="${modulo}"/>${lente(14, 14, 5.2)}${lente(14, 26, 5.2)}${lente(25.5, 20, 5.2)}${flash(26, 10)}`; break;
    case 'iphone-diag': cam = `<rect x="6" y="6" width="24" height="24" rx="7" fill="${modulo}"/>${lente(13, 13, 4.8)}${lente(23, 23, 4.8)}${flash(24, 12)}`; break;
    case 'iphone-cuadro': cam = `<rect x="6" y="6" width="24" height="24" rx="7" fill="${modulo}"/>${lente(13, 13, 4.8)}${lente(13, 23.5, 4.8)}${flash(24, 13)}`; break;
    case 'iphone-16': cam = `<rect x="7" y="6" width="14" height="27" rx="7" fill="${modulo}"/>${lente(14, 13, 4.6)}${lente(14, 26, 4.6)}${flash(25, 12)}`; break;
    case 'iphone-vert': cam = `<rect x="7" y="6" width="13" height="25" rx="6.5" fill="${modulo}"/>${lente(13.5, 12.5, 4.3)}${lente(13.5, 24.5, 4.3)}${flash(24, 18)}`; break;
    case 'iphone-uno': cam = `${lente(13, 13, 5)}${flash(22, 12)}`; break;
    case 'samsung-a': cam = `${lente(12, 12, 4.6)}${lente(12, 24, 4.6)}${lente(12, 36, 4.6)}${flash(21, 12)}`; break;
    case 'samsung-s': cam = `${lente(12, 12, 5.2)}${lente(12, 25, 5.2)}${lente(12, 38, 5.2)}${flash(22, 12)}`; break;
    case 'moto-cuadro': cam = `<rect x="6" y="6" width="25" height="25" rx="6" fill="${modulo}"/>${lente(13.5, 13.5, 5)}${lente(13.5, 24.5, 4)}${lente(24, 13.5, 3)}${flash(24, 23)}`; break;
    case 'xiaomi': cam = `<rect x="6" y="6" width="21" height="34" rx="6" fill="${modulo}"/>${lente(16.5, 14, 5.2)}${lente(16.5, 27, 4.6)}${flash(16.5, 36)}`; break;
    case 'isla': cam = `<circle cx="20" cy="20" r="14" fill="${modulo}"/>${lente(14.5, 20, 4.8)}${lente(25.5, 20, 4.8)}${flash(20, 29)}`; break;
    default: cam = `${lente(12, 12, 4.6)}${lente(12, 24, 4.6)}${flash(21, 12)}`;
  }
  return `<svg width="${ancho}" height="${ancho * 2}" viewBox="0 0 60 120" aria-hidden="true">${grad}<rect x="1.5" y="1.5" width="57" height="117" rx="10" fill="${base}" stroke="${borde}" stroke-width="1.5"/><rect x="1.5" y="1.5" width="57" height="117" rx="10" fill="url(#${id})"/>${cam}</svg>`;
}
// Imagen del modelo: foto subida por el taller o dibujo
function imagenModelo(m, ancho = 56) {
  if (m && m.imagen) return `<img src="${esc(Store.urlPublica(m.imagen))}" alt="" style="width:${ancho}px;height:${ancho * 2}px;object-fit:contain" loading="lazy">`;
  return dispositivoSVG(m, ancho);
}

// Catálogo de muestra para el modo demo (en la base de datos real vive en la tabla modelos)
const MODELOS_DEMO = [
  ['Apple','iPhone 16 Pro Max','iphone-pro','#c9b8a3'],['Apple','iPhone 16','iphone-16','#a9c6dc'],['Apple','iPhone 15','iphone-diag','#f2d7da'],['Apple','iPhone 14 Pro','iphone-pro','#f0e3c8'],
  ['Apple','iPhone 13','iphone-diag','#e8c6cf'],['Apple','iPhone 12','iphone-cuadro','#3b4b66'],['Apple','iPhone 11','iphone-cuadro','#e9e1f1'],['Apple','iPhone XR','iphone-uno','#d6402f'],
  ['Samsung','Galaxy S24 Ultra','samsung-s','#5a5a5f'],['Samsung','Galaxy A55','samsung-a','#c7d6ea'],['Samsung','Galaxy A15','samsung-a','#2f3f5c'],['Samsung','Galaxy A54','samsung-a','#d7e8c6'],
  ['Motorola','Moto G84','moto-cuadro','#a3263a'],['Motorola','Moto G54','moto-cuadro','#1e3a5f'],['Motorola','Moto G24','moto-cuadro','#c9c3d9'],
  ['Xiaomi','Redmi Note 13','xiaomi','#c9e0e0'],['Xiaomi','Redmi 12','xiaomi','#bcc4cf'],['Xiaomi','POCO X6 Pro','xiaomi','#f2c94c'],
  ['OPPO','A79','isla','#3c5c4a'],['Honor','Magic 6 Lite','isla','#e07b39'],['Huawei','nova 12i','isla','#e6e1ef'],
].map(([marca, modelo, forma, color], i) => ({ id: 'demo' + i, marca, modelo, forma, color, tipo: 'celular', orden: i }))
 .concat([{ id: 'demot', marca: 'Apple', modelo: 'iPad (10.ª gen.)', tipo: 'tablet', forma: 'tablet', color: '#9bb6d3', orden: 50 }, { id: 'demol', marca: 'Computadora', modelo: 'Laptop', tipo: 'laptop', forma: 'laptop', color: '#9a9aa0', orden: 60 }]);
