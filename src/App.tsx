import { useState, useEffect } from 'react';
import { generarExcelConFotos, compartirExcel, compartirArchivo } from './lib/exportar';
import { cargarAjustes, guardarTema, guardarEscala, guardarUsuario, Tema, Escala } from './lib/ajustes';
import Carga from './pantallas/Carga';
import Ver from './pantallas/Ver';
import { PanelOpciones } from './comp/PanelOpciones';
import { PantallaBloqueo } from './comp/PantallaBloqueo';
import { estaDesbloqueado } from './lib/seguridad';
import { IconoExcel, IconoWhatsapp } from './comp/Iconos';

export default function App() {
  // Los ajustes se leen una sola vez, al arrancar (así no se pisan con el valor inicial)
  const [ajustesIniciales] = useState(() => cargarAjustes());

  const [pantalla, setPantalla] = useState<'carga' | 'ver'>('carga');
  const [abrirOpciones, setAbrirOpciones] = useState(false);
  const [tema, setTema] = useState<Tema>(ajustesIniciales.tema);
  const [escala, setEscala] = useState<Escala>(ajustesIniciales.escala);
  const [exportando, setExportando] = useState(false);
  const [exportProgreso, setExportProgreso] = useState('');
  const [archivoCompartir, setArchivoCompartir] = useState<{ blob: Blob; nombre: string } | null>(null);
  const [usuarioActual, setUsuarioActual] = useState(ajustesIniciales.usuario);
  const [modoPendiente, setModoPendiente] = useState<'exportar' | 'compartir' | null>(null);
  const [bloqueado, setBloqueado] = useState(!estaDesbloqueado());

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

  // Comparación sin tildes ni distinción de mayúsculas (Raúl / Raul)
  const esRaul = (nombre: string) =>
    nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim() === 'raul';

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
      const blob = await generarExcelConFotos(registros);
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
    if (esRaul(usuarioActual)) setModoPendiente(accion);
    else void ejecutarAccion(accion, false);
  };

  return (
    <div className="app min-h-100dvh">
      {pantalla === 'carga' ? (
        <Carga
          onAbrirOpciones={(u) => {
            if (u) {
              setUsuarioActual(u);
              guardarUsuario(u);
            }
            setAbrirOpciones(true);
          }}
        />
      ) : (
        <Ver onVolver={() => setPantalla('carga')} onAbrirOpciones={() => setAbrirOpciones(true)} />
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
