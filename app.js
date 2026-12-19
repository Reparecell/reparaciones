// ===== Lógica compartida (panel del taller y página del cliente) =====

const ESTADOS = [
  { id: 'recibido',        nombre: 'Recibido',              icono: '📥', desc: 'Ya tenemos tu equipo. Está en fila para revisarse.' },
  { id: 'diagnostico',     nombre: 'En revisión',           icono: '🔍', desc: 'El técnico está revisando qué tiene tu equipo.' },
  { id: 'esperando_pieza', nombre: 'Esperando refacción',   icono: '📦', desc: 'Pedimos la pieza que necesita. En cuanto llegue seguimos.' },
  { id: 'reparando',       nombre: 'En reparación',         icono: '🔧', desc: 'Ya lo estamos componiendo.' },
  { id: 'listo',           nombre: '¡Listo para recoger!',  icono: '✅', desc: 'Tu equipo está terminado. Ya puedes pasar por él.' },
  { id: 'entregado',       nombre: 'Entregado',             icono: '🤝', desc: 'El equipo ya fue entregado. ¡Gracias por tu confianza!' },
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
  const publico = o => ({ folio: o.folio, equipo: o.equipo, estado: o.estado, nota_cliente: o.nota_cliente, costo: o.costo, anticipo: o.anticipo, creado: o.creado, actualizado: o.actualizado, historial: o.historial, nombre: (o.cliente || '').trim().split(/\s+/)[0] });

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
          const n = { id: (crypto.randomUUID ? crypto.randomUUID() : nuevoToken()), ...fila, creado: ahora, actualizado: ahora, historial: [{ estado: fila.estado, fecha: ahora }] };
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
      if (cambios.estado && cambios.estado !== o.estado) o.historial = [...(o.historial || []), { estado: cambios.estado, fecha: ahora }];
      Object.assign(o, cambios, { actualizado: ahora }); guardar(); return { ...o };
    },

    async eliminar(id) {
      revisar();
      if (sb) { const { error } = await sb.from('ordenes').delete().eq('id', id); if (error) throw error; return; }
      memoria = leer().filter(x => x.id !== id); guardar();
    },

    // Consulta pública: folio + últimos 4 del celular, o el código secreto del QR
    async consultar(folio, tel, token) {
      revisar();
      folio = String(folio || '').trim().toUpperCase();
      if (sb) {
        const { data, error } = await sb.rpc('consultar_orden', { p_folio: folio, p_tel: tel || '', p_token: token || '' });
        if (error) throw error; return (data && data[0]) || null;
      }
      const o = leer().find(x => x.folio === folio); if (!o) return null;
      const t = soloDigitos(tel);
      const ok = (token && o.token === token) || (t.length >= 4 && soloDigitos(o.telefono).slice(-4) === t.slice(-4));
      return ok ? publico(o) : null;
    },
  };
})();
