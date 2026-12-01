import { useState, useEffect, useCallback } from 'react';
import { listarFavoritos, type Favorito } from '../lib/retiros';

export interface VentanaFiltrosProps {
  abierto: boolean;
  onCerrar: () => void;
  /** Al tocar un código solo completa el formulario, NO guarda nada. */
  onElegir: (etiqueta: string, codigoKey: string) => void;
}

const ORDEN_CATEGORIAS = [
  'FILTROS DE ACEITE',
  'FILTROS DE AIRE',
  'FILTROS DE AIRE ACONDICIONADO',
  'FILTROS DE COMBUSTIBLE',
  'LAMPARAS Y OTROS',
];

/** Ventana flotante con los códigos que se usan todos los días. */
export function VentanaFiltros({ abierto, onCerrar, onElegir }: VentanaFiltrosProps) {
  const [favoritos, setFavoritos] = useState<Favorito[]>([]);
  const [cargando, setCargando] = useState(false);
  const [stock, setStock] = useState<Record<string, number>>({});

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const lista = await listarFavoritos();
      setFavoritos(lista);
      // el "hay X" de cada código, todos al mismo tiempo (más rápido)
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
    if (abierto) void cargar();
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

  return (
    <div className="pantalla-completa items-center justify-center p-2">
      <div className="tarjeta-c w-full flex flex-col overflow-hidden" style={{ maxWidth: '28rem', maxHeight: '88dvh' }}>
        {/* Cabecera */}
        <div className="p-3 border-b flex items-center justify-between" style={{ borderColor: 'var(--borde)' }}>
          <div className="text-lg font-bold" style={{ color: 'var(--texto)' }}>
            Filtros y otros
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="btn-c"
            style={{ width: '2.2rem', height: '2.2rem', background: 'transparent', border: 'none' }}
          >
            ✕
          </button>
        </div>

        {/* Contenido */}
        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3">
          {cargando && <p className="text-sm texto-sec text-center py-4">Cargando…</p>}
          {!cargando && categorias.length === 0 && (
            <p className="text-sm texto-sec text-center py-4">Todavía no hay códigos en la lista.</p>
          )}

          {categorias.map((cat) => (
            <div key={cat.nombre}>
              <div className="text-xs mb-1" style={{ fontWeight: 800, color: 'var(--rojo)', letterSpacing: '0.03em' }}>
                {cat.nombre}
              </div>
              <div className="flex flex-col gap-1">
                {cat.items.map((f) => {
                  const hay = stock[f.codigo_key] ?? 0;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onElegir(f.etiqueta, f.codigo_key)}
                      className="btn-c w-full flex items-center justify-between gap-2"
                      style={{ height: '2.9rem', padding: '0 0.85rem' }}
                    >
                      <span className="truncate" style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontWeight: 700, fontSize: '0.95rem' }}>
                        {f.etiqueta}
                      </span>
                      <span
                        className="flex-shrink-0"
                        style={{
                          fontWeight: 800,
                          fontSize: '0.9rem',
                          color: hay < 0 ? 'var(--rojo)' : 'var(--texto-medio)',
                        }}
                      >
                        {cargando ? 'hay …' : `hay ${hay}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="p-3 pt-0">
          <button type="button" className="btn-c btn-rojo w-full" style={{ height: '3.2rem', fontWeight: 800 }} onClick={onCerrar}>
            CERRAR
          </button>
        </div>
      </div>
    </div>
  );
}