// Verifica que el SQL de retiros quedó bien en Supabase.
// Uso: node scripts/verificar-sql.mjs
const BASE = 'https://uwsrekhbcpccutipuwiz.supabase.co';
const KEY = 'sb_publishable_g7X-YgQ5ft30MqJwM5MK8w_sIzwlsU2';
const H = { apikey: KEY, Authorization: `Bearer ${KEY}` };

async function get(path) {
  const r = await fetch(`${BASE}/rest/v1/${path}`, { headers: H });
  const txt = await r.text();
  let data;
  try { data = JSON.parse(txt); } catch { data = txt.slice(0, 200); }
  return { ok: r.ok, status: r.status, data };
}

async function rpc(nombre, body = {}) {
  const r = await fetch(`${BASE}/rest/v1/rpc/${nombre}`, {
    method: 'POST',
    headers: { ...H, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const txt = await r.text();
  let data;
  try { data = JSON.parse(txt); } catch { data = txt.slice(0, 300); }
  return { ok: r.ok, status: r.status, data };
}

console.log('=== TABLAS NUEVAS ===');
for (const t of ['movimientos', 'favoritos', 'personas_retira', 'opciones']) {
  const r = await get(`${t}?select=*&limit=3`);
  const n = Array.isArray(r.data) ? r.data.length : '?';
  console.log(`${r.ok ? 'OK ' : 'FALLA'} ${t}: ${r.status} -> ${n} filas`, r.ok ? '' : JSON.stringify(r.data).slice(0, 200));
}

console.log('\n=== COLUMNAS NUEVAS ===');
for (const [tabla, col] of [['usuarios', 'entra'], ['usuarios', 'es_admin'], ['registros', 'origen']]) {
  const r = await get(`${tabla}?select=${col}&limit=2`);
  console.log(`${r.ok ? 'OK ' : 'FALLA'} ${tabla}.${col}: ${r.status}`, r.ok ? JSON.stringify(r.data) : JSON.stringify(r.data).slice(0, 150));
}

console.log('\n=== CONTENIDO SEMILLA ===');
const fav = await get('favoritos?select=categoria,etiqueta,codigo_key&order=categoria,orden');
console.log('favoritos:', Array.isArray(fav.data) ? fav.data.length : JSON.stringify(fav.data).slice(0, 200));
const per = await get('personas_retira?select=nombre,orden&order=orden');
console.log('personas_retira:', Array.isArray(per.data) ? per.data.map((p) => p.nombre).join(', ') : JSON.stringify(per.data).slice(0, 200));
const opc = await get('opciones?select=*');
console.log('opciones:', JSON.stringify(opc.data));

console.log('\n=== FUNCIONES ===');
const estado = await rpc('fn_app_estado');
console.log('fn_app_estado:', estado.status, JSON.stringify(estado.data));
const stock = await rpc('fn_stock_codigo', { p_codigo: '90915-YZZD2' });
console.log('fn_stock_codigo(90915-YZZD2):', stock.status, JSON.stringify(stock.data));
const resumen = await rpc('fn_resumen_stock');
console.log('fn_resumen_stock:', resumen.status, Array.isArray(resumen.data) ? `${resumen.data.length} artículos` : JSON.stringify(resumen.data).slice(0, 300));
const permisos = await rpc('fn_permisos_usuario', { p_nombre: 'Raúl' });
console.log('fn_permisos_usuario(Raúl):', permisos.status, JSON.stringify(permisos.data));