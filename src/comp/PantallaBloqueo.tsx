import { useState } from 'react';
import { leerClaveInicio, marcarDesbloqueado, claveCorrecta } from '../lib/seguridad';
import { IconoCandado } from './Iconos';

/** Se muestra al abrir la app, solo hasta que se pone la clave correcta una vez. */
export function PantallaBloqueo({ onDesbloquear }: { onDesbloquear: () => void }) {
  const [clave, setClave] = useState('');
  const [error, setError] = useState(false);

  const verificar = () => {
    if (claveCorrecta(clave, leerClaveInicio())) {
      marcarDesbloqueado();
      onDesbloquear();
    } else {
      setError(true);
      setClave('');
    }
  };

  return (
    <div className="pantalla-completa items-center justify-center p-3">
      <div className="tarjeta-c w-full p-4" style={{ maxWidth: '22rem' }}>
        <div className="flex justify-center mb-3">
          <span
            className="texto-rojo flex"
            style={{
              width: '3.6rem',
              height: '3.6rem',
              borderRadius: 9999,
              background: 'var(--rojo-suave)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <IconoCandado size={28} />
          </span>
        </div>
        <div className="text-center mb-1" style={{ fontWeight: 800, fontSize: '1.15rem', color: 'var(--texto)' }}>
          Toyota Stock
        </div>
        <p className="text-sm texto-medio text-center mb-4" style={{ fontWeight: 600 }}>
          Ingresá la contraseña para usar la app.
        </p>
        <input
          value={clave}
          onChange={(e) => {
            setClave(e.target.value.replace(/[^0-9]/g, ''));
            setError(false);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') verificar();
          }}
          inputMode="numeric"
          autoComplete="off"
          placeholder="Contraseña"
          className="campo-c text-center"
          style={{ height: '3.4rem', fontSize: '1.5rem', fontWeight: 800, letterSpacing: '0.3rem' }}
        />
        {error && (
          <p className="text-xs texto-rojo mt-2 text-center" style={{ fontWeight: 700 }}>
            Contraseña incorrecta
          </p>
        )}
        <button type="button" className="btn-c btn-rojo w-full mt-3" style={{ height: '3.2rem' }} onClick={verificar}>
          INGRESAR
        </button>
      </div>
    </div>
  );
}
