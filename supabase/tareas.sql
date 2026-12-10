-- 10/12/2026: ✅ Tareas — tablero del equipo (Kanban + semana de la empresa)
-- Cualquier miembro crea, edita y mueve tareas. Borrar: quien la creó o un admin.
-- Los visitantes solo pueden verlas.
create table if not exists public.tareas_equipo (
  id           text primary key,
  titulo       text not null,
  descripcion  text default '',
  proyecto     text default '',
  responsables jsonb not null default '[]'::jsonb,   -- ["Lier","Naroa"]
  estado       text not null default 'backlog',       -- backlog | semana | curso | hecho
  prioridad    text not null default 'media',         -- alta | media | baja
  fecha_limite date,
  estimacion   numeric,                               -- horas previstas
  checklist    jsonb not null default '[]'::jsonb,    -- [{id, texto, hecho}]
  orden        double precision not null default 0,
  creada_por   text,
  revisor      text,                                  -- (sin uso desde 10/12/2026: se quitó la revisión)
  hecha_en     timestamptz,
  creada_en    timestamptz not null default now(),
  actualizada_en timestamptz not null default now()
);

-- ¿Miembro o admin? (los visitantes, no)
create or replace function public.puede_gestionar() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfiles where email = lower(auth.jwt()->>'email') and rol in ('miembro','admin'));
$$;
revoke execute on function public.puede_gestionar() from public, anon;
grant execute on function public.puede_gestionar() to authenticated;

alter table public.tareas_equipo enable row level security;
drop policy if exists "ver" on public.tareas_equipo;
drop policy if exists "crear" on public.tareas_equipo;
drop policy if exists "editar" on public.tareas_equipo;
drop policy if exists "borrar" on public.tareas_equipo;
create policy "ver"    on public.tareas_equipo for select to authenticated using (public.es_miembro());
create policy "crear"  on public.tareas_equipo for insert to authenticated with check (public.es_miembro() and public.puede_gestionar());
create policy "editar" on public.tareas_equipo for update to authenticated using (public.es_miembro() and public.puede_gestionar()) with check (public.es_miembro() and public.puede_gestionar());
create policy "borrar" on public.tareas_equipo for delete to authenticated using (public.es_miembro() and (creada_por = public.mi_nombre() or public.es_admin()));

-- Que se vea al momento lo que mueven los demás
do $$ begin
  alter publication supabase_realtime add table public.tareas_equipo;
exception when duplicate_object then null; end $$;
