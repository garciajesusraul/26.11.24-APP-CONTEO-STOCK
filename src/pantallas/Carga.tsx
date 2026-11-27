import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { SUPABASE_URL } from '../lib/supabase';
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

const ANCHO_PANTALLA = 490; // 7 mm menos que 520 px

export default function Carga({ onAbrirOpciones }: { onAbrirOpciones?: () => void }) {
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

  // ---------- Cantidad (arranca en 1) ----------
  const [cantidad, setCantidad] = useState<number>(1);

  // ---------- Fotos ----------
  const [fotosPendientes, setFotosPendientes] = useState<File[]>([]);
  const [fotosRutas, setFotosRutas] = useState<string[]>([]);
  const [visorAbierto, setVisorAbierto] = useState(false);
  const [visorIndice, setVisorIndice] = useState(0);
  const inputCamaraRef = useRef<HTMLInputElement>(null);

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
    // solo sector y cantidad
  } else if (sector === 'E') {
    if (fila === null) obligatoriosFaltan.push('Fila');
    if (casillero === null) obligatoriosFaltan.push('Casillero');
  } else {
    if (columna === null) obligatoriosFaltan.push('Columna');
    if (fila === null) obligatoriosFaltan.push('Fila');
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

  const onCodigoCambio = (v: string) => setCodigo(v.replace(/-/g, ''));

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

  const cambiarCantidad = (delta: number) => setCantidad(Math.max(1, cantidad + delta));

  const abrirGrilla = () => setGrillaAbierta(true);
  const abrirTecladoNum = () => setTecladoNumAbierto(true);
  const cerrarGrilla = () => setGrillaAbierta(false);
  const cerrarTecladoNum = () => setTecladoNumAbierto(false);
  const seleccionarCantidad = (n: number) => {
    setCantidad(n);
    setGrillaAbierta(false);
  };

  // Abre la cámara del celular
  const sacarFoto = () => {
    inputCamaraRef.current?.click();
  };

  const borrarFotoPendiente = (i: number) => {
    setFotosPendientes((prev) => prev.filter((_, idx) => idx !== i));
  };

  const agregarFotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    const archivos = Array.from(e.target.files ?? []);
    if (archivos.length > 0) {
      setFotosPendientes((prev) => [...prev, ...archivos]);
      setVisorIndice(0);
      setVisorAbierto(true);
    }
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
        cantidad: cantidad,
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
        cantidad: cantidad,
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
    setCantidad(1);
    setFotosPendientes([]);
    setFotosRutas([]);
    setTieneSust(false);
    setGuardarEstado('normal');
  };

  const cantidadTexto = String(cantidad);
  const nFotos = todasLasFotos().length;
  const foto1 = todasLasFotos()[0];

  return (
    <div className="pantalla-carga min-h-screen bg-[#F5F6F8] dark:bg-[#121417] text-[#1A1A1A] dark:text-[#F2F3F5]">
      <header className="px-4 py-2 border-b border-[#CBD5E1] dark:border-[#2C3138] bg-white dark:bg-[#121417]">
        <div className="flex items-center justify-between">
          <div className="text-xl font-bold">26.11 APP CONTEO STOCK</div>
          <div className="flex items-center gap-2">
            {onAbrirOpciones && (
              <button
                onClick={onAbrirOpciones}
                title="Opciones"
                className="btn-opciones w-10 h-10 rounded-xl bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-[#1A1A1A] dark:text-[#F2F3F5] text-lg flex items-center justify-center active:scale-95"
              >
                ⚙
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto px-3 py-3" style={{ maxWidth: ANCHO_PANTALLA }}>
        {/* Usuario */}
        <div className="mb-3">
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

        {/* Ubicación (izquierda) + FOTO (derecha) */}
        <div className="flex gap-3 mb-3">
          {/* Columna izquierda: sector, columna/casillero, fila, I C D */}
          <div className="flex-1 min-w-0 space-y-2">
            <Selector
              valor={sector}
              etiqueta="Sector"
              opciones={SECTORES.map((s) => ({ valor: s.valor, etiqueta: s.etiqueta }))}
              onCambio={onSectorCambio}
            />

            {sector === 'E' ? (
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
            ) : sector !== 'ESCOBILLAS' ? (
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
            ) : (
              <div>
                <label className="block text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1">Columna</label>
                <div className="h-14 flex items-center px-3 bg-[#E5E7EB] dark:bg-[#2C3138] rounded-xl text-[#9CA3AF] dark:text-[#4B5563]">
                  No aplica
                </div>
              </div>
            )}

            {/* Fila: no se muestra para Escobillas */}
            {sector !== 'ESCOBILLAS' && (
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
            )}

            {mostrarICD && (
              <div>
                <label className="block text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1">Posición (opcional)</label>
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
                            : 'bg-[#F5F6F8] dark:bg-[#1E2126] border border-[#CBD5E1] dark:border-[#3A3F46] text-[#1A1A1A] dark:text-[#F2F3F5] active:scale-95'
                        }`}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Columna derecha: foto + SACAR FOTO */}
          <div className="w-[150px] flex-shrink-0">
            <label className="block text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1">Foto</label>
            <button
              onClick={() => nFotos > 0 && abrirVisor(visorIndice)}
              className="visor w-[150px] h-[150px] rounded-xl border-2 border-dashed border-[#CBD5E1] dark:border-[#3A3F46] bg-[#F5F6F8] dark:bg-[#1E2126] flex flex-col items-center justify-center overflow-hidden active:scale-95 transition-transform"
            >
              {foto1 ? (
                foto1.id.startsWith('subida-') ? (
                  <img
                    src={`${SUPABASE_URL}/storage/v1/object/public/fotos/${foto1.storage_path}`}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <img src={foto1.storage_path} alt="" className="w-full h-full object-cover" />
                )
              ) : (
                <>
                  <span className="text-3xl">📷</span>
                  <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1">Sin foto</span>
                </>
              )}
            </button>

            {nFotos > 0 && (
              <div className="text-xs text-center text-[#6B7280] dark:text-[#9CA3AF] mt-1">
                {nFotos} {nFotos === 1 ? 'foto' : 'fotos'} · ‹ 1/{nFotos} ›
              </div>
            )}

            <button
              onClick={sacarFoto}
              className="btn-sacar-foto w-full h-10 mt-2 rounded-xl bg-[#1565C0] text-white text-sm font-bold active:scale-95"
            >
              SACAR FOTO
            </button>
          </div>
        </div>

        {/* input de cámara: oculto, lo abre SACAR FOTO */}
        <input
          ref={inputCamaraRef}
          type="file"
          accept="image/*"
          multiple
          capture="environment"
          onChange={agregarFotos}
          style={{ display: 'none' }}
        />

        {/* Sustitución aviso */}
        {tieneSust && (
          <div className="mb-2 p-2 rounded-xl bg-[#FFF7E6] border border-[#F59E0B] text-sm text-[#92400E]">
            ARTÍCULO CON SUSTITUCIÓN — VERIFICAR EXCEL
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
            className="w-full h-20 rounded-xl border border-[#CBD5E1] dark:border-[#3A3F46] bg-[#F5F6F8] dark:bg-[#1E2126] text-[#1A1A1A] dark:text-[#F2F3F5] p-3 resize-none focus:outline-none focus:border-[#1565C0] dark:focus:border-[#4C9AFF]"
          />
        </div>

        {/* Cantidad */}
        <div className="mb-2">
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
                className="cantidad-cuadro h-12 w-24 rounded-xl border bg-white dark:bg-[#1E2126] border-[#CBD5E1] dark:border-[#3A3F46] px-2 text-center text-2xl font-bold text-[#1A1A1A] dark:text-[#F2F3F5]"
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
            <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Tocá el número para la grilla</span>
          </div>
        </div>
      </main>

      {/* Botones fijos abajo */}
      <div className="fixed bottom-0 left-0 right-0 px-3 pb-3 pt-2 bg-[#F5F6F8] dark:bg-[#121417] border-t border-[#CBD5E1] dark:border-[#2C3138]">
        <div className="mx-auto gap-3 flex" style={{ maxWidth: ANCHO_PANTALLA }}>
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
          onCambio={(v) => setCantidad(Number(v) || 1)}
          onListo={cerrarTecladoNum}
          abierto={true}
        />
      )}
      {grillaAbierta && (
        <GrillaCantidad
          abierto={true}
          valor={cantidad}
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
          cantidadNueva={cantidad}
          onSumar={confirmarSumarDuplicado}
          onCancelar={cancelarDuplicado}
          onCerrar={cancelarDuplicado}
        />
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
      {visorAbierto && nFotos > 0 && (
        <Modal abierto onCerrar={cerrarVisor} claseFondo="bg-black/80">
          <div className="p-4 flex flex-col items-center gap-4">
            <VisorFotos
              fotos={todasLasFotos()}
              indice={visorIndice}
              onCambioIndice={setVisorIndice}
              onBorrar={() => {
                const actual = todasLasFotos()[visorIndice];
                if (!actual) return;
                if (actual.id.startsWith('pendiente-')) {
                  borrarFotoPendiente(Number(actual.id.replace('pendiente-', '')));
                } else {
                  borrarFotoSubida(actual.storage_path);
                }
                setVisorIndice(Math.max(0, visorIndice - 1));
                if (todasLasFotos().length <= 1) cerrarVisor();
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