import { useState, useEffect, useCallback } from 'react';
import {
  cerrarConteo,
  reabrirConteo,
  bloquearApp,
  configurarCierreAuto,
  listarUsuariosPermisos,
  guardarPermiso,
  listarFavoritos,
  guardarFavorito,
  borrarFavorito,
  listarPersonas,
  borrarPersona,
  stockCodigo,
  resumenRetiros,
  excelResumenRetiros,
  type UsuarioConPermisos,
  type Favorito,
  type PersonaRetira,
  type EstadoApp,
  type ResumenRetiros,
} from '../lib/retiros';
import { claveCorrecta } from '../lib/seguridad';
import { IconoCandado, IconoClonar } from './Iconos';

const CLAVE_RAUL = '1123';

const FILAS = [
  { campo: 'entra' as const, texto: 'ENTRA' },
  { campo: 'carga_conteo' as const, texto: 'CONTEO' },
  { campo: 'edita' as const, texto: 'EDICIÓN' },
  { campo: 'retira' as const, texto: 'RETIRA' },
];

export interface PanelAdminProps {
  estadoApp: EstadoApp | null;
  onCambioEstado: () => void;
  /** Abrir la pantalla de HACER STOCK (queda escondida acá, al final). */
  onIrACarga?: () => void;
}

/** Todo lo que solo puede tocar Raúl: cierre, permisos, favoritos y quién retira. */
export function PanelAdmin({ estadoApp, onCambioEstado, onIrACarga }: PanelAdminProps) {
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // ---------- Cierre ----------
  const [claveReabrir, setClaveReabrir] = useState('');
  const [pidiendoClave, setPidiendoClave] = useState(false);

  // ---------- Cierre automático ----------
  const [autoActivo, setAutoActivo] = useState(estadoApp?.cierre_auto_activo ?? true);
  const [autoFecha, setAutoFecha] = useState(estadoApp?.cierre_auto_fecha ?? '2026-12-05T22:00');

  // ---------- Resumen de retiros ----------
  const hoy = new Date().toISOString().slice(0, 10);
  const [resDesde, setResDesde] = useState(hoy);
  const [resHasta, setResHasta] = useState(hoy);
  const [resumen, setResumen] = useState<ResumenRetiros | null>(null);
  const [cargandoResumen, setCargandoResumen] = useState(false);

  // ---------- Permisos ----------
  const [usuarios, setUsuarios] = useState<UsuarioConPermisos[]>([]);

  // ---------- Favoritos ----------
  const [favoritos, setFavoritos] = useState<Favorito[]>([]);
  const [stockFavs, setStockFavs] = useState<Record<string, number>>({});
  const [nuevaCat, setNuevaCat] = useState('');
  const [nuevaEtiq, setNuevaEtiq] = useState('');
  const [editando, setEditando] = useState<Favorito | null>(null);

  // ---------- Quién retira ----------
  const [personas, setPersonas] = useState<PersonaRetira[]>([]);

  const cargar = useCallback(async () => {
    try {
      const [us, favs, pers] = await Promise.all([listarUsuariosPermisos(), listarFavoritos(), listarPersonas()]);
      setUsuarios(us);
      setFavoritos(favs);
      setPersonas(pers);
      const mapa: Record<string, number> = {};
      await Promise.all(
        favs.map(async (f) => {
          try {
            const s = await stockCodigo(f.codigo_key);
            mapa[f.codigo_key] = s.stock_actual;
          } catch {
            mapa[f.codigo_key] = 0;
          }
        })
      );
      setStockFavs(mapa);
    } catch {
      setError('No se pudo cargar la información');
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  useEffect(() => {
    if (estadoApp?.cierre_auto_fecha) setAutoFecha(estadoApp.cierre_auto_fecha.slice(0, 16));
  }, [estadoApp?.cierre_auto_fecha]);

  const avisar = (txt: string) => {
    setMensaje(txt);
    setError(null);
  };

  // ---------- Cerrar / reabrir ----------
  const manejarCerrar = async () => {
    const ok = window.confirm('¿Cerrar el conteo?\n\nDespués nadie va a poder cargar ni editar (solo vos podés reabrirlo).');
    if (!ok) return;
    try {
      await cerrarConteo('Raúl');
      avisar('Conteo cerrado');
      onCambioEstado();
    } catch {
      setError('No se pudo cerrar el conteo');
    }
  };

  const manejarReabrir = async () => {
    if (!pidiendoClave) {
      setPidiendoClave(true);
      return;
    }
    if (!claveCorrecta(claveReabrir, CLAVE_RAUL)) {
      setError('Clave incorrecta');
      return;
    }
    const ok = window.confirm(
      'Si ya cargaste compras o retiros, revisá que no se cuenten dos veces.\n\n¿Reabrir el conteo?'
    );
    if (!ok) {
      setPidiendoClave(false);
      setClaveReabrir('');
      return;
    }
    try {
      await reabrirConteo('Raúl');
      avisar('Conteo reabierto');
      setPidiendoClave(false);
      setClaveReabrir('');
      onCambioEstado();
    } catch {
      setError('No se pudo reabrir el conteo');
    }
  };

  const manejarBloquear = async (valor: boolean) => {
    try {
      await bloquearApp(valor);
      avisar(valor ? 'App bloqueada' : 'App desbloqueada');
      onCambioEstado();
    } catch {
      setError('No se pudo cambiar el bloqueo');
    }
  };

  const guardarAuto = async (activo: boolean, fecha?: string) => {
    try {
      await configurarCierreAuto(activo, fecha);
      avisar('Cierre automático guardado');
      onCambioEstado();
    } catch {
      setError('No se pudo guardar el cierre automático');
    }
  };

  // ---------- Permisos ----------
  const verResumen = async () => {
    if (!resDesde || !resHasta) {
      setError('Elegí desde qué día hasta qué día');
      return;
    }
    if (resDesde > resHasta) {
      setError('La fecha de inicio no puede ser posterior a la de fin');
      return;
    }
    setCargandoResumen(true);
    setError(null);
    try {
      const r = await resumenRetiros(resDesde, resHasta);
      setResumen(r);
    } catch {
      setError('No se pudo armar el resumen');
    } finally {
      setCargandoResumen(false);
    }
  };

  const bajarResumen = async () => {
    if (!resumen) return;
    try {
      const blob = await excelResumenRetiros(resumen);
      const { compartirExcel } = await import('../lib/exportar');
      await compartirExcel(blob, `Resumen_retiros_${resumen.desde}_a_${resumen.hasta}.xlsx`);
    } catch {
      setError('No se pudo bajar el resumen');
    }
  };

  const togglePermiso = async (u: UsuarioConPermisos, campo: 'entra' | 'carga_conteo' | 'edita' | 'retira') => {
    if (u.es_admin && campo === 'entra') {
      setError('Tu permiso de entrar no se puede apagar');
      return;
    }
    const nuevo = !u[campo];
    // Actualización optimista: se ve al toque
    setUsuarios((prev) => prev.map((x) => (x.id === u.id ? { ...x, [campo]: nuevo } : x)));
    try {
      await guardarPermiso(u.id, campo, nuevo);
      onCambioEstado();
    } catch {
      setUsuarios((prev) => prev.map((x) => (x.id === u.id ? { ...x, [campo]: !nuevo } : x)));
      setError('No se pudo cambiar el permiso');
    }
  };

  // ---------- Favoritos ----------
  const empezarEdicion = (f: Favorito) => {
    setEditando(f);
    setNuevaCat(f.categoria);
    setNuevaEtiq(f.etiqueta);
    setError(null);
  };

  const cancelarEdicion = () => {
    setEditando(null);
    setNuevaCat('');
    setNuevaEtiq('');
    setError(null);
  };

  const agregarFavorito = async () => {
    if (!nuevaEtiq.trim() || !nuevaCat.trim()) {
      setError('Poné la categoría y el código');
      return;
    }
    try {
      await guardarFavorito({ categoria: nuevaCat.trim(), etiqueta: nuevaEtiq.trim() });
      setNuevaEtiq('');
      await cargar();
      avisar('Código agregado');
    } catch {
      setError('No se pudo agregar el código');
    }
  };

  const guardarEdicion = async () => {
    if (!editando) return;
    if (!nuevaEtiq.trim() || !nuevaCat.trim()) {
      setError('Poné la categoría y el código');
      return;
    }
    try {
      await guardarFavorito({ id: editando.id, categoria: nuevaCat.trim(), etiqueta: nuevaEtiq.trim() });
      cancelarEdicion();
      await cargar();
      avisar('Código actualizado');
    } catch {
      setError('No se pudo guardar el cambio');
    }
  };

  const borrarFav = async (id: string) => {
    try {
      await borrarFavorito(id);
      await cargar();
      avisar('Código borrado');
    } catch {
      setError('No se pudo borrar');
    }
  };

  const borrarPers = async (p: PersonaRetira) => {
    try {
      await borrarPersona(p.id);
      setPersonas((prev) => prev.filter((x) => x.id !== p.id));
      avisar('Nombre borrado');
    } catch {
      setError('No se pudo borrar el nombre');
    }
  };

  const categorias = [...new Set(favoritos.map((f) => f.categoria))];
  const cerrado = !!estadoApp?.conteo_cerrado;

  return (
    <div className="flex flex-col gap-3">
      {mensaje && (
        <div className="p-2 rounded-xl text-sm" style={{ background: 'var(--tarjeta-suave)', border: '1px solid var(--borde)', fontWeight: 700 }}>
          {mensaje}
        </div>
      )}
      {error && (
        <div className="p-2 rounded-xl text-sm" style={{ background: 'var(--rojo-suave)', border: '1px solid var(--rojo)', color: 'var(--rojo)', fontWeight: 700 }}>
          {error}
        </div>
      )}

      {/* ═══ Cierre del conteo ═══ */}
      <div className="tarjeta-c p-3">
        <div className="flex items-center gap-2 mb-2">
          <span className="texto-rojo flex">
            <IconoCandado size={20} />
          </span>
          <span style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--texto)' }}>Cierre del conteo</span>
        </div>
        <p className="text-sm mb-2 texto-medio">
          {cerrado
            ? `El conteo está CERRADO${estadoApp?.cerrado_por ? ` (${estadoApp.cerrado_por})` : ''}.`
            : 'El conteo está abierto.'}
        </p>
        {!cerrado ? (
          <button type="button" className="btn-c btn-rojo w-full" style={{ height: '3.2rem', fontWeight: 800 }} onClick={() => void manejarCerrar()}>
            CERRAR CONTEO DE STOCK
          </button>
        ) : (
          <div className="flex flex-col gap-2">
            {!pidiendoClave ? (
              <button type="button" className="btn-c w-full" style={{ height: '3.2rem', fontWeight: 800 }} onClick={() => setPidiendoClave(true)}>
                REABRIR CONTEO
              </button>
            ) : (
              <div className="flex gap-2">
                <input
                  value={claveReabrir}
                  onChange={(e) => {
                    setClaveReabrir(e.target.value.replace(/[^0-9]/g, ''));
                    setError(null);
                  }}
                  inputMode="numeric"
                  placeholder="Tu clave"
                  className="campo-c flex-1"
                  style={{ height: '3.2rem' }}
                />
                <button type="button" className="btn-c btn-rojo" style={{ height: '3.2rem', fontWeight: 800 }} onClick={() => void manejarReabrir()}>
                  REABRIR
                </button>
                <button
                  type="button"
                  className="btn-c"
                  style={{ height: '3.2rem' }}
                  onClick={() => {
                    setPidiendoClave(false);
                    setClaveReabrir('');
                  }}
                >
                  ✕
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ═══ Cierre automático ═══ */}
      <div className="tarjeta-c p-3">
        <span style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--texto)' }}>Cierre automático</span>
        <p className="text-sm mt-1 mb-2 texto-medio">
          Si no cerrás a mano, se cierra solo en esa fecha y hora (hora de Argentina). Solo cierra si ya hay registros cargados.
        </p>
        <label className="flex items-center gap-2 mb-2" style={{ fontWeight: 700 }}>
          <input type="checkbox" checked={autoActivo} onChange={(e) => { setAutoActivo(e.target.checked); void guardarAuto(e.target.checked, autoFecha); }} style={{ width: '1.2rem', height: '1.2rem' }} />
          Cerrar automáticamente
        </label>
        <input
          type="datetime-local"
          value={autoFecha}
          onChange={(e) => setAutoFecha(e.target.value)}
          disabled={!autoActivo}
          className="campo-c w-full mb-2"
          style={{ height: '3rem' }}
        />
        <button type="button" className="btn-c w-full" style={{ height: '3rem', fontWeight: 700 }} onClick={() => void guardarAuto(autoActivo, autoFecha)} disabled={!autoActivo}>
          GUARDAR FECHA
        </button>
      </div>

      {/* ═══ Bloquear app ═══ */}
      <div className="tarjeta-c p-3">
        <span style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--texto)' }}>Bloquear la app</span>
        <p className="text-sm mt-1 mb-2 texto-medio">
          Cuando bloqueás, solo vos podés entrar. Es distinto del cierre: el cierre no te deja cargar, el bloqueo no deja entrar a los demás.
        </p>
        <button
          type="button"
          className={estadoApp?.app_bloqueada ? 'btn-c w-full' : 'btn-c btn-rojo w-full'}
          style={{ height: '3.2rem', fontWeight: 800 }}
          onClick={() => void manejarBloquear(!estadoApp?.app_bloqueada)}
        >
          {estadoApp?.app_bloqueada ? 'DESBLOQUEAR APP' : 'BLOQUEAR APP'}
        </button>
      </div>

      {/* ═══ Resumen de retiros ═══ */}
      <div className="tarjeta-c p-3">
        <span style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--texto)' }}>Resumen de retiros</span>
        <p className="text-sm mt-1 mb-2 texto-medio">
          Elegí un día o un rango de días y mirá cuánto salió, cuánto volvió y qué artículos quedaron en cero o en negativo. Después lo podés bajar en Excel.
        </p>
        <div className="flex gap-2 mb-2">
          <div className="flex-1">
            <label className="block text-xs texto-sec mb-1" style={{ fontWeight: 700 }}>DESDE</label>
            <input type="date" value={resDesde} onChange={(e) => setResDesde(e.target.value)} className="campo-c w-full" style={{ height: '2.8rem', fontSize: '0.9rem' }} />
          </div>
          <div className="flex-1">
            <label className="block text-xs texto-sec mb-1" style={{ fontWeight: 700 }}>HASTA</label>
            <input type="date" value={resHasta} onChange={(e) => setResHasta(e.target.value)} className="campo-c w-full" style={{ height: '2.8rem', fontSize: '0.9rem' }} />
          </div>
        </div>
        <button type="button" className="btn-c btn-rojo w-full" style={{ height: '3rem', fontWeight: 800 }} onClick={() => void verResumen()} disabled={cargandoResumen}>
          {cargandoResumen ? 'ARMANDO…' : 'VER RESUMEN'}
        </button>

        {resumen && (
          <div className="mt-3 flex flex-col gap-3">
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2 rounded-xl text-center" style={{ background: 'var(--tarjeta-suave)', border: '1px solid var(--borde)' }}>
                <div className="text-xs texto-sec" style={{ fontWeight: 700 }}>SALIERON</div>
                <div className="texto-rojo" style={{ fontWeight: 800, fontSize: '1.3rem' }}>{resumen.salidas}</div>
              </div>
              <div className="p-2 rounded-xl text-center" style={{ background: 'var(--tarjeta-suave)', border: '1px solid var(--borde)' }}>
                <div className="text-xs texto-sec" style={{ fontWeight: 700 }}>VOLVIERON</div>
                <div style={{ fontWeight: 800, fontSize: '1.3rem' }}>{resumen.devoluciones}</div>
              </div>
              <div className="p-2 rounded-xl text-center" style={{ background: 'var(--tarjeta-suave)', border: '1px solid var(--borde)' }}>
                <div className="text-xs texto-sec" style={{ fontWeight: 700 }}>ENTRARON</div>
                <div style={{ fontWeight: 800, fontSize: '1.3rem' }}>{resumen.ingresos}</div>
              </div>
            </div>

            <div className="text-xs texto-sec" style={{ fontWeight: 700 }}>
              {resumen.cantidadMovimientos} movimientos · {resumen.anulados} anulados
            </div>

            {resumen.porQuienRetira.length > 0 && (
              <div>
                <div className="text-xs mb-1" style={{ fontWeight: 800, color: 'var(--rojo)' }}>QUIÉN RETIRÓ</div>
                <div className="flex flex-wrap gap-1">
                  {resumen.porQuienRetira.map((p) => (
                    <span key={p.nombre} className="chip-c" style={{ fontSize: '0.8rem' }}>
                      {p.nombre}: {p.cantidad}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {resumen.problematicos.length > 0 && (
              <div>
                <div className="text-xs mb-1" style={{ fontWeight: 800, color: 'var(--rojo)' }}>
                  ARTÍCULOS QUE QUEDARON EN CERO O EN NEGATIVO
                </div>
                <div className="flex flex-col gap-1">
                  {resumen.problematicos.map((p) => (
                    <div key={p.codigo} className="flex items-center justify-between gap-2 p-1 rounded-lg" style={{ background: 'var(--rojo-suave)' }}>
                      <span className="font-mono text-sm" style={{ fontWeight: 700 }}>{p.codigo}</span>
                      <span className="text-xs" style={{ fontWeight: 800, color: 'var(--rojo)' }}>
                        queda {p.stock_actual}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button type="button" className="btn-c w-full" style={{ height: '3rem', fontWeight: 800 }} onClick={() => void bajarResumen()}>
              BAJAR EN EXCEL
            </button>
          </div>
        )}
      </div>

      {/* ═══ Permisos ═══ */}
      <div className="tarjeta-c p-3">
        <span style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--texto)' }}>Permisos</span>
        <p className="text-sm mt-1 mb-2 texto-medio">Tildá lo que puede hacer cada uno. Todo apagado = solo mira.</p>
        <div className="overflow-x-auto">
          <table className="tabla-c">
            <thead>
              <tr>
                <th style={{ position: 'sticky', left: 0, background: 'var(--tarjeta)' }}>PERMISO</th>
                {usuarios.map((u) => (
                  <th key={u.id} style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                    {u.nombre}
                    {u.es_admin ? ' 👑' : ''}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {FILAS.map((fila) => (
                <tr key={fila.campo}>
                  <td style={{ position: 'sticky', left: 0, background: 'var(--tarjeta)', fontWeight: 800, whiteSpace: 'nowrap' }}>{fila.texto}</td>
                  {usuarios.map((u) => {
                    const bloqueado = u.es_admin && fila.campo === 'entra';
                    return (
                      <td key={u.id} style={{ textAlign: 'center' }}>
                        <input
                          type="checkbox"
                          checked={u[fila.campo]}
                          disabled={bloqueado}
                          onChange={() => void togglePermiso(u, fila.campo)}
                          style={{ width: '1.3rem', height: '1.3rem', cursor: bloqueado ? 'not-allowed' : 'pointer' }}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ═══ FILTROS Y OTROS ═══ */}
      <div className="tarjeta-c p-3">
        <div className="flex items-center gap-2 mb-2">
          <span className="texto-rojo flex">
            <IconoClonar size={20} />
          </span>
          <span style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--texto)' }}>Filtros y otros</span>
        </div>
        <p className="text-sm mb-2 texto-medio">Los códigos del botón de la pantalla de retiros. Si uno no coincide con el conteo, se marca en rojo.</p>

        {categorias.map((cat) => (
          <div key={cat} className="mb-3">
            <div className="text-xs mb-1" style={{ fontWeight: 800, color: 'var(--rojo)' }}>
              {cat}
            </div>
            <div className="flex flex-col gap-1">
              {favoritos
                .filter((f) => f.categoria === cat)
                .map((f) => {
                  const hay = stockFavs[f.codigo_key];
                  const enConteo = hay !== undefined && hay !== 0;
                  return (
                    <div
                      key={f.id}
                      className="flex items-center gap-2 p-1 rounded-lg"
                      style={{ background: editando?.id === f.id ? 'var(--rojo-suave)' : 'transparent' }}
                    >
                      <span className="font-mono text-sm truncate flex-1" style={{ fontWeight: 700, color: enConteo ? 'var(--texto)' : 'var(--rojo)' }}>
                        {f.etiqueta}
                      </span>
                      <span className="text-xs texto-sec flex-shrink-0" style={{ fontWeight: 700, color: enConteo ? 'var(--texto-medio)' : 'var(--rojo)' }}>
                        {enConteo ? `✔️ Stock ${hay} unid.` : 'NO ESTÁ EN EL CONTEO'}
                      </span>
                      <button
                        type="button"
                        className="btn-c flex-shrink-0"
                        style={{ height: '1.9rem', padding: '0 0.5rem', fontSize: '0.72rem', fontWeight: 800 }}
                        onClick={() => empezarEdicion(f)}
                        title="Editar este código"
                      >
                        EDITAR
                      </button>
                      <button type="button" className="btn-c flex-shrink-0" style={{ height: '1.9rem', padding: '0 0.5rem', fontSize: '0.72rem' }} onClick={() => void borrarFav(f.id)} title="Borrar">
                        ✕
                      </button>
                    </div>
                  );
                })}
            </div>
          </div>
        ))}

        <div className="flex flex-col gap-2 mt-2">
          {editando && (
            <div
              className="p-2 rounded-xl text-sm flex items-center justify-between gap-2"
              style={{ background: 'var(--rojo-suave)', border: '1px solid var(--rojo)' }}
            >
              <span style={{ fontWeight: 800, color: 'var(--rojo)' }}>Editando: {editando.etiqueta}</span>
              <button type="button" className="btn-c flex-shrink-0" style={{ height: '2rem', fontSize: '0.75rem' }} onClick={cancelarEdicion}>
                CANCELAR
              </button>
            </div>
          )}
          <input value={nuevaCat} onChange={(e) => setNuevaCat(e.target.value)} placeholder="Categoría (ej: FILTROS DE AIRE)" className="campo-c" style={{ height: '2.8rem', fontSize: '0.9rem' }} />
          <input value={nuevaEtiq} onChange={(e) => setNuevaEtiq(e.target.value)} placeholder={editando ? 'Código o nombre' : 'Código o nombre (ej: 17801-0E030)'} className="campo-c" style={{ height: '2.8rem', fontSize: '0.9rem' }} />
          {editando ? (
            <div className="flex gap-2">
              <button type="button" className="btn-c btn-rojo flex-1" style={{ height: '2.8rem', fontWeight: 700 }} onClick={() => void guardarEdicion()}>
                GUARDAR CAMBIOS
              </button>
              <button type="button" className="btn-c" style={{ height: '2.8rem', fontWeight: 700 }} onClick={cancelarEdicion}>
                CANCELAR
              </button>
            </div>
          ) : (
            <button type="button" className="btn-c btn-rojo w-full" style={{ height: '2.8rem', fontWeight: 700 }} onClick={() => void agregarFavorito()}>
              AGREGAR CÓDIGO
            </button>
          )}
        </div>
      </div>

      {/* ═══ Hacer stock: queda escondido acá, bien abajo ═══ */}
      {onIrACarga && (
        <div className="tarjeta-c p-3">
          <span style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--texto)' }}>Hacer stock</span>
          <p className="text-sm mt-1 mb-2 texto-medio">
            La pantalla de carga del conteo. Después del 07/12 casi no se usa, por eso quedó acá y no en la barra de abajo.
          </p>
          <button type="button" className="btn-c w-full" style={{ height: '3.2rem', fontWeight: 800 }} onClick={onIrACarga}>
            ABRIR HACER STOCK
          </button>
        </div>
      )}

      {/* ═══ Quién retira ═══ */}
      <div className="tarjeta-c p-3">
        <span style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--texto)' }}>Quién retira</span>
        <p className="text-sm mt-1 mb-2 texto-medio">La lista de personas que se llevan los repuestos. Los que se agregan a mano quedan acá.</p>
        <div className="flex flex-wrap gap-1">
          {personas.map((p) => (
            <span key={p.id} className="chip-c" style={{ fontSize: '0.8rem' }}>
              {p.nombre}
              <button
                type="button"
                onClick={() => void borrarPers(p)}
                style={{ background: 'none', border: 'none', color: 'var(--rojo)', fontWeight: 800, cursor: 'pointer', padding: '0 0 0 0.3rem' }}
              >
                ✕
              </button>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
