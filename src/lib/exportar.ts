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
  archivos: string;
  _fotosPaths: string[];
}

export async function generarExcelConFotos(registros: Registro[]): Promise<Blob> {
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
      archivos: ((r.fotos ?? []) as Array<{ storage_path: string }>).map((f) => f.storage_path).join('; '),
      _fotosPaths: ((r.fotos ?? []) as Array<{ storage_path: string }>).map((f) => f.storage_path),
    };
  });

  const wb = new ExcelJS.Workbook();
  wb.creator = '26.11 APP CONTEO STOCK';
  wb.lastModifiedBy = '26.11 APP CONTEO STOCK';
  wb.created = new Date();
  wb.modified = new Date();

  // ---- Hoja 1: Conteo ----
  const ws1 = wb.addWorksheet('Conteo');
  ws1.properties.defaultColWidth = 14;
  ws1.views = [{ freezePanes: 'A2' }];

  const headers1 = [
    'FECHA', 'HORA', 'USUARIO', 'CODIGO', 'DESCRIPCION AUTOMATICA', 'DESCRIPCION MANUAL',
    'CANTIDAD', 'CANTIDAD INICIAL', 'SUMADO', 'DETALLE DE SUMAS', 'SECTOR', 'COLUMNA',
    'FILA', 'CASILLERO', 'POSICION', 'UBICACION', 'SUSTITUCION', 'FOTO 1', 'CANT. FOTOS', 'ARCHIVOS',
  ];
  ws1.addRow(headers1);
  ws1.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws1.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1565C0' } };
  ws1.getRow(1).alignment = { horizontal: 'center', vertical: 'center' };
  ws1.getRow(1).height = 24;

  const anchos1 = [12, 10, 14, 16, 22, 22, 10, 12, 8, 30, 14, 9, 8, 11, 10, 26, 12, 14, 10, 40];
  headers1.forEach((_, i) => {
    ws1.getColumn(i + 1).width = anchos1[i] ?? 14;
  });

  let filaExcel = 2;
  for (const f of filas) {
    const row = ws1.addRow([
      f.fecha, f.hora, f.usuario, f.codigo, f.descripcion_auto, f.descripcion_manual,
      f.cantidad, f.cantidad_inicial, f.sumado, f.detalle_sumas, f.sector, f.columna ?? '',
      f.fila ?? '', f.casillero ?? '', f.posicion ?? '', f.ubicacion, f.sustitucion,
      '', f.cant_fotos, f.archivos,
    ]);
    row.height = 80;

    const path = f._fotosPaths[0];
    if (path) {
      const url = `${SUPABASE_URL}/storage/v1/object/public/fotos/${path}`;
      try {
        const resp = await fetch(url);
        const ab = await resp.arrayBuffer();
        const imageId = wb.addImage({
          buffer: new Uint8Array(ab),
          extension: 'jpeg',
        } as any);
        ws1.addImage(imageId, {
          tl: { col: 18, row: filaExcel - 1 },
          br: { col: 18, row: filaExcel },
          editAs: 'oneCell',
        } as any);
      } catch {
        // si falla la foto, dejar vacío
      }
    }
    filaExcel++;
  }

  // ---- Hoja 2: Fotos ----
  const ws2 = wb.addWorksheet('Fotos');
  ws2.properties.defaultColWidth = 16;
  ws2.addRow(['CODIGO', 'USUARIO', 'FECHA', 'N° FOTO', 'FOTO', 'ARCHIVO']);
  ws2.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws2.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1565C0' } };

  let fila2 = 2;
  for (const f of filas) {
    const paths = f._fotosPaths;
    paths.forEach(async (p: string, idx: number) => {
      const row = ws2.addRow([f.codigo, f.usuario, f.fecha, idx + 1, '', p]);
      row.height = 60;
      try {
        const url = `${SUPABASE_URL}/storage/v1/object/public/fotos/${p}`;
        const resp = await fetch(url);
        const ab = await resp.arrayBuffer();
        const imageId = wb.addImage({
          buffer: new Uint8Array(ab),
          extension: 'jpeg',
        } as any);
        ws2.addImage(imageId, {
          tl: { col: 5, row: fila2 - 1 },
          br: { col: 5, row: fila2 },
          editAs: 'oneCell',
        } as any);
      } catch {
        // ignorar
      }
    });
    fila2 += Math.max(1, paths.length);
  }

  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

export async function compartirExcel(blob: Blob, nombre: string): Promise<void> {
  const url = URL.createObjectURL(blob);
  const archivo = new File([blob], nombre, { type: blob.type });

  if (typeof navigator !== 'undefined' && (navigator as any).share) {
    try {
      await (navigator as any).share({ files: [archivo], title: 'Conteo Stock', text: 'Registro de conteo de stock' });
      URL.revokeObjectURL(url);
      return;
    } catch {
      // compartir no disponible, descargar
    }
  }

  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
