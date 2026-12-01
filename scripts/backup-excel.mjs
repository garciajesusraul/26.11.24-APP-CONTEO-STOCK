// Backup en CSV de los registros actuales (antes de tocar la base).
// Uso: node scripts/backup-excel.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const d = JSON.parse(readFileSync('backup/backup-registros.json', 'utf8'));

const esc = (v) => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const lineas = [];
lineas.push([
  'FECHA', 'HORA', 'USUARIO', 'CODIGO', 'DESCRIPCION AUTOMATICA', 'DESCRIPCION MANUAL',
  'CANTIDAD', 'CANTIDAD INICIAL', 'SUMADO', 'DETALLE SUMAS', 'SECTOR', 'COLUMNA', 'FILA',
  'CASILLERO', 'POSICION', 'SUSTITUCION', 'CANT. FOTOS',
].map(esc).join(','));

for (const r of d.registros) {
  const fotos = d.fotos.filter((f) => f.registro_id === r.id).length;
  const sumas = r.sumas ?? [];
  lineas.push([
    r.creado_en, r.creado_en, r.usuario, r.codigo, r.descripcion_auto, r.descripcion_manual,
    r.cantidad, r.cantidad_inicial,
    sumas.reduce((a, s) => a + (s.cantidad || 0), 0),
    sumas.map((s) => `+${s.cantidad} ${s.usuario} ${s.fecha}`).join(' | '),
    r.sector, r.columna, r.fila, r.casillero, r.posicion,
    r.tiene_sustitucion ? 'SI' : 'NO', fotos,
  ].map(esc).join(','));
}

writeFileSync('backup/backup-registros.csv', lineas.join('\r\n'), 'utf8');

const fotosLineas = ['REGISTRO ID,STORAGE PATH,ORDEN'];
for (const f of d.fotos) {
  fotosLineas.push(`${f.registro_id},${esc(f.storage_path)},${f.orden}`);
}
writeFileSync('backup/backup-fotos.csv', fotosLineas.join('\r\n'), 'utf8');

console.log(`CSV de backup guardado: backup/backup-registros.csv (${d.registros.length} registros) y backup/backup-fotos.csv (${d.fotos.length} fotos)`);