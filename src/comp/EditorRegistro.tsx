import { useState, useEffect } from 'react';
import { obtenerRegistro, actualizarRegistro, borrarRegistro } from '../lib/api';
import { subirFoto, borrarFotoStorage } from '../lib/fotos';
import { SUPABASE_URL } from '../lib/supabase';
import type { Registro } from '../lib/tipos';

export interface EditorRegistroProps {
  abierto: boolean;
  registroId: string;
  onCerrar: () => void;
  onActualizado: () => void;
}

export function EditorRegistro({ abierto, registroId, onCerrar, onActualizado }: EditorRegistroProps) {
  if (!abierto) return null;

  const [registro, setRegistro] = useState<Registro | null>(null);
  const [cargando, setCargando] = useState(true);
  const [fotosPendientes, setFotosPendientes] = useState<File[]>([]);
  const [fotosParaBorrar, setFotosParaBorrar] = useState<string[]>([]);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [sector, setSector] = useState<Registro['sector']>('A');
  const [columna, setColumna] = useState<number | null>(null);
  const [fila, setFila] = useState<number | null>(null);
  const [casillero, setCasillero] = useState<number | null>(null);
  const [posicion, setPosicion] = useState<Registro['posicion']>(null);
  const [cantidad, setCantidad] = useState(1);
  const [descripcionManual, setDescripcionManual] = useState('');

  const sectores: Registro['sector'][] = ['A', 'B', 'C', 'D', 'E', 'ESCOBILLAS'];

  useEffect(() => {
    let montado = true;
    async function cargar() {
      try {
        const r = await obtenerRegistro(registroId);
        if (!montado) return;
        if (r) {
          setRegistro(r);
          setSector(r.sector);
          setColumna(r.columna);
          setFila(r.fila);
          setCasillero(r.casillero);
          setPosicion(r.posicion);
          setCantidad(r.cantidad);
          setDescripcionManual(r.descripcion_manual ?? '');
        }
      } catch (e) {
        setError('No se pudo cargar el registro');
      } finally {
        if (montado) setCargando(false);
      }
    }
    cargar();
    return () => { montado = false; };
  }, [registroId]);

  if (cargando) {
    return (
      <div className="editor fixed inset-0 z-50 flex items-center justify-center bg-[#121417]/60">
        <div className="text-[#1A1A1A] dark:text-[#F2F3F5]">Cargando…</div>
      </div>
    );
  }
  if (!registro) return null;

  const esVacio = registro.es_vacio;
  const mostrarColumnaFila = sector !== 'ESCOBILLAS' && sector !== 'E';
  const mostrarICD = sector !== 'E';

  const guardarCambios = async () => {
    setGuardando(true);
    try {
      const fotosActuales = (registro.fotos ?? []).map((f) => f.storage_path);

      const rutasNuevas: string[] = [];
      for (const archivo of fotosPendientes) {
        const path = await subirFoto(registroId, archivo, rutasNuevas.length + fotosActuales.length - fotosParaBorrar.length);
        rutasNuevas.push(path);
      }

      await actualizarRegistro(registroId, {
        sector,
        columna: mostrarColumnaFila ? columna : null,
        fila: mostrarColumnaFila ? fila : null,
        casillero: sector === 'E' ? casillero : null,
        posicion: mostrarICD ? posicion : null,
        cantidad: Number(cantidad),
        descripcion_manual: descripcionManual || null,
      });

      for (const p of fotosParaBorrar) {
        await borrarFotoStorage(p);
      }

      setGuardando(false);
      onActualizado();
      onCerrar();
    } catch (e: any) {
      setGuardando(false);
      setError(e.message || 'Error al guardar cambios');
    }
  };

  const borrarRegistroCompleto = async () => {
    if (!window.confirm('¿Borrar este registro? No se puede deshacer.')) return;
    try {
      const paths = (registro.fotos ?? []).map((f) => f.storage_path);
      await borrarRegistro(registroId, paths);
      onCerrar();
      onActualizado();
    } catch (e: any) {
      setError(e.message || 'Error al borrar');
    }
  };

  const agregarFotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    const archivos = Array.from(e.target.files ?? []);
    setFotosPendientes((prev) => [...prev, ...archivos]);
    e.target.value = '';
  };

  const quitarFotoPendiente = (i: number) => {
    setFotosPendientes((prev) => prev.filter((_, idx) => idx !== i));
  };

  const opcionSector = (s: Registro['sector']) => ({
    valor: s,
    etiqueta: s === 'ESCOBILLAS' ? 'SECTOR ESCOBILLAS' : s === 'E' ? 'SECTOR E (CLIPS)' : `SECTOR ${s}`,
  });

  return (
    <div className="editor fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#121417]/60 backdrop-blur-sm">
      <div onClick={onCerrar} className="absolute inset-0" />
      <div className="editor-card w-full max-w-md max-h-[95dvh] bg-white dark:bg-[#121417] rounded-2xl shadow-2xl border border-[#2C3138] dark:border-[#3A3F46] flex flex-col overflow-hidden">
        <div className="p-4 border-b border-[#E5E7EB] dark:border-[#2C3138] flex items-center justify-between">
          <h3 className="text-lg font-bold text-[#1A1A1A] dark:text-[#F2F3F5]">Editar registro</h3>
          <button onClick={onCerrar} className="p-2 text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#DC2626] dark:hover:text-[#FCA5A5]">✕</button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-sm text-[#DC2626]">{error}</div>
          )}

          <div>
            <label className="block text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1">Código</label>
            <div className="text-lg font-mono text-[#1A1A1A] dark:text-[#F2F3F5] bg-[#F5F6F8] dark:bg-[#1E2126] p-3 rounded-xl border border-[#CBD5E1] dark:border-[#3A3F46]">
              {registro.codigo}{esVacio && '  (SIN CÓDIGO)'}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1">Sector</label>
            <div className="grid grid-cols-3 gap-2">
              {sectores.map((s) => {
                const sel = sector === s;
                return (
                  <button
                    key={s}
                    onClick={() => setSector(s)}
                    className={`py-3 rounded-xl text-sm font-bold transition-all ${
                      sel
                        ? 'bg-[#1565C0] text-white border border-[#1565C0] shadow-md'
                        : 'bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-[#1A1A1A] dark:text-[#F2F3F5] hover:bg-[#E5E7EB] dark:hover:bg-[#2A303A]'
                    }`}
                  >
                    {opcionSector(s).etiqueta}
                  </button>
                );
              })}
            </div>
          </div>

          {mostrarColumnaFila && (
            <>
              <div>
                <label className="block text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1">Columna</label>
                <div className="grid grid-cols-9 gap-1">
                  {Array.from({ length: 9 }, (_, i: number) => i).map((c) => {
                    const sel = columna === c;
                    return (
                      <button
                        key={c}
                        onClick={() => setColumna(c)}
                        className={`py-2.5 rounded-xl text-sm transition-all ${
                          sel
                            ? 'bg-[#1565C0] text-white border border-[#1565C0]'
                            : 'bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-[#1A1A1A] dark:text-[#F2F3F5]'
                        }`}
                      >
                        {c}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1">Fila</label>
                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: 7 }, (_, i: number) => i + 1).map((f) => {
                    const sel = fila === f;
                    return (
                      <button
                        key={f}
                        onClick={() => setFila(f)}
                        className={`py-2.5 rounded-xl text-sm transition-all ${
                          sel
                            ? 'bg-[#1565C0] text-white border border-[#1565C0]'
                            : 'bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-[#1A1A1A] dark:text-[#F2F3F5]'
                        }`}
                      >
                        {f}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {sector === 'E' && (
            <div>
              <label className="block text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1">Casillero (1-10)</label>
              <div className="grid grid-cols-5 gap-1">
                {Array.from({ length: 10 }, (_, i: number) => i + 1).map((c) => {
                  const sel = casillero === c;
                  return (
                    <button
                      key={c}
                      onClick={() => setCasillero(c)}
                      className={`py-2.5 rounded-xl text-sm transition-all ${
                        sel
                          ? 'bg-[#1565C0] text-white border border-[#1565C0]'
                          : 'bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-[#1A1A1A] dark:text-[#F2F3F5]'
                      }`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {mostrarICD && (
            <div>
              <label className="block text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1">Posición</label>
              <div className="flex gap-2">
                {(['I', 'C', 'D'] as const).map((p) => {
                  const sel = posicion === p;
                  return (
                    <button
                      key={p}
                      onClick={() => setPosicion(sel ? null : p)}
                      className={`py-2.5 flex-1 rounded-xl text-sm font-bold transition-all ${
                        sel
                          ? 'bg-[#1565C0] text-white border border-[#1565C0] shadow-md'
                          : 'bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-[#1A1A1A] dark:text-[#F2F3F5] hover:bg-[#E5E7EB] dark:hover:bg-[#2A303A]'
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1">Cantidad</label>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setCantidad(Math.max(1, cantidad - 1))}
                className="w-12 h-12 rounded-xl bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-lg font-bold text-[#1A1A1A] dark:text-[#F2F3F5] active:scale-95"
              >
                {'−'}
              </button>
              <input
                type="number"
                min="1"
                value={cantidad}
                onChange={(e) => setCantidad(Math.max(1, Number(e.target.value) || 1))}
                className="w-20 h-12 text-center text-lg font-bold rounded-xl border border-[#CBD5E1] dark:border-[#3A3F46] bg-[#F5F6F8] dark:bg-[#1E2126] text-[#1A1A1A] dark:text-[#F2F3F5]"
              />
              <button
                onClick={() => setCantidad(cantidad + 1)}
                className="w-12 h-12 rounded-xl bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-lg font-bold text-[#1A1A1A] dark:text-[#F2F3F5] active:scale-95"
              >
                {'+'}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1">Descripción a mano</label>
            <textarea
              value={descripcionManual}
              onChange={(e) => setDescripcionManual(e.target.value)}
              rows={2}
              className="w-full h-24 rounded-xl border border-[#CBD5E1] dark:border-[#3A3F46] bg-[#F5F6F8] dark:bg-[#1E2126] text-[#1A1A1A] dark:text-[#F2F3F5] p-3 resize-none focus:outline-none focus:border-[#1565C0] dark:focus:border-[#4C9AFF]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1">Fotos</label>
            <div className="flex gap-2 mb-3">
              {(registro.fotos ?? []).map((f, idx) => (
                <div key={idx} className="relative w-20 h-20 rounded-lg overflow-hidden bg-[#F5F6F8] dark:bg-[#1E2126]">
                  <img
                    src={`${SUPABASE_URL}/storage/v1/object/public/fotos/${f.storage_path}`}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                  <button
                    onClick={() => setFotosParaBorrar((prev) => [...prev, f.storage_path])}
                    className="absolute top-1 right-1 bg-red-500/90 text-white rounded-full p-1 text-xs"
                  >
                    🗑
                  </button>
                </div>
              ))}
              {fotosPendientes.map((archivo, idx) => (
                <div key={idx} className="relative w-20 h-20 rounded-lg overflow-hidden bg-[#F5F6F8] dark:bg-[#1E2126] flex items-center justify-center">
                  <span className="text-xs">+</span>
                  <button onClick={() => quitarFotoPendiente(idx)} className="absolute top-1 right-1 bg-red-500/90 text-white rounded-full p-1 text-xs">
                    🗑
                  </button>
                </div>
              ))}
            </div>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={agregarFotos}
              className="block w-full text-sm text-[#6B7280] dark:text-[#9CA3AF] file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[#1565C0] file:text-white hover:file:bg-[#0D4F9B]"
            />
          </div>
        </div>

        <div className="p-4 border-t border-[#E5E7EB] dark:border-[#2C3138] flex gap-3">
          <button
            onClick={onCerrar}
            className="flex-1 h-12 bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-[#1A1A1A] dark:text-[#F2F3F5] rounded-xl font-bold active:opacity-90"
          >
            CANCELAR
          </button>
          <button
            onClick={guardarCambios}
            disabled={guardando}
            className="flex-1 h-12 bg-[#1565C0] text-white rounded-xl font-bold active:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {guardando ? 'GUARDANDO…' : 'GUARDAR CAMBIOS'}
          </button>
        </div>
        <button
          onClick={borrarRegistroCompleto}
          className="w-full h-10 bg-transparent text-[#DC2626] dark:text-[#FCA5A5] text-sm font-bold mt-2 hover:opacity-80"
        >
          ELIMINAR REGISTRO
        </button>
      </div>
    </div>
  );
}
