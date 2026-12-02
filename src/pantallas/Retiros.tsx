import { useState, useEffect, useCallback, useRef } from 'react';
import {
  guardarMovimiento,
  anularMovimiento,
  listarMovimientos,
  listarPersonas,
  agregarPersona,
  stockCodigo,
  type Movimiento,
  type PersonaRetira,
  type StockCodigo,
  type ResultadoMovimiento,
  type TipoMovimiento,
} from '../lib/retiros';
import { buscarDescripcionAlternativa } from '../lib/api';
import { claveCodigo } from '../lib/texto';
import { hayInternet, agregarPendiente } from '../lib/pendientes';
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
} from '../comp/Iconos';

const ANCHO_PANTALLA = '28.125rem';
const ALTO = '2.9rem';

export interface Renglon {
  clave: string;
  codigo: string;
  descAuto: string | null;
  descManual: string;
  cantidad: number;
}

export interface RetirosProps {
  usuario: string;
  esAdmin: boolean;
  /** MODO TOTAL de Raúl: muestra la pestaña INGRESO aunque no sea administrador. */
  forzarIngreso?: boolean;
  /** Con qué pestaña arranca la pantalla (INGRESOS o EGRESOS). */
  pestanaInicial?: 'RETIRO' | 'INGRESO';
  /** Título de la barra de arriba. */
  titulo?: string;
  onVolver: () => void;
  onAbrirOpciones?: (usuario?: string) => void;
  /** Avisa que se guardó algo en el celular (sin internet). */
  avisarPendientes?: () => void;
}

const SIN_TILDES = (t: string) =>
  (t ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export default function Retiros({
  usuario,
  esAdmin,
  forzarIngreso = false,
  pestanaInicial = 'RETIRO',
  titulo,
  onVolver,
  onAbrirOpciones,
  avisarPendientes,
}: RetirosProps) {
  // En MODO TOTAL de Raúl también se ve la pantalla de INGRESO
  const verIngreso = esAdmin || forzarIngreso;
  // Arranca en la pantalla que se tocó (INGRESOS o EGRESOS)
  const [pestana] = useState<'RETIRO' | 'INGRESO'>(verIngreso ? pestanaInicial : 'RETIRO');
  const tituloPantalla = titulo ?? (verIngreso ? 'RETIROS-INGRESOS' : 'RETIROS');

  // ---------- Formulario de retiro ----------
  const [tipo, setTipo] = useState<TipoMovimiento>('SALIDA');
  const [codigo, setCodigo] = useState('');
  const [cantidad, setCantidad] = useState(1);
  const [descAuto, setDescAuto] = useState<string | null>(null);
  const [descManual, setDescManual] = useState('');
  const [quienRetira, setQuienRetira] = useState(usuario);
  const [personas, setPersonas] = useState<PersonaRetira[]>([]);

  // ---------- Lista de artículos a cargar ----------
  const [renglones, setRenglones] = useState<Renglon[]>([]);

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
      import('../lib/retiros')
        .then((m) => m.buscarArticulos(textoBusca))
        .then(setSugerencias)
        .catch(() => setSugerencias([]))
        .finally(() => setBuscandoArticulos(false));
    }, 350);
    return () => {
      if (debounceBusca.current) clearTimeout(debounceBusca.current);
    };
  }, [textoBusca, pestana]);

  // ---------- Agregar a la lista ----------
  const agregarALaLista = () => {
    if (!claveCodigo(codigo)) {
      alert('Falta el código del artículo');
      return;
    }
    setRenglones((prev) => [
      ...prev,
      {
        clave: `${codigo}-${prev.length}-${Date.now()}`,
        codigo: codigo.trim(),
        descAuto: descAuto,
        descManual: descManual.trim() || descAuto || codigo.trim(),
        cantidad,
      },
    ]);
    // Limpia el formulario para el siguiente
    setCodigo('');
    setCantidad(1);
    setDescAuto(null);
    setDescManual('');
    setStock(null);
  };

  const cambiarCantidadRenglon = (clave: string, delta: number) =>
    setRenglones((prev) => prev.map((r) => (r.clave === clave ? { ...r, cantidad: Math.max(1, r.cantidad + delta) } : r)));

  const ponerCantidadRenglon = (clave: string, valor: number) =>
    setRenglones((prev) => prev.map((r) => (r.clave === clave ? { ...r, cantidad: Math.max(1, valor) } : r)));

  const quitarRenglon = (clave: string) => setRenglones((prev) => prev.filter((r) => r.clave !== clave));

  // ---------- Guardar todo ----------
  /** Deja los artículos guardados en el celular, listos para subir cuando vuelva la señal. */
  const dejarEnCelular = (lista: Renglon[]): number => {
    let guardados = 0;
    for (const r of lista) {
      const entro = agregarPendiente({
        tipo: 'movimiento',
        id: `pend-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        movimiento: tipo,
        codigo: r.codigo,
        cantidad: r.cantidad,
        descripcion_auto: r.descAuto,
        descripcion_manual: r.descManual,
        quien_retira: tipo === 'INGRESO' ? null : quienRetira,
        usuario,
        nota: null,
        guardado_en: new Date().toISOString(),
      });
      if (entro) guardados++;
    }
    return guardados;
  };

  const guardarTodo = async () => {
    if (renglones.length === 0) return;

    // Si ya se sabe que no hay internet, ni se intenta: se guarda en el celular
    if (!hayInternet()) {
      const guardados = dejarEnCelular(renglones);
      setRenglones([]);
      if (guardados > 0) {
        setConfirmar({
          id: 'pendientes',
          tipo,
          codigo: `${guardados} artículo(s)`,
          cantidad: guardados,
          stock_antes: 0,
          stock_despues: 0,
          negativo: false,
          quien_retira: quienRetira,
          descripcion_auto: null,
          descripcion_manual: `Se guardaron ${guardados} en el celular. Se suben cuando vuelva la señal.`,
        });
        avisarPendientes?.();
      } else {
        setError('No se pudo guardar en el celular (memoria llena). Conectate a internet.');
      }
      return;
    }

    setGuardando(true);
    setError(null);
    const guardadosEnCelular: Renglon[] = [];
    let ok = 0;
    let fallo = '';
    try {
      for (const r of renglones) {
        try {
          const res = await guardarMovimiento({
            tipo,
            codigo: r.codigo,
            cantidad: r.cantidad,
            descripcion_auto: r.descAuto,
            descripcion_manual: r.descManual,
            quien_retira: tipo === 'INGRESO' ? null : quienRetira,
            usuario,
          });
          ok++;
          if (res.negativo) fallo = `Ojo: ${res.codigo} quedó con stock negativo.`;
        } catch {
          // Se cortó justo acá: este y los que quedan van al celular
          guardadosEnCelular.push(r);
        }
      }

      if (guardadosEnCelular.length > 0) {
        const n = dejarEnCelular(guardadosEnCelular);
        setRenglones([]);
        if (n > 0) {
          setConfirmar({
            id: 'pendientes',
            tipo,
            codigo: `${n} artículo(s)`,
            cantidad: n,
            stock_antes: 0,
            stock_despues: 0,
            negativo: false,
            quien_retira: quienRetira,
            descripcion_auto: null,
            descripcion_manual: `Se guardaron ${n} en el celular y se suben cuando vuelva la señal.${ok > 0 ? ` (${ok} ya se habían subido)` : ''}`,
          });
          avisarPendientes?.();
        } else {
          setError('No se pudo guardar en el celular (memoria llena). Conectate a internet.');
        }
        await cargarMovimientos();
        return;
      }

      if (ok > 0) {
        setConfirmar({
          id: 'varios',
          tipo,
          codigo: `${ok} artículo(s)`,
          cantidad: ok,
          stock_antes: 0,
          stock_despues: 0,
          negativo: false,
          quien_retira: quienRetira,
          descripcion_auto: null,
          descripcion_manual: `Se cargaron ${ok} movimiento(s)`,
        });
        setRenglones([]);
        await cargarMovimientos();
      }
      if (fallo) setError(fallo);
    } finally {
      setGuardando(false);
    }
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
      await cargarMovimientos();
    } catch (e: any) {
      alert(e?.message || 'No se pudo anular');
    }
  };

  // ---------- Desde FILTROS Y OTROS ----------
  const agregarVarios = (elegidos: Array<{ etiqueta: string; codigo_key: string }>) => {
    setRenglones((prev) => [
      ...prev,
      ...elegidos.map((e) => ({
        clave: `${e.codigo_key}-${prev.length}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        codigo: e.etiqueta,
        descAuto: null,
        descManual: e.etiqueta,
        cantidad: 1,
      })),
    ]);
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
      if (filas.some((f) => f.raro)) setMensajeMasivo('Algunos renglones están en rojo. Revisalos antes de confirmar.');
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
    const juntados = new Map<string, number>();
    for (const e of elegidos) juntados.set(e.codigo, (juntados.get(e.codigo) ?? 0) + e.cantidad);
    const repetidos = elegidos.length - juntados.size;
    try {
      const { cargaMasiva } = await import('../lib/retiros');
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
      await cargarMovimientos();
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

  const elegirArticulo = async (cod: string, desc: string | null) => {
    setArticuloElegido({ codigo: cod, descripcion: desc });
    setSugerencias([]);
    setTextoBusca('');
  };

  const guardarIngresoUno = async () => {
    if (!articuloElegido) return;
    try {
      await guardarMovimiento({
        tipo: 'INGRESO',
        codigo: articuloElegido.codigo,
        cantidad: cantidadIngreso,
        descripcion_auto: articuloElegido.descripcion,
        descripcion_manual: articuloElegido.descripcion || articuloElegido.codigo,
        usuario,
      });
      setConfirmar({
        id: 'uno',
        tipo: 'INGRESO',
        codigo: articuloElegido.codigo,
        cantidad: cantidadIngreso,
        stock_antes: 0,
        stock_despues: 0,
        negativo: false,
        quien_retira: null,
        descripcion_auto: articuloElegido.descripcion,
        descripcion_manual: articuloElegido.descripcion,
      });
      setArticuloElegido(null);
      setCantidadIngreso(1);
      await cargarMovimientos();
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
          <span className="titulo">{tituloPantalla}</span>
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

      <main className="mx-auto px-3 py-2 flex flex-col gap-2" style={{ maxWidth: ANCHO_PANTALLA }}>
        {error && (
          <div
            className="p-2 rounded-xl text-sm"
            style={{ background: 'var(--rojo-suave)', border: '1px solid var(--rojo)', color: 'var(--rojo)', fontWeight: 700 }}
          >
            {error}
          </div>
        )}

        {/* ═══════════ PANTALLA DE EGRESOS (retiros y devoluciones) ═══════════ */}
        {pestana === 'RETIRO' && (
          <>
            {/* SALE / VUELVE con tildes */}
            <div
              className="flex items-center gap-4 p-2 rounded-xl"
              style={{ background: 'var(--tarjeta-suave)', border: '1px solid var(--borde)' }}
            >
              {([
                { valor: 'SALIDA' as TipoMovimiento, texto: 'SALE (sacar)' },
                { valor: 'DEVOLUCION' as TipoMovimiento, texto: 'VUELVE (devolver)' },
              ]).map((o) => (
                <label key={o.valor} className="flex items-center gap-2" style={{ cursor: 'pointer', fontWeight: 800 }}>
                  <input
                    type="checkbox"
                    checked={tipo === o.valor}
                    onChange={() => setTipo(o.valor)}
                    style={{ width: '1.3rem', height: '1.3rem', cursor: 'pointer' }}
                  />
                  <span style={{ fontSize: '0.98rem', color: tipo === o.valor ? 'var(--rojo)' : 'var(--texto)' }}>{o.texto}</span>
                </label>
              ))}
            </div>

            <button
              type="button"
              className="btn-c w-full"
              style={{ height: ALTO, fontSize: '1.05rem', fontWeight: 800 }}
              onClick={() => setFiltrosAbierto(true)}
            >
              FILTROS Y OTROS {renglones.length > 0 ? `(${renglones.length})` : ''}
            </button>

            {/* ─── Cargar un artículo ─── */}
            <div className="tarjeta-c p-2 flex flex-col gap-2">
              <div>
                <label className="block text-xs texto-sec mb-1" style={{ fontWeight: 700 }}>
                  Artículo
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={codigo}
                    onChange={(e) => setCodigo(e.target.value.replace(/[^A-Za-zÑñ0-9 -]/g, '').toUpperCase())}
                    onBlur={() => void confirmarCodigo()}
                    placeholder="Código"
                    autoCapitalize="characters"
                    className="campo-c flex-1"
                    style={{ height: ALTO, fontSize: '1rem', textTransform: 'uppercase' }}
                  />
                  <button
                    type="button"
                    className="btn-c flex-shrink-0"
                    style={{ height: ALTO, padding: '0 0.8rem', gap: '0.35rem', fontSize: '0.85rem' }}
                    onClick={() => setTecladoAbierto(true)}
                  >
                    <IconoTeclado size={19} />
                    abc123
                  </button>
                </div>
                {(buscandoDesc || buscandoStock) && <p className="text-xs texto-sec mt-1">Buscando…</p>}

                {/* Cartel HAY X */}
                {stock && claveCodigo(codigo) && (
                  <div
                    className="mt-1 p-2 rounded-xl flex items-center justify-between gap-2"
                    style={{
                      background: stock.stock_actual < 0 ? 'var(--rojo-suave)' : 'var(--tarjeta-suave)',
                      border: `1px solid ${stock.stock_actual < 0 ? 'var(--rojo)' : 'var(--borde)'}`,
                    }}
                  >
                    <span className="text-xs truncate" style={{ fontWeight: 700 }}>
                      {stock.descripcion ?? '(sin descripción)'}
                    </span>
                    <span style={{ fontWeight: 800, fontSize: '1.1rem', color: stock.stock_actual < 0 ? 'var(--rojo)' : 'var(--texto)' }}>
                      HAY {stock.stock_actual}
                    </span>
                  </div>
                )}
              </div>

              {/* Cantidad */}
              <div>
                <label className="block text-xs texto-sec mb-1" style={{ fontWeight: 700 }}>
                  Cantidad
                </label>
                <div className="flex items-center gap-2">
                  <button type="button" className="btn-c" style={{ width: '2.6rem', height: ALTO, fontSize: '1.2rem' }} onClick={() => setCantidad((c) => Math.max(1, c - 1))}>
                    −
                  </button>
                  <button type="button" className="campo-c flex-1" style={{ height: ALTO, fontSize: '1.2rem', fontWeight: 800, textAlign: 'center' }} onClick={() => setGrillaAbierta(true)}>
                    {cantidad}
                  </button>
                  <button type="button" className="btn-c" style={{ width: '2.6rem', height: ALTO, fontSize: '1.2rem' }} onClick={() => setCantidad((c) => c + 1)}>
                    +
                  </button>
                </div>
              </div>

              {/* Descripción automática + clonar */}
              <div>
                <label className="block text-xs texto-sec mb-1" style={{ fontWeight: 700 }}>
                  Descripción automática
                </label>
                <div className="flex gap-2 items-center">
                  <div className="campo-c flex-1 flex items-center px-3 truncate" style={{ height: ALTO, fontWeight: 700, background: 'var(--tarjeta-suave)' }}>
                    <span className="truncate text-sm">{descAuto ?? '—'}</span>
                  </div>
                  <button
                    type="button"
                    className="btn-c flex-shrink-0"
                    style={{ width: '2.6rem', height: ALTO, padding: 0 }}
                    onClick={() => descAuto && setDescManual(descAuto)}
                    disabled={!descAuto}
                    title="Copiar a descripción manual"
                  >
                    <IconoClonar size={18} />
                  </button>
                </div>
              </div>

              {/* Descripción manual */}
              <div>
                <label className="block text-xs texto-sec mb-1" style={{ fontWeight: 700 }}>
                  Descripción manual
                </label>
                <input
                  type="text"
                  value={descManual}
                  onChange={(e) => setDescManual(e.target.value)}
                  placeholder="Escribila o cloná la automática"
                  className="campo-c w-full"
                  style={{ height: ALTO, fontSize: '0.95rem' }}
                />
              </div>

              {/* Quién retira */}
              <div>
                <label className="block text-xs texto-sec mb-1" style={{ fontWeight: 700 }}>
                  Quién retira
                </label>
                <Selector
                  valor={quienRetira}
                  opciones={opcionesPersonas}
                  placeholder="Quién retira"
                  icono={<IconoUsuario size={18} />}
                  onCambio={(v) => void cambiarQuienRetira(v)}
                  alto={ALTO}
                />
              </div>

              <button type="button" className="btn-c w-full" style={{ height: ALTO, fontWeight: 800 }} onClick={agregarALaLista}>
                + AGREGAR A LA LISTA
              </button>
            </div>

            {/* ─── Lista de artículos a cargar ─── */}
            {renglones.length > 0 && (
              <div className="tarjeta-c p-2 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm" style={{ fontWeight: 800 }}>
                    Artículos para cargar ({renglones.length})
                  </span>
                  <button type="button" className="btn-c" style={{ height: '2.2rem', padding: '0 0.6rem', fontSize: '0.75rem' }} onClick={() => setRenglones([])}>
                    VACIAR
                  </button>
                </div>

                <div className="flex flex-col gap-1">
                  {renglones.map((r) => (
                    <div key={r.clave} className="p-2 rounded-xl flex items-center gap-2" style={{ background: 'var(--tarjeta-suave)', border: '1px solid var(--borde)' }}>
                      <div className="min-w-0 flex-1">
                        <div className="truncate" style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontWeight: 800, fontSize: '0.95rem' }}>
                          {r.codigo}
                        </div>
                        <div className="truncate text-xs texto-sec">{r.descManual}</div>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button type="button" className="btn-c" style={{ width: '2rem', height: '2rem', fontSize: '1rem' }} onClick={() => cambiarCantidadRenglon(r.clave, -1)}>
                          −
                        </button>
                        <input
                          type="number"
                          value={r.cantidad}
                          onChange={(e) => ponerCantidadRenglon(r.clave, Number(e.target.value))}
                          className="campo-c"
                          style={{ width: '3rem', height: '2rem', textAlign: 'center', fontWeight: 800 }}
                        />
                        <button type="button" className="btn-c" style={{ width: '2rem', height: '2rem', fontSize: '1rem' }} onClick={() => cambiarCantidadRenglon(r.clave, 1)}>
                          +
                        </button>
                        <button type="button" className="btn-c btn-rojo" style={{ width: '2rem', height: '2rem', fontSize: '0.9rem' }} onClick={() => quitarRenglon(r.clave)}>
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  className="btn-c btn-rojo w-full"
                  style={{ height: '3.4rem', fontSize: '1.05rem', fontWeight: 800, gap: '0.5rem' }}
                  onClick={() => void guardarTodo()}
                  disabled={guardando}
                >
                  <IconoGuardar size={20} />
                  {guardando ? 'GUARDANDO…' : `GUARDAR ${renglones.length} ARTÍCULO(S)`}
                </button>
              </div>
            )}
          </>
        )}

        {/* ═══════════ PANTALLA DE INGRESOS (compras) ═══════════ */}
        {pestana === 'INGRESO' && verIngreso && (
          <>
            <div className="tarjeta-c p-2 flex flex-col gap-2">
              <div className="text-sm" style={{ fontWeight: 800 }}>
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
                style={{ height: '5.5rem', padding: '0.6rem', fontSize: '0.9rem', fontFamily: 'ui-monospace, Menlo, monospace', resize: 'vertical' }}
              />
              <div className="flex gap-2">
                <button type="button" className="btn-c flex-1" style={{ height: ALTO, fontSize: '0.85rem' }} onClick={() => void pegarDelPortapapeles()}>
                  PEGAR
                </button>
                <button type="button" className="btn-c btn-rojo flex-1" style={{ height: ALTO, fontSize: '0.85rem' }} onClick={() => void analizarPegado()} disabled={analizando}>
                  {analizando ? 'REVISANDO…' : 'VER LA LISTA'}
                </button>
              </div>
            </div>

            {preview.length > 0 && (
              <div className="tarjeta-c p-2 flex flex-col gap-2">
                <div className="text-sm" style={{ fontWeight: 800 }}>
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
                        <th>HAY</th>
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
                              onChange={(e) => setPreview((prev) => prev.map((p, idx) => (idx === i ? { ...p, elegido: e.target.checked } : p)))}
                              style={{ width: '1.1rem', height: '1.1rem' }}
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
                <button type="button" className="btn-c btn-rojo w-full" style={{ height: '3.2rem', fontWeight: 800 }} onClick={() => void confirmarMasivo()}>
                  CONFIRMAR
                </button>
              </div>
            )}

            <div className="tarjeta-c p-2 flex flex-col gap-2">
              <div className="text-sm" style={{ fontWeight: 800 }}>
                Agregar de a uno
              </div>
              <div className="relative">
                <input
                  type="text"
                  value={textoBusca}
                  onChange={(e) => setTextoBusca(e.target.value)}
                  placeholder="Buscá por nombre o por código…"
                  className="campo-c w-full"
                  style={{ height: ALTO, paddingLeft: '2.4rem', fontSize: '0.95rem' }}
                />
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
                      style={{ height: 'auto', padding: '0.5rem 0.7rem', display: 'block' }}
                    >
                      <span style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontWeight: 800, fontSize: '0.9rem' }}>{s.codigo}</span>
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
                    <button type="button" className="btn-c" style={{ width: '2.6rem', height: '2.8rem', fontSize: '1.1rem' }} onClick={() => setCantidadIngreso((c) => Math.max(1, c - 1))}>
                      −
                    </button>
                    <div className="campo-c flex-1 text-center" style={{ height: '2.8rem', lineHeight: '2.8rem', fontWeight: 800, fontSize: '1.1rem' }}>
                      {cantidadIngreso}
                    </div>
                    <button type="button" className="btn-c" style={{ width: '2.6rem', height: '2.8rem', fontSize: '1.1rem' }} onClick={() => setCantidadIngreso((c) => c + 1)}>
                      +
                    </button>
                  </div>
                  <button type="button" className="btn-c btn-rojo w-full" style={{ height: ALTO, fontWeight: 800 }} onClick={() => void guardarIngresoUno()}>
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
        <div className="tarjeta-c p-2">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm" style={{ fontWeight: 800 }}>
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
              const colorTipo = m.tipo === 'SALIDA' ? 'var(--rojo)' : m.tipo === 'DEVOLUCION' ? 'var(--texto)' : '#0a7d32';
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
                      <span style={{ fontWeight: 800, fontSize: '0.72rem', color: colorTipo }}>{m.tipo}</span>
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
            <button type="button" className="btn-c w-full mt-3" style={{ height: '2.8rem' }} onClick={() => void cargarMovimientos()}>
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
      <VentanaFiltros abierto={filtrosAbierto} onCerrar={() => setFiltrosAbierto(false)} onElegirVarios={agregarVarios} />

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
                  {etiquetaTipo} {confirmar.cantidad}
                  {confirmar.stock_despues !== 0 ? ` · quedan ${confirmar.stock_despues}` : ''}
                </div>
                {confirmar.negativo && (
                  <div style={{ fontWeight: 700, color: 'var(--rojo)', fontSize: '0.9rem' }}>
                    Ojo: quedó en negativo. Revisá el conteo.
                  </div>
                )}
                <div style={{ color: '#0a7d32', fontWeight: 800, fontSize: '0.95rem' }}>GUARDADO ✔</div>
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