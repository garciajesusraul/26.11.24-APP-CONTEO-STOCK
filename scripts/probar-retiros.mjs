// Prepara la base para probar la pantalla RETIROS-INGRESOS en local.
//   node scripts/probar-retiros.mjs activar
//   node scripts/probar-retiros.mjs restaurar
// Guarda el estado previo en backup/estado-previa-prueba.json
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';

const BASE = 'https://uwsrekhbcpccutipuwiz.supabase.co';
const KEY = 'sb_publishable_g7X-YgQ5ft30MqJwM5MK8w_sIzwlsU2';
const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' };

const accion = process.argv[2] ?? 'activar';
const RUTA = 'backup/estado-previa-prueba.json';

if (accion === 'activar') {
  mkdirSync('backup', { recursive: true });
  // 1. Guardar cómo está ahora
  const opc = await (await fetch(`${BASE}/rest/v1/opciones?select=*`, { headers: H })).json();
  const us = await (await fetch(`${BASE}/rest/v1/usuarios?select=id,nombre,entra,carga_conteo,edita,retira,es_admin`, { headers: H })).json();
  const previo = { opciones: opc[0], usuarios: us, fecha: new Date().toISOString() };
  writeFileSync(RUTA, JSON.stringify(previo, null, 2), 'utf8');
  console.log('Estado previo guardado:', RUTA);
  console.log('  modo:', previo.opciones.modo, '| conteo_cerrado:', previo.opciones.conteo_cerrado);

  // 2. Cerrar el conteo y pasar a modo RETIROS (con el preset de permisos)
  const r1 = await fetch(`${BASE}/rest/v1/opciones?id=eq.1`, {
    method: 'PATCH',
    headers: { ...H, Prefer: 'return=representation' },
    body: JSON.stringify({
      modo: 'RETIROS',
      conteo_cerrado: true,
      cerrado_por: 'PRUEBA LOCAL',
      cerrado_en: new Date().toISOString(),
      preset_0712_aplicado: true,
    }),
  });
  console.log('  opciones ->', r1.status);

  const r2 = await fetch(`${BASE}/rest/v1/usuarios`, {
    method: 'PATCH',
    headers: { ...H, Prefer: 'return=representation' },
    body: JSON.stringify({
      entra: false,
      carga_conteo: false,
      edita: false,
      retira: false,
    }),
  });
  console.log('  todos sin permiso ->', r2.status);

  for (const [nombre, perm] of [
    ['Raúl', { entra: true, carga_conteo: true, edita: true, retira: true }],
    ['Nicolás', { entra: true, carga_conteo: false, edita: false, retira: true }],
    ['Marco', { entra: true, carga_conteo: true, edita: true, retira: false }],
    ['Martín', { entra: true, carga_conteo: true, edita: true, retira: false }],
    ['Claudia', { entra: true, carga_conteo: true, edita: true, retira: false }],
  ]) {
    const r = await fetch(`${BASE}/rest/v1/usuarios?nombre=eq.${encodeURIComponent(nombre)}`, {
      method: 'PATCH',
      headers: { ...H, Prefer: 'return=representation' },
      body: JSON.stringify(perm),
    });
    console.log(`  ${nombre} ->`, r.status, JSON.stringify(perm));
  }
  console.log('\nListo. Modo RETIROS activo para probar.');
} else if (accion === 'restaurar') {
  if (!existsSync(RUTA)) {
    console.log('No hay estado previo guardado. Nada que restaurar.');
    process.exit(0);
  }
  const previo = JSON.parse(readFileSync(RUTA, 'utf8'));
  await fetch(`${BASE}/rest/v1/opciones?id=eq.1`, {
    method: 'PATCH',
    headers: { ...H, Prefer: 'return=representation' },
    body: JSON.stringify({
      modo: previo.opciones.modo,
      conteo_cerrado: previo.opciones.conteo_cerrado,
      cerrado_por: previo.opciones.cerrado_por,
      cerrado_en: previo.opciones.cerrado_en,
      preset_0712_aplicado: previo.opciones.preset_0712_aplicado,
      app_bloqueada: previo.opciones.app_bloqueada,
    }),
  });
  for (const u of previo.usuarios) {
    await fetch(`${BASE}/rest/v1/usuarios?id=eq.${u.id}`, {
      method: 'PATCH',
      headers: { ...H, Prefer: 'return=representation' },
      body: JSON.stringify({
        entra: u.entra,
        carga_conteo: u.carga_conteo,
        edita: u.edita,
        retira: u.retira,
        es_admin: u.es_admin,
      }),
    });
  }
  console.log('Estado restaurado como estaba antes de la prueba.');
} else {
  console.log('Uso: node scripts/probar-retiros.mjs activar|restaurar');
}