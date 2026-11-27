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

  if (!abierto) return null;

  return (
    <div className="pantalla-completa items-center justify-center p-2">
      <div
        className="tarjeta-c w-full max-w-md flex flex-col overflow-hidden"
        style={{ maxHeight: '90dvh', boxShadow: 'var(--sombra-fuerte)' }}
      >
        {/* Cabecera */}
        <div className="p-3 border-b flex items-center justify-between">
          <div className="text-lg font-bold" style={{ color: 'var(--texto)' }}>
            Cantidad
          </div>
          <div className="text-sm texto-sec">{rango === '1-50' ? '1 a 50' : '51 a 100'}</div>
        </div>

        {/* Números */}
        <div className="flex-1 overflow-y-auto p-3">
          <div className="grid grid-cols-5 gap-3">
            {numeros.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => onSeleccionar(n)}
                className={`tecla-grilla${valor === n ? ' activa' : ''}`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        {/* Acciones */}
        <div className="grid grid-cols-2 gap-3 p-3 border-t">
          <button
            type="button"
            onClick={() => setRango(rango === '1-50' ? '51-100' : '1-50')}
            className="btn-c"
            style={{ height: '3rem', fontSize: '0.95rem' }}
          >
            {rango === '1-50' ? '51 a 100' : '1 a 50'}
          </button>
          <button
            type="button"
            onClick={onAbrirTecladoNum}
            className="btn-c"
            style={{ height: '3rem', fontSize: '0.95rem' }}
          >
            Otro número
          </button>
        </div>
        <div className="p-3 pt-0">
          <button
            type="button"
            onClick={onCerrar}
            className="btn-c btn-rojo w-full"
            style={{ height: '3.2rem', fontSize: '1.05rem' }}
          >
            CERRAR
          </button>
        </div>
      </div>
    </div>
  );
}
