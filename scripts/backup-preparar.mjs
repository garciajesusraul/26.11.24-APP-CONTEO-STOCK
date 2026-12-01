// Backup previo a los cambios: baja los registros y revisa qué hay en la base.
// Uso: node scripts/backup-preparar.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { SUPABASE_URL } from '../src/lib/supabase.ts';

const KEY = 'sb_publishable_g7X-YgQ5ft30MqJwM5MK8w_sIzwlsU2';
const BASE = SUPABASE_URL;

async function contar(tabla) {
  const r = await fetch(`${BASE}/rest/v1/${tabla}?select=*&limit=1`, {
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, Prefer: 'count=exact', Range: '0-0' },
  });
  const rango = r.headers.get('content-range');
  return rango ? Number(rango.split('/')[1]) : null;
}

async function traerTodos(tabla) {
  const todos = [];
  let desde = 0;
  const paso = 500;
  while (true) {
    const r = await fetch(`${BASE}/rest/v1/${tabla}?select=*&order=creado_en.asc`, {
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, Range: `${desde}-${desde + paso - 1}` },
    });
    if (!r.ok) throw new Error(`${tabla}: ${r.status} ${await r.text()}`);
    const lote = await r.json();
    todos.push(...lote);
    if (lote.length < paso) break;
    desde += paso;
  }
  return todos;
}

const tablas = ['registros', 'fotos', 'usuarios', 'movimientos', 'favoritos', 'personas_retira', 'opciones', 'articulos', 'nombres_sp', 'sustituciones'];

console.log('--- Conteo por tabla ---');
for (const t of tablas) {
  try {
    console.log(`${t}: ${await contar(t)}`);
  } catch {
    console.log(`${t}: (no existe o error)`);
  }
}

mkdirSync('backup', { recursive: true });
const registros = await traerTodos('registros');
const fotos = await traerTodos('fotos');
const usuarios = await traerTodos('usuarios');

const datos = {
  fecha: new Date().toISOString(),
  registros,
  fotos,
  usuarios,
};
writeFileSync('backup/backup-registros.json', JSON.stringify(datos, null, 2), 'utf8');
console.log(`\nBackup guardado: ${registros.length} registros, ${fotos.length} fotos, ${usuarios.length} usuarios.`);