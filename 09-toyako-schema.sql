-- ============================================================================
-- ARTÍCULOS ALTERNATIVOS TOYAKO
-- ----------------------------------------------------------------------------
-- INSTRUCCIONES: pegar este archivo en el SQL Editor de Supabase y apretar RUN.
-- Es idempotente.
--
-- Después de correrlo, ejecutar:
--   node scripts/importar-toyako.mjs
-- ============================================================================

create table if not exists public.toyako (
  codigo_key  text primary key,
  codigo      text not null,
  nombre      text,
  actualizado_en timestamptz not null default now()
);

create index if not exists idx_toyako_nombre on public.toyako (nombre);

alter table public.toyako enable row level security;

drop policy if exists p_toyako_all on public.toyako;
create policy p_toyako_all on public.toyako
  for all to anon, authenticated using (true) with check (true);

grant select, insert, update, delete on public.toyako to anon, authenticated;