import { useState, useEffect } from 'react';
import { generarExcelConFotos, compartirExcel } from './lib/exportar';
import { cargarAjustes, guardarTema, guardarEscala, Tema, Escala } from './lib/ajustes';
import Carga from './pantallas/Carga';
import Ver from './pantallas/Ver';
import { PanelOpciones } from './comp/PanelOpciones';
import { IconoExcel } from './comp/Iconos';

export default function App() {
  // Los ajustes se leen una sola vez, al arrancar (así no se pisan con el valor inicial)
  const [ajustesIniciales] = useState(() => cargarAjustes());

  const [pantalla, setPantalla] = useState<'carga' | 'ver'>('carga');
  const [abrirOpciones, setAbrirOpciones] = useState(false);
  const [tema, setTema] = useState<Tema>(ajustesIniciales.tema);
  const [escala, setEscala] = useState<Escala>(ajustesIniciales.escala);
  const [exportando, setExportando] = useState(false);
  const [exportProgreso, setExportProgreso] = useState('');

  useEffect(() => {
    document.documentElement.setAttribute('data-tema', tema);
    document.documentElement.style.setProperty('--escala', String(escala));
    guardarTema(tema);
    guardarEscala(escala);
  }, [tema, escala]);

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
      const nombre = `Conteo_stock_${new Date().toISOString().slice(0, 10)}_${new Date().toISOString().slice(11, 13)}${new Date().toISOString().slice(14, 16)}.xlsx`;
      await compartirExcel(blob, nombre);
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
    </div>
  );
}
