#!/usr/bin/env node
/**
 * 26.11 APP CONTEO STOCK
 * Importa a Supabase el catálogo de artículos y la lista de sustituciones.
 *
 * Se corre UNA VEZ, desde una compu, después de crear las tablas con
 * 04-supabase-schema.sql. No lo usa la app: no hay botón para esto.
 *
 * Uso (Windows PowerShell):
 *   node 05-importar-catalogos.mjs
 *
 * Variables opcionales:
 *   SUPABASE_URL   (por defecto el proyecto del cliente)
 *   SUPABASE_KEY   (por defecto la publishable key)
 */

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://uwsrekhbcpccutipuwiz.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_KEY || 'sb_publishable_g7X-YgQ5ft30MqJwM5MK8w_sIzwlsU2';

const URL_CATALOGO =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vQlcaOSnbnWlY_UPLuJhNndBcPJACLqnGn2-DQzLP2FCexRxiwOWrl2pZ3BUk373ii14nl2mQYylzqq/pub?gid=1857939394&single=true&output=csv';
const URL_SUSTITUCIONES =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vR3B6gGC0VMGI7vluTQnCKwIfuAAx0ma1hYw36ZgWAVCCugL-gjRShmLFybO7lP220OvsbXd34laceR/pub?output=csv';

const LOTE = 500;
const REINTENTOS = 3;

// ---------------------------------------------------------------------------
// CSV parser mínimo pero correcto (comillas, comas y saltos dentro de comillas)
// ---------------------------------------------------------------------------
function parseCSV(texto) {
  const filas = [];
  let fila = [];
  let campo = '';
  let entreComillas = false;

  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];

    if (entreComillas) {
      if (c === '"') {
        if (texto[i + 1] === '"') { campo += '"'; i++; }
        else entreComillas = false;
      } else {
        campo += c;
      }
      continue;
    }

    if (c === '"') { entreComillas = true; continue; }
    if (c === ',') { fila.push(campo); campo = ''; continue; }
    if (c === '\r') continue;
    if (c === '\n') { fila.push(campo); filas.push(fila); fila = []; campo = ''; continue; }
    campo += c;
  }

  if (campo !== '' || fila.length > 0) { fila.push(campo); filas.push(fila); }
  return filas;
}

// Misma normalización que la app y que fn_norm_codigo()
function normalizarCodigo(txt) {
  return String(txt || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 30);
}
const clave = (txt) => normalizarCodigo(txt).replace(/ /g, '');

// ---------------------------------------------------------------------------
// Upsert por lotes contra PostgREST
// ---------------------------------------------------------------------------
async function upsertLote(tabla, filas, onConflict) {
  const url = `${SUPABASE_URL}/rest/v1/${tabla}?on_conflict=${onConflict}`;
  let ultimoError = '';

  for (let intento = 1; intento <= REINTENTOS; intento++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify(filas),
      });

      if (res.ok) return;

      ultimoError = `${res.status} ${await res.text()}`;
      // 409 = choque de duplicados, se reintenta con merge. El resto, también.
    } catch (e) {
      ultimoError = String(e);
    }

    await new Promise((r) => setTimeout(r, 800 * intento));
  }

  throw new Error(`Falló el lote en ${tabla}: ${ultimoError}`);
}

async function importar(tabla, registros, onConflict) {
  const total = registros.length;
  const lotes = Math.ceil(total / LOTE);
  console.log(`\n→ ${tabla}: ${total.toLocaleString('es-AR')} filas (${lotes} lotes)`);
  const arranque = Date.now();

  for (let i = 0; i < lotes; i++) {
    const desde = i * LOTE;
    const lote = registros.slice(desde, desde + LOTE);
    await upsertLote(tabla, lote, onConflict);

    if (i % 10 === 0 || i === lotes - 1) {
      const hechas = Math.min(total, (i + 1) * LOTE);
      const pct = Math.round((hechas / total) * 100);
      const seg = Math.max(1, Math.round((Date.now() - arranque) / 1000));
      process.stdout.write(`   ${hechas.toLocaleString('es-AR')} / ${total.toLocaleString('es-AR')} (${pct}%) · ${seg}s\n`);
    }
  }
}

async function contar(tabla) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${tabla}?select=codigo_key`, {
    method: 'HEAD',
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      Prefer: 'count=exact',
      Range: '0-0',
    },
  });
  const rango = res.headers.get('content-range') || '';
  const total = rango.split('/')[1];
  return total ? Number(total) : NaN;
}

// ---------------------------------------------------------------------------
async function main() {
  console.log('26.11 APP CONTEO STOCK · importación de catálogos');
  console.log(`Proyecto: ${SUPABASE_URL}`);

  // 1. Catálogo
  console.log('\n1/2 Descargando catálogo de artículos…');
  const csvCat = await (await fetch(URL_CATALOGO)).text();
  const filasCat = parseCSV(csvCat);
  const encCat = filasCat.shift(); // ARTICULO,DESCRIPCION,...
  console.log(`   Encabezado: ${encCat.slice(0, 2).join(' | ')}`);

  const vistos = new Set();
  const articulos = [];
  for (const f of filasCat) {
    const codigoOriginal = (f[0] || '').trim();
    if (!codigoOriginal) continue;

    const k = clave(codigoOriginal);
    if (!k || vistos.has(k)) continue; // el sheet verificado no tiene duplicados
    vistos.add(k);

    const descripcion = (f[1] || '').trim();
    articulos.push({
      codigo_key: k,
      codigo: normalizarCodigo(codigoOriginal) || codigoOriginal,
      descripcion: descripcion || null,
      actualizado_en: new Date().toISOString(),
    });
  }
  console.log(`   Artículos válidos: ${articulos.length.toLocaleString('es-AR')} (descartados: ${filasCat.length - articulos.length})`);

  await importar('articulos', articulos, 'codigo_key');

  // 2. Sustituciones
  console.log('\n2/2 Descargando sustituciones…');
  const csvSus = await (await fetch(URL_SUSTITUCIONES)).text();
  const filasSus = parseCSV(csvSus);
  filasSus.shift(); // OLD_SUBSTITUTION_PNO

  const vistosSus = new Set();
  const sustituciones = [];
  for (const f of filasSus) {
    const codigo = (f[0] || '').trim();
    if (!codigo) continue;
    const k = clave(codigo);
    if (!k || vistosSus.has(k)) continue;
    vistosSus.add(k);
    sustituciones.push({ codigo_key: k, actualizado_en: new Date().toISOString() });
  }
  console.log(`   Códigos válidos: ${sustituciones.length.toLocaleString('es-AR')}`);

  await importar('sustituciones', sustituciones, 'codigo_key');

  // 3. Verificación
  console.log('\n3/3 Verificando en Supabase…');
  const [nArt, nSus] = await Promise.all([contar('articulos'), contar('sustituciones')]);
  console.log(`   articulos:     ${Number.isNaN(nArt) ? '?' : nArt.toLocaleString('es-AR')}`);
  console.log(`   sustituciones: ${Number.isNaN(nSus) ? '?' : nSus.toLocaleString('es-AR')}`);

  if (nArt < articulos.length * 0.99) {
    console.error('\nATENCIÓN: el conteo no coincide. Revisar permisos (RLS) de la tabla articulos.');
    process.exitCode = 1;
    return;
  }

  console.log('\nListo. El catálogo ya está dentro de Supabase y la app lo usa sin tocar Google.');
}

main().catch((e) => {
  console.error('\nERROR:', e.message);
  process.exitCode = 1;
});
