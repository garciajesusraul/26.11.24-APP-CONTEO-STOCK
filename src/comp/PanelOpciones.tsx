import { useState } from 'react';
import { Tema, Escala, ESCALAS } from '../lib/ajustes';
import { leerClaveInicio, guardarClaveInicio, claveCorrecta, cerrarSesion } from '../lib/seguridad';
import type { EstadoApp } from '../lib/retiros';
import { Selector } from './Selector';
import { PanelAdmin } from './PanelAdmin';
import { IconoExcel, IconoLuna, IconoLetra, IconoWhatsapp, IconoCandado, IconoOjo, IconoUsuario } from './Iconos';

export interface PanelOpcionesProps {
  abierto: boolean;
  onCerrar: () => void;
  tema: Tema;
  setTema: (t: Tema) => void;
  escala: Escala;
  setEscala: (e: Escala) => void;
  onExportar: () => void;
  onCompartir: () => void;
  usuarioActual: string;
  esAdmin?: boolean;
  estadoApp?: EstadoApp | null;
  onCambioEstado?: () => void;
  modoTotal?: boolean;
  onCambioModoTotal?: (v: boolean) => void;
  /** Cerrar la sesión: la próxima vez se pide usuario y contraseña de nuevo. */
  onCerrarSesion?: () => void;
  /** Abrir la pantalla de HACER STOCK desde las opciones de Raúl. */
  onAbrirHacerStock?: () => void;
}

export function PanelOpciones({
  abierto,
  onCerrar,
  tema,
  setTema,
  escala,
  setEscala,
  onExportar,
  onCompartir,
  usuarioActual,
  esAdmin = false,
  estadoApp = null,
  onCambioEstado,
  modoTotal = false,
  onCambioModoTotal,
  onCerrarSesion,
  onAbrirHacerStock,
}: PanelOpcionesProps) {
  const [claveActual, setClaveActual] = useState('');
  const [claveNueva, setClaveNueva] = useState('');
  const [mensajeClave, setMensajeClave] = useState('');
  const [mostrarClave, setMostrarClave] = useState(false);

  const esRaul = usuarioActual.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim() === 'raul';

  const cambiarClave = () => {
    if (!claveCorrecta(claveActual, leerClaveInicio())) {
      setMensajeClave('La contraseña actual es incorrecta');
      return;
    }
    if (!/^\d+$/.test(claveNueva) || claveNueva.length < 4) {
      setMensajeClave('La nueva contraseña debe tener al menos 4 números');
      return;
    }
    guardarClaveInicio(claveNueva);
    setMensajeClave('Contraseña cambiada');
    setClaveActual('');
    setClaveNueva('');
  };

  if (!abierto) return null;

  return (
    <div className="pantalla-completa">
      {/* Cabecera */}
      <div className="barra-top">
        <div className="marca">
          <span className="titulo" style={{ paddingLeft: '0.25rem' }}>
            Opciones
          </span>
        </div>
        <button type="button" className="btn-c" style={{ width: '2.4rem', height: '2.4rem', background: 'transparent', border: 'none', color: '#fff' }} onClick={onCerrar}>
          ✕
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        <div className="mx-auto" style={{ maxWidth: '32rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {/* Exportar */}
          <div className="tarjeta-c p-3">
            <div className="flex items-center gap-2 mb-3">
              <span className="texto-rojo flex">
                <IconoExcel size={20} />
              </span>
              <span style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--texto)' }}>Exportar a Excel</span>
              <span className="text-xs texto-sec ml-auto">con fotos</span>
            </div>
            <p className="text-sm mb-3 texto-medio">
              Todos los registros de todos los días con las fotos adentro.
            </p>
            <div className="flex flex-col gap-2">
              <button type="button" className="btn-c btn-rojo w-full" style={{ height: '3.2rem' }} onClick={() => { onExportar(); onCerrar(); }}>
                EXPORTAR A EXCEL
              </button>
              <button
                type="button"
                className="btn-c w-full"
                style={{ height: '3.2rem', background: '#25D366', color: '#FFFFFF', borderColor: '#25D366' }}
                onClick={() => { onCompartir(); onCerrar(); }}
              >
                <IconoWhatsapp size={19} />
                COMPARTIR POR WHATSAPP
              </button>
            </div>
          </div>

          {/* Modo claro / oscuro (desplegable) */}
          <div className="tarjeta-c p-3">
            <div className="flex items-center gap-2 mb-3">
              <span className="texto-rojo flex">
                <IconoLuna size={20} />
              </span>
              <span style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--texto)' }}>Modo de la pantalla</span>
            </div>
            <Selector
              valor={tema}
              placeholder="Elegir modo"
              opciones={[
                { valor: 'claro', etiqueta: 'Modo claro' },
                { valor: 'oscuro', etiqueta: 'Modo oscuro' },
              ]}
              onCambio={(v) => setTema(v as Tema)}
              alto="3.4rem"
            />
            <p className="text-sm mt-2 texto-medio">Se recuerda al cerrar la app.</p>
          </div>

          {/* Tamaño de la app (desplegable) */}
          <div className="tarjeta-c p-3">
            <div className="flex items-center gap-2 mb-3">
              <span className="texto-rojo flex">
                <IconoLetra size={20} />
              </span>
              <span style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--texto)' }}>Tamaño de la app</span>
            </div>
            <Selector
              valor={String(escala)}
              placeholder="Elegir tamaño"
              opciones={ESCALAS.map((e) => ({ valor: String(e), etiqueta: `${Math.round(e * 100)}%` }))}
              onCambio={(v) => setEscala(Number(v) as Escala)}
              alto="3.4rem"
            />
            <p className="text-sm mt-2 texto-medio">
              Achica o agranda toda la app (botones, letras y fotos). Se recuerda al cerrar.
            </p>
          </div>

          {esRaul && (
            <div className="tarjeta-c p-3">
              <div className="flex items-center gap-2 mb-3">
                <span className="texto-rojo flex">
                  <IconoCandado size={20} />
                </span>
                <span style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--texto)' }}>Contraseña de inicio de usuario común</span>
              </div>
              {/* Clave actual, se puede ver para el caso de que se olvide */}
              <div
                className="flex items-center justify-between gap-2 mb-3 p-2 rounded-xl"
                style={{ background: 'var(--tarjeta-suave)', border: '1px solid var(--borde)' }}
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm texto-sec" style={{ fontWeight: 700 }}>
                    Clave actual:
                  </span>
                  <span className="font-mono" style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--texto)' }}>
                    {mostrarClave ? leerClaveInicio() : '••••'}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn-c flex-shrink-0"
                  style={{ height: '2.3rem', padding: '0 0.7rem', fontSize: '0.8rem', gap: '0.35rem' }}
                  onClick={() => setMostrarClave((v) => !v)}
                  title={mostrarClave ? 'Ocultar clave' : 'Ver clave'}
                >
                  <IconoOjo size={17} cerrado={mostrarClave} />
                  {mostrarClave ? 'OCULTAR' : 'VER'}
                </button>
              </div>

              <div className="flex flex-col gap-2">
                <input
                  value={claveActual}
                  onChange={(e) => {
                    setClaveActual(e.target.value.replace(/[^0-9]/g, ''));
                    setMensajeClave('');
                  }}
                  inputMode="numeric"
                  placeholder="Contraseña actual"
                  className="campo-c"
                  style={{ height: '3rem' }}
                />
                <input
                  value={claveNueva}
                  onChange={(e) => {
                    setClaveNueva(e.target.value.replace(/[^0-9]/g, ''));
                    setMensajeClave('');
                  }}
                  inputMode="numeric"
                  placeholder="Nueva contraseña"
                  className="campo-c"
                  style={{ height: '3rem' }}
                />
                <button type="button" className="btn-c btn-rojo w-full" style={{ height: '3rem' }} onClick={cambiarClave}>
                  CAMBIAR CONTRASEÑA
                </button>
                {mensajeClave && (
                  <p className="text-xs texto-medio text-center" style={{ fontWeight: 700 }}>
                    {mensajeClave}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* ─── Cerrar sesión (para todos los usuarios) ─── */}
          <div className="tarjeta-c p-3">
            <div className="flex items-center gap-2 mb-2">
              <span className="texto-rojo flex">
                <IconoUsuario size={20} />
              </span>
              <span style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--texto)' }}>Sesión</span>
            </div>
            <p className="text-sm mb-2 texto-medio">
              Estás usando la app como <b>{usuarioActual}</b>. Si cerrás la sesión, la próxima vez hay que elegir usuario y poner la contraseña de nuevo.
            </p>
            <button
              type="button"
              className="btn-c btn-rojo w-full"
              style={{ height: '3.2rem', fontWeight: 800 }}
              onClick={() => {
                if (!window.confirm('¿Cerrar la sesión? La próxima vez hay que elegir usuario y poner la contraseña.')) return;
                cerrarSesion();
                onCerrar();
                onCerrarSesion?.();
              }}
            >
              CERRAR SESIÓN
            </button>
          </div>

          {/* ═══ Modo total (solo Raúl): abre todas las pantallas para probarlas ═══ */}
          {esAdmin && (
            <div className="tarjeta-c p-3">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--texto)' }}>Modo de la app</span>
                <span
                  className="text-xs"
                  style={{
                    fontWeight: 800,
                    padding: '0.2rem 0.6rem',
                    borderRadius: 9999,
                    background: modoTotal ? 'var(--rojo)' : 'var(--tarjeta-suave)',
                    color: modoTotal ? '#FFFFFF' : 'var(--texto-medio)',
                    border: '1px solid var(--borde)',
                  }}
                >
                  {modoTotal ? 'MODO TOTAL' : 'MODO NORMAL'}
                </span>
              </div>
              <p className="text-sm mb-2 texto-medio">
                En <b>modo normal</b> se cumplen las reglas y las fechas: lo que se ve depende de los permisos y del día.
                En <b>modo total</b> vos podés abrir todas las pantallas (RETIROS-INGRESOS, VER y HACER STOCK) para ver cómo quedaron y probarlas.
              </p>
              <button
                type="button"
                className={modoTotal ? 'btn-c w-full' : 'btn-c btn-rojo w-full'}
                style={{ height: '3.2rem', fontWeight: 800 }}
                onClick={() => onCambioModoTotal?.(!modoTotal)}
              >
                {modoTotal ? 'VOLVER A MODO NORMAL' : 'PASAR A MODO TOTAL'}
              </button>
            </div>
          )}

          {/* ═══ Todo lo de Raúl: cierre, permisos, favoritos ═══ */}
          {esAdmin && (
            <PanelAdmin
              estadoApp={estadoApp}
              onCambioEstado={onCambioEstado ?? (() => {})}
              onIrACarga={() => {
                onCerrar();
                onAbrirHacerStock?.();
              }}
            />
          )}

          <button type="button" className="btn-c w-full" style={{ height: '3.2rem' }} onClick={onCerrar}>
            VOLVER
          </button>
        </div>
      </div>
    </div>
  );
}