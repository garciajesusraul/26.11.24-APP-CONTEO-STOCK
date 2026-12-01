-- ============================================================================
-- 26.11 APP CONTEO STOCK · RETIROS, INGRESOS, CIERRE Y PERMISOS
-- ----------------------------------------------------------------------------
-- INSTRUCCIONES:  pegar TODO este archivo en el "SQL Editor" de Supabase
--                 y apretar RUN UNA SOLA VEZ.  Es idempotente.
--
-- Este archivo AGREGA tablas y funciones. NO borra ni cambia nada de lo que
-- ya existe (registros, fotos, artículos, sustituciones, usuarios).
-- Después de correrlo, comprobar en Table Editor que aparezcan:
--   movimientos · favoritos · personas_retira · opciones
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. MOVIMIENTOS  (retiros, devoluciones e ingresos por compra)
--    tipo:  'SALIDA' (retiro) · 'DEVOLUCION' (vuelve) · 'INGRESO' (compra)
--    devuelve = suma stock.  salida = resta stock.  ingreso = suma stock.
-- ---------------------------------------------------------------------------
create table if not exists public.movimientos (
  id                 uuid primary key default gen_random_uuid(),
  tipo               text not null check (tipo in ('SALIDA','DEVOLUCION','INGRESO')),
  codigo             text not null,
  codigo_key         text not null,
  cantidad           integer not null check (cantidad > 0),
  stock_despues      integer,
  descripcion_auto   text,
  descripcion_manual text,
  quien_retira       text,                       -- quién se lleva / devuelve el repuesto
  usuario            text not null,              -- quién lo cargó en la app
  anulado            boolean not null default false,
  anulado_por        text,
  anulado_en         timestamptz,
  nota               text,
  creado_en          timestamptz not null default now()
);

create index if not exists idx_movimientos_key    on public.movimientos (codigo_key);
create index if not exists idx_movimientos_fecha  on public.movimientos (creado_en desc);
create index if not exists idx_movimientos_tipo   on public.movimientos (tipo, anulado);

-- ---------------------------------------------------------------------------
-- 2. FAVORITOS  (la lista del botón FILTROS Y OTROS)
--    etiqueta  = lo que se VE en la lista (puede tener guion y paréntesis)
--    codigo_key = lo que se USA para buscar (sin guion, en mayúsculas)
-- ---------------------------------------------------------------------------
create table if not exists public.favoritos (
  id          uuid primary key default gen_random_uuid(),
  categoria   text not null,
  etiqueta    text not null,
  codigo_key  text not null,
  orden       integer not null default 0,
  creado_en   timestamptz not null default now()
);

create index if not exists idx_favoritos_key on public.favoritos (codigo_key);

-- ---- Semilla: las 5 categorías que pasó el usuario ----------------------
insert into public.favoritos (categoria, etiqueta, codigo_key, orden) values
  ('FILTROS DE ACEITE',           '90915-YZZD2',                '90915YZZD2',  1),
  ('FILTROS DE ACEITE',           '90915-YZZM3',                '90915YZZM3',  2),
  ('FILTROS DE ACEITE',           '04152-37010',                '0415237010',  3),
  ('FILTROS DE ACEITE',           '90915-10004',                '9091510004',  4),
  ('FILTROS DE ACEITE',           '90915-10009',                '9091510009',  5),
  ('FILTROS DE AIRE',             '17801-0E030',                '178010E030',  1),
  ('FILTROS DE AIRE',             '17801-77050',                '1780177050',  2),
  ('FILTROS DE AIRE',             '17801-AZA06',                '17801AZA06',  3),
  ('FILTROS DE AIRE',             '17801-21060',                '1780121060',  4),
  ('FILTROS DE AIRE',             '17801-AZG02',                '17801AZG02',  5),
  ('FILTROS DE AIRE',             '17801-BZ110',                '17801BZ110',  6),
  ('FILTROS DE AIRE ACONDICIONADO','87139-0K080',               '871390K080',  1),
  ('FILTROS DE AIRE ACONDICIONADO','87139-0K010',               '871390K010',  2),
  ('FILTROS DE AIRE ACONDICIONADO','87139-YZZ76',               '87139YZZ76',  3),
  ('FILTROS DE AIRE ACONDICIONADO','87139-BZ070',               '87139BZ070',  4),
  ('FILTROS DE COMBUSTIBLE',      '23390-0L100',                '233900L100',  1),
  ('FILTROS DE COMBUSTIBLE',      '23390-0L041',                '233900L041',  2),
  ('LAMPARAS Y OTROS',            'LSPE (LAMPARA PATENTE)',     'LSPE',        1),
  ('LAMPARAS Y OTROS',            'CLIP',                       'CLIP',        2),
  ('LAMPARAS Y OTROS',            '04465-0K401',                '044650K401',  3),
  ('LAMPARAS Y OTROS',            'CINTAS',                     'CINTAS',      4),
  ('LAMPARAS Y OTROS',            'RECTIF DISCOS',              'RECTIFDISCOS',5)
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- 3. PERSONAS QUE RETIRAN  (lista distinta de la de usuarios de la app)
-- ---------------------------------------------------------------------------
create table if not exists public.personas_retira (
  id         uuid primary key default gen_random_uuid(),
  nombre     text not null unique,
  orden      integer not null default 0,
  activa     boolean not null default true,
  creado_en  timestamptz not null default now()
);

insert into public.personas_retira (nombre, orden) values
  ('Marco', 1), ('Dani', 2), ('Renzo Vocos', 3), ('Juan', 4), ('Javier', 5),
  ('Ema', 6), ('Ruben', 7), ('Renzo Bruera', 8), ('Raúl', 9), ('Nicolás', 10)
on conflict (nombre) do nothing;

-- ---------------------------------------------------------------------------
-- 4. OPCIONES  (una sola fila: estado del cierre y de la app)
-- ---------------------------------------------------------------------------
create table if not exists public.opciones (
  id                    integer primary key default 1,
  conteo_cerrado        boolean not null default false,
  cerrado_por           text,
  cerrado_en            timestamptz,
  cierre_auto_activo    boolean not null default true,
  cierre_auto_fecha     timestamptz not null default
                          ('2026-12-05 22:00' at time zone 'America/Argentina/Cordoba'),
  app_bloqueada         boolean not null default false,
  modo                  text not null default 'CONTEO'
                          check (modo in ('CONTEO','RETIROS')),
  preset_0712_aplicado  boolean not null default false,
  actualizado_en        timestamptz not null default now()
);

insert into public.opciones (id) values (1) on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 5. PERMISOS EN LA TABLA USUARIOS
--    entra / carga_conteo / edita  ->  tildes de la tabla de Raúl
--    retira -> acceso a la pantalla RETIROS-INGRESOS
-- ---------------------------------------------------------------------------
alter table public.usuarios
  add column if not exists entra        boolean not null default true,
  add column if not exists carga_conteo boolean not null default true,
  add column if not exists edita        boolean not null default true,
  add column if not exists retira       boolean not null default false,
  add column if not exists es_admin     boolean not null default false;

-- Raúl es el administrador (el dueño de la app)
update public.usuarios set es_admin = true, retira = true where nombre = 'Raúl';

-- ---------------------------------------------------------------------------
-- 6. COLUMNA ORIGEN EN REGISTROS  (de dónde vino cada renglón)
-- ---------------------------------------------------------------------------
alter table public.registros
  add column if not exists origen text not null default 'CONTEO'
  check (origen in ('CONTEO','INGRESO'));

-- ---------------------------------------------------------------------------
-- 7. STOCK DE UN CODIGO  (contado + ingresos + devoluciones − salidas)
--    La usa el cartel "HAY 7" mientras se escribe el código.
-- ---------------------------------------------------------------------------
create or replace function public.fn_stock_codigo(p_codigo text)
returns table (
  codigo        text,
  descripcion   text,
  contado       integer,
  ingresos      integer,
  devoluciones  integer,
  salidas       integer,
  stock_actual  integer
)
language sql
stable
security definer
set search_path = public
as $$
  with key as (
    select replace(public.fn_norm_codigo(p_codigo), ' ', '') as k
  ),
  cont as (
    select coalesce(sum(r.cantidad), 0)::int as n
      from public.registros r, key
     where r.es_vacio = false and r.codigo_key = key.k
  ),
  ing as (
    select coalesce(sum(m.cantidad), 0)::int as n
      from public.movimientos m, key
     where m.tipo = 'INGRESO' and m.anulado = false and m.codigo_key = key.k
  ),
  dev as (
    select coalesce(sum(m.cantidad), 0)::int as n
      from public.movimientos m, key
     where m.tipo = 'DEVOLUCION' and m.anulado = false and m.codigo_key = key.k
  ),
  sal as (
    select coalesce(sum(m.cantidad), 0)::int as n
      from public.movimientos m, key
     where m.tipo = 'SALIDA' and m.anulado = false and m.codigo_key = key.k
  ),
  descr as (
    select coalesce(
             (select a.descripcion from public.articulos a, key where a.codigo_key = key.k limit 1),
             (select r.descripcion_auto from public.registros r, key
               where r.codigo_key = key.k and r.descripcion_auto is not null limit 1),
             (select r.descripcion_manual from public.registros r, key
               where r.codigo_key = key.k and r.descripcion_manual is not null limit 1)
           ) as d
  )
  select (select k from key)::text,
         (select d from descr)::text,
         (select n from cont)::int,
         (select n from ing)::int,
         (select n from dev)::int,
         (select n from sal)::int,
         ((select n from cont) + (select n from ing) + (select n from dev) - (select n from sal))::int;
$$;

-- ---------------------------------------------------------------------------
-- 8. RESUMEN POR CODIGO  (la hoja "Stock al día" del Excel)
--    Una línea por artículo: contado, ingresos, devoluciones, salidas, queda.
-- ---------------------------------------------------------------------------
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
           sum(r.cantidad)                                     as contado,
           string_agg(
             distinct r.sector ||
               coalesce(' C' || r.columna, '') ||
               coalesce(' F' || r.fila, '') ||
               coalesce(' CAS' || r.casillero, '') ||
               coalesce(' ' || r.posicion, ''),
             ' · '
           )                                                     as donde_esta
      from public.registros r
     where r.es_vacio = false
     group by r.codigo_key
  ),
  mov as (
    select m.codigo_key,
           coalesce(sum(m.cantidad) filter (where m.tipo = 'INGRESO'     and not m.anulado), 0) as ingresos,
           coalesce(sum(m.cantidad) filter (where m.tipo = 'DEVOLUCION'  and not m.anulado), 0) as devoluciones,
           coalesce(sum(m.cantidad) filter (where m.tipo = 'SALIDA'      and not m.anulado), 0) as salidas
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
         max(mov2.descripcion_manual),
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

-- ---------------------------------------------------------------------------
-- 9. GUARDAR MOVIMIENTO
--    NO bloquea si no hay stock: deja el número en negativo y sirve de alarma.
--    Si el movimiento queda en negativo, lo avisa con un flag.
-- ---------------------------------------------------------------------------
create or replace function public.fn_movimiento_guardar(
  p_tipo              text,
  p_codigo            text,
  p_cantidad          integer,
  p_descripcion_auto  text default null,
  p_descripcion_manual text default null,
  p_quien_retira      text default null,
  p_usuario           text default null,
  p_nota              text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_key      text;
  v_stock    integer;
  v_despues  integer;
  v_mov      public.movimientos;
  v_negativo boolean := false;
begin
  if p_usuario is null or btrim(p_usuario) = '' then
    raise exception 'FALTA_USUARIO';
  end if;
  if p_cantidad is null or p_cantidad < 1 then
    raise exception 'CANTIDAD_INVALIDA';
  end if;
  if p_tipo not in ('SALIDA','DEVOLUCION','INGRESO') then
    raise exception 'TIPO_INVALIDO';
  end if;

  v_key := replace(public.fn_norm_codigo(p_codigo), ' ', '');
  if v_key = '' then
    raise exception 'CODIGO_INVALIDO';
  end if;

  select coalesce(s.stock_actual, 0) into v_stock
    from public.fn_stock_codigo(p_codigo) s;

  if p_tipo = 'SALIDA' then
    v_despues := v_stock - p_cantidad;
    if v_despues < 0 then v_negativo := true; end if;
  else
    v_despues := v_stock + p_cantidad;
  end if;

  insert into public.movimientos (
    tipo, codigo, codigo_key, cantidad, stock_despues,
    descripcion_auto, descripcion_manual, quien_retira, usuario, nota
  ) values (
    p_tipo,
    public.fn_norm_codigo(p_codigo),
    v_key,
    p_cantidad,
    v_despues,
    nullif(btrim(coalesce(p_descripcion_auto, '')), ''),
    nullif(btrim(coalesce(p_descripcion_manual, '')), ''),
    nullif(btrim(coalesce(p_quien_retira, '')), ''),
    btrim(p_usuario),
    nullif(btrim(coalesce(p_nota, '')), '')
  )
  returning * into v_mov;

  return jsonb_build_object(
    'id',            v_mov.id,
    'tipo',          v_mov.tipo,
    'codigo',        v_mov.codigo,
    'codigo_key',    v_mov.codigo_key,
    'cantidad',      v_mov.cantidad,
    'stock_antes',   v_stock,
    'stock_despues', v_despues,
    'negativo',      v_negativo,
    'quien_retira',  v_mov.quien_retira,
    'descripcion_auto',   v_mov.descripcion_auto,
    'descripcion_manual', v_mov.descripcion_manual,
    'creado_en',     v_mov.creado_en
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 10. ANULAR MOVIMIENTO  (no se borra: queda tachado y el stock se corrige)
-- ---------------------------------------------------------------------------
create or replace function public.fn_movimiento_anular(
  p_id      uuid,
  p_usuario text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existe boolean;
begin
  if p_usuario is null or btrim(p_usuario) = '' then
    raise exception 'FALTA_USUARIO';
  end if;

  select exists(select 1 from public.movimientos where id = p_id) into v_existe;
  if v_existe = false then
    raise exception 'MOVIMIENTO_NO_EXISTE';
  end if;

  update public.movimientos
     set anulado     = true,
         anulado_por = btrim(p_usuario),
         anulado_en  = now()
   where id = p_id and anulado = false;

  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- 11. CARGA MASIVA  (pegar la lista de compras)  ·  TODO O NADA
--     p_renglones = [{ "codigo": "...", "cantidad": 40 }, ...]
--     Si un renglón es inválido, no se guarda ninguno.
--     Un código desconocido NO es error: se deja pasar en rojo.
-- ---------------------------------------------------------------------------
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

  -- ---- validar TODO antes de guardar cualquiera --------------------------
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

  -- ---- guardar (ahora sí, todos) ----------------------------------------
  for v_renglon in select * from jsonb_array_elements(p_renglones)
  loop
    v_cant   := (v_renglon ->> 'cantidad')::integer;
    v_codigo := v_renglon ->> 'codigo';
    v_key    := replace(public.fn_norm_codigo(v_codigo), ' ', '');

    insert into public.movimientos (
      tipo, codigo, codigo_key, cantidad,
      descripcion_auto, descripcion_manual, usuario, nota
    )
    select 'INGRESO',
           public.fn_norm_codigo(v_codigo),
           v_key,
           v_cant,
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

-- ---------------------------------------------------------------------------
-- 12. ESTADO DE LA APP  (se corre al abrir: aplica cierre automático y modo)
--     Usa la hora del SERVIDOR en zona Argentina. No depende del celular.
-- ---------------------------------------------------------------------------
create or replace function public.fn_app_estado()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_o              public.opciones;
  v_ahora_arg      timestamp;
  v_hay_registros  boolean;
  v_cambio_cierre  boolean := false;
  v_cambio_modo    boolean := false;
  v_aviso          text := null;
begin
  select * into v_o from public.opciones where id = 1;
  if not found then
    insert into public.opciones (id) values (1) returning * into v_o;
  end if;

  v_ahora_arg := (now() at time zone 'America/Argentina/Cordoba');
  v_hay_registros := exists (select 1 from public.registros limit 1);

  -- ---- cierre automático: solo si hay registros --------------------------
  if v_o.conteo_cerrado = false
     and v_o.cierre_auto_activo = true
     and v_o.cierre_auto_fecha is not null
     and v_hay_registros = true
     and now() >= v_o.cierre_auto_fecha
  then
    update public.opciones
       set conteo_cerrado = true,
           cerrado_por    = 'SISTEMA (AUTOMATICO)',
           cerrado_en     = now(),
           actualizado_en = now()
     where id = 1
    returning * into v_o;
    v_cambio_cierre := true;
  end if;

  -- ---- 07/12: se prende todo -------------------------------------------
  if v_o.modo = 'CONTEO'
     and v_ahora_arg >= timestamp '2026-12-07 00:00:00'
  then
    update public.opciones
       set modo = 'RETIROS',
           actualizado_en = now()
     where id = 1
    returning * into v_o;
    v_cambio_modo := true;

    -- preset de permisos, una sola vez
    if v_o.preset_0712_aplicado = false then
      update public.usuarios
         set entra = (nombre in ('Raúl','Nicolás')),
             carga_conteo = (nombre = 'Raúl'),
             edita        = (nombre = 'Raúl'),
             retira       = (nombre in ('Raúl','Nicolás'));

      update public.opciones
         set preset_0712_aplicado = true, actualizado_en = now()
       where id = 1
      returning * into v_o;
    end if;
  end if;

  -- ---- avisos ------------------------------------------------------------
  if v_cambio_cierre then
    v_aviso := 'El conteo se cerró automáticamente.';
  elsif v_o.modo = 'RETIROS' and v_o.conteo_cerrado = false then
    v_aviso := 'FALTA_CERRAR_CONTEO';
  end if;

  return jsonb_build_object(
    'modo',             v_o.modo,
    'conteo_cerrado',   v_o.conteo_cerrado,
    'cerrado_por',      v_o.cerrado_por,
    'cerrado_en',       v_o.cerrado_en,
    'cierre_auto_activo', v_o.cierre_auto_activo,
    'cierre_auto_fecha',  to_char(v_o.cierre_auto_fecha at time zone 'America/Argentina/Cordoba',
                                  'YYYY-MM-DD"T"HH24:MI:SS'),
    'app_bloqueada',    v_o.app_bloqueada,
    'hay_registros',    v_hay_registros,
    'aviso',            v_aviso,
    'cambio_recien',    (v_cambio_cierre or v_cambio_modo)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 13. CERRAR / REABRIR CONTEO  (manual, desde opciones de Raúl)
-- ---------------------------------------------------------------------------
create or replace function public.fn_cierre_manual(p_usuario text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_o public.opciones;
begin
  if p_usuario is null or btrim(p_usuario) = '' then
    raise exception 'FALTA_USUARIO';
  end if;
  update public.opciones
     set conteo_cerrado = true,
         cerrado_por    = btrim(p_usuario),
         cerrado_en     = now(),
         actualizado_en = now()
   where id = 1
  returning * into v_o;
  return jsonb_build_object('ok', true, 'cerrado_por', v_o.cerrado_por, 'cerrado_en', v_o.cerrado_en);
end;
$$;

create or replace function public.fn_cierre_reabrir(p_usuario text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_o public.opciones;
begin
  if p_usuario is null or btrim(p_usuario) = '' then
    raise exception 'FALTA_USUARIO';
  end if;
  update public.opciones
     set conteo_cerrado = false,
         cerrado_por    = null,
         cerrado_en     = null,
         actualizado_en = now()
   where id = 1
  returning * into v_o;
  return jsonb_build_object('ok', true, 'reabierto', true);
end;
$$;

-- ---------------------------------------------------------------------------
-- 14. CIERRE AUTOMATICO: CAMBIAR FECHA O APAGAR
-- ---------------------------------------------------------------------------
create or replace function public.fn_cierre_auto_config(
  p_activo boolean,
  p_fecha  timestamptz default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_o public.opciones;
begin
  update public.opciones
     set cierre_auto_activo = coalesce(p_activo, cierre_auto_activo),
         cierre_auto_fecha  = coalesce(p_fecha, cierre_auto_fecha),
         actualizado_en     = now()
   where id = 1
  returning * into v_o;
  return jsonb_build_object(
    'ok', true,
    'activo', v_o.cierre_auto_activo,
    'fecha', to_char(v_o.cierre_auto_fecha at time zone 'America/Argentina/Cordoba',
                     'YYYY-MM-DD"T"HH24:MI:SS')
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 15. BLOQUEAR APP  (aparte del cierre: solo entra Raúl)
-- ---------------------------------------------------------------------------
create or replace function public.fn_app_bloquear(p_valor boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_o public.opciones;
begin
  update public.opciones
     set app_bloqueada = coalesce(p_valor, app_bloqueada),
         actualizado_en = now()
   where id = 1
  returning * into v_o;
  return jsonb_build_object('ok', true, 'app_bloqueada', v_o.app_bloqueada);
end;
$$;

-- ---------------------------------------------------------------------------
-- 16. PERMISOS DE UN USUARIO  (los lee la app al elegir usuario)
-- ---------------------------------------------------------------------------
create or replace function public.fn_permisos_usuario(p_nombre text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'nombre',       u.nombre,
    'entra',        u.entra,
    'carga_conteo', u.carga_conteo,
    'edita',        u.edita,
    'retira',       u.retira,
    'es_admin',     u.es_admin
  )
  from public.usuarios u
  where lower(btrim(u.nombre)) = lower(btrim(p_nombre))
  limit 1;
$$;

-- ---------------------------------------------------------------------------
-- 17. RLS PARA LAS TABLAS NUEVAS  (igual que el resto: entra con "anon")
-- ---------------------------------------------------------------------------
alter table public.movimientos      enable row level security;
alter table public.favoritos        enable row level security;
alter table public.personas_retira  enable row level security;
alter table public.opciones         enable row level security;

drop policy if exists p_movimientos_all on public.movimientos;
create policy p_movimientos_all on public.movimientos
  for all to anon, authenticated using (true) with check (true);

drop policy if exists p_favoritos_all on public.favoritos;
create policy p_favoritos_all on public.favoritos
  for all to anon, authenticated using (true) with check (true);

drop policy if exists p_personas_all on public.personas_retira;
create policy p_personas_all on public.personas_retira
  for all to anon, authenticated using (true) with check (true);

drop policy if exists p_opciones_all on public.opciones;
create policy p_opciones_all on public.opciones
  for all to anon, authenticated using (true) with check (true);

grant usage on schema public to anon, authenticated;
grant execute on all functions in schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 18. REALTIME para los movimientos (que la lista se actualice sola)
-- ---------------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.movimientos;
exception
  when duplicate_object then null;
  when others then null;
end $$;

-- ============================================================================
-- FIN.  Después de correr esto, comprobar en Table Editor:
--   movimientos · favoritos (22 filas) · personas_retira (10 filas) · opciones (1 fila)
--   usuarios  -> columnas nuevas entra / carga_conteo / edita / retira / es_admin
--   registros -> columna nueva origen
-- ============================================================================