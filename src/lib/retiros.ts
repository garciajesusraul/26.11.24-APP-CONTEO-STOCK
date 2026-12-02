import { supabase } from './supabase';

// ============================================================================
// RETIROS · INGRESOS · MOVIMIENTOS  (todo lo nuevo de la pantalla RETIROS-INGRESOS)
// Las cuentas se hacen en la base (funciones SQL), así dos celulares no se pisan.
// ============================================================================

export type TipoMovimiento = 'SALIDA' | 'DEVOLUCION' | 'INGRESO';

export interface Movimiento {
  id: string;
  tipo: TipoMovimiento;
  codigo: string;
  codigo_key: string;
  cantidad: number;
  stock_despues: number | null;
  descripcion_auto: string | null;
  descripcion_manual: string | null;
  quien_retira: string | null;
  usuario: string;
  anulado: boolean;
  anulado_por: string | null;
  anulado_en: string | null;
  nota: string | null;
  creado_en: string;
}

export interface Favorito {
  id: string;
  categoria: string;
  etiqueta: string;
  codigo_key: string;
  orden: number;
}

export interface PersonaRetira {
  id: string;
  nombre: string;
  orden: number;
  activa: boolean;
}

export interface PermisosUsuario {
  nombre: string;
  entra: boolean;
  carga_conteo: boolean;
  edita: boolean;
  retira: boolean;
  es_admin: boolean;
}

export interface UsuarioConPermisos {
  id: string;
  nombre: string;
  entra: boolean;
  carga_conteo: boolean;
  edita: boolean;
  retira: boolean;
  es_admin: boolean;
}

export interface EstadoApp {
  modo: 'CONTEO' | 'RETIROS';
  conteo_cerrado: boolean;
  cerrado_por: string | null;
  cerrado_en: string | null;
  cierre_auto_activo: boolean;
  cierre_auto_fecha: string | null;
  app_bloqueada: boolean;
  hay_registros: boolean;
  aviso: string | null;
  cambio_recien: boolean;
}

export interface StockCodigo {
  codigo: string;
  descripcion: string | null;
  contado: number;
  ingresos: number;
  devoluciones: number;
  salidas: number;
  stock_actual: number;
}

export interface FilaStock {
  codigo_key: string;
  codigo: string;
  descripcion: string | null;
  donde_esta: string | null;
  contado: number;
  ingresos: number;
  devoluciones: number;
  salidas: number;
  stock_actual: number;
}

// ------------------- Estados, permisos y cierre ----------------------------

/** Corre al abrir la app: revisa el cierre automático y el modo (usa la hora del servidor). */
export async function obtenerEstadoApp(): Promise<EstadoApp> {
  const { data, error } = await supabase.rpc('fn_app_estado');
  if (error) throw error;
  const d: any = data ?? {};
  return {
    modo: d.modo ?? 'CONTEO',
    conteo_cerrado: !!d.conteo_cerrado,
    cerrado_por: d.cerrado_por ?? null,
    cerrado_en: d.cerrado_en ?? null,
    cierre_auto_activo: d.cierre_auto_activo !== false,
    cierre_auto_fecha: d.cierre_auto_fecha ?? null,
    app_bloqueada: !!d.app_bloqueada,
    hay_registros: !!d.hay_registros,
    aviso: d.aviso ?? null,
    cambio_recien: !!d.cambio_recien,
  };
}

/** Permisos de un usuario por nombre (para saber qué puede hacer). */
export async function permisosDe(nombre: string): Promise<PermisosUsuario | null> {
  const { data, error } = await supabase.rpc('fn_permisos_usuario', { p_nombre: nombre });
  if (error) return null;
  if (!data) return null;
  const d: any = data;
  return {
    nombre: d.nombre,
    entra: d.entra !== false,
    carga_conteo: d.carga_conteo !== false,
    edita: d.edita !== false,
    retira: !!d.retira,
    es_admin: !!d.es_admin,
  };
}

/** Todos los usuarios con sus permisos (la tabla de Raúl). */
export async function listarUsuariosPermisos(): Promise<UsuarioConPermisos[]> {
  const { data, error } = await supabase
    .from('usuarios')
    .select('id, nombre, entra, carga_conteo, edita, retira, es_admin')
    .order('nombre');
  if (error) throw error;
  return (data ?? []).map((u: any) => ({
    id: u.id,
    nombre: u.nombre,
    entra: u.entra !== false,
    carga_conteo: u.carga_conteo !== false,
    edita: u.edita !== false,
    retira: !!d(u.retira),
    es_admin: !!u.es_admin,
  }));
}

/** Cambia un permiso de un usuario. No deja apagar "entra" del administrador. */
export async function guardarPermiso(
  usuarioId: string,
  campo: 'entra' | 'carga_conteo' | 'edita' | 'retira',
  valor: boolean
): Promise<void> {
  const { error } = await supabase.from('usuarios').update({ [campo]: valor }).eq('id', usuarioId);
  if (error) throw error;
}

// ------------------- Cierre de conteo -------------------------------------

export async function cerrarConteo(usuario: string) {
  const { data, error } = await supabase.rpc('fn_cierre_manual', { p_usuario: usuario });
  if (error) throw error;
  return data;
}

export async function reabrirConteo(usuario: string) {
  const { data, error } = await supabase.rpc('fn_cierre_reabrir', { p_usuario: usuario });
  if (error) throw error;
  return data;
}

export async function bloquearApp(valor: boolean) {
  const { data, error } = await supabase.rpc('fn_app_bloquear', { p_valor: valor });
  if (error) throw error;
  return data;
}

/**
 * Configura el cierre automático. p_fechaIso se manda en hora de Argentina
 * (por ejemplo "2026-12-05T22:00"); acá se pasa al formato que guarda la base.
 */
export async function configurarCierreAuto(activo: boolean, p_fechaIso?: string) {
  let fecha: string | null = null;
  if (activo && p_fechaIso) {
    // Convierte la hora de Argentina a un instante real (UTC) que entiende la base
    fecha = new Date(`${p_fechaIso}:00-03:00`).toISOString();
  }
  const { data, error } = await supabase.rpc('fn_cierre_auto_config', {
    p_activo: activo,
    p_fecha: fecha,
  });
  if (error) throw error;
  return data;
}

// ------------------- Stock -------------------------------------------------

/** El cartel "HAY 7": cuánto queda de un código. */
export async function stockCodigo(codigo: string): Promise<StockCodigo> {
  const { data, error } = await supabase.rpc('fn_stock_codigo', { p_codigo: codigo });
  if (error) throw error;
  const d: any = Array.isArray(data) ? data[0] : data;
  return {
    codigo: d?.codigo ?? '',
    descripcion: d?.descripcion ?? null,
    contado: d?.contado ?? 0,
    ingresos: d?.ingresos ?? 0,
    devoluciones: d?.devoluciones ?? 0,
    salidas: d?.salidas ?? 0,
    stock_actual: d?.stock_actual ?? 0,
  };
}

/** Stock de varios códigos de una vez (para FILTROS Y OTROS). */
export async function stockDeVarios(codigos: string[]): Promise<Record<string, number>> {
  const salida: Record<string, number> = {};
  for (const c of codigos) {
    try {
      const s = await stockCodigo(c);
      salida[c] = s.stock_actual;
    } catch {
      salida[c] = 0;
    }
  }
  return salida;
}

/** Hoja "Stock al día": una línea por artículo. */
export async function resumenStock(): Promise<FilaStock[]> {
  const { data, error } = await supabase.rpc('fn_resumen_stock');
  if (error) throw error;
  return (data ?? []).map((d: any) => ({
    codigo_key: d.codigo_key,
    codigo: d.codigo,
    descripcion: d.descripcion ?? null,
    donde_esta: d.donde_esta ?? null,
    contado: d.contado ?? 0,
    ingresos: d.ingresos ?? 0,
    devoluciones: d.devoluciones ?? 0,
    salidas: d.salidas ?? 0,
    stock_actual: d.stock_actual ?? 0,
  }));
}

// ------------------- Movimientos -------------------------------------------

export interface ResultadoMovimiento {
  id: string;
  tipo: TipoMovimiento;
  codigo: string;
  cantidad: number;
  stock_antes: number;
  stock_despues: number;
  negativo: boolean;
  quien_retira: string | null;
  descripcion_auto: string | null;
  descripcion_manual: string | null;
}

export async function guardarMovimiento(params: {
  tipo: TipoMovimiento;
  codigo: string;
  cantidad: number;
  descripcion_auto?: string | null;
  descripcion_manual?: string | null;
  quien_retira?: string | null;
  usuario: string;
  nota?: string | null;
}): Promise<ResultadoMovimiento> {
  const { data, error } = await supabase.rpc('fn_movimiento_guardar', {
    p_tipo: params.tipo,
    p_codigo: params.codigo,
    p_cantidad: params.cantidad,
    p_descripcion_auto: params.descripcion_auto ?? null,
    p_descripcion_manual: params.descripcion_manual ?? null,
    p_quien_retira: params.quien_retira ?? null,
    p_usuario: params.usuario,
    p_nota: params.nota ?? null,
  });
  if (error) throw error;
  const d: any = data ?? {};
  return {
    id: d.id,
    tipo: d.tipo,
    codigo: d.codigo,
    cantidad: d.cantidad,
    stock_antes: d.stock_antes ?? 0,
    stock_despues: d.stock_despues ?? 0,
    negativo: !!d.negativo,
    quien_retira: d.quien_retira ?? null,
    descripcion_auto: d.descripcion_auto ?? null,
    descripcion_manual: d.descripcion_manual ?? null,
  };
}

export async function anularMovimiento(id: string, usuario: string) {
  const { error } = await supabase.rpc('fn_movimiento_anular', { p_id: id, p_usuario: usuario });
  if (error) throw error;
}

export async function listarMovimientos(params: { limite?: number; offset?: number } = {}) {
  const { limite = 30, offset = 0 } = params;
  const { data, error, count } = await (supabase as any)
    .from('movimientos')
    .select('*', { count: 'exact' })
    .order('creado_en', { ascending: false })
    .range(offset, offset + limite - 1);
  if (error) throw error;
  return { movimientos: (data ?? []) as Movimiento[], total: count ?? 0 };
}

/**
 * Carga masiva (pegar la lista de compras).
 * Los renglones se validan y se guardan TODOS o NINGUNO.
 */
export async function cargaMasiva(
  renglones: Array<{ codigo: string; cantidad: number }>,
  usuario: string,
  nota?: string | null
) {
  const { data, error } = await supabase.rpc('fn_movimiento_masivo', {
    p_renglones: renglones,
    p_usuario: usuario,
    p_nota: nota ?? null,
  });
  if (error) throw error;
  return data;
}

// ------------------- Favoritos (FILTROS Y OTROS) ---------------------------

export async function listarFavoritos(): Promise<Favorito[]> {
  const { data, error } = await supabase
    .from('favoritos')
    .select('id, categoria, etiqueta, codigo_key, orden')
    .order('categoria')
    .order('orden');
  if (error) throw error;
  return (data ?? []) as Favorito[];
}

/**
 * Calcula el código que se USA para buscar a partir de lo que se VE.
 * "90915-YZZD2" -> "90915YZZD2"
 * "LSPE (LAMPARA PATENTE)" -> "LSPE"  (lo que está entre paréntesis es solo para leer)
 */
export function keyDeEtiqueta(etiqueta: string): string {
  const sinParentesis = (etiqueta ?? '').split('(')[0];
  return sinParentesis
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .trim();
}

export async function guardarFavorito(f: {
  id?: string;
  categoria: string;
  etiqueta: string;
  codigo_key?: string;
  orden?: number;
}) {
  const fila: any = {
    categoria: f.categoria.trim(),
    etiqueta: f.etiqueta.trim(),
    codigo_key: f.codigo_key
      ? f.codigo_key.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
      : keyDeEtiqueta(f.etiqueta),
    orden: f.orden ?? 0,
  };
  if (f.id) {
    const { error } = await supabase.from('favoritos').update(fila).eq('id', f.id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from('favoritos').insert(fila);
    if (error) throw error;
  }
}

export async function borrarFavorito(id: string) {
  const { error } = await supabase.from('favoritos').delete().eq('id', id);
  if (error) throw error;
}

// ------------------- Quién retira ------------------------------------------

export async function listarPersonas(): Promise<PersonaRetira[]> {
  const { data, error } = await supabase
    .from('personas_retira')
    .select('id, nombre, orden, activa')
    .order('orden')
    .order('nombre');
  if (error) throw error;
  return (data ?? []) as PersonaRetira[];
}

export async function agregarPersona(nombre: string): Promise<PersonaRetira> {
  const limpio = nombre.trim();
  const { data: existe } = await supabase
    .from('personas_retira')
    .select('id, nombre, orden, activa')
    .ilike('nombre', limpio)
    .limit(1);
  if (existe && existe.length > 0) return existe[0] as PersonaRetira;

  const { data, error } = await supabase
    .from('personas_retira')
    .insert({ nombre: limpio })
    .select('id, nombre, orden, activa')
    .single();
  if (error) throw error;
  return data as PersonaRetira;
}

export async function borrarPersona(id: string) {
  const { error } = await supabase.from('personas_retira').delete().eq('id', id);
  if (error) throw error;
}

// ------------------- Buscador de artículos (como Google) ------------------

/** Escapa los caracteres que significan otra cosa en un ilike de PostgREST. */
function escapar(texto: string) {
  return texto.replace(/\\/g, '\\\\').replace(/[%_]/g, (m) => `\\${m}`);
}

/** Busca por código o por nombre, mientras se escribe. Devuelve pocos para que sea rápido. */
export async function buscarArticulos(
  texto: string,
  limite = 12
): Promise<Array<{ codigo: string; codigo_key: string; descripcion: string | null }>> {
  const t = texto.trim();
  if (t.length < 2) return [];
  const patron = `%${escapar(t)}%`;
  const { data, error } = await (supabase as any)
    .from('articulos')
    .select('codigo, codigo_key, descripcion')
    .or(`codigo.ilike.${patron},descripcion.ilike.${patron}`)
    .limit(limite);
  if (error) throw error;
  return (data ?? []) as Array<{ codigo: string; codigo_key: string; descripcion: string | null }>;
}

// ayuda interna (por si algún dato viejo viene como texto)
function d(v: any): boolean {
  return v === true || v === 'true' || v === 1;
}