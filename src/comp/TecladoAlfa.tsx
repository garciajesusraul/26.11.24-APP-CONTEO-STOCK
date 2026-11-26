import { useCallback, useEffect } from 'react';

/**
 * Teclado propio alfanumérico. Formato alto (9:16 aprox).
 * Números arriba, después A a Z (con Ñ).
 * Sin guiones, sin símbolos, sin punto.
 */
export interface TecladoAlfaProps {
  valor: string;
  onCambio: (valor: string) => void;
  onListo: () => void;
  abierto: boolean;
}

export function TecladoAlfa({ valor, onCambio, onListo, abierto }: TecladoAlfaProps) {
  if (!abierto) return null;

  const numeros = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
  const letras = [
    'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
    'N', 'Ñ', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
  ];

  const agregar = useCallback(
    (c: string) => {
      if (valor.length >= 30) return;
      onCambio(valor + c);
    },
    [valor, onCambio]
  );
  const borrar = useCallback(() => onCambio(valor.slice(0, -1)), [valor, onCambio]);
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
    <div className="teclado-alfa fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#121417]/90 backdrop-blur-md p-4">
      <div className="teclado-panel w-full max-w-md max-h-[90dvh] bg-white dark:bg-[#121417] rounded-2xl shadow-2xl border border-[#2C3138] dark:border-[#3A3F46] flex flex-col overflow-hidden">
        <div className="p-4 border-b border-[#E5E7EB] dark:border-[#2C3138]">
          <div className="text-lg font-bold text-[#1A1A1A] dark:text-[#F2F3F5] mb-2">Texto</div>
          <div
            className="visor h-16 bg-[#F5F6F8] dark:bg-[#1E2126] rounded-xl border border-[#CBD5E1] dark:border-[#3A3F46] flex items-center px-3 overflow-hidden text-2xl font-mono text-[#1A1A1A] dark:text-[#F2F3F5]"
          >
            {valor || ' '}
          </div>
          <div className="mt-2 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Máximo 30 caracteres. Sin guiones ni símbolos.
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          <div className="grid grid-cols-5 gap-2 mb-3">
            {numeros.map((n) => (
              <button key={n} onClick={() => agregar(n)} className="tecla h-12 rounded-xl bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-2xl text-[#1A1A1A] dark:text-[#F2F3F5] active:scale-95 transition-transform">
                {n}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-5 gap-2 mb-3">
            {letras.map((l) => (
              <button key={l} onClick={() => agregar(l)} className="tecla h-12 rounded-xl bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-2xl text-[#1A1A1A] dark:text-[#F2F3F5] active:scale-95 transition-transform">
                {l}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 p-3 border-t border-[#E5E7EB] dark:border-[#2C3138]">
          <button onClick={borrar} className="tecla h-14 rounded-xl bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-lg text-[#1A1A1A] dark:text-[#F2F3F5] active:scale-95">
            BORRAR
          </button>
          <button onClick={() => agregar(' ')} className="tecla h-14 rounded-xl bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-lg text-[#1A1A1A] dark:text-[#F2F3F5] active:scale-95">
            ESPACIO
          </button>
          <button onClick={limpiar} className="tecla h-14 rounded-xl bg-[#FEE2E2] dark:bg-[#3A1F1F] border border-[#FCA5A5] dark:border-[#5B2A2A] text-lg text-[#DC2626] dark:text-[#FCA5A5] active:scale-95">
            LIMPIAR
          </button>
        </div>
        <button onClick={onListo} className="btn-listos w-full h-14 bg-[#1565C0] text-white text-xl font-bold rounded-xl active:opacity-90 transition-opacity">
          LISTO
        </button>
      </div>
    </div>
  );
}
