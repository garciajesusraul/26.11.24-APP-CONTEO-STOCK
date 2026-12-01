-- ============================================================================
-- MEJORAS sobre 07-retiros-schema.sql  ·  correción de dos detalles
-- ----------------------------------------------------------------------------
-- INSTRUCCIONES: pegar este archivo en el SQL Editor de Supabase y apretar RUN.
-- Es idempotente: se puede correr varias veces sin romper nada.
--
-- 1. La carga masiva ahora también guarda cuánto queda después de cada ingreso.
-- 2. La hoja "Stock al día" muestra la descripción aunque venga de un ingreso.
-- ============================================================================

-- ---- 1. fn_movimiento_masivo: guardar stock_despues ------------------------
create or replace function public.fn_movimiento_masivo(
  p_renglones jsonb,
  p_usuario  text,
  p_nota     text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_renglon  jsonb;
  v_codigo   text;
  v_key      text;
  v_cant     integer;
  v_id       uuid;
  v_ids      uuid[] := '{}';
  v_contador integer := 0;
begin
  if p_usuario is null or btrim(p_usuario) = '' then
    raise exception 'FALTA_USUARIO';
  end if;
  if p_renglones is null or jsonb_typeof(p_renglones) <> 'array' then
    raise exception 'LISTA_INVALIDA';
  end if;
  if jsonb_array_length(p_renglones) < 1 then
    raise exception 'LISTA_VACIA';
  end if;
  if jsonb_array_length(p_renglones) > 100 then
    raise exception 'DEMASIADOS_RENGLONES';
  end if;

  -- validar TODO antes de guardar cualquiera
  for v_renglon in select * from jsonb_array_elements(p_renglones)
  loop
    v_cant   := (v_renglon ->> 'cantidad')::integer;
    v_codigo := coalesce(v_renglon ->> 'codigo', '');
    if v_cant is null or v_cant < 1 then
      raise exception 'CANTIDAD_INVALIDA_EN_RENGLON';
    end if;
    v_key := replace(public.fn_norm_codigo(v_codigo), ' ', '');
    if v_key = '' then
      raise exception 'CODIGO_INVALIDO_EN_RENGLON';
    end if;
  end loop;

  -- guardar
  for v_renglon in select * from jsonb_array_elements(p_renglones)
  loop
    v_cant   := (v_renglon ->> 'cantidad')::integer;
    v_codigo := v_renglon ->> 'codigo';
    v_key    := replace(public.fn_norm_codigo(v_codigo), ' ', '');

    insert into public.movimientos (
      tipo, codigo, codigo_key, cantidad, stock_despues,
      descripcion_auto, descripcion_manual, usuario, nota
    )
    select 'INGRESO',
           public.fn_norm_codigo(v_codigo),
           v_key,
           v_cant,
           -- queda = lo que había + este ingreso
           (select coalesce(s.stock_actual, 0) from public.fn_stock_codigo(v_codigo) s) + v_cant,
           (select a.descripcion from public.articulos a where a.codigo_key = v_key limit 1),
           null,
           btrim(p_usuario),
           nullif(btrim(coalesce(p_nota, '')), '')
    returning id into v_id;

    v_ids := array_append(v_ids, v_id);
    v_contador := v_contador + 1;
  end loop;

  return jsonb_build_object('guardados', v_contador, 'ids', to_jsonb(v_ids));
end;
$$;

-- ---- 2. fn_resumen_stock: la descripción aunque no haya conteo -------------
create or replace function public.fn_resumen_stock()
returns table (
  codigo_key      text,
  codigo          text,
  descripcion     text,
  donde_esta      text,
  contado         integer,
  ingresos        integer,
  devoluciones    integer,
  salidas         integer,
  stock_actual    integer
)
language sql
stable
security definer
set search_path = public
as $$
  with cont as (
    select r.codigo_key,
           max(r.codigo)                                        as codigo,
           coalesce(max(r.descripcion_manual), max(r.descripcion_auto)) as descripcion,
           sum(r.cantidad)                                      as contado,
           string_agg(distinct
             r.sector ||
             coalesce(' C' || r.columna, '') ||
             coalesce(' F' || r.fila, '') ||
             coalesce(' CAS' || r.casillero, '') ||
             coalesce(' ' || r.posicion, ''), ' · ')           as donde_esta
      from public.registros r
     where r.es_vacio = false
     group by r.codigo_key
  ),
  mov as (
    select m.codigo_key,
           coalesce(sum(m.cantidad) filter (where m.tipo = 'INGRESO'    and not m.anulado), 0) as ingresos,
           coalesce(sum(m.cantidad) filter (where m.tipo = 'DEVOLUCION' and not m.anulado), 0) as devoluciones,
           coalesce(sum(m.cantidad) filter (where m.tipo = 'SALIDA'     and not m.anulado), 0) as salidas
      from public.movimientos m
     group by m.codigo_key
  )
  select c.codigo_key,
         c.codigo,
         c.descripcion,
         c.donde_esta,
         c.contado::int,
         coalesce(mov.ingresos, 0)::int,
         coalesce(mov.devoluciones, 0)::int,
         coalesce(mov.salidas, 0)::int,
         (c.contado + coalesce(mov.ingresos,0) + coalesce(mov.devoluciones,0)
          - coalesce(mov.salidas,0))::int
    from cont c
    left join mov on mov.codigo_key = c.codigo_key
   union all
  -- artículos que tienen movimientos pero nunca se contaron (ingresos nuevos)
  select mov2.codigo_key,
         max(mov2.codigo),
         coalesce(max(mov2.descripcion_manual), max(mov2.descripcion_auto)),
         null,
         0::int,
         coalesce(sum(mov2.cantidad) filter (where mov2.tipo = 'INGRESO'    and not mov2.anulado), 0)::int,
         coalesce(sum(mov2.cantidad) filter (where mov2.tipo = 'DEVOLUCION' and not mov2.anulado), 0)::int,
         coalesce(sum(mov2.cantidad) filter (where mov2.tipo = 'SALIDA'     and not mov2.anulado), 0)::int,
         (coalesce(sum(mov2.cantidad) filter (where mov2.tipo = 'INGRESO'    and not mov2.anulado), 0)
        + coalesce(sum(mov2.cantidad) filter (where mov2.tipo = 'DEVOLUCION' and not mov2.anulado), 0)
        - coalesce(sum(mov2.cantidad) filter (where mov2.tipo = 'SALIDA'     and not mov2.anulado), 0))::int
    from public.movimientos mov2
   where not exists (select 1 from cont c2 where c2.codigo_key = mov2.codigo_key)
   group by mov2.codigo_key
   order by 1;
$$;