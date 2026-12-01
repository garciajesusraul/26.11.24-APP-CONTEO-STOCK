import { useState, useEffect, useMemo, useCallback } from 'react';
import { generarExcelStock, compartirExcel, compartirArchivo } from './lib/exportar';
import { cargarAjustes, guardarTema, guardarEscala, guardarUsuario, Tema, Escala } from './lib/ajustes';
import { obtenerEstadoApp, permisosDe, type EstadoApp, type PermisosUsuario } from './lib/retiros';
import Carga from './pantallas/Carga';
import Ver from './pantallas/Ver';
import Retiros from './pantallas/Retiros';
import { PanelOpciones } from './comp/PanelOpciones';
import { PantallaBloqueo } from './comp/PantallaBloqueo';
import { estaDesbloqueado } from './lib/seguridad';
import { IconoExcel, IconoWhatsapp } from './comp/Iconos';

type Pantalla = 'carga' | 'ver' | 'retiros';

const SIN_TILDES = (t: string) =>
  (t ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export default function App() {
  // Los ajustes se leen una sola vez, al arrancar (así no se pisan con el valor inicial)
  const [ajustesIniciales] = useState(() => cargarAjustes());

  const [pantalla, setPantalla] = useState<Pantalla>('carga');
  const [abrirOpciones, setAbrirOpciones] = useState(false);
  const [tema, setTema] = useState<Tema>(ajustesIniciales.tema);
  const [escala, setEscala] = useState<Escala>(ajustesIniciales.escala);
  const [exportando, setExportando] = useState(false);
  const [exportProgreso, setExportProgreso] = useState('');
  const [archivoCompartir, setArchivoCompartir] = useState<{ blob: Blob; nombre: string } | null>(null);
  const [usuarioActual, setUsuarioActual] = useState(ajustesIniciales.usuario);
  const [modoPendiente, setModoPendiente] = useState<'exportar' | 'compartir' | null>(null);
  const [bloqueado, setBloqueado] = useState(!estaDesbloqueado());

  // ---------- Estado de la app (cierre, modo) y permisos del usuario ----------
  const [estadoApp, setEstadoApp] = useState<EstadoApp | null>(null);
  const [permisos, setPermisos] = useState<PermisosUsuario | null>(null);
  const [cargandoEstado, setCargandoEstado] = useState(true);
  const [aviso, setAviso] = useState<string | null>(null);

  const esRaul = SIN_TILDES(usuarioActual) === 'raul';

  const revisarEstado = useCallback(async () => {
    try {
      const [est, perm] = await Promise.all([obtenerEstadoApp(), permisosDe(usuarioActual)]);
      setEstadoApp(est);
      setPermisos(perm);
      if (est.aviso === 'FALTA_CERRAR_CONTEO' && est.modo === 'RETIROS') {
        setAviso('Falta cerrar el conteo. Hacelo desde Opciones antes de seguir.');
      } else if (est.aviso) {
        setAviso(est.aviso);
      }
      return { est, perm };
    } catch {
      // si falla la revisión, la app sigue con lo que tenía
      return null;
    } finally {
      setCargandoEstado(false);
    }
  }, [usuarioActual]);

  useEffect(() => {
    void revisarEstado();
  }, [revisarEstado]);

  // Pantalla inicial según el modo y los permisos (se fija una sola vez al abrir)
  const [pantallaFijada, setPantallaFijada] = useState(false);
  useEffect(() => {
    if (pantallaFijada || !estadoApp || !permisos) return;
    if (!permisos.entra) return;
    if (estadoApp.modo === 'RETIROS' && permisos.retira) {
      setPantalla('retiros');
    } else if (estadoApp.conteo_cerrado) {
      // Entre el cierre y el 07/12 la app abre en VER
      setPantalla('ver');
    } else {
      setPantalla(permisos.carga_conteo ? 'carga' : 'ver');
    }
    setPantallaFijada(true);
  }, [estadoApp, permisos, pantallaFijada]);

  useEffect(() => {
    document.documentElement.setAttribute('data-tema', tema);
    document.documentElement.style.setProperty('--escala', String(escala));
    guardarTema(tema);
    guardarEscala(escala);
  }, [tema, escala]);

  useEffect(() => {
    const irAVer = () => setPantalla('ver');
    const irAVerSinGuardar = () => setPantalla('ver');
    window.addEventListener('ir-a-ver', irAVer);
    window.addEventListener('ir-a-ver-sin-guardar', irAVerSinGuardar);
    return () => {
      window.removeEventListener('ir-a-ver', irAVer);
      window.removeEventListener('ir-a-ver-sin-guardar', irAVerSinGuardar);
    };
  }, []);

  const nombreExcel = () =>
    `Conteo_stock_${new Date().toISOString().slice(0, 10)}_${new Date().toISOString().slice(11, 13)}${new Date().toISOString().slice(14, 16)}.xlsx`;

  /** Genera el Excel con los registros elegidos y hace lo que pidió el usuario. */
  const ejecutarAccion = async (accion: 'exportar' | 'compartir', todosLosUsuarios: boolean) => {
    setExportando(true);
    setExportProgreso('Buscando registros…');
    try {
      const { listarTodosRegistros } = await import('./lib/api');
      const todos = await listarTodosRegistros();
      // Por defecto, solo lo que cargó el usuario actual
      const registros = todosLosUsuarios ? todos : todos.filter((r) => r.usuario === usuarioActual);
      setExportProgreso(`Preparando Excel con ${registros.length} registros…`);
      // El Excel completo: Stock al día + MOVIMIENTOS + Conteo con fotos
      const blob = await generarExcelStock(registros);
      const nombre = nombreExcel();
      setExportando(false);
      setExportProgreso('');

      if (accion === 'exportar') {
        await compartirExcel(blob, nombre);
      } else {
        // Si el celular no abre la hoja de compartir, mostramos el botón con un gesto fresco
        const listo = await compartirArchivo(blob, nombre);
        if (!listo) setArchivoCompartir({ blob, nombre });
      }
    } catch (e: any) {
      setExportando(false);
      setExportProgreso('');
      alert('No se pudo preparar el Excel: ' + (e.message || 'error desconocido'));
    }
  };

  /** Solo Raúl elige si quiere sus registros o los de todos. */
  const pedirModo = (accion: 'exportar' | 'compartir') => {
    if (esRaul) setModoPendiente(accion);
    else void ejecutarAccion(accion, false);
  };

  const cambiarUsuario = (u?: string) => {
    if (u) {
      setUsuarioActual(u);
      guardarUsuario(u);
      // Recalcula los permisos del usuario nuevo
      void revisarEstado();
    }
  };

  // ---------- Pantallas disponibles (barra de abajo en modo RETIROS) ----------
  const pestanas = useMemo(() => {
    if (!estadoApp || !permisos) return [];
    if (estadoApp.modo !== 'RETIROS') return [];
    const lista: Array<{ id: Pantalla; texto: string }> = [];
    if (permisos.retira) lista.push({ id: 'retiros', texto: esRaul ? 'RETIROS-INGRESOS' : 'RETIROS' });
    lista.push({ id: 'ver', texto: 'VER' });
    if (permisos.carga_conteo) lista.push({ id: 'carga', texto: esRaul ? 'HACER STOCK' : 'CARGA' });
    return lista;
  }, [estadoApp, permisos, esRaul]);

  // ---------- Pantallas bloqueadas ----------
  if (cargandoEstado && !estadoApp) {
    return (
      <div className="min-h-100dvh flex items-center justify-center" style={{ background: 'var(--fondo)' }}>
        <p className="texto-sec" style={{ fontWeight: 700 }}>
          Abriendo…
        </p>
      </div>
    );
  }

  const sinPermiso = permisos && !permisos.entra;
  const appBloqueada = estadoApp?.app_bloqueada && !esRaul;

  if (appBloqueada) {
    return (
      <div className="min-h-100dvh flex flex-col items-center justify-center gap-3 p-6" style={{ background: 'var(--fondo)' }}>
        <div style={{ fontWeight: 800, fontSize: '1.2rem', color: 'var(--texto)', textAlign: 'center' }}>La app está bloqueada</div>
        <p className="text-sm texto-sec text-center" style={{ fontWeight: 600 }}>
          Solo Raúl puede entrar. Si necesitás usarla, avisale.
        </p>
      </div>
    );
  }

  if (sinPermiso) {
    return (
      <div className="min-h-100dvh flex flex-col items-center justify-center gap-3 p-6" style={{ background: 'var(--fondo)' }}>
        <div style={{ fontWeight: 800, fontSize: '1.2rem', color: 'var(--rojo)', textAlign: 'center' }}>No tenés permiso para entrar</div>
        <p className="text-sm texto-sec text-center" style={{ fontWeight: 600 }}>
          Hablelo con Raúl para que te habilite el acceso.
        </p>
      </div>
    );
  }

  const soloLectura = !!estadoApp?.conteo_cerrado || (permisos ? !permisos.edita : false);
  const modoRetiros = estadoApp?.modo === 'RETIROS';

  return (
    <div className="app min-h-100dvh">
      {pantalla === 'carga' ? (
        <Carga
          onAbrirOpciones={(u) => {
            cambiarUsuario(u);
            setAbrirOpciones(true);
          }}
          onUsuarioCambio={(u) => cambiarUsuario(u)}
          trabado={!!estadoApp?.conteo_cerrado}
          ocultarBarraInferior={modoRetiros && pestanas.length > 0}
          soloLectura={soloLectura}
        />
      ) : pantalla === 'retiros' && permisos?.retira ? (
        <Retiros
          usuario={usuarioActual}
          esAdmin={esRaul}
          onVolver={() => setPantalla('ver')}
          onAbrirOpciones={(u) => {
            cambiarUsuario(u);
            setAbrirOpciones(true);
          }}
        />
      ) : (
        <Ver
          onVolver={() => setPantalla(modoRetiros && permisos?.retira ? 'retiros' : 'carga')}
          onAbrirOpciones={() => setAbrirOpciones(true)}
          soloLectura={soloLectura}
        />
      )}

      {/* ─── Barra de pantallas (solo en modo RETIROS) ─── */}
      {modoRetiros && pestanas.length > 1 && (
        <div className="barra-bottom" style={{ justifyContent: 'center' }}>
          {pestanas.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPantalla(p.id)}
              className="btn-c"
              style={{
                flex: 1,
                maxWidth: '10rem',
                height: '3rem',
                fontSize: '0.82rem',
                fontWeight: 800,
                background: pantalla === p.id ? 'var(--rojo)' : 'var(--tarjeta-suave)',
                color: pantalla === p.id ? '#FFFFFF' : 'var(--texto)',
                borderColor: pantalla === p.id ? 'var(--rojo)' : 'var(--borde)',
              }}
            >
              {p.texto}
            </button>
          ))}
        </div>
      )}

      {/* ─── Aviso del estado de la app ─── */}
      {aviso && (
        <div className="modal-fondo">
          <div className="velo" onClick={() => setAviso(null)} />
          <div className="modal-caja" style={{ maxWidth: '24rem' }}>
            <div className="modal-cuerpo">
              <div className="flex flex-col gap-3 items-center text-center">
                <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--rojo)' }}>{aviso}</div>
                <button type="button" className="btn-c btn-rojo w-full" style={{ height: '3.2rem', fontWeight: 800 }} onClick={() => setAviso(null)}>
                  ENTENDIDO
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {abrirOpciones && (
        <PanelOpciones
          abierto={true}
          onCerrar={() => setAbrirOpciones(false)}
          tema={tema}
          setTema={setTema}
          escala={escala}
          setEscala={setEscala}
          onExportar={() => pedirModo('exportar')}
          onCompartir={() => pedirModo('compartir')}
          usuarioActual={usuarioActual}
          esAdmin={esRaul}
          estadoApp={estadoApp}
          onCambioEstado={() => void revisarEstado()}
        />
      )}

      {exportando && (
        <div className="modal-fondo">
          <div className="velo" />
          <div className="modal-caja" style={{ maxWidth: '22rem' }}>
            <div className="modal-cuerpo">
              <div className="flex flex-col items-center gap-3">
                <span className="texto-rojo flex">
                  <IconoExcel size={36} />
                </span>
                <div style={{ fontWeight: 800, fontSize: '1.15rem', color: 'var(--texto)' }}>Exportando a Excel</div>
                {exportProgreso && (
                  <div className="text-sm texto-medio text-center" style={{ fontWeight: 600 }}>
                    {exportProgreso}
                  </div>
                )}
                <div className="barra-progreso-c w-full" style={{ marginTop: '0.4rem' }}>
                  <span />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {archivoCompartir && (
        <div className="modal-fondo">
          <div className="velo" />
          <div className="modal-caja" style={{ maxWidth: '24rem' }}>
            <div className="modal-cuerpo">
              <div className="flex flex-col items-center gap-3">
                <span
                  className="flex"
                  style={{
                    width: '3.6rem',
                    height: '3.6rem',
                    borderRadius: 9999,
                    background: '#25D366',
                    color: '#FFFFFF',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <IconoWhatsapp size={30} />
                </span>
                <div style={{ fontWeight: 800, fontSize: '1.15rem', color: 'var(--texto)', textAlign: 'center' }}>
                  Excel listo para compartir
                </div>
                <p className="text-sm texto-medio text-center" style={{ fontWeight: 600 }}>
                  Tocá el botón y elegí WhatsApp y el contacto (3576461465).
                </p>
                <button
                  type="button"
                  className="w-full"
                  style={{
                    height: '3.4rem',
                    borderRadius: '0.9rem',
                    background: '#25D366',
                    color: '#FFFFFF',
                    border: 'none',
                    fontWeight: 800,
                    fontSize: '1.05rem',
                    cursor: 'pointer',
                  }}
                  onClick={async () => {
                    const ok = await compartirArchivo(archivoCompartir.blob, archivoCompartir.nombre);
                    if (!ok) compartirExcel(archivoCompartir.blob, archivoCompartir.nombre);
                    setArchivoCompartir(null);
                  }}
                >
                  COMPARTIR EXCEL
                </button>
                <button type="button" className="btn-c w-full" style={{ height: '3rem' }} onClick={() => setArchivoCompartir(null)}>
                  CANCELAR
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {bloqueado && <PantallaBloqueo onDesbloquear={() => setBloqueado(false)} />}

      {modoPendiente && (
        <div className="modal-fondo">
          <div className="velo" />
          <div className="modal-caja" style={{ maxWidth: '24rem' }}>
            <div className="modal-cuerpo">
              <div className="flex flex-col gap-3">
                <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--texto)', textAlign: 'center' }}>
                  ¿Qué registros querés incluir?
                </div>
                <button
                  type="button"
                  className="btn-c btn-rojo w-full"
                  style={{ height: '3.2rem', fontSize: '0.95rem' }}
                  onClick={() => {
                    const accion = modoPendiente;
                    setModoPendiente(null);
                    void ejecutarAccion(accion, false);
                  }}
                >
                  SOLO LO QUE CARGUÉ YO
                </button>
                <button
                  type="button"
                  className="btn-c w-full"
                  style={{ height: '3.2rem', fontSize: '0.95rem' }}
                  onClick={() => {
                    const accion = modoPendiente;
                    setModoPendiente(null);
                    void ejecutarAccion(accion, true);
                  }}
                >
                  TODO LO DE TODOS LOS USUARIOS
                </button>
                <button type="button" className="btn-c w-full" style={{ height: '3rem', background: 'transparent', border: 'none' }} onClick={() => setModoPendiente(null)}>
                  CANCELAR
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}