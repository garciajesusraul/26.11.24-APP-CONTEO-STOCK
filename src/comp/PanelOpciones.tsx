import { Tema, Escala, ESCALAS } from '../lib/ajustes';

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
    <div className="panel fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#121417]/50 backdrop-blur-sm">
      <div onClick={onCerrar} className="absolute inset-0" />
      <div className="panel-card w-full max-w-md bg-white dark:bg-[#121417] rounded-2xl shadow-2xl border border-[#2C3138] dark:border-[#3A3F46] overflow-hidden flex flex-col max-h-[90dvh]">
        <div className="p-5 border-b border-[#E5E7EB] dark:border-[#2C3138] flex items-center justify-between">
          <h3 className="text-lg font-bold text-[#1A1A1A] dark:text-[#F2F3F5]">Opciones</h3>
          <button onClick={onCerrar} className="p-2 text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#DC2626] dark:hover:text-[#FCA5A5]">✕</button>
        </div>

        <div className="p-4 overflow-y-auto">
          <div className="opcion mb-6 border-b border-[#E5E7EB] dark:border-[#2C3138] pb-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-lg font-medium text-[#1A1A1A] dark:text-[#F2F3F5]">Exportar a Excel</span>
              <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">con fotos</span>
            </div>
            <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF] mb-3">
              Exporta todos los registros de todos los días con las fotos embebidas. Se puede compartir por WhatsApp.
            </p>
            <button
              onClick={() => {
                onExportar();
                onCerrar();
              }}
              className="btn-exportar w-full h-12 bg-[#1565C0] text-white text-lg font-bold rounded-xl active:opacity-90 transition-opacity"
            >
              Exportar a Excel
            </button>
          </div>

          <div className="opcion mb-6 border-b border-[#E5E7EB] dark:border-[#2C3138] pb-4">
            <div className="flex items-center justify-between">
              <span className="text-lg font-medium text-[#1A1A1A] dark:text-[#F2F3F5]">Modo oscuro</span>
              <button
                onClick={() => setTema(tema === 'claro' ? 'oscuro' : 'claro')}
                className={`interruptor h-6 w-12 rounded-full p-1 transition-colors ${
                  tema === 'oscuro'
                    ? 'bg-[#4C9AFF]'
                    : 'bg-[#E5E7EB] dark:bg-[#3A3F46]'
                }`}
              >
                <span
                  className={`bolita block w-4 h-4 rounded-full bg-white shadow-md transition-transform ${
                    tema === 'oscuro' ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF] mt-2">
              Cambia el aspecto de la app. Se recuerda al cerrar.
            </p>
          </div>

          <div className="opcion mb-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-lg font-medium text-[#1A1A1A] dark:text-[#F2F3F5]">Tamaño de letra</span>
              <span className="text-xs font-bold text-[#4C9AFF]">{Math.round(escala * 100)}%</span>
            </div>
            <div className="flex gap-2">
              {ESCALAS.map((e) => (
                <button
                  key={e}
                  onClick={() => setEscala(e)}
                  className={`escala-btn h-10 w-10 rounded-xl text-lg font-bold transition-all ${
                    escala === e
                      ? 'bg-[#4C9AFF] text-white border border-[#4C9AFF] shadow-md'
                      : 'bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-[#1A1A1A] dark:text-[#F2F3F5] hover:bg-[#E5E7EB] dark:hover:bg-[#2A303A]'
                  }`}
                >
                  {Math.round(e * 100)}%
                </button>
              ))}
            </div>
            <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF] mt-2">
              Afecta a toda la app. Se recuerda al cerrar.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
