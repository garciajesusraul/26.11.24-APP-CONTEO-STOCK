import { useEffect, useRef, useCallback } from 'react';

export type ModalProps = {
  abierto: boolean;
  titulo?: string;
  onCerrar: () => void;
  children: React.ReactNode;
  claseFondo?: string;
};

/**
 * Capa modal oscura trasera. No usa alert() ni confirm() del navegador.
 */
export function Modal({ abierto, titulo, onCerrar, children, claseFondo }: ModalProps) {
  if (!abierto) return null;

  const refContenido = useRef<HTMLDivElement>(null);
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
    <div
      className={`modal-fixed inset-0 z-50 flex items-center justify-center ${claseFondo ?? ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCerrar();
      }}
    >
      <div
        className="modal-backdrop absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onCerrar}
      />
      <div
        ref={refContenido}
        className="modal-panel relative w-full max-w-md mx-4 bg-white dark:bg-[#1E2126] rounded-2xl shadow-2xl border border-[#2C3138] dark:border-[#3A3F46] flex flex-col overflow-hidden max-h-[90dvh]"
      >
        {titulo && (
          <div className="px-5 pt-4 pb-3 border-b border-[#E5E7EB] dark:border-[#3A3F46]">
            <h2 className="text-xl font-bold text-[#1A1A1A] dark:text-[#F2F3F5]">{titulo}</h2>
          </div>
        )}
        <div className="modal-body flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}
