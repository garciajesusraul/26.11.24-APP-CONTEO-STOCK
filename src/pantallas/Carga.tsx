import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import {
  listarUsuarios,
  agregarUsuario,
  buscarDescripcion,
  tieneSustitucion,
  buscarDuplicado,
  guardarConteo,
} from '../lib/api';
import { subirFoto } from '../lib/fotos';
import { claveCodigo } from '../lib/texto';
import { SUPABASE_URL } from '../lib/supabase';
import { Selector } from '../comp/Selector';
import { TecladoAlfa } from '../comp/TecladoAlfa';
import { TecladoNum } from '../comp/TecladoNum';
import { GrillaCantidad } from '../comp/GrillaCantidad';
import { VisorFotos } from '../comp/VisorFotos';
import { AvisoDuplicado } from '../comp/AvisoDuplicado';
import { Modal } from '../comp/Modal';
import type { Usuario } from '../lib/tipos';

const SECTORES: Array<{ valor: 'A' | 'B' | 'C' | 'D' | 'E' | 'ESCOBILLAS'; etiqueta: string }> = [
  { valor: 'A', etiqueta: 'SECTOR A' },
  { valor: 'B', etiqueta: 'SECTOR B' },
  { valor: 'C', etiqueta: 'SECTOR C' },
  { valor: 'D', etiqueta: 'SECTOR D' },
  { valor: 'E', etiqueta: 'SECTOR E (CLIPS)' },
  { valor: 'ESCOBILLAS', etiqueta: 'SECTOR ESCOBILLAS' },
];

export default function Carga() {
  // ---------- Ajustes ----------
  const [usuario, setUsuario] = useState('Marco');
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [abrirAgregarUsuario, setAbrirAgregarUsuario] = useState(false);
  const [nuevoUsuario, setNuevoUsuario] = useState('');

  // ---------- Ubicación ----------
  const [sector, setSector] = useState<'A' | 'B' | 'C' | 'D' | 'E' | 'ESCOBILLAS'>('A');
  const [columna, setColumna] = useState<number | null>(null);
  const [fila, setFila] = useState<number | null>(null);
  const [casillero, setCasillero] = useState<number | null>(null);
  const [posicion, setPosicion] = useState<'I' | 'C' | 'D' | null>(null);

  // ---------- Artículo ----------
  const [codigo, setCodigo] = useState('');
  const [descripcionAuto, setDescripcionAuto] = useState<string | null>(null);
  const [descripcionManual, setDescripcionManual] = useState('');
  const [buscandoDescripcion, setBuscandoDescripcion] = useState(false);
  const [tieneSust, setTieneSust] = useState(false);

  // ---------- Cantidad ----------
  const [cantidad, setCantidad] = useState<number | ''>('');

  // ---------- Fotos ----------
  const [fotosPendientes, setFotosPendientes] = useState<File[]>([]);
  const [fotosRutas, setFotosRutas] = useState<string[]>([]);
  const [visorAbierto, setVisorAbierto] = useState(false);
  const [visorIndice, setVisorIndice] = useState(0);

  // ---------- Teclados y grilla ----------
  const [tecladoAlfaAbierto, setTecladoAlfaAbierto] = useState(false);
  const [tecladoNumAbierto, setTecladoNumAbierto] = useState(false);
  const [grillaAbierta, setGrillaAbierta] = useState(false);

  // ---------- Duplicados ----------
  const [duplicadoAbierto, setDuplicadoAbierto] = useState(false);
  const [duplicado, setDuplicado] = useState<any>(null);

  // ---------- Botón GUARDAR ----------
  const [guardarEstado, setGuardarEstado] = useState<'normal' | 'guardando' | 'guardado'>('normal');

  // ---------- Preguntar antes de ir a VER/SIG ----------
  const [verPregunta, setVerPregunta] = useState(false);

  // ---------- Sustitución ----------
  const [sustitucionAviso, setSustitucionAviso] = useState(false);

  // ---------- Inicializar ----------
  useEffect(() => {
    (async () => {
      const us = await listarUsuarios();
      setUsuarios(us);
      if (us.length > 0) setUsuario(us[0].nombre);
    })();
  }, []);

  // ---------- Computed ----------
  const esVacio = claveCodigo(codigo) === '';
  const mostrarColumnaFila = sector !== 'ESCOBILLAS' && sector !== 'E';
  const mostrarICD = sector !== 'E';

  const obligatoriosFaltan: string[] = [];
  if (!usuario) obligatoriosFaltan.push('Usuario');
  if (sector === 'ESCOBILLAS') {
    if (!cantidad) obligatoriosFaltan.push('Cantidad');
  } else if (sector === 'E') {
    if (fila === null) obligatoriosFaltan.push('Fila');
    if (casillero === null) obligatoriosFaltan.push('Casillero');
    if (!cantidad) obligatoriosFaltan.push('Cantidad');
  } else {
    if (columna === null) obligatoriosFaltan.push('Columna');
    if (fila === null) obligatoriosFaltan.push('Fila');
    if (!cantidad) obligatoriosFaltan.push('Cantidad');
  }

  // ---------- Handlers ----------
  const onUsuarioCambio = useCallback((v: string) => {
    if (v === '+ Agregar usuario') {
      setAbrirAgregarUsuario(true);
      return;
    }
    setUsuario(v);
  }, []);

  const agregarUsuarioHandler = async () => {
    if (!nuevoUsuario.trim()) return;
    try {
      const u = await agregarUsuario(nuevoUsuario.trim());
      setUsuarios((prev) => [...prev, u]);
      setUsuario(u.nombre);
      setAbrirAgregarUsuario(false);
      setNuevoUsuario('');
    } catch (e: any) {
      alert(e.message || 'No se pudo agregar el usuario');
    }
  };

  const onSectorCambio = (v: string) => {
    const s = v as 'A' | 'B' | 'C' | 'D' | 'E' | 'ESCOBILLAS';
    setSector(s);
    if (s === 'ESCOBILLAS') {
      setColumna(null);
      setFila(null);
      setCasillero(null);
    } else if (s === 'E') {
      setColumna(null);
      setCasillero(null);
      setFila(null);
    } else {
      setCasillero(null);
    }
  };

  const onFilaCambio = (v: string) => setFila(Number(v));
  const onColumnaCambio = (v: string) => setColumna(Number(v));
  const onCasilleroCambio = (v: string) => setCasillero(Number(v));
  const onPosicion = (p: 'I' | 'C' | 'D') => setPosicion(p === posicion ? null : p);

  const flechaFila = (delta: number) => {
    if (sector === 'ESCOBILLAS') return;
    const max = sector === 'E' ? 12 : 7;
    const min = 1;
    const actual = fila ?? min;
    const siguiente = Math.min(Math.max(actual + delta, min), max);
    setFila(siguiente);
  };

  // Código
  const onCodigoCambio = (v: string) => {
    const sinGuion = v.replace(/-/g, '');
    setCodigo(sinGuion);
  };

  const confirmarCodigo = async () => {
    const key = claveCodigo(codigo);
    if (!key) {
      setDescripcionAuto(null);
      setTieneSust(false);
      return;
    }
    setBuscandoDescripcion(true);
    try {
      const [desc, sust] = await Promise.all([buscarDescripcion(codigo), tieneSustitucion(codigo)]);
      setDescripcionAuto(desc);
      setTieneSust(sust);
    } finally {
      setBuscandoDescripcion(false);
    }
  };

  // Cantidad
  const cambiarCantidad = (delta: number) => {
    const actual = typeof cantidad === 'number' ? cantidad : 1;
    setCantidad(Math.max(1, actual + delta));
  };

  const abrirGrilla = () => setGrillaAbierta(true);
  const abrirTecladoNum = () => setTecladoNumAbierto(true);
  const cerrarGrilla = () => setGrillaAbierta(false);
  const cerrarTecladoNum = () => setTecladoNumAbierto(false);
  const seleccionarCantidad = (n: number) => {
    setCantidad(n);
    setGrillaAbierta(false);
  };

  // Fotos
  const borrarFotoPendiente = (i: number) => {
    setFotosPendientes((prev) => prev.filter((_, idx) => idx !== i));
  };

  const agregarFotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    const archivos = Array.from(e.target.files ?? []);
    setFotosPendientes((prev) => [...prev, ...archivos]);
    e.target.value = '';
  };

  const abrirVisor = (i: number) => {
    setVisorIndice(i);
    setVisorAbierto(true);
  };
  const cerrarVisor = () => setVisorAbierto(false);



  const borrarFotoSubida = async (path: string) => {
    try {
      await supabase.storage.from('fotos').remove([path]);
      setFotosRutas((prev) => prev.filter((p) => p !== path));
    } catch {
      // ignorar
    }
  };

  const todasLasFotos = () => [
    ...fotosRutas.map((p, i) => ({ id: `subida-${i}`, storage_path: p, orden: i })),
    ...fotosPendientes.map((f, i) => ({
      id: `pendiente-${i}`,
      storage_path: URL.createObjectURL(f),
      orden: fotosRutas.length + i,
    })),
  ];

  // ---------- GUARDAR ----------
  const manejarGuardar = async () => {
    if (guardarEstado === 'guardado') return;

    if (obligatoriosFaltan.length > 0) {
      alert('Faltan datos: ' + obligatoriosFaltan.join(', '));
      return;
    }

    setGuardarEstado('guardando');

    try {
      const duplicados = await buscarDuplicado(codigo);

      if (duplicados.length > 0 && !esVacio) {
        setDuplicado({
          codigo,
          descripcion_auto: duplicados[0].descripcion_auto,
          cantidad: duplicados[0].cantidad,
          sector: duplicados[0].sector,
          columna: duplicados[0].columna,
          fila: duplicados[0].fila,
          casillero: duplicados[0].casillero,
          posicion: duplicados[0].posicion,
          usuario: duplicados[0].usuario,
          creado_en: duplicados[0].creado_en,
          fotos: duplicados[0].fotos,
        });
        setDuplicadoAbierto(true);
        setGuardarEstado('normal');
        return;
      }

      const resultado = await guardarConteo({
        usuario,
        codigo,
        cantidad: typeof cantidad === 'number' ? cantidad : 1,
        sector,
        columna: mostrarColumnaFila ? columna : null,
        fila: mostrarColumnaFila ? fila : null,
        casillero: sector === 'E' ? casillero : null,
        posicion: mostrarICD ? posicion : null,
        descripcion_auto: descripcionAuto,
        descripcion_manual: descripcionManual || null,
        tiene_sustitucion: tieneSust,
        sumar_a: null,
      });

      for (const archivo of fotosPendientes) {
        const path = await subirFoto(resultado.id, archivo, fotosRutas.length);
        setFotosRutas((prev) => [...prev, path]);
      }

      setGuardarEstado('guardado');
      setFotosPendientes([]);
    } catch (e: any) {
      setGuardarEstado('normal');
      alert('No se pudo guardar. Revisá el internet.');
    }
  };

  const confirmarSumarDuplicado = async () => {
    setDuplicadoAbierto(false);
    setGuardarEstado('guardando');
    try {
      const resultado = await guardarConteo({
        usuario,
        codigo,
        cantidad: typeof cantidad === 'number' ? cantidad : 1,
        sector,
        columna: mostrarColumnaFila ? columna : null,
        fila: mostrarColumnaFila ? fila : null,
        casillero: sector === 'E' ? casillero : null,
        posicion: mostrarICD ? posicion : null,
        descripcion_auto: descripcionAuto,
        descripcion_manual: descripcionManual || null,
        tiene_sustitucion: tieneSust,
        sumar_a: duplicado?.id ?? null,
      });

      for (const archivo of fotosPendientes) {
        await subirFoto(resultado.id, archivo, 0);
      }

      setGuardarEstado('guardado');
      setFotosPendientes([]);
    } catch (e: any) {
      setGuardarEstado('normal');
      alert('No se pudo guardar.');
    }
  };

  const cancelarDuplicado = () => {
    setDuplicadoAbierto(false);
    setGuardarEstado('normal');
  };

  const hayAlgoCargado = () =>
    codigo !== '' || descripcionManual !== '' || typeof cantidad === 'number' || fotosPendientes.length > 0 || guardarEstado === 'guardado';

  const manejarSIG = () => {
    if (guardarEstado !== 'guardado' && hayAlgoCargado()) {
      setVerPregunta(true);
      return;
    }
    limpiarParaNuevo();
  };

  const manejarVER = () => {
    if (guardarEstado !== 'guardado' && hayAlgoCargado()) {
      setVerPregunta(true);
      return;
    }
    window.dispatchEvent(new CustomEvent('ir-a-ver'));
  };

  const limpiarParaNuevo = () => {
    setCodigo('');
    setDescripcionAuto(null);
    setDescripcionManual('');
    setCantidad('');
    setFotosPendientes([]);
    setFotosRutas([]);
    setTieneSust(false);
    setGuardarEstado('normal');
  };

  const cantidadTexto = typeof cantidad === 'number' ? String(cantidad) : '—';

  return (
    <div className="pantalla-carga min-h-screen bg-[#F5F6F8] dark:bg-[#121417] text-[#1A1A1A] dark:text-[#F2F3F5]">
      <header className="px-4 py-3 border-b border-[#CBD5E1] dark:border-[#2C3138] bg-white dark:bg-[#121417]">
        <div className="flex items-center justify-between">
          <div className="text-xl font-bold">26.11 APP CONTEO STOCK</div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {}}
              className="btn-opciones w-10 h-10 rounded-xl bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-[#1A1A1A] dark:text-[#F2F3F5] text-lg flex items-center justify-center active:scale-95"
            >
              ⚙
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[520px] mx-auto px-4 py-4">
        {/* Usuario */}
        <div className="flex items-center gap-2 mb-3">
          <Selector
            valor={usuario}
            etiqueta="Usuario"
            opciones={[
              ...usuarios.map((u) => ({ valor: u.nombre, etiqueta: u.nombre })),
              { valor: '+ Agregar usuario', etiqueta: '+ Agregar usuario', desactivado: false },
            ]}
            onCambio={onUsuarioCambio}
          />
        </div>

        {abrirAgregarUsuario && (
          <Modal abierto titulo="Nuevo usuario" onCerrar={() => setAbrirAgregarUsuario(false)}>
            <div className="space-y-3">
              <input
                value={nuevoUsuario}
                onChange={(e) => setNuevoUsuario(e.target.value)}
                placeholder="Nombre del usuario"
                className="w-full h-12 rounded-xl border border-[#CBD5E1] dark:border-[#3A3F46] bg-[#F5F6F8] dark:bg-[#1E2126] text-[#1A1A1A] dark:text-[#F2F3F5] px-3 text-lg"
              />
              <div className="flex gap-3">
                <button onClick={agregarUsuarioHandler} className="flex-1 h-12 bg-[#1565C0] text-white rounded-xl font-bold">
                  AGREGAR
                </button>
                <button
                  onClick={() => setAbrirAgregarUsuario(false)}
                  className="flex-1 h-12 border border-[#CBD5E1] dark:border-[#3A3F46] rounded-xl text-[#1A1A1A] dark:text-[#F2F3F5]"
                >
                  CANCELAR
                </button>
              </div>
            </div>
          </Modal>
        )}

        {/* Sector */}
        <div className="mb-3">
          <Selector
            valor={sector}
            etiqueta="Sector"
            opciones={SECTORES.map((s) => ({ valor: s.valor, etiqueta: s.etiqueta }))}
            onCambio={onSectorCambio}
          />
        </div>

        {/* Columna / Casillero / Fila */}
        <div className="grid grid-cols-2 gap-3 mb-3">
          {sector === 'ESCOBILLAS' ? (
            <div className="col-span-2">
              <label className="block text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1">Columna</label>
              <div className="h-14 flex items-center px-3 bg-[#E5E7EB] dark:bg-[#2C3138] rounded-xl text-[#9CA3AF] dark:text-[#4B5563]">
                —
              </div>
              <p className="text-xs text-[#E53935] mt-1">No aplica en Escobillas</p>
            </div>
          ) : sector === 'E' ? (
            <div>
              <label className="block text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1">Casillero (1-10)</label>
              <Selector
                valor={String(casillero ?? '')}
                etiqueta=""
                opciones={Array.from({ length: 10 }, (_, i: number) => ({ valor: String(i + 1), etiqueta: String(i + 1) }))}
                onCambio={onCasilleroCambio}
              />
              {casillero === null && obligatoriosFaltan.includes('Casillero') && (
                <p className="text-xs text-[#E53935] mt-1">Obligatorio</p>
              )}
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1">Columna (0-8)</label>
              <Selector
                valor={String(columna ?? '')}
                etiqueta=""
                opciones={Array.from({ length: 9 }, (_, i: number) => ({ valor: String(i), etiqueta: String(i) }))}
                onCambio={onColumnaCambio}
              />
              {columna === null && obligatoriosFaltan.includes('Columna') && (
                <p className="text-xs text-[#E53935] mt-1">Obligatorio</p>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1">Fila</label>
            <div className="flex items-center gap-2">
              <Selector
                valor={String(fila ?? '')}
                etiqueta=""
                opciones={
                  sector === 'E'
                    ? Array.from({ length: 12 }, (_, i: number) => ({ valor: String(i + 1), etiqueta: String(i + 1) }))
                    : Array.from({ length: 7 }, (_, i: number) => ({ valor: String(i + 1), etiqueta: String(i + 1) }))
                }
                onCambio={onFilaCambio}
              />
              <div className="flex flex-col gap-1">
                <button
                  onClick={() => flechaFila(-1)}
                  className="flecha h-10 w-10 rounded-xl bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-lg font-bold flex items-center justify-center active:scale-95"
                >
                  ◀
                </button>
                <button
                  onClick={() => flechaFila(1)}
                  className="flecha h-10 w-10 rounded-xl bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-lg font-bold flex items-center justify-center active:scale-95"
                >
                  ▶
                </button>
              </div>
            </div>
            {fila === null && obligatoriosFaltan.includes('Fila') && (
              <p className="text-xs text-[#E53935] mt-1">Obligatorio</p>
            )}
          </div>
        </div>

        {/* I / C / D */}
        {mostrarICD && (
          <div className="mb-3">
            <label className="block text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-2">Posición</label>
            <div className="flex gap-2">
              {(['I', 'C', 'D'] as const).map((p) => {
                const sel = posicion === p;
                return (
                  <button
                    key={p}
                    onClick={() => onPosicion(p)}
                    className={`flex-1 h-12 rounded-xl text-lg font-bold transition-all ${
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

        {/* Código */}
        <div className="mb-3">
          <div className="flex items-center gap-2">
            <input
              value={codigo}
              onChange={(e) => onCodigoCambio(e.target.value)}
              onBlur={confirmarCodigo}
              placeholder="Código"
              readOnly
              className={`flex-1 h-14 rounded-xl border px-3 text-lg font-mono focus:outline-none ${
                esVacio && !codigo
                  ? 'bg-[#F5F6F8] dark:bg-[#1E2126] border-[#CBD5E1] dark:border-[#3A3F46] text-[#6B7280] dark:text-[#9CA3AF]'
                  : 'bg-white dark:bg-[#1E2126] border-[#CBD5E1] dark:border-[#3A3F46] text-[#1A1A1A] dark:text-[#F2F3F5]'
              }`}
            />
            <button
              onClick={() => setTecladoAlfaAbierto(true)}
              className="btn-teclado h-14 w-14 rounded-xl bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-[#1A1A1A] dark:text-[#F2F3F5] flex items-center justify-center active:scale-95"
            >
              abc123
            </button>
          </div>
          {buscandoDescripcion && <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1">Buscando…</div>}
          {!buscandoDescripcion && !esVacio && !descripcionAuto && codigo && (
            <div className="text-xs text-[#E53935] mt-1">No se encontró en el catálogo</div>
          )}
        </div>

        {/* Descripción automática */}
        <div className="mb-3">
          <label className="block text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1">Descripción (automática)</label>
          <div className={`h-14 rounded-xl border px-3 text-lg flex items-center ${
            descripcionAuto
              ? 'bg-white dark:bg-[#1E2126] border-[#CBD5E1] dark:border-[#3A3F46] text-[#1A1A1A] dark:text-[#F2F3F5]'
              : 'bg-[#F5F6F8] dark:bg-[#1E2126] border-transparent text-[#6B7280] dark:text-[#9CA3AF]'
          }`}>
            {descripcionAuto || '—'}
          </div>
        </div>

        {/* Descripción a mano */}
        <div className="mb-3">
          <label className="block text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1">Descripción a mano (opcional)</label>
          <textarea
            value={descripcionManual}
            onChange={(e) => setDescripcionManual(e.target.value)}
            rows={2}
            placeholder="Escribí acá…"
            className="w-full h-24 rounded-xl border border-[#CBD5E1] dark:border-[#3A3F46] bg-[#F5F6F8] dark:bg-[#1E2126] text-[#1A1A1A] dark:text-[#F2F3F5] p-3 resize-none focus:outline-none focus:border-[#1565C0] dark:focus:border-[#4C9AFF]"
          />
        </div>

        {/* Cantidad */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-2">Cantidad</label>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => cambiarCantidad(-1)}
                className="w-12 h-12 rounded-xl bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-lg font-bold text-[#1A1A1A] dark:text-[#F2F3F5] active:scale-95"
              >
                −
              </button>
              <button
                onClick={abrirGrilla}
                className={`cantidad-cuadro h-12 w-24 rounded-xl border px-2 text-center text-2xl font-bold ${
                  typeof cantidad === 'number'
                    ? 'bg-white dark:bg-[#1E2126] border-[#CBD5E1] dark:border-[#3A3F46] text-[#1A1A1A] dark:text-[#F2F3F5]'
                    : 'bg-[#F5F6F8] dark:bg-[#1E2126] border-transparent text-[#6B7280] dark:text-[#9CA3AF]'
                }`}
              >
                {cantidadTexto}
              </button>
              <button
                onClick={() => cambiarCantidad(1)}
                className="w-12 h-12 rounded-xl bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-lg font-bold text-[#1A1A1A] dark:text-[#F2F3F5] active:scale-95"
              >
                +
              </button>
            </div>
            {typeof cantidad !== 'number' && obligatoriosFaltan.includes('Cantidad') && (
              <span className="text-xs text-[#E53935]">Obligatorio</span>
            )}
          </div>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1">Tocá el número para elegir de la grilla</p>
        </div>

        {/* Sustitución aviso */}
        {tieneSust && (
          <div className="mb-3 p-3 rounded-xl bg-[#FFF7E6] border border-[#F59E0B] text-sm text-[#92400E]">
            ARTÍCULO CON SUSTITUCIÓN — VERIFICAR EXCEL
          </div>
        )}

        {/* Fotos */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF]">Foto</label>
            <button className="text-xs text-[#1565C0] dark:text-[#4C9AFF] hover:underline">SACAR FOTO</button>
          </div>
          <div className="flex gap-3 mb-3">
            <div className="visor-placeholder w-24 h-24 rounded-xl border-2 border-dashed border-[#CBD5E1] dark:border-[#3A3F46] bg-[#F5F6F8] dark:bg-[#1E2126] flex items-center justify-center cursor-pointer">
              <span className="text-2xl">📷</span>
            </div>
            {todasLasFotos().length > 0 && (
              <button
                onClick={() => abrirVisor(0)}
                className="flex-1 h-24 rounded-xl border border-[#CBD5E1] dark:border-[#3A3F46] bg-[#F5F6F8] dark:bg-[#1E2126] flex items-center justify-between px-3"
              >
                <span>Ver {todasLasFotos().length} foto(s)</span>
                <span>›</span>
              </button>
            )}
          </div>

          <input
            type="file"
            accept="image/*"
            multiple
            capture="environment"
            onChange={agregarFotos}
            className="block w-full text-sm text-[#6B7280] dark:text-[#9CA3AF] file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[#1565C0] file:text-white hover:file:bg-[#0D4F9B]"
          />

          {fotosPendientes.length > 0 && (
            <div className="mt-3 flex gap-2">
              {fotosPendientes.map((archivo, i) => (
                <div key={i} className="relative w-16 h-16 rounded-lg overflow-hidden bg-[#F5F6F8] dark:bg-[#1E2126] flex items-center justify-center">
                  <span className="text-xs">+</span>
                  <button onClick={() => borrarFotoPendiente(i)} className="absolute top-1 right-1 bg-red-500/90 text-white rounded-full p-1 text-xs">
                    🗑
                  </button>
                </div>
              ))}
            </div>
          )}

          {fotosRutas.length > 0 && (
            <div className="mt-3 flex gap-2">
              {fotosRutas.map((path, i) => (
                <div
                  key={i}
                  className="relative w-16 h-16 rounded-lg overflow-hidden cursor-pointer group"
                  onClick={() => abrirVisor(i)}
                >
                  <img
                    src={`${SUPABASE_URL}/storage/v1/object/public/fotos/${path}`}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      borrarFotoSubida(path);
                    }}
                    className="absolute top-1 right-1 bg-red-500/90 text-white rounded-full p-1 text-xs opacity-0 group-hover:opacity-100"
                  >
                    🗑
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Botones fijos abajo */}
      <div className="fixed bottom-0 left-0 right-0 px-4 pb-4 bg-[#F5F6F8] dark:bg-[#121417] border-t border-[#CBD5E1] dark:border-[#2C3138]">
        <div className="max-w-[520px] mx-auto gap-3">
          <button
            onClick={manejarGuardar}
            disabled={guardarEstado === 'guardando'}
            className={`btn-guardar h-12 rounded-xl text-xl font-bold flex-1 transition-all ${
              guardarEstado === 'guardado'
                ? 'bg-[#C8E6C9] text-[#1B5E20] border border-[#81C784] shadow-md'
                : guardarEstado === 'guardando'
                ? 'bg-[#90CAF9] text-[#1565C0] opacity-90 cursor-not-allowed'
                : 'bg-[#1565C0] text-white shadow-md'
            }`}
          >
            {guardarEstado === 'guardando'
              ? 'GUARDANDO…'
              : guardarEstado === 'guardado'
                ? 'GUARDADO ✔'
                : 'GUARDAR'}
          </button>
          <button
            onClick={manejarVER}
            className="btn-ver h-12 rounded-xl bg-white dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-xl font-bold text-[#1A1A1A] dark:text-[#F2F3F5] flex-1 active:scale-95"
          >
            VER
          </button>
          <button
            onClick={manejarSIG}
            className="btn-sig h-12 rounded-xl bg-white dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-xl font-bold text-[#1A1A1A] dark:text-[#F2F3F5] flex-1 active:scale-95"
          >
            SIG
          </button>
        </div>
        {guardarEstado === 'guardando' && (
          <div className="mx-auto mt-2 h-1 w-[200px] bg-[#1565C0] rounded-full overflow-hidden">
            <div className="h-full bg-[#64B5F6] animate-[2s_barra_infinito_linear]" />
          </div>
        )}
      </div>

      {/* Teclados y grilla */}
      {tecladoAlfaAbierto && (
        <TecladoAlfa
          valor={codigo}
          onCambio={onCodigoCambio}
          onListo={() => {
            setTecladoAlfaAbierto(false);
            confirmarCodigo();
          }}
          abierto={true}
        />
      )}
      {tecladoNumAbierto && (
        <TecladoNum
          valor={cantidad}
          onCambio={(v) => setCantidad(v)}
          onListo={cerrarTecladoNum}
          abierto={true}
        />
      )}
      {grillaAbierta && (
        <GrillaCantidad
          abierto={true}
          valor={typeof cantidad === 'number' ? cantidad : ''}
          onSeleccionar={seleccionarCantidad}
          onCerrar={cerrarGrilla}
          onAbrirTecladoNum={abrirTecladoNum}
        />
      )}

      {/* Aviso duplicado */}
      {duplicadoAbierto && duplicado && (
        <AvisoDuplicado
          abierto={true}
          duplicado={duplicado}
          cantidadNueva={typeof cantidad === 'number' ? cantidad : 1}
          onSumar={confirmarSumarDuplicado}
          onCancelar={cancelarDuplicado}
          onCerrar={cancelarDuplicado}
        />
      )}

      {/* Aviso sustitución */}
      {sustitucionAviso && (
        <Modal abierto titulo="Sustitución de artículo" onCerrar={() => setSustitucionAviso(false)}>
          <div className="p-4 text-center">
            <div className="text-2xl mb-2">⚠</div>
            <div className="text-lg font-bold text-[#92400E]">ARTÍCULO CON SUSTITUCIÓN — VERIFICAR EXCEL</div>
          </div>
        </Modal>
      )}

      {/* Preguntar antes de ir a VER/SIG */}
      {verPregunta && (
        <Modal abierto titulo="¿Guardar antes de continuar?" onCerrar={() => setVerPregunta(false)}>
          <div className="p-4 text-center">
            <p className="mb-4">Hay datos cargados en la pantalla. ¿Querés guardarlos antes de ir a VER?</p>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  manejarGuardar();
                  setVerPregunta(false);
                }}
                className="flex-1 h-12 bg-[#1565C0] text-white rounded-xl font-bold"
              >
                GUARDAR
              </button>
              <button
                onClick={() => {
                  setVerPregunta(false);
                  window.dispatchEvent(new CustomEvent('ir-a-ver-sin-guardar'));
                }}
                className="flex-1 h-12 bg-white dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] rounded-xl text-[#1A1A1A] dark:text-[#F2F3F5] font-bold"
              >
                SEGUIR SIN GUARDAR
              </button>
              <button
                onClick={() => setVerPregunta(false)}
                className="flex-1 h-12 bg-transparent text-[#6B7280] dark:text-[#9CA3AF] rounded-xl font-bold"
              >
                CANCELAR
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Visor de fotos */}
      {visorAbierto && (
        <Modal abierto onCerrar={cerrarVisor} claseFondo="bg-black/80">
          <div className="p-4 flex flex-col items-center gap-4">
            <VisorFotos
              fotos={todasLasFotos()}
              indice={visorIndice}
              onCambioIndice={setVisorIndice}
              onBorrar={() => {
                const todas = todasLasFotos();
                const actual = todas[visorIndice];
                if (actual.id.startsWith('pendiente-')) {
                  borrarFotoPendiente(Number(actual.id.replace('pendiente-', '')));
                } else {
                  borrarFotoSubida(actual.storage_path);
                }
                setVisorIndice(Math.max(0, visorIndice - 1));
                if (todasLasFotos().length === 0) cerrarVisor();
              }}
              ancho={300}
              alto={400}
            />
            <div className="flex gap-3">
              <button
                onClick={cerrarVisor}
                className="px-6 py-3 rounded-xl bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-[#1A1A1A] dark:text-[#F2F3F5] font-bold"
              >
                CERRAR
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
