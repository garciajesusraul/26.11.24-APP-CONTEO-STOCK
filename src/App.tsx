import { useState, useEffect } from 'react';
import { generarExcelConFotos, compartirExcel, compartirArchivo } from './lib/exportar';
import { cargarAjustes, guardarTema, guardarEscala, Tema, Escala } from './lib/ajustes';
import Carga from './pantallas/Carga';
import Ver from './pantallas/Ver';
import { PanelOpciones } from './comp/PanelOpciones';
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

  const manejarCompartir = async () => {
    setExportando(true);
    setExportProgreso('Preparando Excel para compartir…');
    try {
      const { listarTodosRegistros } = await import('./lib/api');
      const todos = await listarTodosRegistros();
      const blob = await generarExcelConFotos(todos);
      const nombre = nombreExcel();
      setExportando(false);
      setExportProgreso('');
      // Si el celular no abre la hoja de compartir (el gesto ya pasó), mostramos el botón
      const listo = await compartirArchivo(blob, nombre);
      if (!listo) setArchivoCompartir({ blob, nombre });
    } catch (e: any) {
      setExportando(false);
      setExportProgreso('');
      alert('No se pudo preparar el Excel: ' + (e.message || 'error desconocido'));
    }
  };

  const manejarExportar = async () => {
    setExportando(true);
    setExportProgreso('Descargando registros…');
    try {
      // Importante: para exportar necesitamos todos los registros, no solo los 50 de pantalla.
      // listarTodosRegistros está en api pero no se importa aquí; se importa abajo.
      const { listarTodosRegistros } = await import('./lib/api');
      const todos = await listarTodosRegistros();
      setExportProgreso(`Preparando Excel con ${todos.length} registros…`);
      const blob = await generarExcelConFotos(todos);
      await compartirExcel(blob, nombreExcel());
    } catch (e: any) {
      alert('No se pudo exportar: ' + (e.message || 'error desconocido'));
    } finally {
      setExportando(false);
      setExportProgreso('');
    }
  };

  return (
    <div className="app min-h-100dvh">
      {pantalla === 'carga' ? (
        <Carga onAbrirOpciones={() => setAbrirOpciones(true)} />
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
          onExportar={manejarExportar}
          onCompartir={manejarCompartir}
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
    </div>
  );
}
