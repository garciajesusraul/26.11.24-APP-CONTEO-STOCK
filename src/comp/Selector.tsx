import { useState, useRef, useEffect, useCallback } from 'react';

export type OpcionSelector = { valor: string; etiqueta: string; desactivado?: boolean };

export interface SelectorProps {
  valor: string;
  opciones: OpcionSelector[];
  etiqueta?: string;
  /** Texto que se muestra cuando no hay nada elegido (ej: "Sector"). */
  placeholder?: string;
  /** Ícono rojo que va a la izquierda. */
  icono?: React.ReactNode;
  onCambio: (valor: string) => void;
  desactivado?: boolean;
  alto?: string;
}

export function Selector({
  valor,
  opciones,
  etiqueta,
  placeholder,
  icono,
  onCambio,
  desactivado,
  alto = '3.4rem',
}: SelectorProps) {
  const [abierto, setAbierto] = useState(false);
  const refBtn = useRef<HTMLButtonElement>(null);

  const manejarTecla = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') setAbierto(false);
  }, []);

  useEffect(() => {
    if (abierto) {
      document.addEventListener('keydown', manejarTecla);
      return () => document.removeEventListener('keydown', manejarTecla);
    }
  }, [abierto, manejarTecla]);

  const opcionActiva = opciones.find((o) => o.valor === valor);
  const textoAMostrar = opcionActiva?.etiqueta ?? placeholder ?? 'Seleccionar';
  const vacio = !opcionActiva;

  return (
    <div className="w-full">
      {etiqueta ? (
        <label className="block text-sm font-medium texto-sec mb-1">{etiqueta}</label>
      ) : null}

      <div className="relative w-full">
        <button
          ref={refBtn}
          type="button"
          onClick={() => setAbierto((a) => !a)}
          disabled={desactivado}
          className={`w-full flex items-center gap-2 px-3 rounded-xl border text-left transition ${
            desactivado ? 'cursor-not-allowed' : 'cursor-pointer'
          }`}
          style={{
            height: alto,
            background: desactivado ? 'var(--borde)' : 'var(--tarjeta-suave)',
            borderColor: abierto ? 'var(--rojo)' : 'var(--borde)',
            boxShadow: abierto ? 'var(--sombra)' : 'none',
          }}
        >
          {icono ? <span className="texto-rojo flex-shrink-0 flex">{icono}</span> : null}
          <span
            className="flex-1 min-w-0 truncate"
            style={{
              fontSize: '1.02rem',
              fontWeight: vacio ? 500 : 700,
              color: vacio ? 'var(--texto-sec)' : 'var(--texto)',
            }}
          >
            {textoAMostrar}
          </span>
          <span className="texto-sec flex-shrink-0" style={{ fontSize: '0.7rem', marginLeft: 2 }}>
            {abierto ? '▲' : '▼'}
          </span>
        </button>

        {abierto && !desactivado && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setAbierto(false)} />
            <div
              className="absolute z-20 mt-1 w-full overflow-y-auto rounded-xl border"
              style={{
                maxHeight: '15rem',
                background: 'var(--tarjeta)',
                borderColor: 'var(--borde)',
                boxShadow: 'var(--sombra-fuerte)',
              }}
            >
              {opciones.map((o) => (
                <button
                  key={o.valor}
                  type="button"
                  disabled={o.desactivado}
                  onClick={() => {
                    onCambio(o.valor);
                    setAbierto(false);
                  }}
                  className="w-full text-left px-3 py-2.5 border-b last:border-0 transition-colors"
                  style={{
                    fontSize: '1.02rem',
                    fontWeight: o.valor === valor ? 700 : 500,
                    color: o.valor === valor ? 'var(--rojo)' : 'var(--texto)',
                    background: o.valor === valor ? 'var(--tarjeta-suave)' : 'transparent',
                    borderColor: 'var(--borde)',
                    cursor: o.desactivado ? 'not-allowed' : 'pointer',
                  }}
                  onMouseEnter={(e) => {
                    if (!o.desactivado && o.valor !== valor) e.currentTarget.style.background = 'var(--tarjeta-suave)';
                  }}
                  onMouseLeave={(e) => {
                    if (o.valor !== valor) e.currentTarget.style.background = 'transparent';
                  }}
                >
                  {o.etiqueta}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}