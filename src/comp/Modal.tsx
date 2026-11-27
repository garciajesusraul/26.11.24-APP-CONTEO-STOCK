import { useEffect, useCallback } from 'react';

export interface ModalProps {
  abierto: boolean;
  titulo?: string;
  onCerrar: () => void;
  children: React.ReactNode;
  /** Ancho de la caja, ej "28rem". Por defecto 28rem. */
  ancho?: string;
  claseFondo?: string;
}

export function Modal({ abierto, titulo, onCerrar, children, ancho = '28rem', claseFondo }: ModalProps) {
  const cerrarTecla = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar();
    },
    [onCerrar]
  );

  useEffect(() => {
    if (!abierto) return;
    document.addEventListener('keydown', cerrarTecla);
    return () => document.removeEventListener('keydown', cerrarTecla);
  }, [abierto, cerrarTecla]);

  if (!abierto) return null;

  return (
    <div className={`modal-fondo ${claseFondo ?? ''}`}>
      <div className="velo" onClick={onCerrar} />
      <div className="modal-caja" style={{ maxWidth: ancho }}>
        {titulo && (
          <div className="modal-cabecera">
            <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: 'var(--texto)' }}>{titulo}</h2>
            <button
              type="button"
              onClick={onCerrar}
              className="btn-c"
              style={{ width: '2.2rem', height: '2.2rem', background: 'transparent', border: 'none' }}
            >
              ✕
            </button>
          </div>
        )}
        <div className="modal-cuerpo">{children}</div>
      </div>
    </div>
  );
}