import { useState, useRef, useEffect, useCallback } from 'react';

export type OpcionSelector = { valor: string; etiqueta: string; desactivado?: boolean };

export interface SelectorProps {
  valor: string;
  opciones: OpcionSelector[];
  etiqueta: string;
  onCambio: (valor: string) => void;
  desactivado?: boolean;
}

export function Selector({ valor, opciones, etiqueta, onCambio, desactivado }: SelectorProps) {
  const [abierto, setAbierto] = useState(false);
  const refBtn = useRef<HTMLButtonElement>(null);

  const manejarTecla = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAbierto(false);
    },
    []
  );
  useEffect(() => {
    if (abierto) {
      document.addEventListener('keydown', manejarTecla);
      return () => document.removeEventListener('keydown', manejarTecla);
    }
  }, [abierto, manejarTecla]);

  const opcionActiva = opciones.find((o) => o.valor === valor);

  return (
    <div className="w-full">
      <label className="block text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1">{etiqueta}</label>
      <div className="relative w-full" onClick={(e) => e.stopPropagation()}>
        <button
          ref={refBtn}
          onClick={() => setAbierto((a) => !a)}
          disabled={desactivado}
          className={`selector-btn w-full h-14 px-4 text-left rounded-xl border transition-all ${
            desactivado
              ? 'bg-[#E5E7EB] dark:bg-[#2C3138] text-[#9CA3AF] border-[#CBD5E1] dark:border-[#3A3F46] cursor-not-allowed'
              : abierto
              ? 'bg-white dark:bg-[#1E2126] text-[#1A1A1A] dark:text-[#F2F3F5] border-[#1565C0] dark:border-[#4C9AFF] shadow-md'
              : 'bg-white dark:bg-[#1E2126] text-[#1A1A1A] dark:text-[#F2F3F5] border-[#CBD5E1] dark:border-[#3A3F46] hover:border-[#9CA3Af] dark:hover:border-[#6B7280]'
          }`}
        >
          <span className="text-lg">{opcionActiva?.etiqueta ?? 'Seleccionar'}</span>
          <span className="ml-auto text-[#6B7280] dark:text-[#9CA3AF]">{abierto ? '▲' : '▼'}</span>
        </button>

        {abierto && !desactivado && (
          <div
            className="opciones absolute z-20 mt-1 w-full max-h-64 overflow-y-auto bg-white dark:bg-[#1E2126] rounded-xl border border-[#CBD5E1] dark:border-[#3A3F46] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {opciones.map((o) => (
              <button
                key={o.valor}
                onClick={() => {
                  onCambio(o.valor);
                  setAbierto(false);
                }}
                disabled={o.desactivado}
                className={`w-full text-left px-4 py-3 text-lg border-b border-[#E5E7EB] dark:border-[#2C3138] last:border-0 transition-colors ${
                  o.valor === valor
                    ? 'bg-[#E3F2FD] dark:bg-[#2A303A] text-[#1565C0] dark:text-[#4C9AFF] font-medium'
                    : desactivado || o.desactivado
                    ? 'text-[#9CA3AF] dark:text-[#4B5563] cursor-not-allowed'
                    : 'text-[#1A1A1A] dark:text-[#F2F3F5] hover:bg-[#F5F6F8] dark:hover:bg-[#2A303A] cursor-pointer'
                }`}
              >
                {o.etiqueta}
              </button>
            ))}
          </div>
        )}
      </div>
      {desactivado && (
        <p className="text-xs text-[#E53935] mt-1">Opción no disponible en este sector</p>
      )}
    </div>
  );
}
