import { useCallback } from 'react';
import { SUPABASE_URL } from '../lib/supabase';

export interface VisorFotosProps {
  fotos: Array<{ id: string; storage_path: string; orden: number }>;
  indice: number;
  onCambioIndice: (i: number) => void;
  onBorrar: () => void;
  ancho?: number;
  alto?: number;
}

export function VisorFotos({ fotos, indice, onCambioIndice, onBorrar, ancho = 200, alto = 200 }: VisorFotosProps) {
  const foto = fotos[indice];

  const anterior = useCallback(() => onCambioIndice(indice === 0 ? fotos.length - 1 : indice - 1), [fotos.length, indice, onCambioIndice]);
  const siguiente = useCallback(() => onCambioIndice(indice === fotos.length - 1 ? 0 : indice + 1), [fotos.length, indice, onCambioIndice]);

  if (!fotos.length) {
    return (
      <div className="visor-vacio w-full h-full border-2 border-dashed border-[#CBD5E1] dark:border-[#3A3F46] rounded-xl flex flex-col items-center justify-center bg-[#F5F6F8] dark:bg-[#1E2126]">
        <div className="text-2xl text-[#9CA3AF] dark:text-[#4B5563] mb-1">📷</div>
        <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Sin foto</div>
      </div>
    );
  }

  return (
    <div className={`visor relative w-[${ancho}px] h-[${alto}px] rounded-xl overflow-hidden border border-[#CBD5E1] dark:border-[#3A3F46] bg-[#F5F6F8] dark:bg-[#1E2126]`}>
      <img
        src={`${SUPABASE_URL}/storage/v1/object/public/fotos/${foto.storage_path}`}
        alt=""
        className="w-full h-full object-cover"
        loading="lazy"
      />
      <div className="absolute inset-0 flex items-center justify-between p-2 pointer-events-none">
        <button
          onClick={anterior}
          className="pointer-events-auto p-2 bg-white/80 dark:bg-black/60 rounded-full text-[#1A1A1A] dark:text-white hover:bg-white dark:hover:bg-black/80 transition-colors"
        >
          ‹
        </button>
        <button
          onClick={siguiente}
          className="pointer-events-auto p-2 bg-white/80 dark:bg-black/60 rounded-full text-[#1A1A1A] dark:text-white hover:bg-white dark:hover:bg-black/80 transition-colors"
        >
          ›
        </button>
      </div>
      <div className="absolute bottom-1 left-1/2 -translate-x-1/2 bg-black/60 text-white text-xs px-2 py-1 rounded">
        {indice + 1} / {fotos.length}
      </div>
      <button
        onClick={onBorrar}
        className="absolute top-1 right-1 p-2 bg-red-500/90 text-white rounded-full hover:bg-red-600 transition-colors text-xs"
        title="Eliminar foto"
      >
        🗑
      </button>
    </div>
  );
}
