import { useCallback, useEffect } from 'react';

export interface TecladoNumProps {
  valor: number | '';
  onCambio: (valor: number | '') => void;
  onListo: () => void;
  abierto: boolean;
}

/**
 * Teclado numérico propio a pantalla completa.
 * También acepta el teclado físico de la PC.
 */
export function TecladoNum({ valor, onCambio, onListo, abierto }: TecladoNumProps) {
  if (!abierto) return null;

  const valorStr = valor === '' ? '' : String(valor);

  const agregar = useCallback(
    (d: string) => {
      if (valorStr.length >= 4) return;
      if (valorStr === '0' && d === '0') return;
      onCambio(Number(valorStr + d));
    },
    [valorStr, onCambio]
  );
  const borrar = useCallback(() => {
    if (valorStr.length <= 1) onCambio('');
    else onCambio(Number(valorStr.slice(0, -1)));
  }, [valorStr, onCambio]);
  const limpiar = useCallback(() => onCambio(''), [onCambio]);

  const manejarTeclaFisica = useCallback(
    (e: KeyboardEvent) => {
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
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        agregar(e.key);
      }
    },
    [agregar, borrar, onListo]
  );

  useEffect(() => {
    document.addEventListener('keydown', manejarTeclaFisica);
    return () => document.removeEventListener('keydown', manejarTeclaFisica);
  }, [manejarTeclaFisica]);

  const estiloBoton: React.CSSProperties = {
    height: 'min(11vh, 76px)',
    fontSize: '2rem',
    fontWeight: 700,
    borderRadius: 14,
    border: '1px solid #CBD5E1',
    background: '#F5F6F8',
    color: '#1A1A1A',
    cursor: 'pointer',
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        display: 'flex',
        flexDirection: 'column',
        background: '#FFFFFF',
        padding: 8,
        gap: 8,
        height: '100dvh',
        boxSizing: 'border-box',
      }}
    >
      {/* Visor */}
      <div
        style={{
          fontSize: '3rem',
          fontWeight: 800,
          minHeight: 90,
          padding: '8px 16px',
          borderRadius: 12,
          border: '2px solid #1565C0',
          background: '#FFFFFF',
          color: '#1565C0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
        }}
      >
        {valorStr || <span style={{ color: '#9CA3AF', fontWeight: 400, fontSize: '2rem' }}>—</span>}
      </div>

      {/* Números 7-8-9 / 4-5-6 / 1-2-3 / 0 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, flex: 1 }}>
        {['7', '8', '9', '4', '5', '6', '1', '2', '3'].map((d) => (
          <button key={d} type="button" style={estiloBoton} onClick={() => agregar(d)}>
            {d}
          </button>
        ))}
        <button type="button" style={{ ...estiloBoton, gridColumn: 'span 3' }} onClick={() => agregar('0')}>
          0
        </button>
      </div>

      {/* Acciones */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        <button
          type="button"
          style={{ ...estiloBoton, height: 'min(8vh, 56px)', fontSize: '1.05rem', fontWeight: 700 }}
          onClick={borrar}
        >
          BORRAR
        </button>
        <button
          type="button"
          style={{
            ...estiloBoton,
            height: 'min(8vh, 56px)',
            fontSize: '1.05rem',
            fontWeight: 700,
            background: '#FEE2E2',
            borderColor: '#FCA5A5',
            color: '#DC2626',
          }}
          onClick={limpiar}
        >
          LIMPIAR
        </button>
        <button
          type="button"
          style={{
            ...estiloBoton,
            height: 'min(8vh, 56px)',
            fontSize: '1.05rem',
            fontWeight: 700,
            border: 'none',
            background: '#1565C0',
            color: '#FFFFFF',
          }}
          onClick={onListo}
        >
          LISTO
        </button>
      </div>
    </div>
  );
}