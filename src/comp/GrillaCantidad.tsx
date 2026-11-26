import { useState, useCallback, useEffect } from 'react';

export interface GrillaCantidadProps {
  abierto: boolean;
  valor: number | '';
  onSeleccionar: (valor: number) => void;
  onCerrar: () => void;
  onAbrirTecladoNum: () => void;
}

export function GrillaCantidad({
  abierto,
  valor,
  onSeleccionar,
  onCerrar,
  onAbrirTecladoNum,
}: GrillaCantidadProps) {
  if (!abierto) return null;

  const [rango, setRango] = useState<'1-50' | '51-100'>('1-50');

  const numeros = rango === '1-50' ? Array.from({ length: 50 }, (_, i) => i + 1) : Array.from({ length: 50 }, (_, i) => i + 51);

  const cerrarTecla = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar();
    },
    [onCerrar]
  );
  useEffect(() => {
    document.addEventListener('keydown', cerrarTecla);
    return () => document.removeEventListener('keydown', cerrarTecla);
  }, [cerrarTecla]);

  return (
    <div className="grilla fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#121417]/95 backdrop-blur-md p-2">
      <div className="grilla-panel w-full max-w-md max-h-[95dvh] bg-white dark:bg-[#121417] rounded-2xl shadow-2xl border border-[#2C3138] dark:border-[#3A3F46] flex flex-col overflow-hidden">
        <div className="p-4 border-b border-[#E5E7EB] dark:border-[#2C3138] flex items-center justify-between">
          <div className="text-lg font-bold text-[#1A1A1A] dark:text-[#F2F3F5]">Cantidad</div>
          <div className="text-sm text-[#6B7280] dark:text-[#9CA3AF]">
            {rango === '1-50' ? '1 a 50' : '51 a 100'}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          <div className="grid grid-cols-5 gap-3">
            {numeros.map((n) => {
              const sel = valor === n;
              return (
                <button
                  key={n}
                  onClick={() => onSeleccionar(n)}
                  className={`tecla-numero h-16 rounded-2xl text-2xl font-bold active:scale-95 transition-all ${
                    sel
                      ? 'bg-[#1565C0] text-white border border-[#1565C0] shadow-md'
                      : 'bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-[#1A1A1A] dark:text-[#F2F3F5] hover:bg-[#E5E7EB] dark:hover:bg-[#2A303A]'
                  }`}
                >
                  {n}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 p-3 border-t border-[#E5E7EB] dark:border-[#2C3138]">
          <button
            onClick={() => setRango(rango === '1-50' ? '51-100' : '1-50')}
            className="tecla h-14 rounded-xl bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-sm text-[#1A1A1A] dark:text-[#F2F3F5] active:scale-95"
          >
            {rango === '1-50' ? '51 a 100' : '1 a 50'}
          </button>
          <button
            onClick={onAbrirTecladoNum}
            className="tecla h-14 rounded-xl bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-sm text-[#1A1A1A] dark:text-[#F2F3F5] active:scale-95"
          >
            Otro número
          </button>
        </div>
        <button onClick={onCerrar} className="btn-cerrar w-full h-12 bg-[#1565C0] text-white text-lg font-bold rounded-xl active:opacity-90 transition-opacity">
          CERRAR
        </button>
      </div>
    </div>
  );
}
