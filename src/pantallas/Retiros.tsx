import { useState, useEffect, useCallback, useRef } from 'react';
import {
  guardarMovimiento,
  anularMovimiento,
  listarMovimientos,
  listarPersonas,
  agregarPersona,
  stockCodigo,
  buscarArticulos,
  cargaMasiva,
  type Movimiento,
  type PersonaRetira,
  type StockCodigo,
  type ResultadoMovimiento,
  type TipoMovimiento,
} from '../lib/retiros';
import { buscarDescripcionAlternativa } from '../lib/api';
import { claveCodigo } from '../lib/texto';
import { TecladoAlfa } from '../comp/TecladoAlfa';
import { GrillaCantidad } from '../comp/GrillaCantidad';
import { VentanaFiltros } from '../comp/VentanaFiltros';
import { Selector } from '../comp/Selector';
import {
  IconoUsuario,
  IconoEngranaje,
  IconoTeclado,
  IconoGuardar,
  IconoClonar,
  IconoLupa,
} from '../comp/Iconos';

const ANCHO_PANTALLA = '28.125rem';

export interface RetirosProps {
  usuario: string;
  esAdmin: boolean;
  /** MODO TOTAL de Raúl: muestra la pestaña INGRESO aunque no sea administrador. */
  forzarIngreso?: boolean;
  onVolver: () => void;
  onAbrirOpciones?: (usuario?: string) => void;
}

const SIN_TILDES = (t: string) =>
  (t ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export default function Retiros({ usuario, esAdmin, forzarIngreso = false, onVolver, onAbrirOpciones }: RetirosProps) {
  // En MODO TOTAL de Raúl también se ve la pestaña de INGRESO
  const verIngreso = esAdmin || forzarIngreso;
  // ---------- Pestañas ----------
  const [pestana, setPestana] = useState<'RETIRO' | 'INGRESO'>('RETIRO');

  // ---------- Formulario de retiro ----------
  const [tipo, setTipo] = useState<TipoMovimiento>('SALIDA');
  const [codigo, setCodigo] = useState('');
  const [cantidad, setCantidad] = useState(1);
  const [descAuto, setDescAuto] = useState<string | null>(null);
  const [descManual, setDescManual] = useState('');
  const [quienRetira, setQuienRetira] = useState(usuario);
  const [personas, setPersonas] = useState<PersonaRetira[]>([]);

  // ---------- Stock y búsqueda ----------
  const [stock, setStock] = useState<StockCodigo | null>(null);
  const [buscandoStock, setBuscandoStock] = useState(false);
  const [buscandoDesc, setBuscandoDesc] = useState(false);
  const [tecladoAbierto, setTecladoAbierto] = useState(false);
  const [grillaAbierta, setGrillaAbierta] = useState(false);

  // ---------- Lista de movimientos ----------
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [totalMov, setTotalMov] = useState(0);
  const [cargandoMov, setCargandoMov] = useState(false);

  // ---------- Avisos ----------
  const [error, setError] = useState<string | null>(null);
  const [guardado, setGuardado] = useState<ResultadoMovimiento | null>(null);
  const [confirmar, setConfirmar] = useState<ResultadoMovimiento | null>(null);
  const [guardando, setGuardando] = useState(false);

  // ---------- Ventana FILTROS Y OTROS ----------
  const [filtrosAbierto, setFiltrosAbierto] = useState(false);

  // ---------- Carga masiva (INGRESO) ----------
  const [textoPegado, setTextoPegado] = useState('');
  const [preview, setPreview] = useState<
    Array<{ codigo: string; descripcion: string | null; cantidad: number; hayAhora: number; queda: number; raro: boolean; elegido: boolean }>
  >([]);
  const [analizando, setAnalizando] = useState(false);
  const [mensajeMasivo, setMensajeMasivo] = useState<string | null>(null);

  // ---------- Buscador de a uno (INGRESO) ----------
  const [textoBusca, setTextoBusca] = useState('');
  const [sugerencias, setSugerencias] = useState<Array<{ codigo: string; codigo_key: string; descripcion: string | null }>>([]);
  const [buscandoArticulos, setBuscandoArticulos] = useState(false);
  const [articuloElegido, setArticuloElegido] = useState<{ codigo: string; descripcion: string | null } | null>(null);
  const [cantidadIngreso, setCantidadIngreso] = useState(1);

  const debounceCodigo = useRef<ReturnType<typeof setTimeout> | null>(null);
  const debounceBusca = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ---------- Cargar personas y movimientos ----------
  const cargarMovimientos = useCallback(async () => {
    setCargandoMov(true);
    try {
      const { movimientos: lista, total } = await listarMovimientos({ limite: 30 });
      setMovimientos(lista);
      setTotalMov(total);
    } catch {
      // silencio: la lista vuelve a intentar
    } finally {
      setCargandoMov(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const lista = await listarPersonas();
        setPersonas(lista);
      } catch {
        // si falla, igual funciona con el usuario actual
      }
    })();
    void cargarMovimientos();
  }, [cargarMovimientos]);

  // ---------- Al escribir el código: busca descripción y stock ----------
  const confirmarCodigo = useCallback(
    async (valor?: string) => {
      const texto = valor ?? codigo;
      const key = claveCodigo(texto);
      if (!key) {
        setDescAuto(null);
        setStock(null);
        return;
      }
      setBuscandoDesc(true);
      setBuscandoStock(true);
      try {
        const [desc, st] = await Promise.all([
          buscarDescripcionAlternativa(texto).catch(() => null),
          stockCodigo(texto).catch(() => null),
        ]);
        setDescAuto(desc);
        setStock(st);
      } finally {
        setBuscandoDesc(false);
        setBuscandoStock(false);
      }
    },
    [codigo]
  );

  useEffect(() => {
    if (!claveCodigo(codigo)) return;
    if (debounceCodigo.current) clearTimeout(debounceCodigo.current);
    debounceCodigo.current = setTimeout(() => void confirmarCodigo(codigo), 400);
    return () => {
      if (debounceCodigo.current) clearTimeout(debounceCodigo.current);
    };
  }, [codigo, confirmarCodigo]);

  // ---------- Buscador de artículos (como Google) ----------
  useEffect(() => {
    if (pestana !== 'INGRESO') return;
    if (textoBusca.trim().length < 2) {
      setSugerencias([]);
      return;
    }
    setBuscandoArticulos(true);
    if (debounceBusca.current) clearTimeout(debounceBusca.current);
    debounceBusca.current = setTimeout(() => {
      buscarArticulos(textoBusca)
        .then(setSugerencias)
        .catch(() => setSugerencias([]))
        .finally(() => setBuscandoArticulos(false));
    }, 350);
    return () => {
      if (debounceBusca.current) clearTimeout(debounceBusca.current);
    };
  }, [textoBusca, pestana]);

  // ---------- Guardar retiro ----------
  const armarMovimiento = async (): Promise<ResultadoMovimiento | null> => {
    if (!claveCodigo(codigo)) {
      alert('Falta el código del artículo');
      return null;
    }
    if (!descManual.trim()) {
      alert('Falta la descripción manual');
      return null;
    }
    const res = await guardarMovimiento({
      tipo,
      codigo,
      cantidad,
      descripcion_auto: descAuto,
      descripcion_manual: descManual.trim(),
      quien_retira: tipo === 'INGRESO' ? null : quienRetira,
      usuario,
    });
    return res;
  };

  const manejarGuardar = async () => {
    setError(null);
    setGuardando(true);
    try {
      const res = await armarMovimiento();
      if (!res) {
        setGuardando(false);
        return;
      }
      // Cartel de confirmación: "FILTRO ACEITE — saca 2 — quedan 5"
      setConfirmar(res);
      setGuardado(res);
      limpiarFormulario();
      void cargarMovimientos();
    } catch (e: any) {
      setError(e?.message || 'No se pudo guardar. Revisá el internet.');
    } finally {
      setGuardando(false);
    }
  };

  const limpiarFormulario = () => {
    setCodigo('');
    setCantidad(1);
    setDescAuto(null);
    setDescManual('');
    setStock(null);
  };

  // ---------- Anular ----------
  const manejarAnular = async (m: Movimiento) => {
    const propio = SIN_TILDES(m.usuario) === SIN_TILDES(usuario);
    if (!propio && !esAdmin) {
      alert('Solo podés anular tus propios movimientos');
      return;
    }
    if (!window.confirm(`¿Anular este movimiento? El stock se corrige y queda tachado en la lista.`)) return;
    try {
      await anularMovimiento(m.id, usuario);
      void cargarMovimientos();
    } catch (e: any) {
      alert(e?.message || 'No se pudo anular');
    }
  };

  // ---------- Desde FILTROS Y OTROS ----------
  const elegirFavorito = (etiqueta: string, codigoKey: string) => {
    setFiltrosAbierto(false);
    setPestana('RETIRO');
    setTipo('SALIDA');
    // Se muestra como se ve en la lista (con guion), pero se busca sin guion
    setCodigo(etiqueta);
    void confirmarCodigo(etiqueta);
  };

  // ---------- Carga masiva ----------
  const analizarPegado = async () => {
    setError(null);
    setMensajeMasivo(null);
    const lineas = textoPegado
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    if (lineas.length === 0) {
      setMensajeMasivo('No hay ningún renglón para cargar');
      return;
    }
    if (lineas.length > 100) {
      setMensajeMasivo(`Son ${lineas.length} renglones. El máximo es 100: hacé la carga en partes.`);
      return;
    }

    setAnalizando(true);
    try {
      const filas: typeof preview = [];
      for (const linea of lineas) {
        // La primera palabra es la cantidad, la segunda es el código, el resto se ignora
        const partes = linea.split(/[\t ]+/).filter((p) => p.length > 0);
        const cant = Number(partes[0]);
        const cod = partes[1] ?? '';
        const cantidadOk = Number.isFinite(cant) && Number.isInteger(cant) && cant > 0 && /^\d+$/.test(partes[0] ?? '');
        let descripcion: string | null = null;
        let hayAhora = 0;
        if (cantidadOk && cod) {
          try {
            const st = await stockCodigo(cod);
            hayAhora = st.stock_actual;
            descripcion = st.descripcion;
            if (!descripcion) {
              const alt = await buscarDescripcionAlternativa(cod).catch(() => null);
              descripcion = alt;
            }
          } catch {
            // código desconocido: queda en rojo pero se deja pasar
          }
        }
        filas.push({
          codigo: cod,
          descripcion,
          cantidad: cantidadOk ? cant : 0,
          hayAhora,
          queda: hayAhora + (cantidadOk ? cant : 0),
          raro: !cantidadOk || !cod,
          elegido: true,
        });
      }
      setPreview(filas);
      if (filas.some((f) => f.raro)) {
        setMensajeMasivo('Algunos renglones están en rojo. Revisalos antes de confirmar.');
      }
    } finally {
      setAnalizando(false);
    }
  };

  const confirmarMasivo = async () => {
    const elegidos = preview.filter((p) => p.elegido && !p.raro);
    if (elegidos.length === 0) {
      setMensajeMasivo('No hay ningún renglón válido para cargar');
      return;
    }
    // Código repetido: se suma
    const juntados = new Map<string, number>();
    for (const e of elegidos) {
      juntados.set(e.codigo, (juntados.get(e.codigo) ?? 0) + e.cantidad);
    }
    const repetidos = elegidos.length - juntados.size;
    try {
      await cargaMasiva(
        [...juntados.entries()].map(([codigo, cantidad]) => ({ codigo, cantidad })),
        usuario,
        repetidos > 0 ? `Se sumaron ${repetidos} renglón(es) repetido(s)` : null
      );
      setMensajeMasivo(
        `Listo, se cargaron ${juntados.size} artículo(s).${repetidos > 0 ? ` ${repetidos} renglón(es) repetido(s) se sumaron.` : ''}`
      );
      setPreview([]);
      setTextoPegado('');
      void cargarMovimientos();
    } catch (e: any) {
      const msg = e?.message || '';
      if (msg.includes('CANTIDAD_INVALIDA') || msg.includes('CODIGO_INVALIDO')) {
        setMensajeMasivo('Hay un renglón con cantidad o código inválido. No se cargó nada.');
      } else if (msg.includes('DEMASIADOS')) {
        setMensajeMasivo('Son demasiados renglones. El máximo es 100.');
      } else {
        setMensajeMasivo('No se pudo cargar. No se guardó ningún renglón.');
      }
    }
  };

  const pegarDelPortapapeles = async () => {
    try {
      const txt = await navigator.clipboard.readText();
      if (txt) setTextoPegado(txt);
    } catch {
      setMensajeMasivo('No se pudo leer el portapapeles. Pegá el texto a mano en el cuadro.');
    }
  };

  // ---------- Ingreso de a uno ----------
  const elegirArticulo = async (cod: string, desc: string | null) => {
    setArticuloElegido({ codigo: cod, descripcion: desc });
    setSugerencias([]);
    setTextoBusca('');
  };

  const guardarIngresoUno = async () => {
    if (!articuloElegido) return;
    try {
      const res = await guardarMovimiento({
        tipo: 'INGRESO',
        codigo: articuloElegido.codigo,
        cantidad: cantidadIngreso,
        descripcion_auto: articuloElegido.descripcion,
        descripcion_manual: articuloElegido.descripcion || articuloElegido.codigo,
        usuario,
      });
      setConfirmar(res);
      setArticuloElegido(null);
      setCantidadIngreso(1);
      void cargarMovimientos();
    } catch (e: any) {
      setMensajeMasivo(e?.message || 'No se pudo guardar el ingreso');
    }
  };

  // ---------- Opciones de "quién retira" ----------
  const opcionesPersonas = [
    ...personas.map((p) => ({ valor: p.nombre, etiqueta: p.nombre })),
    { valor: '__AGREGAR__', etiqueta: '+ AGREGAR' },
  ];

  const cambiarQuienRetira = async (valor: string) => {
    if (valor === '__AGREGAR__') {
      const nombre = window.prompt('¿Quién retira?');
      if (!nombre || !nombre.trim()) return;
      try {
        const p = await agregarPersona(nombre.trim());
        setPersonas((prev) => (prev.some((x) => x.id === p.id) ? prev : [...prev, p]));
        setQuienRetira(p.nombre);
      } catch {
        alert('No se pudo agregar el nombre');
      }
      return;
    }
    setQuienRetira(valor);
  };

  const etiquetaTipo = tipo === 'SALIDA' ? 'saca' : tipo === 'DEVOLUCION' ? 'devuelve' : 'ingresa';

  return (
    <div className="min-h-100dvh" style={{ background: 'var(--fondo)', color: 'var(--texto)', paddingBottom: '2.5rem' }}>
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
          <span className="titulo">{verIngreso ? 'RETIROS-INGRESOS' : 'RETIROS'}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="chip-c">
            <span className="avatar">
              <IconoUsuario size={16} />
            </span>
            {usuario}
          </span>
          {onAbrirOpciones && (
            <button className="btn-redondo" type="button" onClick={() => onAbrirOpciones(usuario)} title="Opciones">
              <IconoEngranaje size={20} />
            </button>
          )}
        </div>
      </header>

      {/* ─── Pestañas ─── */}
      <div className="mx-auto px-3 pt-3" style={{ maxWidth: ANCHO_PANTALLA }}>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setPestana('RETIRO')}
            className="btn-c flex-1"
            style={{
              height: '3rem',
              fontSize: '0.95rem',
              fontWeight: 800,
              background: pestana === 'RETIRO' ? 'var(--rojo)' : 'var(--tarjeta-suave)',
              color: pestana === 'RETIRO' ? '#FFFFFF' : 'var(--texto)',
              borderColor: pestana === 'RETIRO' ? 'var(--rojo)' : 'var(--borde)',
            }}
          >
            RETIRO
          </button>
          {esAdmin && (
            <button
              type="button"
              onClick={() => setPestana('INGRESO')}
              className="btn-c flex-1"
              style={{
                height: '3rem',
                fontSize: '0.95rem',
                fontWeight: 800,
                background: pestana === 'INGRESO' ? 'var(--rojo)' : 'var(--tarjeta-suave)',
                color: pestana === 'INGRESO' ? '#FFFFFF' : 'var(--texto)',
                borderColor: pestana === 'INGRESO' ? 'var(--rojo)' : 'var(--borde)',
              }}
            >
              INGRESO
            </button>
          )}
        </div>
      </div>

      <main className="mx-auto px-3 py-3 flex flex-col gap-3" style={{ maxWidth: ANCHO_PANTALLA }}>
        {error && (
          <div
            className="p-2 rounded-xl text-sm"
            style={{ background: 'var(--rojo-suave)', border: '1px solid var(--rojo)', color: 'var(--rojo)', fontWeight: 700 }}
          >
            {error}
          </div>
        )}

        {/* ═══════════ PESTAÑA RETIRO ═══════════ */}
        {pestana === 'RETIRO' && (
          <>
            {/* Botón grande SALE / VUELVE */}
            <div className="flex gap-2">
              {(['SALIDA', 'DEVOLUCION'] as TipoMovimiento[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTipo(t)}
                  className="btn-c flex-1"
                  style={{
                    height: '3.4rem',
                    fontSize: '1.05rem',
                    fontWeight: 800,
                    background: tipo === t ? 'var(--rojo)' : 'var(--tarjeta-suave)',
                    color: tipo === t ? '#FFFFFF' : 'var(--texto)',
                    borderColor: tipo === t ? 'var(--rojo)' : 'var(--borde)',
                  }}
                >
                  {t === 'SALIDA' ? 'SALE' : 'VUELVE'}
                </button>
              ))}
            </div>

            <button type="button" className="btn-c w-full" style={{ height: '3rem', fontSize: '0.95rem' }} onClick={() => setFiltrosAbierto(true)}>
              FILTROS Y OTROS
            </button>

            <div className="tarjeta-c p-3 flex flex-col gap-3">
              {/* Artículo */}
              <div>
                <label className="block text-sm font-medium texto-sec mb-1">Artículo</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={codigo}
                    onChange={(e) => setCodigo(e.target.value.replace(/[^A-Za-zÑñ0-9 -]/g, '').toUpperCase())}
                    onBlur={() => void confirmarCodigo()}
                    placeholder="Código del artículo"
                     autoCapitalize="characters"
                    className="campo-c flex-1"
                     style={{ height: '3.4rem', fontSize: '1.05rem', textTransform: 'uppercase' }}
                  />
                  <button
                    type="button"
                    className="btn-c flex-shrink-0"
                    style={{ height: '3.4rem', padding: '0 0.9rem', gap: '0.4rem' }}
                    onClick={() => setTecladoAbierto(true)}
                    title="Teclado"
                  >
                    <IconoTeclado size={19} />
                    abc123
                  </button>
                </div>
                {(buscandoDesc || buscandoStock) && <p className="text-xs texto-sec mt-1">Buscando…</p>}

                {/* Cartel HAY X */}
                {stock && claveCodigo(codigo) && (
                  <div
                    className="mt-2 p-2 rounded-xl flex items-center justify-between"
                    style={{
                      background: stock.stock_actual < 0 ? 'var(--rojo-suave)' : 'var(--tarjeta-suave)',
                      border: `1px solid ${stock.stock_actual < 0 ? 'var(--rojo)' : 'var(--borde)'}`,
                    }}
                  >
                    <span className="text-sm" style={{ fontWeight: 700, color: 'var(--texto)' }}>
                      {stock.descripcion ?? '(sin descripción en el catálogo)'}
                    </span>
                    <span
                      className="font-mono"
                      style={{
                        fontWeight: 800,
                        fontSize: '1.3rem',
                        color: stock.stock_actual < 0 ? 'var(--rojo)' : 'var(--texto)',
                      }}
                    >
                      {stock.stock_actual < 0 ? `HAY ${stock.stock_actual}` : `HAY ${stock.stock_actual}`}
                    </span>
                  </div>
                )}
              </div>

              {/* Cantidad */}
              <div>
                <label className="block text-sm font-medium texto-sec mb-1">Cantidad</label>
                <div className="flex items-center gap-2">
                  <button type="button" className="btn-c" style={{ width: '3rem', height: '3.4rem', fontSize: '1.3rem' }} onClick={() => setCantidad((c) => Math.max(1, c - 1))}>
                    −
                  </button>
                  <button
                    type="button"
                    className="campo-c flex-1"
                    style={{ height: '3.4rem', fontSize: '1.4rem', fontWeight: 800, textAlign: 'center' }}
                    onClick={() => setGrillaAbierta(true)}
                  >
                    {cantidad}
                  </button>
                  <button type="button" className="btn-c" style={{ width: '3rem', height: '3.4rem', fontSize: '1.3rem' }} onClick={() => setCantidad((c) => c + 1)}>
                    +
                  </button>
                </div>
              </div>

              {/* Descripción automática + clonar */}
              <div>
                <label className="block text-sm font-medium texto-sec mb-1">Descripción automática (SpArticulos)</label>
                <div className="flex gap-2 items-center">
                  <div
                    className="campo-c flex-1 flex items-center"
                    style={{ height: '3.4rem', fontWeight: 700, background: 'var(--tarjeta-suave)', overflow: 'hidden' }}
                  >
                    <span className="truncate">{descAuto ?? '—'}</span>
                  </div>
                  <button
                    type="button"
                    className="btn-c flex-shrink-0"
                    style={{ height: '3.4rem', padding: '0 0.8rem' }}
                    onClick={() => descAuto && setDescManual(descAuto)}
                    disabled={!descAuto}
                    title="Copiar a descripción manual"
                  >
                    <IconoClonar size={19} />
                  </button>
                </div>
              </div>

              {/* Descripción manual */}
              <div>
                <label className="block text-sm font-medium texto-sec mb-1">Descripción manual</label>
                <input
                  type="text"
                  value={descManual}
                  onChange={(e) => setDescManual(e.target.value)}
                  placeholder="Escribila o cloná la automática"
                  className="campo-c w-full"
                  style={{ height: '3.4rem', fontSize: '1.02rem' }}
                />
              </div>

              {/* Quién retira */}
              <div>
                <label className="block text-sm font-medium texto-sec mb-1">Quién retira</label>
                <Selector
                  valor={quienRetira}
                  opciones={opcionesPersonas}
                  placeholder="Quién retira"
                  icono={<IconoUsuario size={19} />}
                  onCambio={(v) => void cambiarQuienRetira(v)}
                />
              </div>

              <button
                type="button"
                className="btn-c btn-rojo w-full"
                style={{ height: '3.6rem', fontSize: '1.1rem', fontWeight: 800, gap: '0.5rem' }}
                onClick={() => void manejarGuardar()}
                disabled={guardando}
              >
                <IconoGuardar size={20} />
                {guardando ? 'GUARDANDO…' : 'GUARDAR RETIRO'}
              </button>
            </div>
          </>
        )}

        {/* ═══════════ PESTAÑA INGRESO ═══════════ */}
        {pestana === 'INGRESO' && verIngreso && (
          <>
            <div className="tarjeta-c p-3 flex flex-col gap-3">
              <div className="text-sm" style={{ fontWeight: 800, color: 'var(--texto)' }}>
                Pegar la lista de compras
              </div>
              <p className="text-xs texto-sec" style={{ fontWeight: 600 }}>
                Un renglón por artículo, la <b>cantidad primero y el código después</b>. Acepta tabulación, espacios o coma. Hasta 100 renglones.
              </p>
              <textarea
                value={textoPegado}
                onChange={(e) => setTextoPegado(e.target.value)}
                placeholder={'40 90915-YZZD2\n3\t90981-13090\n1\t86300-71090'}
                className="campo-c w-full"
                style={{ height: '7rem', padding: '0.7rem', fontSize: '0.95rem', fontFamily: 'ui-monospace, Menlo, monospace', resize: 'vertical' }}
              />
              <div className="flex gap-2">
                <button type="button" className="btn-c flex-1" style={{ height: '3rem', fontSize: '0.9rem' }} onClick={() => void pegarDelPortapapeles()}>
                  PEGAR
                </button>
                <button type="button" className="btn-c btn-rojo flex-1" style={{ height: '3rem', fontSize: '0.9rem' }} onClick={() => void analizarPegado()} disabled={analizando}>
                  {analizando ? 'REVISANDO…' : 'VER LA LISTA'}
                </button>
              </div>
            </div>

            {/* Vista previa */}
            {preview.length > 0 && (
              <div className="tarjeta-c p-3 flex flex-col gap-2">
                <div className="text-sm" style={{ fontWeight: 800, color: 'var(--texto)' }}>
                  Revisá antes de guardar
                </div>
                <div className="overflow-x-auto">
                  <table className="tabla-c">
                    <thead>
                      <tr>
                        <th style={{ width: '2.5rem' }}>✓</th>
                        <th>CÓDIGO</th>
                        <th>DESCRIPCIÓN</th>
                        <th>CANT.</th>
                        <th>HAY AHORA</th>
                        <th>QUEDA</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.map((f, i) => (
                        <tr key={i}>
                          <td>
                            <input
                              type="checkbox"
                              checked={f.elegido}
                              onChange={(e) =>
                                setPreview((prev) => prev.map((p, idx) => (idx === i ? { ...p, elegido: e.target.checked } : p)))
                              }
                              style={{ width: '1.2rem', height: '1.2rem' }}
                            />
                          </td>
                          <td style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontWeight: 700, color: f.raro ? 'var(--rojo)' : 'var(--texto)' }}>
                            {f.codigo || '(vacío)'}
                          </td>
                          <td style={{ color: f.descripcion ? 'var(--texto)' : 'var(--rojo)', fontWeight: f.descripcion ? 500 : 700 }}>
                            {f.descripcion ?? 'NO ESTÁ EN EL CATÁLOGO'}
                          </td>
                          <td style={{ fontWeight: 800, color: f.raro ? 'var(--rojo)' : 'var(--texto)' }}>{f.cantidad || '—'}</td>
                          <td>{f.hayAhora}</td>
                          <td style={{ fontWeight: 800 }}>{f.queda}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button type="button" className="btn-c btn-rojo w-full" style={{ height: '3.4rem', fontSize: '1.05rem', fontWeight: 800 }} onClick={() => void confirmarMasivo()}>
                  CONFIRMAR
                </button>
              </div>
            )}

            {/* Carga de a uno */}
            <div className="tarjeta-c p-3 flex flex-col gap-2">
              <div className="text-sm" style={{ fontWeight: 800, color: 'var(--texto)' }}>
                Agregar de a uno
              </div>
              <div className="relative">
                <input
                  type="text"
                  value={textoBusca}
                  onChange={(e) => setTextoBusca(e.target.value)}
                  placeholder="Buscá por nombre o por código…"
                  className="campo-c w-full"
                  style={{ height: '3.4rem', paddingLeft: '2.6rem', fontSize: '1.02rem' }}
                />
                <span className="absolute texto-sec" style={{ left: '0.85rem', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
                  <IconoLupa size={20} />
                </span>
              </div>

              {buscandoArticulos && <p className="text-xs texto-sec">Buscando…</p>}

              {sugerencias.length > 0 && (
                <div className="flex flex-col gap-1">
                  {sugerencias.map((s) => (
                    <button
                      key={s.codigo_key}
                      type="button"
                      onClick={() => void elegirArticulo(s.codigo, s.descripcion)}
                      className="btn-c w-full text-left"
                      style={{ height: 'auto', padding: '0.6rem 0.8rem', display: 'block' }}
                    >
                      <span style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontWeight: 800, fontSize: '0.95rem' }}>{s.codigo}</span>
                      <span className="block text-xs texto-sec truncate" style={{ fontWeight: 600 }}>
                        {s.descripcion ?? '(sin descripción)'}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {articuloElegido && (
                <div className="p-2 rounded-xl flex flex-col gap-2" style={{ background: 'var(--tarjeta-suave)', border: '1px solid var(--borde)' }}>
                  <div className="text-sm" style={{ fontWeight: 700 }}>
                    {articuloElegido.codigo} · {articuloElegido.descripcion ?? '(sin descripción)'}
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" className="btn-c" style={{ width: '3rem', height: '3.2rem', fontSize: '1.2rem' }} onClick={() => setCantidadIngreso((c) => Math.max(1, c - 1))}>
                      −
                    </button>
                    <div className="campo-c flex-1 text-center" style={{ height: '3.2rem', lineHeight: '3.2rem', fontWeight: 800, fontSize: '1.2rem' }}>
                      {cantidadIngreso}
                    </div>
                    <button type="button" className="btn-c" style={{ width: '3rem', height: '3.2rem', fontSize: '1.2rem' }} onClick={() => setCantidadIngreso((c) => c + 1)}>
                      +
                    </button>
                  </div>
                  <button type="button" className="btn-c btn-rojo w-full" style={{ height: '3.2rem', fontWeight: 800 }} onClick={() => void guardarIngresoUno()}>
                    AGREGAR AL STOCK
                  </button>
                </div>
              )}
            </div>

            {mensajeMasivo && (
              <div
                className="p-2 rounded-xl text-sm"
                style={{ background: 'var(--rojo-suave)', border: '1px solid var(--rojo)', color: 'var(--rojo)', fontWeight: 700 }}
              >
                {mensajeMasivo}
              </div>
            )}
          </>
        )}

        {/* ─── Lista de movimientos ─── */}
        <div className="tarjeta-c p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm" style={{ fontWeight: 800, color: 'var(--texto)' }}>
              Últimos movimientos
            </span>
            <span className="text-xs texto-sec" style={{ fontWeight: 700 }}>
              {movimientos.length} de {totalMov}
            </span>
          </div>

          {cargandoMov && movimientos.length === 0 && <p className="text-sm texto-sec text-center py-3">Cargando…</p>}
          {!cargandoMov && movimientos.length === 0 && <p className="text-sm texto-sec text-center py-3">Todavía no hay movimientos.</p>}

          <div className="flex flex-col gap-2">
            {movimientos.map((m) => {
              const propio = SIN_TILDES(m.usuario) === SIN_TILDES(usuario);
              const colorTipo =
                m.tipo === 'SALIDA' ? 'var(--rojo)' : m.tipo === 'DEVOLUCION' ? 'var(--texto)' : '#0a7d32';
              return (
                <div
                  key={m.id}
                  className="p-2 rounded-xl flex items-start justify-between gap-2"
                  style={{
                    background: m.anulado ? 'var(--tarjeta-suave)' : 'var(--tarjeta)',
                    border: '1px solid var(--borde)',
                    opacity: m.anulado ? 0.65 : 1,
                  }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span style={{ fontWeight: 800, fontSize: '0.72rem', color: colorTipo }}>
                        {m.tipo}
                      </span>
                      <span style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontWeight: 800, textDecoration: m.anulado ? 'line-through' : 'none' }}>
                        {m.codigo}
                      </span>
                      <span style={{ fontWeight: 800, textDecoration: m.anulado ? 'line-through' : 'none' }}>
                        {m.tipo === 'SALIDA' ? '−' : '+'}
                        {m.cantidad}
                      </span>
                      {m.anulado && <span style={{ fontWeight: 800, fontSize: '0.72rem', color: 'var(--rojo)' }}>ANULADO</span>}
                    </div>
                    <div className="text-xs texto-sec truncate" style={{ textDecoration: m.anulado ? 'line-through' : 'none' }}>
                      {m.descripcion_manual ?? m.descripcion_auto ?? '(sin descripción)'}
                    </div>
                    <div className="text-xs texto-sec">
                      {m.quien_retira ? `Retira ${m.quien_retira} · ` : ''}
                      cargó {m.usuario} · {m.creado_en.slice(0, 10)} {m.creado_en.slice(11, 16)}
                      {m.stock_despues !== null ? ` · queda ${m.stock_despues}` : ''}
                    </div>
                    {m.anulado && m.anulado_por && <div className="text-xs" style={{ color: 'var(--rojo)', fontWeight: 700 }}>Anulado por {m.anulado_por}</div>}
                  </div>
                  {!m.anulado && (propio || esAdmin) && (
                    <button
                      type="button"
                      className="btn-c flex-shrink-0"
                      style={{ height: '2.4rem', padding: '0 0.7rem', fontSize: '0.78rem', fontWeight: 800 }}
                      onClick={() => void manejarAnular(m)}
                    >
                      ANULAR
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {totalMov > movimientos.length && (
            <button type="button" className="btn-c w-full mt-3" style={{ height: '3rem' }} onClick={() => void cargarMovimientos()}>
              Cargar más
            </button>
          )}
        </div>
      </main>

      {/* ─── Teclado propio ─── */}
      <TecladoAlfa
        abierto={tecladoAbierto}
        valor={codigo}
        onCambio={(v) => setCodigo(v.replace(/[^A-Za-zÑñ0-9 -]/g, '').toUpperCase())}
        onListo={() => setTecladoAbierto(false)}
      />

      {/* ─── Grilla de cantidad ─── */}
      <GrillaCantidad
        abierto={grillaAbierta}
        valor={cantidad}
        onSeleccionar={(n) => {
          setCantidad(n);
          setGrillaAbierta(false);
        }}
        onCerrar={() => setGrillaAbierta(false)}
        onAbrirTecladoNum={() => setGrillaAbierta(false)}
      />

      {/* ─── Ventana FILTROS Y OTROS ─── */}
      <VentanaFiltros abierto={filtrosAbierto} onCerrar={() => setFiltrosAbierto(false)} onElegir={elegirFavorito} />

      {/* ─── Cartel de confirmación ─── */}
      {confirmar && (
        <div className="modal-fondo">
          <div className="velo" onClick={() => setConfirmar(null)} />
          <div className="modal-caja" style={{ maxWidth: '24rem' }}>
            <div className="modal-cuerpo">
              <div className="flex flex-col gap-3 items-center text-center">
                <div style={{ fontWeight: 800, fontSize: '1.1rem', color: confirmar.negativo ? 'var(--rojo)' : 'var(--texto)' }}>
                  {confirmar.descripcion_manual ?? confirmar.codigo}
                </div>
                <div style={{ fontWeight: 700, color: 'var(--texto)' }}>
                  {etiquetaTipo} {confirmar.cantidad} · quedan {confirmar.stock_despues}
                </div>
                {confirmar.negativo && (
                  <div style={{ fontWeight: 700, color: 'var(--rojo)', fontSize: '0.9rem' }}>
                    Ojo: quedó en negativo. Revisá el conteo.
                  </div>
                )}
                {guardado?.id === confirmar.id && (
                  <div style={{ color: '#0a7d32', fontWeight: 800, fontSize: '0.95rem' }}>GUARDADO ✔</div>
                )}
                <button type="button" className="btn-c btn-rojo w-full" style={{ height: '3.2rem', fontWeight: 800 }} onClick={() => setConfirmar(null)}>
                  LISTO
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
