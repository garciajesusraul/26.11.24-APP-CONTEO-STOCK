-- ============================================================================
-- 26.11 APP CONTEO STOCK  ·  Esquema de base de datos (Supabase / PostgreSQL)
-- ----------------------------------------------------------------------------
-- INSTRUCCIONES:  pegar TODO este archivo en el "SQL Editor" de Supabase
--                 y apretar RUN UNA SOLA VEZ.  Es idempotente: si lo corrés
--                 de nuevo no rompe nada.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. USUARIOS
-- ---------------------------------------------------------------------------
create table if not exists public.usuarios (
  id         uuid primary key default gen_random_uuid(),
  nombre     text not null unique,
  creado_en  timestamptz not null default now()
);

insert into public.usuarios (nombre)
values ('Marco'), ('Martín'), ('Nicolás'), ('Raúl')
on conflict (nombre) do nothing;

-- ---------------------------------------------------------------------------
-- 2. CATALOGO DE ARTICULOS  (se llena desde el Google Sheet publicado)
--    codigo_key = codigo normalizado sin espacios  ->  "90915YZZD2"
-- ---------------------------------------------------------------------------
create table if not exists public.articulos (
  codigo_key      text primary key,
  codigo          text not null,
  descripcion     text,
  actualizado_en  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 3. SUSTITUCIONES  (columna A del otro Google Sheet)
-- ---------------------------------------------------------------------------
create table if not exists public.sustituciones (
  codigo_key      text primary key,
  actualizado_en  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 4. SECUENCIA PARA "ARTICULO VACIO 001/002/003..."
--    Se usa una secuencia de Postgres a propósito: NUNCA se repite ni se
--    reinicia, aunque se borren registros, y no se pisan dos usuarios a la vez.
-- ---------------------------------------------------------------------------
create sequence if not exists public.seq_articulo_vacio as bigint start with 1 increment by 1;

-- ---------------------------------------------------------------------------
-- 5. REGISTROS DE CONTEO  (un renglón = un artículo en una ubicación)
-- ---------------------------------------------------------------------------
create table if not exists public.registros (
  id                  uuid primary key default gen_random_uuid(),
  usuario             text not null,
  codigo              text not null,          -- normalizado; o "ARTICULO VACIO 001"
  codigo_key          text not null,          -- sin espacios; "VACIO:12" para los vacíos
  es_vacio            boolean not null default false,
  descripcion_auto    text,
  descripcion_manual  text,
  cantidad            integer not null check (cantidad > 0),
  cantidad_inicial    integer not null check (cantidad_inicial > 0),
  sumas               jsonb not null default '[]'::jsonb,
  sector              text not null check (sector in ('A','B','C','D','E','ESCOBILLAS')),
  columna             smallint,
  fila                smallint,
  casillero           smallint,
  posicion            text check (posicion in ('I','C','D')),
  tiene_sustitucion   boolean not null default false,
  creado_en           timestamptz not null default now(),
  actualizado_en      timestamptz not null default now(),
  constraint chk_ubicacion check (
       (sector in ('A','B','C','D')
          and columna is not null and columna between 0 and 8
          and fila    is not null and fila    between 1 and 7
          and casillero is null)
    or (sector = 'E'
          and fila      is not null and fila      between 1 and 12
          and casillero is not null and casillero between 1 and 10
          and columna   is null)
    or (sector = 'ESCOBILLAS'
          and columna is null and fila is null and casillero is null)
  )
);

create index if not exists idx_registros_key     on public.registros (codigo_key);
create index if not exists idx_registros_fecha   on public.registros (creado_en desc);
create index if not exists idx_registros_usuario on public.registros (usuario);

-- ---------------------------------------------------------------------------
-- 6. FOTOS  (el archivo vive en Storage; acá va el camino)
-- ---------------------------------------------------------------------------
create table if not exists public.fotos (
  id            uuid primary key default gen_random_uuid(),
  registro_id   uuid not null references public.registros(id) on delete cascade,
  storage_path  text not null,
  orden         smallint not null default 0,
  creado_en     timestamptz not null default now()
);

create index if not exists idx_fotos_registro on public.fotos (registro_id, orden);

-- ---------------------------------------------------------------------------
-- 7. NORMALIZACION DE CODIGOS  (única fuente de verdad)
--    mayúsculas + sin acentos + sin guiones + sin símbolos + espacios simples
-- ---------------------------------------------------------------------------
create or replace function public.fn_norm_codigo(p text)
returns text
language sql
immutable
as $$
  select btrim(
           regexp_replace(
             regexp_replace(
               upper(translate(coalesce(p, ''),
                 'áéíóúüñÁÉÍÓÚÜÑàèìòùÀÈÌÒÙäëïöüÄËÏÖÜâêîôûÂÊÎÔÛçÇ',
                 'aeiouunAEIOUUNaeiouAEIOUaeiouAEIOUaeiouAEIOUcC')),
               '[^A-Z0-9 ]', '', 'g'),
             '\s+', ' ', 'g')
         );
$$;

-- ---------------------------------------------------------------------------
-- 8. BUSCAR DUPLICADO
--    Devuelve todos los registros vivos de ese código (normalmente 0 o 1).
--    Los "ARTICULO VACIO" quedan afuera a propósito.
-- ---------------------------------------------------------------------------
create or replace function public.fn_buscar_duplicado(p_codigo text)
returns table (
  id                 uuid,
  codigo             text,
  cantidad           integer,
  cantidad_inicial   integer,
  sumas              jsonb,
  sector             text,
  columna            integer,
  fila               integer,
  casillero          integer,
  posicion           text,
  usuario            text,
  descripcion_auto   text,
  descripcion_manual text,
  creado_en          timestamptz,
  fotos              bigint,
  tiene_sustitucion  boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select r.id,
         r.codigo,
         r.cantidad,
         r.cantidad_inicial,
         r.sumas,
         r.sector,
         r.columna::int,
         r.fila::int,
         r.casillero::int,
         r.posicion,
         r.usuario,
         r.descripcion_auto,
         r.descripcion_manual,
         r.creado_en,
         (select count(*) from public.fotos f where f.registro_id = r.id) as fotos,
         r.tiene_sustitucion
    from public.registros r
   where r.es_vacio = false
     and r.codigo_key = replace(public.fn_norm_codigo(p_codigo), ' ', '')
   order by r.creado_en asc;
$$;

-- ---------------------------------------------------------------------------
-- 9. GUARDAR CONTEO  (todo en una sola transacción = seguro con 5 celulares)
--    Si p_sumar_a viene con id -> suma cantidad al registro existente,
--    deja el rastro en "sumas" y NO crea un registro nuevo.
--    Si p_codigo viene vacío -> toma el próximo "ARTICULO VACIO NNN".
-- ---------------------------------------------------------------------------
create or replace function public.fn_guardar_conteo(
  p_usuario            text,
  p_codigo             text,
  p_cantidad           integer,
  p_sector             text,
  p_columna            integer,
  p_fila               integer,
  p_casillero          integer,
  p_posicion           text,
  p_descripcion_auto   text,
  p_descripcion_manual text,
  p_tiene_sustitucion  boolean,
  p_sumar_a            uuid default null
)
returns public.registros
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reg    public.registros;
  v_norm   text;
  v_key    text;
  v_vacio  boolean;
  v_n      bigint;
begin
  if p_usuario is null or btrim(p_usuario) = '' then
    raise exception 'FALTA_USUARIO';
  end if;
  if p_cantidad is null or p_cantidad < 1 then
    raise exception 'CANTIDAD_INVALIDA';
  end if;

  -- ---- camino A: sumar a un registro que ya existe ------------------------
  if p_sumar_a is not null then
    select * into v_reg from public.registros where id = p_sumar_a for update;
    if not found then
      raise exception 'REGISTRO_NO_EXISTE';
    end if;

    update public.registros
       set cantidad = cantidad + p_cantidad,
           sumas    = sumas || jsonb_build_array(
                        jsonb_build_object(
                          'cantidad', p_cantidad,
                          'usuario',  btrim(p_usuario),
                          'fecha',    to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
                        )),
           actualizado_en = now()
     where id = p_sumar_a
     returning * into v_reg;

    return v_reg;
  end if;

  -- ---- camino B: registro nuevo ------------------------------------------
  v_norm  := public.fn_norm_codigo(p_codigo);
  v_vacio := (v_norm = '');

  if v_vacio then
    v_n := nextval('public.seq_articulo_vacio');
    v_norm := 'ARTICULO VACIO ' || lpad(v_n::text, 3, '0');
    v_key  := 'VACIO:' || v_n::text;
  else
    v_key := replace(v_norm, ' ', '');
  end if;

  insert into public.registros (
    usuario, codigo, codigo_key, es_vacio,
    descripcion_auto, descripcion_manual,
    cantidad, cantidad_inicial,
    sector, columna, fila, casillero, posicion,
    tiene_sustitucion
  ) values (
    btrim(p_usuario), v_norm, v_key, v_vacio,
    nullif(btrim(coalesce(p_descripcion_auto, '')), ''),
    nullif(btrim(coalesce(p_descripcion_manual, '')), ''),
    p_cantidad, p_cantidad,
    p_sector, p_columna, p_fila, p_casillero, p_posicion,
    coalesce(p_tiene_sustitucion, false)
  )
  returning * into v_reg;

  return v_reg;
end;
$$;

-- ---------------------------------------------------------------------------
-- 10. RLS  (no hay login: la app entra con la clave pública "anon")
--     Se permite todo al rol anon. La protección real es que la URL de la app
--     no se publica. Ver "Riesgos" en la especificación.
-- ---------------------------------------------------------------------------
alter table public.usuarios      enable row level security;
alter table public.articulos     enable row level security;
alter table public.sustituciones enable row level security;
alter table public.registros     enable row level security;
alter table public.fotos         enable row level security;

drop policy if exists p_usuarios_all on public.usuarios;
create policy p_usuarios_all on public.usuarios
  for all to anon, authenticated using (true) with check (true);

drop policy if exists p_articulos_all on public.articulos;
create policy p_articulos_all on public.articulos
  for all to anon, authenticated using (true) with check (true);

drop policy if exists p_sustituciones_all on public.sustituciones;
create policy p_sustituciones_all on public.sustituciones
  for all to anon, authenticated using (true) with check (true);

drop policy if exists p_registros_all on public.registros;
create policy p_registros_all on public.registros
  for all to anon, authenticated using (true) with check (true);

drop policy if exists p_fotos_all on public.fotos;
create policy p_fotos_all on public.fotos
  for all to anon, authenticated using (true) with check (true);

grant usage on schema public to anon, authenticated;
grant execute on all functions in schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 11. STORAGE (bucket público "fotos")
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('fotos', 'fotos', true)
on conflict (id) do update set public = true;

drop policy if exists p_fotos_obj_read   on storage.objects;
drop policy if exists p_fotos_obj_insert on storage.objects;
drop policy if exists p_fotos_obj_update on storage.objects;
drop policy if exists p_fotos_obj_delete on storage.objects;

create policy p_fotos_obj_read on storage.objects
  for select to anon, authenticated using (bucket_id = 'fotos');

create policy p_fotos_obj_insert on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'fotos');

create policy p_fotos_obj_update on storage.objects
  for update to anon, authenticated using (bucket_id = 'fotos') with check (bucket_id = 'fotos');

create policy p_fotos_obj_delete on storage.objects
  for delete to anon, authenticated using (bucket_id = 'fotos');

-- ---------------------------------------------------------------------------
-- 12. REALTIME (para que la pantalla VER se actualice sola)
-- ---------------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.registros;
exception
  when duplicate_object then null;
  when others then null;
end $$;

-- ============================================================================
-- FIN.  Después de correr esto, comprobar en el panel:
--   Table Editor  -> deben aparecer: usuarios, articulos, sustituciones,
--                    registros, fotos
--   Storage       -> debe aparecer el bucket "fotos"
-- ============================================================================
