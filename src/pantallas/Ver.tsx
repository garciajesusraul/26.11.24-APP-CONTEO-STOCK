import { useState, useEffect, useCallback, useRef } from 'react';
import { listarRegistros, borrarRegistro } from '../lib/api';
import { supabase } from '../lib/supabase';
import { ubicacionTexto } from '../lib/texto';
import { SUPABASE_URL } from '../lib/supabase';
import { EditorRegistro } from '../comp/EditorRegistro';
import { IconoEngranaje, IconoLupa, IconoImagen } from '../comp/Iconos';
import type { Registro } from '../lib/tipos';

export default function Ver({
  onVolver,
  onAbrirOpciones,
  soloLectura = false,
}: {
  onVolver: () => void;
  onAbrirOpciones?: () => void;
  /** Sin permiso de edición (o conteo cerrado): solo se mira. */
  soloLectura?: boolean;
}) {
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
  // Guarda con un ref (no con el estado) para no volver a cargar en bucle
  const cargandoRef = useRef(false);

  const cargarPagina = useCallback(
    async (nuevoOffset: boolean) => {
      if (cargandoRef.current) return;
      cargandoRef.current = true;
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
        cargandoRef.current = false;
      }
    },
    [buscar, offset]
  );

  useEffect(() => {
    cargarPagina(true);
  }, [buscar, cargarPagina]);

  useEffect(() => {
    const canal = supabase
      .channel('registros-cambios')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'registros' }, () => cargarPagina(true))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'registros' }, () => cargarPagina(true))
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'registros' }, () => cargarPagina(true))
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
    if (soloLectura) return;
    setEditorRegistroId(id);
    setAbrirEditor(id);
  };

  const eliminarRegistro = async (r: Registro) => {
    if (!window.confirm(`¿Borrar el registro ${r.codigo || '(sin código)'}? No se puede deshacer.`)) return;
    try {
      const paths = (r.fotos ?? []).map((f) => f.storage_path);
      await borrarRegistro(r.id, paths);
      cargarPagina(true);
    } catch (e: any) {
      setError(e.message || 'No se pudo borrar el registro');
    }
  };

  const onActualizado = () => {
    setAbrirEditor(null);
    setEditorRegistroId(null);
    cargarPagina(true);
  };

  const hayMas = registros.length < total;

  const botonTexto = (texto: string, rojo: boolean, onClick: (e: React.MouseEvent) => void) => (
    <button
      type="button"
      onClick={onClick}
      style={{
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        fontSize: '0.78rem',
        fontWeight: 800,
        textDecoration: 'underline',
        padding: '0.2rem 0.35rem',
        color: rojo ? 'var(--rojo)' : 'var(--texto-medio)',
      }}
    >
      {texto}
    </button>
  );

  return (
    <div className="min-h-100dvh" style={{ background: 'var(--fondo)', color: 'var(--texto)' }}>
      {/* ─── Barra superior ─── */}
      <header className="barra-top">
        <div className="marca">
          <button
            type="button"
            onClick={onVolver}
            title="Volver"
            style={{
              width: '2.4rem',
              height: '2.4rem',
              borderRadius: '9999px',
              border: 'none',
              background: 'rgba(255,255,255,0.12)',
              color: '#FFFFFF',
              fontSize: '1.2rem',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            ←
          </button>
          <span className="logo">
            <img src="/logo-toyota.png" alt="Toyota" />
          </span>
          <span className="titulo">REGISTROS</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs" style={{ color: 'rgba(255,255,255,0.7)', fontWeight: 700 }}>
            {registros.length} de {total}
          </span>
          {onAbrirOpciones && (
            <button className="btn-redondo" type="button" onClick={onAbrirOpciones} title="Opciones">
              <IconoEngranaje size={19} />
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto px-3 py-3" style={{ maxWidth: esCompu ? '78rem' : '28.125rem', paddingBottom: '2.5rem' }}>
        {error && (
          <div
            className="mb-3 p-2 rounded-xl text-sm"
            style={{ background: 'var(--rojo-suave)', border: '1px solid var(--rojo)', color: 'var(--rojo)', fontWeight: 700 }}
          >
            {error}
          </div>
        )}

        {/* Buscador */}
        <div className="mb-3 relative">
          <input
            ref={buscaRef}
            type="text"
            value={buscar}
            onChange={onBuscar}
            placeholder="Buscar código o descripción…"
            className="campo-c"
            style={{ height: '3.4rem', paddingLeft: '2.6rem', paddingRight: buscar ? '2.6rem' : '0.85rem', fontSize: '1.05rem' }}
          />
          <span className="absolute texto-sec" style={{ left: '0.85rem', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
            <IconoLupa size={20} />
          </span>
          {buscar && (
            <button
              type="button"
              onClick={() => {
                setBuscar('');
                buscaRef.current?.focus();
                cargarPagina(true);
              }}
              className="absolute texto-sec"
              style={{ right: '0.85rem', top: '50%', transform: 'translateY(-50%)', fontSize: '1.1rem', fontWeight: 800 }}
            >
              ✕
            </button>
          )}
        </div>

        {cargando && registros.length === 0 && <div className="text-center py-8 texto-sec">Cargando…</div>}

        {registros.length === 0 && !cargando && (
          <div className="text-center py-10">
            <div className="flex justify-center mb-3 texto-sec">
              <IconoImagen size={46} />
            </div>
            <div className="texto-medio" style={{ fontWeight: 600 }}>
              Todavía no hay registros.
            </div>
          </div>
        )}

        {/* ─── Tabla en compu ─── */}
        {esCompu && registros.length > 0 && (
          <div className="tarjeta-c overflow-x-auto">
            <table className="tabla-c">
              <thead>
                <tr>
                  <th>FOTO</th>
                  <th>FECHA / HORA</th>
                  <th>USUARIO</th>
                  <th>CÓDIGO</th>
                  <th>DESCRIPCIÓN</th>
                  <th>CANT.</th>
                  <th>UBICACIÓN</th>
                  <th>SUST.</th>
                  <th>SUMADO</th>
                  <th>ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                {registros.map((r) => {
                  const foto1 = (r.fotos ?? [])[0];
                  return (
                    <tr key={r.id} onClick={() => abrirEdicion(r.id)}>
                      <td>
                        {foto1 ? (
                          <img
                            src={`${SUPABASE_URL}/storage/v1/object/public/fotos/${foto1.storage_path}`}
                            alt=""
                            className="w-10 h-10 rounded-lg object-cover border"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-suave flex items-center justify-center texto-sec">
                            <IconoImagen size={18} />
                          </div>
                        )}
                      </td>
                      <td className="texto-sec" style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}>
                        {r.creado_en.slice(0, 10)}
                        <br />
                        {r.creado_en.slice(11, 16)}
                      </td>
                      <td style={{ fontWeight: 600 }}>{r.usuario}</td>
                      <td style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontWeight: 700 }}>{r.codigo}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{r.descripcion_auto ?? '—'}</div>
                        {r.descripcion_manual && <div className="text-xs texto-sec mt-0.5">{r.descripcion_manual}</div>}
                      </td>
                      <td style={{ fontWeight: 800 }}>{r.cantidad}</td>
                      <td>{ubicacionTexto(r)}</td>
                      <td>
                        {r.tiene_sustitucion ? (
                          <span
                            className="text-xs"
                            style={{
                              background: 'var(--rojo-suave)',
                              color: 'var(--rojo)',
                              border: '1px solid var(--rojo)',
                              padding: '0.1rem 0.5rem',
                              borderRadius: 9999,
                              fontWeight: 700,
                            }}
                          >
                            SI
                          </span>
                        ) : (
                          <span className="text-xs texto-sec">—</span>
                        )}
                      </td>
                      <td>
                        {r.sumas?.length ? (
                          <span
                            className="text-xs"
                            style={{
                              background: 'var(--tarjeta-suave)',
                              color: 'var(--texto-medio)',
                              border: '1px solid var(--borde)',
                              padding: '0.1rem 0.5rem',
                              borderRadius: 9999,
                              fontWeight: 700,
                            }}
                          >
                            +{r.sumas.reduce((a, s) => a + s.cantidad, 0)}
                          </span>
                        ) : (
                          <span className="text-xs texto-sec">—</span>
                        )}
                      </td>
                      <td>
                        {!soloLectura && (
                          <>
                            {botonTexto('Editar', false, (e) => {
                              e.stopPropagation();
                              abrirEdicion(r.id);
                            })}
                            {botonTexto('Eliminar', true, (e) => {
                              e.stopPropagation();
                              eliminarRegistro(r);
                            })}
                          </>
                        )}
                        {soloLectura && <span className="text-xs texto-sec">solo lectura</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* ─── Tarjetas en celular (foto chica, texto alrededor) ─── */}
        {!esCompu && (
          <div className="flex flex-col gap-3">
            {registros.map((r) => {
              const fotos = r.fotos ?? [];
              const foto1 = fotos[0];
              return (
                <div
                  key={r.id}
                  className="tarjeta-c p-3"
                  style={{ cursor: 'pointer', overflow: 'hidden' }}
                  onClick={() => abrirEdicion(r.id)}
                >
                  {/* Foto chica que flota: el texto la rodea */}
                  <div
                    className="flex-shrink-0"
                    style={{
                      float: 'left',
                      width: '3.4rem',
                      height: '3.4rem',
                      margin: '0 0.5rem 0.2rem 0',
                      borderRadius: '0.7rem',
                      overflow: 'hidden',
                      background: 'var(--tarjeta-suave)',
                      border: '1px solid var(--borde)',
                    }}
                  >
                    {foto1 ? (
                      <img
                        src={`${SUPABASE_URL}/storage/v1/object/public/fotos/${foto1.storage_path}`}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center texto-sec">
                        <IconoImagen size={17} />
                      </div>
                    )}
                  </div>

                  <div style={{ overflow: 'hidden' }}>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="truncate"
                        style={{
                          fontFamily: 'ui-monospace, Menlo, monospace',
                          fontWeight: 800,
                          fontSize: '1rem',
                          color: 'var(--texto)',
                        }}
                      >
                        {r.codigo}
                      </span>
                      <span className="flex-shrink-0" style={{ color: 'var(--rojo)', fontWeight: 800, fontSize: '1rem' }}>
                        {r.cantidad} u.
                      </span>
                    </div>

                    <div className="text-sm texto-medio truncate" style={{ fontWeight: 600 }}>
                      {r.descripcion_auto ?? '(sin descripción)'}
                      {r.descripcion_manual ? ` · ${r.descripcion_manual}` : ''}
                    </div>

                    <div className="text-xs texto-sec">{ubicacionTexto(r)}</div>
                    <div className="text-xs texto-sec">
                      {r.usuario} · {r.creado_en.slice(0, 10)} {r.creado_en.slice(11, 16)}
                      {fotos.length > 1 ? ` · ${fotos.length} fotos` : ''}
                    </div>

                    <div className="flex items-center gap-1 flex-wrap mt-0.5">
                      {r.tiene_sustitucion && (
                        <span className="text-xs texto-rojo" style={{ fontWeight: 700 }}>
                          ⚠ Sustitución
                        </span>
                      )}
                      {r.sumas?.length ? (
                        <span className="text-xs texto-sec" style={{ fontWeight: 700 }}>
                          · +{r.sumas.reduce((a, s) => a + s.cantidad, 0)} sumado
                        </span>
                      ) : null}
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      {!soloLectura && (
                        <>
                          {botonTexto('Editar', false, (e) => {
                            e.stopPropagation();
                            abrirEdicion(r.id);
                          })}
                          {botonTexto('Eliminar', true, (e) => {
                            e.stopPropagation();
                            eliminarRegistro(r);
                          })}
                        </>
                      )}
                      {soloLectura && <span className="text-xs texto-sec">solo lectura</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Cargar más */}
        {hayMas && !cargandoMas && (
          <button type="button" onClick={cargarMas} className="btn-c w-full mt-4" style={{ height: '3.2rem', fontSize: '1rem' }}>
            Cargar más
          </button>
        )}
        {!hayMas && registros.length > 0 && <p className="text-center text-sm texto-sec mt-4">No hay más registros.</p>}
        {cargandoMas && <p className="text-center text-sm texto-sec mt-4">Cargando…</p>}
      </main>

      {abrirEditor && editorRegistroId && (
        <EditorRegistro abierto={true} registroId={editorRegistroId} onCerrar={() => setAbrirEditor(null)} onActualizado={onActualizado} />
      )}
    </div>
  );
}