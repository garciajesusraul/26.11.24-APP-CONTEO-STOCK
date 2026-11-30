import { Tema, Escala, ESCALAS } from '../lib/ajustes';
import { Selector } from './Selector';
import { IconoExcel, IconoLuna, IconoLetra } from './Iconos';

export interface PanelOpcionesProps {
  abierto: boolean;
  onCerrar: () => void;
  tema: Tema;
  setTema: (t: Tema) => void;
  escala: Escala;
  setEscala: (e: Escala) => void;
  onExportar: () => void;
}

export function PanelOpciones({
  abierto,
  onCerrar,
  tema,
  setTema,
  escala,
  setEscala,
  onExportar,
}: PanelOpcionesProps) {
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
              Exporta todos los registros de todos los días con las fotos adentro. Se puede compartir por WhatsApp.
            </p>
            <button type="button" className="btn-c btn-rojo w-full" style={{ height: '3.2rem' }} onClick={() => { onExportar(); onCerrar(); }}>
              EXPORTAR A EXCEL
            </button>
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

          <button type="button" className="btn-c w-full" style={{ height: '3.2rem' }} onClick={onCerrar}>
            VOLVER
          </button>
        </div>
      </div>
    </div>
  );
}