import { useCallback } from 'react';
import { SUPABASE_URL } from '../lib/supabase';

export interface VisorFotosProps {
  fotos: Array<{ id: string; storage_path: string; orden: number }>;
  indice: number;
  onCambioIndice: (i: number) => void;
  onBorrar: () => void;
  /** Ancho en px (defecto 300). */
  ancho?: number;
  /** Alto en px (defecto 340). */
  alto?: number;
}

export function VisorFotos({ fotos, indice, onCambioIndice, onBorrar, ancho = 300, alto = 340 }: VisorFotosProps) {
  const foto = fotos[indice];

  const anterior = useCallback(
    () => onCambioIndice(indice === 0 ? fotos.length - 1 : indice - 1),
    [fotos.length, indice, onCambioIndice]
  );
  const siguiente = useCallback(
    () => onCambioIndice(indice === fotos.length - 1 ? 0 : indice + 1),
    [fotos.length, indice, onCambioIndice]
  );

  if (!fotos.length) {
    return (
      <div
        className="foto-caja"
        style={{ width: ancho, height: alto }}
      >
        <svg width="46" height="46" viewBox="0 0 24 24" fill="none">
          <rect x="3" y="4.5" width="18" height="15" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="8.6" cy="9.6" r="1.6" fill="currentColor" />
          <path d="M3.6 17.5l4.4-4 3.4 3 3-2.6 5.4 4.6" stroke="currentColor" strokeWidth="1.6" />
        </svg>
        <span className="text-xs" style={{ fontWeight: 600 }}>
          Sin foto
        </span>
      </div>
    );
  }

  const url = foto.id.startsWith('subida-') ? `${SUPABASE_URL}/storage/v1/object/public/fotos/${foto.storage_path}` : foto.storage_path;

  return (
    <div
      className="relative rounded-xl overflow-hidden"
      style={{ width: ancho, height: alto, border: '1px solid var(--borde)', background: 'var(--tarjeta-suave)' }}
    >
      <img src={url} alt="" className="w-full h-full object-cover" />

      {fotos.length > 1 && (
        <>
          <button
            type="button"
            onClick={anterior}
            className="btn-c absolute"
            style={{ left: 8, top: '50%', transform: 'translateY(-50%)', width: '2.4rem', height: '2.4rem', borderRadius: 9999 }}
          >
            ‹
          </button>
          <button
            type="button"
            onClick={siguiente}
            className="btn-c absolute"
            style={{ right: 8, top: '50%', transform: 'translateY(-50%)', width: '2.4rem', height: '2.4rem', borderRadius: 9999 }}
          >
            ›
          </button>
        </>
      )}

      <span
        className="absolute"
        style={{
          bottom: 8,
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'rgba(10,11,13,0.6)',
          color: '#fff',
          fontSize: '0.7rem',
          fontWeight: 700,
          padding: '0.15rem 0.55rem',
          borderRadius: 9999,
        }}
      >
        {indice + 1} / {fotos.length}
      </span>

      <button
        type="button"
        onClick={onBorrar}
        className="btn-c btn-rojo absolute"
        style={{ top: 8, right: 8, width: '2.2rem', height: '2.2rem', borderRadius: 9999, padding: 0 }}
        title="Eliminar foto"
      >
        🗑
      </button>
    </div>
  );
}