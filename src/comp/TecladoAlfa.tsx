import { useCallback, useEffect } from 'react';

export interface TecladoAlfaProps {
  valor: string;
  onCambio: (valor: string) => void;
  onListo: () => void;
  abierto: boolean;
}

const NUMEROS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
const LETRAS = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J',
  'K', 'L', 'M', 'N', 'Ñ', 'O', 'P', 'Q', 'R', 'S',
  'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
];

/** Teclado alfanumérico propio a pantalla completa. Acepta teclado físico de la PC. */
export function TecladoAlfa({ valor, onCambio, onListo, abierto }: TecladoAlfaProps) {
  if (!abierto) return null;

  const agregar = useCallback(
    (c: string) => {
      if (valor.length >= 30) return;
      onCambio(valor + c);
    },
    [valor, onCambio]
  );
  const borrar = useCallback(() => onCambio(valor.slice(0, -1)), [valor, onCambio]);
  const limpiar = useCallback(() => onCambio(''), [onCambio]);

  useEffect(() => {
    const manejar = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        onListo();
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        borrar();
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        agregar(' ');
        return;
      }
      const t = e.key.toUpperCase();
      if (/^[A-Z0-9Ñ]$/.test(t)) {
        e.preventDefault();
        agregar(t);
      }
    };
    document.addEventListener('keydown', manejar);
    return () => document.removeEventListener('keydown', manejar);
  }, [agregar, borrar, onListo]);

  return (
    <div className="pantalla-completa">
      {/* Visor */}
      <div className="p-3" style={{ borderBottom: '1px solid var(--borde)' }}>
        <div
          className="w-full rounded-xl flex items-center px-3"
          style={{
            minHeight: '4.2rem',
            background: 'var(--tarjeta)',
            border: '2px solid var(--rojo)',
            color: 'var(--texto)',
            fontSize: '2rem',
            fontWeight: 800,
            fontFamily: 'ui-monospace, Menlo, monospace',
            wordBreak: 'break-all',
          }}
        >
          {valor || <span style={{ color: 'var(--placeholder)', fontWeight: 500, fontSize: '1.2rem' }}>Escribí acá…</span>}
        </div>
        <div className="text-xs mt-2 texto-sec">Máximo 30 caracteres. Sin guiones ni símbolos.</div>
      </div>

      {/* Teclas */}
      <div className="flex-1 overflow-y-auto p-3">
        <div className="grid grid-cols-5 gap-2 mb-2">
          {NUMEROS.map((n) => (
            <button key={n} type="button" className="tecla-c" onClick={() => agregar(n)}>
              {n}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-5 gap-2">
          {LETRAS.map((l) => (
            <button key={l} type="button" className="tecla-c" onClick={() => agregar(l)}>
              {l}
            </button>
          ))}
        </div>
      </div>

      {/* Acciones */}
      <div className="p-3 grid grid-cols-3 gap-2" style={{ borderTop: '1px solid var(--borde)' }}>
        <button type="button" className="tecla-c tecla-accion" onClick={borrar}>
          BORRAR
        </button>
        <button type="button" className="tecla-c tecla-accion" onClick={() => agregar(' ')}>
          ESPACIO
        </button>
        <button type="button" className="tecla-c tecla-accion tecla-peligro" onClick={limpiar}>
          LIMPIAR
        </button>
      </div>
      <div className="px-3 pb-3">
        <button type="button" className="btn-c btn-rojo w-full" style={{ height: '3.6rem', fontSize: '1.15rem' }} onClick={onListo}>
          LISTO
        </button>
      </div>
    </div>
  );
}