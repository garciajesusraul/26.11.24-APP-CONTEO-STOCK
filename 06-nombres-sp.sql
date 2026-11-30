-- ---------------------------------------------------------------------------
-- 26.11 APP CONTEO STOCK
-- Nombres alternativos del archivo SpArticulos.xlsx
-- ---------------------------------------------------------------------------
-- Pegar TODO esto en el SQL Editor de Supabase y apretar "Run".
-- Es una tabla aparte del catálogo oficial (public.articulos), para no mezclar
-- los nombres. La app la consulta con el mismo código normalizado.
-- ---------------------------------------------------------------------------

create table if not exists public.nombres_sp (
  codigo_key     text primary key,
  codigo         text not null,
  nombre         text,
  actualizado_en timestamptz not null default now()
);

create index if not exists idx_nombres_sp_codigo on public.nombres_sp (codigo_key);

alter table public.nombres_sp enable row level security;

drop policy if exists p_nombres_sp_all on public.nombres_sp;
create policy p_nombres_sp_all on public.nombres_sp
  for all to anon, authenticated using (true) with check (true);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.nombres_sp to anon, authenticated;

-- Verificación: debe devolver 0 (o la cantidad de filas si ya se importó)
select count(*) as filas from public.nombres_sp;
