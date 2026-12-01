import type { Registro } from './tipos';
import { SUPABASE_URL } from './supabase';
import { soloFecha, soloHora, ubicacionTexto } from './texto';

export interface FilaExcel {
  fecha: string;
  hora: string;
  usuario: string;
  codigo: string;
  descripcion_auto: string;
  descripcion_manual: string;
  cantidad: number;
  cantidad_inicial: number;
  sumado: number;
  detalle_sumas: string;
  sector: string;
  columna: number | null;
  fila: number | null;
  casillero: number | null;
  posicion: string | null;
  ubicacion: string;
  sustitucion: string;
  cant_fotos: number;
  _fotosPaths: string[];
}

/** Cantidad de columnas de foto: la mayor cantidad de fotos de un artículo (mínimo 6). */
function columnasDeFotos(registros: Registro[]): number {
  let max = 6;
  for (const r of registros) {
    const n = (r.fotos ?? []).length;
    if (n > max) max = n;
  }
  return max;
}

export async function generarExcelConFotos(registros: Registro[]): Promise<Blob> {
  const numFotos = columnasDeFotos(registros);

  const filas: FilaExcel[] = registros.map((r) => {
    const sumas = r.sumas ?? [];
    const totalSumado = sumas.reduce((acc, s) => acc + (s.cantidad || 0), 0);
    const detalle = sumas
      .map((s) => `+${s.cantidad} ${s.usuario} ${soloFecha(s.fecha)} ${soloHora(s.fecha)}`)
      .join(' · ');
    return {
      fecha: soloFecha(r.creado_en),
      hora: soloHora(r.creado_en),
      usuario: r.usuario,
      codigo: r.codigo,
      descripcion_auto: r.descripcion_auto ?? '',
      descripcion_manual: r.descripcion_manual ?? '',
      cantidad: r.cantidad,
      cantidad_inicial: r.cantidad_inicial,
      sumado: totalSumado,
      detalle_sumas: detalle,
      sector: r.sector === 'ESCOBILLAS' ? 'SECTOR ESCOBILLAS' : r.sector === 'E' ? 'SECTOR E (CLIPS)' : `SECTOR ${r.sector}`,
      columna: r.columna,
      fila: r.fila,
      casillero: r.casillero,
      posicion: r.posicion ?? '',
      ubicacion: ubicacionTexto(r),
      sustitucion: r.tiene_sustitucion ? 'SI' : 'NO',
      cant_fotos: (r.fotos ?? []).length,
      _fotosPaths: ((r.fotos ?? []) as Array<{ storage_path: string }>).map((f) => f.storage_path),
    };
  });

  const wb = new ExcelJS.Workbook();
  wb.creator = '26.11 APP CONTEO STOCK';
  wb.lastModifiedBy = '26.11 APP CONTEO STOCK';
  wb.created = new Date();
  wb.modified = new Date();

  // ---- Única hoja: Conteo (las fotos van adentro, como imágenes) ----
  const ws1 = wb.addWorksheet('Conteo');
  ws1.properties.defaultColWidth = 14;
  ws1.views = [{ freezePanes: 'A2' }];

  const headersBase = [
    'FECHA', 'HORA', 'USUARIO', 'CODIGO', 'DESCRIPCION AUTOMATICA', 'DESCRIPCION MANUAL',
    'CANTIDAD', 'CANTIDAD INICIAL', 'SUMADO', 'DETALLE DE SUMAS', 'SECTOR', 'COLUMNA',
    'FILA', 'CASILLERO', 'POSICION', 'UBICACION', 'SUSTITUCION',
  ];
  const headersFotos = Array.from({ length: numFotos }, (_, i) => `FOTO ${i + 1}`);
  const headers1 = [...headersBase, 'CANT. FOTOS', ...headersFotos];

  ws1.addRow(headers1);
  ws1.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws1.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1565C0' } };
  ws1.getRow(1).alignment = { horizontal: 'center', vertical: 'center' };
  ws1.getRow(1).height = 24;

  const anchosBase = [12, 10, 14, 16, 22, 22, 10, 12, 8, 30, 14, 9, 8, 11, 10, 26, 12];
  headers1.forEach((_, i) => {
    ws1.getColumn(i + 1).width = i < anchosBase.length ? anchosBase[i] : i === anchosBase.length ? 11 : 13;
  });

  // Primera columna de fotos (base 0): después de los 17 campos + CANT. FOTOS
  const colPrimeraFoto = headersBase.length + 1;

  let filaExcel = 2;
  for (const f of filas) {
    const row = ws1.addRow([
      f.fecha, f.hora, f.usuario, f.codigo, f.descripcion_auto, f.descripcion_manual,
      f.cantidad, f.cantidad_inicial, f.sumado, f.detalle_sumas, f.sector, f.columna ?? '',
      f.fila ?? '', f.casillero ?? '', f.posicion ?? '', f.ubicacion, f.sustitucion,
      f.cant_fotos,
      ...Array.from({ length: numFotos }, () => ''),
    ]);
    row.height = 70;

    // Una imagen por foto, dentro de su celda (sin texto de ruta)
    for (let i = 0; i < f._fotosPaths.length; i++) {
      const url = `${SUPABASE_URL}/storage/v1/object/public/fotos/${f._fotosPaths[i]}`;
      try {
        const resp = await fetch(url);
        if (!resp.ok) continue;
        const ab = await resp.arrayBuffer();
        const imageId = wb.addImage({
          buffer: new Uint8Array(ab),
          extension: 'jpeg',
        } as any);
        ws1.addImage(imageId, {
          tl: { col: colPrimeraFoto + i, row: filaExcel - 1 },
          ext: { width: 78, height: 78 },
          editAs: 'oneCell',
        } as any);
      } catch {
        // si falla una foto, esa celda queda vacía pero el Excel sigue
      }
    }
    filaExcel++;
  }

  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

/** Abre la hoja de compartir del celular con el Excel adjunto. Devuelve true si se pudo. */
export async function compartirArchivo(blob: Blob, nombre: string): Promise<boolean> {
  if (typeof navigator === 'undefined' || !(navigator as any).share) return false;
  try {
    const archivo = new File([blob], nombre, { type: blob.type });
    await (navigator as any).share({ files: [archivo], title: 'Conteo Stock', text: 'Conteo de stock' });
    return true;
  } catch {
    return false;
  }
}

/** Exportar a Excel: siempre descarga el archivo al celular. */
export async function compartirExcel(blob: Blob, nombre: string): Promise<void> {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
