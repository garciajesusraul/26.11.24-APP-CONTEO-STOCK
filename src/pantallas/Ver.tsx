import { useState, useEffect, useCallback, useRef } from 'react';
import { listarRegistros } from '../lib/api';
import { supabase } from '../lib/supabase';
import { ubicacionTexto } from '../lib/texto';
import { SUPABASE_URL } from '../lib/supabase';
import { EditorRegistro } from '../comp/EditorRegistro';
import type { Registro } from '../lib/tipos';

export default function Ver({ onVolver, onAbrirOpciones }: { onVolver: () => void; onAbrirOpciones?: () => void }) {
  const [registros, setRegistros] = useState<Registro[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [buscar, setBuscar] = useState('');
  const [cargando, setCargando] = useState(false);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [abrirEditor, setAbrirEditor] = useState<string | null>(null);
  const [editorRegistroId, setEditorRegistroId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const buscaRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cargarPagina = useCallback(
    async (nuevoOffset: boolean) => {
      if (cargando) return;
      setCargando(true);
      setError(null);
      try {
        const off = nuevoOffset ? 0 : offset;
        const { registros: lista, total: t } = await listarRegistros({
          limite: 50,
          offset: off,
          buscar,
        });
        if (nuevoOffset) {
          setRegistros(lista);
          setOffset(0);
        } else {
          setRegistros((prev) => [...prev, ...lista]);
          setOffset(off + lista.length);
        }
        setTotal(t);
      } catch (e: any) {
        setError(e.message || 'No se pudo cargar la lista');
      } finally {
        setCargando(false);
        setCargandoMas(false);
      }
    },
    [buscar, offset, cargando]
  );

  useEffect(() => {
    cargarPagina(true);
  }, [buscar, cargarPagina]);

  useEffect(() => {
    const canal = supabase
      .channel('registros-cambios')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'registros' },
        () => cargarPagina(true)
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'registros' },
        () => cargarPagina(true)
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'registros' },
        () => cargarPagina(true)
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
  }, [cargarPagina]);

  const onBuscar = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const valor = e.target.value;
      setBuscar(valor);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        cargarPagina(true);
      }, 300);
    },
    [cargarPagina]
  );

  const cargarMas = () => {
    if (registros.length >= total) return;
    setCargandoMas(true);
    cargarPagina(false);
  };

  const esCompu = typeof window !== 'undefined' && window.innerWidth >= 900;

  const abrirEdicion = (id: string) => {
    setEditorRegistroId(id);
    setAbrirEditor(id);
  };

    const onActualizado = () => {
    setAbrirEditor(null);
    setEditorRegistroId(null);
    cargarPagina(true);
  };

  const hayMas = registros.length < total;

  return (
    <div className="pantalla-ver min-h-screen bg-[#F5F6F8] dark:bg-[#121417] text-[#1A1A1A] dark:text-[#F2F3F5]">
      <header className="px-4 py-3 border-b border-[#CBD5E1] dark:border-[#2C3138] bg-white dark:bg-[#121417] flex items-center justify-between gap-2">
        <button
          onClick={onVolver}
          className="btn-volver h-10 px-3 rounded-xl bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-[#1A1A1A] dark:text-[#F2F3F5] font-semibold active:scale-95"
        >
          ← Volver
        </button>
        <div className="text-lg font-bold">REGISTROS</div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-[#6B7280] dark:text-[#9CA3AF]">{registros.length} de {total}</span>
          {onAbrirOpciones && (
            <button
              onClick={onAbrirOpciones}
              title="Opciones"
              className="btn-opciones w-10 h-10 rounded-xl bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-lg flex items-center justify-center active:scale-95"
            >
              ⚙
            </button>
          )}
        </div>
      </header>

      <main className="max-w-[1240px] mx-auto px-4 py-4">
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-sm text-[#DC2626]">{error}</div>
        )}

        <div className="mb-4">
          <div className="relative">
            <input
              ref={buscaRef}
              type="text"
              value={buscar}
              onChange={onBuscar}
              placeholder="Buscar código o descripción…"
              className="w-full h-14 pl-10 pr-4 rounded-xl border border-[#CBD5E1] dark:border-[#3A3F46] bg-[#F5F6F8] dark:bg-[#1E2126] text-[#1A1A1A] dark:text-[#F2F3F5] text-lg focus:outline-none focus:border-[#1565C0] dark:focus:border-[#4C9AFF]"
            />
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280] dark:text-[#9CA3AF]">🔍</div>
            {buscar && (
              <button
                onClick={() => {
                  setBuscar('');
                  buscaRef.current?.focus();
                  cargarPagina(true);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#DC2626] dark:hover:text-[#FCA5A5]"
              >
                ✕
              </button>
            )}
          </div>
          {registros.length > 0 && (
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1">
              Busca en código, descripción automática y descripción a mano.
            </p>
          )}
        </div>

        {registros.length === 0 && !cargando && (
          <div className="text-center py-12">
            <div className="text-4xl mb-2">📦</div>
            <div className="text-lg text-[#6B7280] dark:text-[#9CA3AF]">Todavía no hay registros.</div>
          </div>
        )}

        {esCompu ? (
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse text-left">
              <thead className="bg-[#1A1A1A] dark:bg-[#F2F3F5] text-[#F2F3F5] dark:text-[#1A1A1A] sticky top-0 z-10">
                <tr>
                  <th className="p-3 border-b border-[#2C3138] dark:border-[#3A3F46] font-semibold text-sm">FOTO</th>
                  <th className="p-3 border-b border-[#2C3138] dark:border-[#3A3F46] font-semibold text-sm">FECHA / HORA</th>
                  <th className="p-3 border-b border-[#2C3138] dark:border-[#3A3F46] font-semibold text-sm">USUARIO</th>
                  <th className="p-3 border-b border-[#2C3138] dark:border-[#3A3F46] font-semibold text-sm">CÓDIGO</th>
                  <th className="p-3 border-b border-[#2C3138] dark:border-[#3A3F46] font-semibold text-sm">DESCRIPCIÓN</th>
                  <th className="p-3 border-b border-[#2C3138] dark:border-[#3A3F46] font-semibold text-sm">CANT.</th>
                  <th className="p-3 border-b border-[#2C3138] dark:border-[#3A3F46] font-semibold text-sm">UBICACIÓN</th>
                  <th className="p-3 border-b border-[#2C3138] dark:border-[#3A3F46] font-semibold text-sm">SUST.</th>
                  <th className="p-3 border-b border-[#2C3138] dark:border-[#3A3F46] font-semibold text-sm">SUMADO</th>
                  <th className="p-3 border-b border-[#2C3138] dark:border-[#3A3F46] font-semibold text-sm">ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                {registros.map((r) => {
                  const foto1 = (r.fotos ?? [])[0];
                  return (
                    <tr
                      key={r.id}
                      className="border-b border-[#2C3138] dark:border-[#3A3F46] hover:bg-[#F5F6F8] dark:hover:bg-[#1E2126] cursor-pointer group"
                      onClick={() => abrirEdicion(r.id)}
                    >
                      <td className="p-3">
                        {foto1 ? (
                          <img
                            src={`${SUPABASE_URL}/storage/v1/object/public/fotos/${foto1.storage_path}`}
                            alt=""
                            className="w-10 h-10 rounded-lg object-cover border border-[#2C3138] dark:border-[#3A3F46]"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-[#2C3138] dark:bg-[#3A3F46] flex items-center justify-center text-[10px]">📷</div>
                        )}
                      </td>
                      <td className="p-3 text-sm font-mono text-[#6B7280] dark:text-[#9CA3AF]">
                        {r.creado_en.slice(0, 10)}<br />{r.creado_en.slice(11, 16)}
                      </td>
                      <td className="p-3 text-sm font-medium">{r.usuario}</td>
                      <td className="p-3 text-sm font-mono">{r.codigo}</td>
                      <td className="p-3 text-sm">
                        <div className="font-medium">{r.descripcion_auto ?? '—'}</div>
                        {r.descripcion_manual && (
                          <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">{r.descripcion_manual}</div>
                        )}
                      </td>
                      <td className="p-3 text-sm font-bold">{r.cantidad}</td>
                      <td className="p-3 text-sm">{ubicacionTexto(r)}</td>
                      <td className="p-3 text-sm">
                        {r.tiene_sustitucion ? (
                          <span className="px-2 py-0.5 rounded text-xs bg-[#F59E0B]/20 text-[#92400E] border border-[#F59E0B]/40">SI</span>
                        ) : (
                          <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">—</span>
                        )}
                      </td>
                      <td className="p-3 text-sm">
                        {r.sumas?.length ? (
                          <span className="px-2 py-0.5 rounded text-xs bg-[#1565C0]/20 text-[#1565C0] border border-[#1565C0]/40">
                            +{r.sumas.reduce((a, s) => a + s.cantidad, 0)}
                          </span>
                        ) : (
                          <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">—</span>
                        )}
                      </td>
                      <td className="p-3 text-sm">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            abrirEdicion(r.id);
                          }}
                          className="text-xs text-[#1565C0] dark:text-[#4C9AFF] underline"
                        >
                          Editar
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="space-y-3">
            {registros.map((r) => (
              <div
                key={r.id}
                className="tarjeta border border-[#CBD5E1] dark:border-[#3A3F46] rounded-xl bg-white dark:bg-[#1E2126] p-3 cursor-pointer group hover:shadow-md transition-shadow"
                onClick={() => abrirEdicion(r.id)}
              >
                <div className="flex gap-3">
                  <div className="relative w-20 h-20 flex-shrink-0 rounded-lg overflow-hidden border border-[#CBD5E1] dark:border-[#3A3F46]">
                    {(r.fotos ?? [])[0] ? (
                      <img
                        src={`${SUPABASE_URL}/storage/v1/object/public/fotos/${(r.fotos ?? [])[0].storage_path}`}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-[#2C3138] dark:bg-[#3A3F46] flex items-center justify-center text-[12px]">📷</div>
                    )}
                    <div className="absolute top-1 right-1 bg-black/50 text-white text-[10px] px-1.5 rounded">
                      {(r.fotos ?? []).length} {r.fotos?.length === 1 ? 'foto' : 'fotos'}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-lg font-bold text-[#1A1A1A] dark:text-[#F2F3F5] truncate">{r.codigo}</div>
                    <div className="text-sm text-[#6B7280] dark:text-[#9CA3AF] truncate">{r.descripcion_auto ?? '(sin descripción)'}</div>
                    <div className="text-lg font-bold mt-1 text-[#1565C0] dark:text-[#4C9AFF]">{r.cantidad} unidades</div>
                    <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1">{ubicacionTexto(r)}</div>
                    <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                      {r.usuario} · {r.creado_en.slice(0, 10)} {r.creado_en.slice(11, 16)}
                    </div>
                    {r.tiene_sustitucion && (
                      <div className="text-xs text-[#92400E] mt-1 flex items-center gap-1">⚠ Sustitución</div>
                    )}
                    {r.sumas?.length && (
                      <div className="text-xs text-[#1565C0] mt-1 flex items-center gap-1">
                        +{r.sumas.reduce((a, s) => a + s.cantidad, 0)} sumado
                      </div>
                    )}
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      abrirEdicion(r.id);
                    }}
                    className="text-[#1565C0] dark:text-[#4C9AFF] text-xs font-bold underline hover:opacity-80"
                  >
                    Editar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {hayMas && !cargandoMas && (
          <button
            onClick={cargarMas}
            className="w-full h-12 bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] rounded-xl text-lg font-bold text-[#1A1A1A] dark:text-[#F2F3F5] active:opacity-90 mt-6"
          >
            Cargar más
          </button>
        )}
        {!hayMas && registros.length > 0 && (
          <p className="text-center text-sm text-[#6B7280] dark:text-[#9CA3AF] mt-4">No hay más registros.</p>
        )}
        {cargandoMas && (
          <p className="text-center text-sm text-[#6B7280] dark:text-[#9CA3AF] mt-4">Cargando…</p>
        )}
      </main>

      {abrirEditor && editorRegistroId && (
        <EditorRegistro
          abierto={true}
          registroId={editorRegistroId}
          onCerrar={() => setAbrirEditor(null)}
          onActualizado={onActualizado}
        />
      )}
    </div>
  );
}
