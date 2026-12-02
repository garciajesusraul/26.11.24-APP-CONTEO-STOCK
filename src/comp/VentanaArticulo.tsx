import { useState, useMemo } from 'react';
import { SUPABASE_URL } from '../lib/supabase';
import { ubicacionTexto } from '../lib/texto';
import { IconoImagen } from './Iconos';
import type { Registro } from '../lib/tipos';

export interface VentanaArticuloProps {
  abierto: boolean;
  /** Todos los registros cargados de ESE artículo (puede estar en varios lugares). */
  registros: Registro[];
  onCerrar: () => void;
  /** Abrir el editor de uno de los registros. */
  onEditar?: (id: string) => void;
  /** Si está en solo lectura no se muestran los botones de editar. */
  soloLectura?: boolean;
}

/** Ventana de un artículo: fotos y, abajo, los distintos lugares donde se cargó. */
export function VentanaArticulo({ abierto, registros, onCerrar, onEditar, soloLectura }: VentanaArticuloProps) {
  const [indiceFoto, setIndiceFoto] = useState(0);

  const fotos = useMemo(() => {
    const todas: Array<{ path: string; registroId: string }> = [];
    for (const r of registros) {
      for (const f of r.fotos ?? []) todas.push({ path: f.storage_path, registroId: r.id });
    }
    return todas;
  }, [registros]);

  if (!abierto) return null;

  const total = registros.reduce((acc, r) => acc + r.cantidad, 0);
  const primero = registros[0];
  const descripcion = primero?.descripcion_manual ?? primero?.descripcion_auto ?? '';
  const foto = fotos[Math.min(indiceFoto, fotos.length - 1)];

  return (
    <div className="modal-fondo">
      <div className="velo" onClick={onCerrar} />
      <div className="modal-caja" style={{ maxWidth: '30rem' }}>
        <div className="modal-cabecera">
          <div className="min-w-0">
            <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: 'var(--texto)' }} className="truncate">
              {primero?.codigo ?? ''}
            </h2>
            {descripcion && (
              <p className="text-xs texto-sec truncate" style={{ margin: 0, fontWeight: 600 }}>
                {descripcion}
              </p>
            )}
          </div>
          <button type="button" className="btn-c" style={{ width: '2.2rem', height: '2.2rem', background: 'transparent', border: 'none' }} onClick={onCerrar}>
            ✕
          </button>
        </div>

        <div className="modal-cuerpo flex flex-col gap-3">
          {/* ─── Fotos del artículo ─── */}
          <div
            className="relative rounded-xl overflow-hidden mx-auto"
            style={{ width: '100%', maxWidth: '18rem', height: '13rem', border: '1px solid var(--borde)', background: 'var(--tarjeta-suave)' }}
          >
            {foto ? (
              <img src={`${SUPABASE_URL}/storage/v1/object/public/fotos/${foto.path}`} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-1 texto-sec">
                <IconoImagen size={34} />
                <span className="text-xs" style={{ fontWeight: 600 }}>
                  Sin foto
                </span>
              </div>
            )}

            {fotos.length > 1 && (
              <>
                <button
                  type="button"
                  className="btn-c absolute"
                  style={{ left: 8, top: '50%', transform: 'translateY(-50%)', width: '2.2rem', height: '2.2rem', borderRadius: 9999 }}
                  onClick={() => setIndiceFoto((i) => (i === 0 ? fotos.length - 1 : i - 1))}
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="btn-c absolute"
                  style={{ right: 8, top: '50%', transform: 'translateY(-50%)', width: '2.2rem', height: '2.2rem', borderRadius: 9999 }}
                  onClick={() => setIndiceFoto((i) => (i === fotos.length - 1 ? 0 : i + 1))}
                >
                  ›
                </button>
                <span
                  className="absolute"
                  style={{
                    bottom: 8,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    background: 'rgba(10,11,13,0.6)',
                    color: '#fff',
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    padding: '0.15rem 0.55rem',
                    borderRadius: 9999,
                  }}
                >
                  {Math.min(indiceFoto, fotos.length - 1) + 1} / {fotos.length}
                </span>
              </>
            )}
          </div>

          {/* ─── Total del artículo ─── */}
          <div className="flex items-center justify-between p-2 rounded-xl" style={{ background: 'var(--tarjeta-suave)', border: '1px solid var(--borde)' }}>
            <span className="text-sm" style={{ fontWeight: 700 }}>
              {registros.length > 1 ? `Total en ${registros.length} lugares` : 'Cargado en un lugar'}
            </span>
            <span className="texto-rojo" style={{ fontWeight: 800, fontSize: '1.2rem' }}>
              {total} u.
            </span>
          </div>

          {/* ─── Los distintos registros, en texto ─── */}
          <div>
            <div className="text-xs mb-1" style={{ fontWeight: 800, color: 'var(--rojo)' }}>
              DÓNDE ESTÁ CARGADO
            </div>
            <div className="flex flex-col gap-1">
              {registros.map((r) => (
                <div
                  key={r.id}
                  className="p-2 rounded-xl flex items-start justify-between gap-2"
                  style={{ background: 'var(--tarjeta)', border: '1px solid var(--borde)' }}
                >
                  <div className="min-w-0">
                    <div className="text-sm" style={{ fontWeight: 700 }}>
                      {ubicacionTexto(r)} · <span className="texto-rojo">{r.cantidad} u.</span>
                    </div>
                    <div className="text-xs texto-sec">
                      {r.usuario} · {r.creado_en.slice(0, 10)} {r.creado_en.slice(11, 16)}
                      {r.sumas?.length ? ` · +${r.sumas.reduce((a, s) => a + s.cantidad, 0)} sumado` : ''}
                    </div>
                    {r.descripcion_manual && <div className="text-xs texto-sec truncate">“{r.descripcion_manual}”</div>}
                  </div>
                  {!soloLectura && onEditar && (
                    <button
                      type="button"
                      className="btn-c flex-shrink-0"
                      style={{ height: '2.3rem', padding: '0 0.7rem', fontSize: '0.78rem', fontWeight: 800 }}
                      onClick={() => onEditar(r.id)}
                    >
                      EDITAR
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}