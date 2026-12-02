import { useState, useEffect, useCallback } from 'react';
import { listarFavoritos, type Favorito } from '../lib/retiros';
import { IconoImagen } from './Iconos';

export interface ElegidoFiltro {
  etiqueta: string;
  codigo_key: string;
}

export interface VentanaFiltrosProps {
  abierto: boolean;
  onCerrar: () => void;
  /** Se eligieron varios códigos con los tildes. */
  onElegirVarios: (elegidos: ElegidoFiltro[]) => void;
}

const ORDEN_CATEGORIAS = [
  'FILTROS DE ACEITE',
  'FILTROS DE AIRE',
  'FILTROS DE AIRE ACONDICIONADO',
  'FILTROS DE COMBUSTIBLE',
  'LAMPARAS Y OTROS',
];

/** Ventana flotante con los códigos que se usan todos los días. Se pueden elegir varios. */
export function VentanaFiltros({ abierto, onCerrar, onElegirVarios }: VentanaFiltrosProps) {
  const [favoritos, setFavoritos] = useState<Favorito[]>([]);
  const [cargando, setCargando] = useState(false);
  const [stock, setStock] = useState<Record<string, number>>({});
  const [elegidos, setElegidos] = useState<string[]>([]);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const lista = await listarFavoritos();
      setFavoritos(lista);
      const claves = [...new Set(lista.map((f) => f.codigo_key))];
      const { stockCodigo } = await import('../lib/retiros');
      const resultados = await Promise.all(
        claves.map(async (c) => {
          try {
            const s = await stockCodigo(c);
            return [c, s.stock_actual] as const;
          } catch {
            return [c, 0] as const;
          }
        })
      );
      const mapa: Record<string, number> = {};
      for (const [c, n] of resultados) mapa[c] = n;
      setStock(mapa);
    } catch {
      // si falla, la ventana abre vacía y se vuelve a intentar
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (abierto) {
      setElegidos([]);
      void cargar();
    }
  }, [abierto, cargar]);

  const cerrarTecla = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar();
    },
    [onCerrar]
  );

  useEffect(() => {
    if (abierto) {
      document.addEventListener('keydown', cerrarTecla);
      return () => document.removeEventListener('keydown', cerrarTecla);
    }
  }, [abierto, cerrarTecla]);

  if (!abierto) return null;

  const toggle = (clave: string) =>
    setElegidos((prev) => (prev.includes(clave) ? prev.filter((k) => k !== clave) : [...prev, clave]));

  // Agrupar por categoría, en el orden que se cargaron
  const categorias: Array<{ nombre: string; items: Favorito[] }> = [];
  const nombres = [...new Set(favoritos.map((f) => f.categoria))].sort((a, b) => {
    const ia = ORDEN_CATEGORIAS.indexOf(a);
    const ib = ORDEN_CATEGORIAS.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  for (const nombre of nombres) {
    categorias.push({ nombre, items: favoritos.filter((f) => f.categoria === nombre) });
  }

  const confirmar = () => {
    const elegidosFavs = favoritos.filter((f) => elegidos.includes(f.codigo_key));
    if (elegidosFavs.length === 0) return;
    onElegirVarios(elegidosFavs.map((f) => ({ etiqueta: f.etiqueta, codigo_key: f.codigo_key })));
    setElegidos([]);
    onCerrar();
  };

  return (
    <div className="pantalla-completa items-center justify-center p-2">
      <div className="tarjeta-c w-full flex flex-col overflow-hidden" style={{ maxWidth: '28rem', maxHeight: '88dvh' }}>
        {/* Cabecera */}
        <div className="p-3 border-b flex items-center justify-between gap-2" style={{ borderColor: 'var(--borde)' }}>
          <div style={{ color: 'var(--texto)', fontWeight: 800, fontSize: '1.35rem' }}>Filtros y otros</div>
          <div className="flex items-center gap-2">
            {elegidos.length > 0 && (
              <span style={{ fontWeight: 800, color: 'var(--rojo)', fontSize: '1rem' }}>{elegidos.length}</span>
            )}
            <button
              type="button"
              onClick={onCerrar}
              className="btn-c"
              style={{ width: '2.2rem', height: '2.2rem', background: 'transparent', border: 'none' }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Contenido */}
        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3">
          {cargando && <p className="text-sm texto-sec text-center py-4">Cargando…</p>}
          {!cargando && categorias.length === 0 && (
            <div className="flex flex-col items-center justify-center gap-1 texto-sec py-4">
              <IconoImagen size={30} />
              <p className="text-sm" style={{ fontWeight: 600 }}>
                Todavía no hay códigos en la lista.
              </p>
            </div>
          )}

          {categorias.map((cat) => (
            <div key={cat.nombre}>
              <div className="text-sm mb-1" style={{ fontWeight: 800, color: 'var(--rojo)', letterSpacing: '0.03em' }}>
                {cat.nombre}
              </div>
              <div className="flex flex-col gap-1">
                {cat.items.map((f) => {
                  const hay = stock[f.codigo_key] ?? 0;
                  const tildado = elegidos.includes(f.codigo_key);
                  return (
                    <label
                      key={f.id}
                      className="btn-c w-full flex items-center gap-3"
                      style={{
                        minHeight: '3.8rem',
                        padding: '0.5rem 0.85rem',
                        cursor: 'pointer',
                        background: tildado ? 'var(--rojo-suave)' : undefined,
                        borderColor: tildado ? 'var(--rojo)' : undefined,
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={tildado}
                        onChange={() => toggle(f.codigo_key)}
                        style={{ width: '1.5rem', height: '1.5rem', flexShrink: 0, cursor: 'pointer' }}
                      />
                      <span className="truncate flex-1" style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontWeight: 800, fontSize: '1.55rem' }}>
                        {f.etiqueta}
                      </span>
                      <span
                        className="flex-shrink-0"
                        style={{
                          fontWeight: 800,
                          fontSize: '1.35rem',
                          color: hay < 0 ? 'var(--rojo)' : 'var(--texto-medio)',
                        }}
                      >
                        {cargando ? 'hay …' : `hay ${hay}`}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Pie: agregar los elegidos */}
        <div className="p-3 pt-0 flex flex-col gap-2">
          <button
            type="button"
            className="btn-c btn-rojo w-full"
            style={{ height: '3.4rem', fontWeight: 800, fontSize: '1.05rem' }}
            onClick={confirmar}
            disabled={elegidos.length === 0}
          >
            {elegidos.length === 0 ? 'ELEGÍ UNO O VARIOS' : `AGREGAR ${elegidos.length} A LA LISTA`}
          </button>
          <button type="button" className="btn-c w-full" style={{ height: '2.8rem', fontWeight: 700 }} onClick={onCerrar}>
            CERRAR
          </button>
        </div>
      </div>
    </div>
  );
}