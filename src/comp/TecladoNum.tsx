import { useCallback, useEffect } from 'react';

/**
 * Teclado numérico propio. Solo dígitos 0-9, BORRAR y LISTO.
 * Se abre cuando se toca el cuadro de CANTIDAD y se elige "Otro número".
 */
export interface TecladoNumProps {
  valor: number | '';
  onCambio: (valor: number | '') => void;
  onListo: () => void;
  abierto: boolean;
}

export function TecladoNum({ valor, onCambio, onListo, abierto }: TecladoNumProps) {
  if (!abierto) return null;

  const valorStr = valor === '' ? '' : String(valor);

  const agregar = useCallback(
    (d: string) => {
      if (valorStr.length >= 4) return;
      if (valorStr === '0' && d === '0') return;
      onCambio(Number(valorStr + d));
    },
    [valorStr, onCambio]
  );
  const borrar = useCallback(() => {
    if (valorStr.length <= 1) onCambio('');
    else onCambio(Number(valorStr.slice(0, -1)));
  }, [valorStr, onCambio]);
  const limpiar = useCallback(() => onCambio(''), [onCambio]);

  const cerrarTecla = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onListo();
    },
    [onListo]
  );
  useEffect(() => {
    document.addEventListener('keydown', cerrarTecla);
    return () => document.removeEventListener('keydown', cerrarTecla);
  }, [cerrarTecla]);

  return (
    <div className="teclado-num fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#121417]/90 backdrop-blur-md p-4">
      <div className="teclado-panel w-full max-w-md max-h-[90dvh] bg-white dark:bg-[#121417] rounded-2xl shadow-2xl border border-[#2C3138] dark:border-[#3A3F46] flex flex-col overflow-hidden">
        <div className="p-4 border-b border-[#E5E7EB] dark:border-[#2C3138]">
          <div className="text-lg font-bold text-[#1A1A1A] dark:text-[#F2F3F5] mb-2">Cantidad</div>
          <div
            className="visor h-20 bg-[#F5F6F8] dark:bg-[#1E2126] rounded-xl border border-[#CBD5E1] dark:border-[#3A3F46] flex items-end justify-end px-4 overflow-hidden text-4xl font-bold text-[#1565C0] dark:text-[#4C9AFF]"
          >
            {valorStr || '—'}
          </div>
        </div>

        <div className="flex-1 p-4">
          <div className="grid grid-cols-3 gap-3">
            {['7', '8', '9', '4', '5', '6', '1', '2', '3'].map((d) => (
              <button
                key={d}
                onClick={() => agregar(d)}
                className="tecla h-16 rounded-2xl bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-3xl text-[#1A1A1A] dark:text-[#F2F3F5] active:scale-95 transition-transform shadow-sm"
              >
                {d}
              </button>
            ))}
            <button
              onClick={() => agregar('0')}
              className="tecla h-16 rounded-2xl bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-3xl text-[#1A1A1A] dark:text-[#F2F3F5] active:scale-95 transition-transform shadow-sm"
            >
              0
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 p-3 border-t border-[#E5E7EB] dark:border-[#2C3138]">
          <button onClick={borrar} className="tecla h-14 rounded-xl bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-lg text-[#1A1A1A] dark:text-[#F2F3F5] active:scale-95">
            BORRAR
          </button>
          <button onClick={limpiar} className="tecla h-14 rounded-xl bg-[#FEE2E2] dark:bg-[#3A1F1F] border border-[#FCA5A5] dark:border-[#5B2A2A] text-lg text-[#DC2626] dark:text-[#FCA5A5] active:scale-95">
            LIMPIAR
          </button>
          <button onClick={onListo} className="tecla h-14 rounded-xl bg-[#1565C0] text-white text-lg font-bold active:scale-95 transition-transform">
            LISTO
          </button>
        </div>
      </div>
    </div>
  );
}
