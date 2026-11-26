
export interface AvisoDuplicadoProps {
  abierto: boolean;
  duplicado: {
    codigo: string;
    descripcion_auto: string | null;
    cantidad: number;
    sector: string;
    columna: number | null;
    fila: number | null;
    casillero: number | null;
    posicion: string | null;
    usuario: string;
    creado_en: string;
    fotos: number;
  };
  cantidadNueva: number;
  onSumar: () => void;
  onCancelar: () => void;
  onCerrar: () => void;
}

export function AvisoDuplicado({
  abierto,
  duplicado,
  cantidadNueva,
  onSumar,
  onCancelar,
  onCerrar,
}: AvisoDuplicadoProps) {
  if (!abierto) return null;

  const ubicacion =
    duplicado.sector === 'ESCOBILLAS'
      ? `SECTOR ESCOBILLAS · ${duplicado.posicion ?? '-'}`
      : duplicado.sector === 'E'
      ? `SECTOR E (CLIPS) · FILA ${duplicado.fila} · CASILLERO ${duplicado.casillero}`
      : `SECTOR ${duplicado.sector} · COL ${duplicado.columna} · FILA ${duplicado.fila} · ${duplicado.posicion ?? '-'}`;

  return (
    <div className="aviso fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#121417]/60 backdrop-blur-sm">
      <div className="aviso-panel w-full max-w-md bg-white dark:bg-[#121417] rounded-2xl shadow-2xl border border-[#2C3138] dark:border-[#3A3F46] overflow-hidden">
        <div className="p-5 border-b border-[#E5E7EB] dark:border-[#2C3138]">
          <div className="flex items-start gap-3">
            <div className="text-2xl mt-0.5">⚠</div>
            <div>
              <h3 className="text-lg font-bold text-[#1A1A1A] dark:text-[#F2F3F5]">Este artículo ya está cargado</h3>
              <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF]">{duplicado.codigo}</p>
              {duplicado.descripcion_auto && (
                <p className="text-sm font-medium text-[#1A1A1A] dark:text-[#F2F3F5]">{duplicado.descripcion_auto}</p>
              )}
            </div>
          </div>
        </div>

        <div className="p-4 bg-[#F5F6F8] dark:bg-[#1E2126]">
          <div className="text-sm text-[#6B7280] dark:text-[#9CA3AF]">Cantidad actual:</div>
          <div className="text-xl font-bold text-[#1A1A1A] dark:text-[#F2F3F5]">{duplicado.cantidad}</div>
          <div className="text-sm text-[#6B7280] dark:text-[#9CA3AF] mt-2">Ubicación:</div>
          <div className="text-sm text-[#1A1A1A] dark:text-[#F2F3F5]">{ubicacion}</div>
          <div className="text-sm text-[#6B7280] dark:text-[#9CA3AF] mt-2">Lo cargó:</div>
          <div className="text-sm text-[#1A1A1A] dark:text-[#F2F3F5]">{duplicado.usuario}</div>
          <div className="text-sm text-[#6B7280] dark:text-[#9CA3AF] mt-2">Fecha:</div>
          <div className="text-sm text-[#1A1A1A] dark:text-[#F2F3F5]">{duplicado.creado_en}</div>
          <div className="text-sm text-[#6B7280] dark:text-[#9CA3AF] mt-2">Fotos:</div>
          <div className="text-sm text-[#1A1A1A] dark:text-[#F2F3F5]">{duplicado.fotos}</div>
        </div>

        <div className="p-4 border-t border-[#E5E7EB] dark:border-[#2C3138]">
          <div className="text-sm font-medium text-[#1A1A1A] dark:text-[#F2F3F5] mb-3">
            ¿Sumar {cantidadNueva} unidad(es) al registro existente?
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={onSumar}
              className="btn-sumar h-12 bg-[#1565C0] text-white text-lg font-bold rounded-xl active:opacity-90 transition-opacity"
            >
              SUMAR {cantidadNueva}
            </button>
            <button
              onClick={onCancelar}
              className="btn-cancelar h-12 bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-lg text-[#1A1A1A] dark:text-[#F2F3F5] rounded-xl active:opacity-90 transition-all"
            >
              CANCELAR
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
