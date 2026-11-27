import { useCallback, useEffect } from 'react';

export interface TecladoAlfaProps {
  valor: string;
  onCambio: (valor: string) => void;
  onListo: () => void;
  abierto: boolean;
}

/**
 * Teclado propio alfanumérico a pantalla completa.
 * Números arriba (5 por fila), letras abajo (5 por fila).
 * También acepta el teclado físico de la PC.
 */
export function TecladoAlfa({ valor, onCambio, onListo, abierto }: TecladoAlfaProps) {
  if (!abierto) return null;

  const numeros = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
  const letras = [
    'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J',
    'K', 'L', 'M', 'N', 'Ñ', 'O', 'P', 'Q', 'R', 'S',
    'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
  ];

  const agregar = useCallback(
    (c: string) => {
      if (valor.length >= 30) return;
      onCambio(valor + c);
    },
    [valor, onCambio]
  );
  const borrar = useCallback(() => onCambio(valor.slice(0, -1)), [valor, onCambio]);
  const limpiar = useCallback(() => onCambio(''), [onCambio]);

  // Soporte para teclado físico de la PC
  const manejarTeclaFisica = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onListo();
        return;
      }
      if (e.key === 'Enter') {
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
      // letras, números y ñ del teclado físico
      const t = e.key.toUpperCase();
      const permitido = /^[A-Z0-9Ñ]$/;
      if (permitido.test(t)) {
        e.preventDefault();
        agregar(t);
        return;
      }
      // la tecla Ñ física viene como 'ñ' en algunos teclados
      if (e.key === 'ñ') {
        e.preventDefault();
        agregar('Ñ');
      }
    },
    [agregar, borrar, onListo]
  );

  useEffect(() => {
    document.addEventListener('keydown', manejarTeclaFisica);
    return () => document.removeEventListener('keydown', manejarTeclaFisica);
  }, [manejarTeclaFisica]);

  const estiloBoton: React.CSSProperties = {
    height: 'min(9vh, 64px)',
    fontSize: '1.5rem',
    fontWeight: 600,
    borderRadius: 10,
    border: '1px solid #CBD5E1',
    background: '#F5F6F8',
    color: '#1A1A1A',
    cursor: 'pointer',
    userSelect: 'none',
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
        padding: '8px',
        gap: 8,
        height: '100dvh',
        boxSizing: 'border-box',
      }}
    >
      {/* Visor */}
      <div
        style={{
          fontSize: '2.25rem',
          fontWeight: 700,
          minHeight: 64,
          padding: '8px 12px',
          borderRadius: 12,
          border: '2px solid #1565C0',
          background: '#FFFFFF',
          color: '#1A1A1A',
          display: 'flex',
          alignItems: 'center',
          wordBreak: 'break-all',
        }}
      >
        {valor || <span style={{ color: '#9CA3AF', fontWeight: 400 }}>Escribí acá…</span>}
      </div>
      <div style={{ fontSize: '0.8rem', color: '#6B7280' }}>Máximo 30 caracteres. Sin guiones ni símbolos.</div>

      {/* Números */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
        {numeros.map((n) => (
          <button key={n} type="button" style={estiloBoton} onClick={() => agregar(n)}>
            {n}
          </button>
        ))}
      </div>

      {/* Letras */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6, flex: 1, alignContent: 'start' }}>
        {letras.map((l) => (
          <button key={l} type="button" style={estiloBoton} onClick={() => agregar(l)}>
            {l}
          </button>
        ))}
      </div>

      {/* Borrar / Espacio / Limpiar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
        <button type="button" style={{ ...estiloBoton, height: 'min(8vh, 56px)', fontSize: '1.1rem' }} onClick={borrar}>
          BORRAR
        </button>
        <button type="button" style={{ ...estiloBoton, height: 'min(8vh, 56px)', fontSize: '1.1rem' }} onClick={() => agregar(' ')}>
          ESPACIO
        </button>
        <button
          type="button"
          style={{
            ...estiloBoton,
            height: 'min(8vh, 56px)',
            fontSize: '1.1rem',
            background: '#FEE2E2',
            borderColor: '#FCA5A5',
            color: '#DC2626',
          }}
          onClick={limpiar}
        >
          LIMPIAR
        </button>
      </div>

      {/* Listo */}
      <button
        type="button"
        onClick={onListo}
        style={{
          height: 'min(9vh, 64px)',
          fontSize: '1.25rem',
          fontWeight: 700,
          borderRadius: 12,
          border: 'none',
          background: '#1565C0',
          color: '#FFFFFF',
          cursor: 'pointer',
        }}
      >
        LISTO
      </button>
    </div>
  );
}