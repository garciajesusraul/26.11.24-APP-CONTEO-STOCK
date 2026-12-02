import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { listarRegistros, borrarRegistro } from '../lib/api';
import { supabase } from '../lib/supabase';
import { ubicacionTexto } from '../lib/texto';
import { SUPABASE_URL } from '../lib/supabase';
import { EditorRegistro } from '../comp/EditorRegistro';
import { VentanaArticulo } from '../comp/VentanaArticulo';
import { IconoEngranaje, IconoLupa, IconoImagen, IconoOjo } from '../comp/Iconos';
import type { Registro } from '../lib/tipos';

interface Grupo {
  clave: string;
  codigo: string;
  descripcion: string | null;
  cantidad: number;
  registros: Registro[];
  foto: string | null;
  usuario: string;
  ultima: string;
  tieneSust: boolean;
}

/** Junta los registros del mismo artículo: una sola vista con la cantidad total. */
function agrupar(registros: Registro[]): { grupos: Grupo[]; sueltos: Registro[] } {
  const mapa = new Map<string, Registro[]>();
  const sueltos: Registro[] = [];

  for (const r of registros) {
    if (r.es_vacio || !r.codigo_key) {
      sueltos.push(r);
      continue;
    }
    const lista = mapa.get(r.codigo_key) ?? [];
    lista.push(r);
    mapa.set(r.codigo_key, lista);
  }

  const grupos: Grupo[] = [];
  for (const [clave, lista] of mapa) {
    // El más nuevo primero, para que la foto y el usuario sean los del último cargado
    lista.sort((a, b) => (a.creado_en < b.creado_en ? 1 : -1));
    const primero = lista[0];
    grupos.push({
      clave,
      codigo: primero.codigo,
      descripcion: primero.descripcion_manual ?? primero.descripcion_auto ?? null,
      cantidad: lista.reduce((acc, r) => acc + r.cantidad, 0),
      registros: lista,
      foto: lista.find((r) => (r.fotos ?? []).length > 0)?.fotos?.[0]?.storage_path ?? null,
      usuario: primero.usuario,
      ultima: primero.creado_en,
      tieneSust: lista.some((r) => r.tiene_sustitucion),
    });
  }

  // Los grupos también por fecha, el más nuevo primero
  grupos.sort((a, b) => (a.ultima < b.ultima ? 1 : -1));
  return { grupos, sueltos };
}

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
  const [editorRegistroId, setEditorRegistroId] = useState<string | null>(null);
  const [articuloAbierto, setArticuloAbierto] = useState<string | null>(null);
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

  const { grupos, sueltos } = useMemo(() => agrupar(registros), [registros]);

  const grupoAbierto = articuloAbierto ? grupos.find((g) => g.clave === articuloAbierto) : null;
  const registrosDelGrupo = grupoAbierto ? grupoAbierto.registros : [];

  const abrirEditor = (id: string) => {
    if (soloLectura) return;
    setEditorRegistroId(id);
  };

  /** Borrar un artículo: borra TODOS los lugares donde esté cargado. */
  const eliminarGrupo = async (g: Grupo) => {
    const varios = g.registros.length > 1;
    const msg = varios
      ? `¿Borrar el artículo ${g.codigo}? Está cargado en ${g.registros.length} lugares y se borran todos. No se puede deshacer.`
      : `¿Borrar el registro ${g.codigo}? No se puede deshacer.`;
    if (!window.confirm(msg)) return;
    try {
      for (const r of g.registros) {
        const paths = (r.fotos ?? []).map((f) => f.storage_path);
        await borrarRegistro(r.id, paths);
      }
      cargarPagina(true);
    } catch (e: any) {
      setError(e.message || 'No se pudo borrar el registro');
    }
  };

  const eliminarSueto = async (r: Registro) => {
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
    setEditorRegistroId(null);
    setArticuloAbierto(null);
    cargarPagina(true);
  };

  const hayMas = registros.length < total;

  /** Los tres botones: ojo (ver), editar y eliminar. */
  const botones = (g: Grupo | Registro, esGrupo: boolean) => (
    <div className="flex items-center gap-1 flex-shrink-0">
      <button
        type="button"
        title="Ver"
        onClick={(e) => {
          e.stopPropagation();
          if (esGrupo) setArticuloAbierto((g as Grupo).clave);
          else setArticuloAbierto((g as Registro).codigo_key);
        }}
        className="btn-c"
        style={{ width: '2.3rem', height: '2.3rem', padding: 0, borderRadius: '0.6rem' }}
      >
        <IconoOjo size={18} />
      </button>
      {!soloLectura && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (esGrupo) {
                // Si está en un solo lugar se edita directo; si no, se abre la ventana para elegir
                const gr = g as Grupo;
                if (gr.registros.length === 1) abrirEditor(gr.registros[0].id);
                else setArticuloAbierto(gr.clave);
              } else {
                abrirEditor((g as Registro).id);
              }
            }}
            className="btn-c"
            style={{ height: '2.3rem', padding: '0 0.6rem', fontSize: '0.76rem', fontWeight: 800, borderRadius: '0.6rem' }}
          >
            EDITAR
          </button>
          <button
            type="button"
            title="Eliminar"
            onClick={(e) => {
              e.stopPropagation();
              if (esGrupo) void eliminarGrupo(g as Grupo);
              else void eliminarSueto(g as Registro);
            }}
            className="btn-c btn-rojo"
            style={{ height: '2.3rem', padding: '0 0.6rem', fontSize: '0.76rem', fontWeight: 800, borderRadius: '0.6rem' }}
          >
            ELIMINAR
          </button>
        </>
      )}
    </div>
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
            {grupos.length} de {new Set(registros.map((r) => r.codigo_key)).size}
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

        {/* ─── Tabla en compu: una fila por artículo ─── */}
        {esCompu && grupos.length > 0 && (
          <div className="tarjeta-c overflow-x-auto">
            <table className="tabla-c">
              <thead>
                <tr>
                  <th>FOTO</th>
                  <th>CÓDIGO</th>
                  <th>DESCRIPCIÓN</th>
                  <th>CANT. TOTAL</th>
                  <th>LUGARES</th>
                  <th>ÚLTIMO</th>
                  <th>ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                {grupos.map((g) => (
                  <tr key={g.clave}>
                    <td>
                      {g.foto ? (
                        <img
                          src={`${SUPABASE_URL}/storage/v1/object/public/fotos/${g.foto}`}
                          alt=""
                          className="w-10 h-10 rounded-lg object-cover border"
                          style={{ cursor: 'pointer' }}
                          onClick={() => setArticuloAbierto(g.clave)}
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-suave flex items-center justify-center texto-sec">
                          <IconoImagen size={18} />
                        </div>
                      )}
                    </td>
                    <td style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontWeight: 700 }}>{g.codigo}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{g.descripcion ?? '—'}</div>
                      {g.tieneSust && (
                        <div className="text-xs texto-rojo" style={{ fontWeight: 700 }}>
                          ⚠ Sustitución
                        </div>
                      )}
                    </td>
                    <td style={{ fontWeight: 800 }}>{g.cantidad}</td>
                    <td>
                      {g.registros.length > 1 ? (
                        <span className="text-xs" style={{ fontWeight: 700, color: 'var(--rojo)' }}>
                          {g.registros.length} lugares
                        </span>
                      ) : (
                        <span className="text-xs texto-sec">{ubicacionTexto(g.registros[0])}</span>
                      )}
                    </td>
                    <td className="texto-sec" style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}>
                      {g.ultima.slice(0, 10)}
                    </td>
                    <td>{botones(g, true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ─── Fichas en celular: una por artículo ─── */}
        {!esCompu && (
          <div className="flex flex-col gap-3">
            {grupos.map((g) => (
              <div key={g.clave} className="tarjeta-c p-3" style={{ overflow: 'hidden', cursor: 'pointer' }} onClick={() => setArticuloAbierto(g.clave)}>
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
                  {g.foto ? (
                    <img src={`${SUPABASE_URL}/storage/v1/object/public/fotos/${g.foto}`} alt="" className="w-full h-full object-cover" />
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
                      {g.codigo}
                    </span>
                    <span className="flex-shrink-0" style={{ color: 'var(--rojo)', fontWeight: 800, fontSize: '1rem' }}>
                      {g.cantidad} u.
                    </span>
                  </div>

                  <div className="text-sm texto-medio truncate" style={{ fontWeight: 600 }}>
                    {g.descripcion ?? '(sin descripción)'}
                  </div>

                  <div className="text-xs texto-sec">
                    {g.registros.length > 1
                      ? `En ${g.registros.length} lugares · ${ubicacionTexto(g.registros[0])}…`
                      : ubicacionTexto(g.registros[0])}
                  </div>
                  <div className="text-xs texto-sec">
                    {g.usuario} · {g.ultima.slice(0, 10)} {g.ultima.slice(11, 16)}
                    {g.tieneSust ? ' · ⚠ Sustitución' : ''}
                  </div>

                  <div className="flex items-center justify-end gap-1 mt-1" onClick={(e) => e.stopPropagation()}>
                    {botones(g, true)}
                  </div>
                </div>
              </div>
            ))}

            {/* Los "ARTICULO VACIO" se muestran sueltos, uno por uno */}
            {sueltos.map((r) => {
              const foto1 = (r.fotos ?? [])[0];
              return (
                <div key={r.id} className="tarjeta-c p-3" style={{ overflow: 'hidden', cursor: 'pointer' }} onClick={() => setArticuloAbierto(r.codigo_key)}>
                  <div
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
                      <img src={`${SUPABASE_URL}/storage/v1/object/public/fotos/${foto1.storage_path}`} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center texto-sec">
                        <IconoImagen size={17} />
                      </div>
                    )}
                  </div>
                  <div style={{ overflow: 'hidden' }}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate" style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontWeight: 800 }}>
                        {r.codigo}
                      </span>
                      <span className="flex-shrink-0 texto-rojo" style={{ fontWeight: 800 }}>
                        {r.cantidad} u.
                      </span>
                    </div>
                    <div className="text-sm texto-medio truncate" style={{ fontWeight: 600 }}>
                      {r.descripcion_manual ?? r.descripcion_auto ?? '(sin descripción)'}
                    </div>
                    <div className="text-xs texto-sec">{ubicacionTexto(r)}</div>
                    <div className="text-xs texto-sec">
                      {r.usuario} · {r.creado_en.slice(0, 10)} {r.creado_en.slice(11, 16)}
                    </div>
                    <div className="flex items-center justify-end gap-1 mt-1" onClick={(e) => e.stopPropagation()}>
                      {botones(r, false)}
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

      {/* ─── Ventana del artículo: fotos y los lugares donde está ─── */}
      {grupoAbierto && (
        <VentanaArticulo
          abierto
          registros={registrosDelGrupo}
          onCerrar={() => setArticuloAbierto(null)}
          onEditar={(id) => {
            setArticuloAbierto(null);
            abrirEditor(id);
          }}
          soloLectura={soloLectura}
        />
      )}

      {editorRegistroId && (
        <EditorRegistro abierto={true} registroId={editorRegistroId} onCerrar={() => setEditorRegistroId(null)} onActualizado={onActualizado} />
      )}
    </div>
  );
}