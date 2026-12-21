-- 21/12/2026: 🎯 Objetivos de lectura (Bookpoints)
-- Cada persona apunta los libros que quiere leer. Todos los miembros los ven;
-- cada uno solo crea, edita y borra los suyos (los admin, los de todos).
create table if not exists public.bp_objetivos (
  id           text primary key,
  member       text not null,
  libro        text default '',
  autor        text default '',
  topic        text default '',
  puntos       text default '',          -- puntos que espera sacar
  fecha_limite text default '',          -- DD/MM/AAAA
  estado       text not null default 'pendiente',  -- pendiente | leyendo | leido
  notas        text default '',
  bookpoint_id bigint,                   -- si ya se pasó a Bookpoints
  creado_en    timestamptz not null default now()
);

alter table public.bp_objetivos enable row level security;
drop policy if exists "ver" on public.bp_objetivos;
drop policy if exists "crear lo mio" on public.bp_objetivos;
drop policy if exists "editar lo mio" on public.bp_objetivos;
drop policy if exists "borrar lo mio" on public.bp_objetivos;
create policy "ver" on public.bp_objetivos for select to authenticated using (public.es_miembro());
create policy "crear lo mio" on public.bp_objetivos for insert to authenticated
  with check (public.es_miembro() and public.puede_gestionar() and (member = public.mi_nombre() or public.es_admin()));
create policy "editar lo mio" on public.bp_objetivos for update to authenticated
  using (public.es_miembro() and (member = public.mi_nombre() or public.es_admin()))
  with check (public.es_miembro() and (member = public.mi_nombre() or public.es_admin()));
create policy "borrar lo mio" on public.bp_objetivos for delete to authenticated
  using (public.es_miembro() and (member = public.mi_nombre() or public.es_admin()));

do $$ begin
  alter publication supabase_realtime add table public.bp_objetivos;
exception when duplicate_object then null; end $$;
