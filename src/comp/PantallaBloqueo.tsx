import { useState, useEffect, useRef } from 'react';
import { leerClaveInicio, marcarDesbloqueado, claveCorrecta, autorizarRaul, CLAVE_RAUL_POR_DEFECTO } from '../lib/seguridad';
import { listarUsuarios } from '../lib/api';
import { guardarUsuario } from '../lib/ajustes';
import { Selector } from './Selector';
import { IconoCandado, IconoUsuario } from './Iconos';

const SIN_TILDES = (t: string) =>
  (t ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

/**
 * Pantalla de entrada: hay que elegir USUARIO y poner la CONTRASEÑA.
 * - Para todos la contraseña es la de inicio (2026), salvo Raúl que es la suya (1123).
 * - Después de entrar, no las vuelve a pedir en ese dispositivo (hasta que se cierre sesión).
 *
 * En la PC el cuadro de la contraseña a veces no agarra el foco, por eso:
 * - se enfoca solo al abrir,
 * - se puede tocar en cualquier lado para que encienda,
 * - y abajo hay un teclado numérico para ponerla con el mouse.
 */
export function PantallaBloqueo({ onDesbloquear }: { onDesbloquear: (usuario: string) => void }) {
  const [usuarios, setUsuarios] = useState<string[]>([]);
  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);
  const inputClave = useRef<HTMLInputElement>(null);

  useEffect(() => {
    (async () => {
      try {
        const lista = await listarUsuarios();
        setUsuarios(lista.map((u) => u.nombre));
      } catch {
        // si no hay internet, se puede escribir el usuario a mano
      } finally {
        setCargando(false);
      }
    })();
  }, []);

  // En la PC a veces el cuadro no se enciende solo: lo forzamos un toque después.
  useEffect(() => {
    const t = setTimeout(() => inputClave.current?.focus(), 350);
    return () => clearTimeout(t);
  }, []);

  const esRaul = SIN_TILDES(usuario) === 'raul';

  const enfocarClave = () => inputClave.current?.focus();

  const verificar = () => {
    if (!usuario.trim()) {
      setError('Elegí el usuario');
      return;
    }
    const esperada = esRaul ? CLAVE_RAUL_POR_DEFECTO : leerClaveInicio();
    if (!claveCorrecta(clave, esperada)) {
      setError(esRaul ? 'Contraseña de Raúl incorrecta' : 'Contraseña incorrecta');
      setClave('');
      enfocarClave();
      return;
    }
    marcarDesbloqueado();
    guardarUsuario(usuario.trim());
    if (esRaul) autorizarRaul();
    onDesbloquear(usuario.trim());
  };

  const agregarDigito = (d: string) => {
    setError('');
    setClave((c) => (c + d).slice(0, 10));
    enfocarClave();
  };

  const borrarDigito = () => {
    setError('');
    setClave((c) => c.slice(0, -1));
    enfocarClave();
  };

  const TECLAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div className="pantalla-completa" style={{ overflowY: 'auto' }}>
      <div style={{ margin: 'auto', width: '100%', maxWidth: '22rem', padding: '1rem' }}>
        <div className="tarjeta-c w-full p-4">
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
            Elegí tu usuario y poné la contraseña para entrar.
          </p>

          <div className="flex flex-col gap-3">
            {/* ─── Usuario ─── */}
            <div>
              <label className="block text-sm font-medium texto-sec mb-1">Usuario</label>
              {usuarios.length > 0 ? (
                <Selector
                  valor={usuario}
                  placeholder="Elegir usuario"
                  icono={<IconoUsuario size={19} />}
                  opciones={usuarios.map((u) => ({ valor: u, etiqueta: u }))}
                  onCambio={(v) => {
                    setUsuario(v);
                    setError('');
                    enfocarClave();
                  }}
                  alto="3.4rem"
                />
              ) : (
                <input
                  value={usuario}
                  onChange={(e) => {
                    setUsuario(e.target.value);
                    setError('');
                  }}
                  placeholder={cargando ? 'Cargando usuarios…' : 'Escribí tu usuario'}
                  className="campo-c w-full"
                  style={{ height: '3.4rem', fontSize: '1.05rem' }}
                />
              )}
            </div>

            {/* ─── Contraseña ─── */}
            <div>
              <label className="block text-sm font-medium texto-sec mb-1">Contraseña</label>
              <input
                ref={inputClave}
                value={clave}
                onChange={(e) => {
                  setClave(e.target.value.replace(/[^0-9]/g, '').slice(0, 10));
                  setError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') verificar();
                }}
                onClick={enfocarClave}
                onTouchStart={enfocarClave}
                autoFocus
                type="text"
                inputMode="numeric"
                autoComplete="off"
                spellCheck={false}
                placeholder="Contraseña"
                className="campo-c text-center"
                style={{
                  height: '3.6rem',
                  fontSize: '1.6rem',
                  fontWeight: 800,
                  letterSpacing: '0.3rem',
                  cursor: 'text',
                }}
              />
            </div>
          </div>

          {error && (
            <p className="text-xs texto-rojo mt-2 text-center" style={{ fontWeight: 700 }}>
              {error}
            </p>
          )}

          {/* ─── Teclado numérico (para la PC) ─── */}
          <div className="grid grid-cols-3 gap-2 mt-3">
            {TECLAS.map((t) => (
              <button
                key={t}
                type="button"
                className="btn-c"
                style={{ height: '3rem', fontSize: '1.35rem', fontWeight: 800 }}
                onClick={() => agregarDigito(t)}
              >
                {t}
              </button>
            ))}
            <button
              type="button"
              className="btn-c"
              style={{ height: '3rem', fontSize: '0.85rem', fontWeight: 700 }}
              onClick={() => {
                setError('');
                setClave('');
                enfocarClave();
              }}
              title="Borrar todo"
            >
              BORRAR
            </button>
            <button
              type="button"
              className="btn-c"
              style={{ height: '3rem', fontSize: '1.35rem', fontWeight: 800 }}
              onClick={() => agregarDigito('0')}
            >
              0
            </button>
            <button
              type="button"
              className="btn-c"
              style={{ height: '3rem', fontSize: '1.2rem', fontWeight: 800 }}
              onClick={borrarDigito}
              title="Borrar el último número"
            >
              ⌫
            </button>
          </div>

          <button type="button" className="btn-c btn-rojo w-full mt-3" style={{ height: '3.2rem' }} onClick={verificar}>
            INGRESAR
          </button>
        </div>
      </div>
    </div>
  );
}
