// Importa los artículos alternativos TOYAKO desde el Excel a Supabase.
// Uso: node scripts/importar-toyako.mjs
import ExcelJS from 'exceljs';

const BASE = 'https://uwsrekhbcpccutipuwiz.supabase.co';
const KEY = 'sb_publishable_g7X-YgQ5ft30MqJwM5MK8w_sIzwlsU2';
const RUTA = 'Otra fuente de nombres/nombres toyako.xlsx';

/** Normaliza igual que fn_norm_codigo: mayúsculas, sin tildes, sin símbolos. */
function key(txt) {
  return (txt ?? '')
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function main() {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(RUTA);
  const ws = wb.worksheets[0];

  const vistos = new Set();
  const filas = [];
  ws.eachRow((fila, nro) => {
    if (nro === 1) return; // encabezado
    const codigo = (fila.getCell(1).value ?? '').toString().trim();
    const nombre = (fila.getCell(2).value ?? '').toString().trim();
    if (!codigo) return;
    const k = key(codigo).replace(/ /g, '');
    if (!k || vistos.has(k)) return;
    vistos.add(k);
    filas.push({ codigo_key: k, codigo, nombre });
  });

  console.log(`Artículos leídos del Excel: ${filas.length} (sin repetidos)`);

  // Se suben en lotes de 500
  const paso = 500;
  let subidos = 0;
  for (let i = 0; i < filas.length; i += paso) {
    const lote = filas.slice(i, i + paso);
    const r = await fetch(`${BASE}/rest/v1/toyako`, {
      method: 'POST',
      headers: {
        apikey: KEY,
        Authorization: `Bearer ${KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify(lote),
    });
    if (!r.ok) {
      console.error(`Error en el lote ${i / paso + 1}:`, r.status, await r.text());
      process.exit(1);
    }
    subidos += lote.length;
    console.log(`  subidos ${subidos} de ${filas.length}`);
  }

  console.log(`\nListo. Total en la tabla toyako: ${filas.length}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});