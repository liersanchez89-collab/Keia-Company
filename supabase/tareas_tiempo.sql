-- 10/12/2026: ⏱ Contador propio de las tareas, separado del registro de horas (⏱ Horas).
-- Cada fila es un rato que una persona ha dedicado a una tarea del tablero.
-- No cuenta en las horas de la semana ni en el objetivo de 40 h.
create table if not exists public.tareas_tiempo (
  id        text primary key,
  tarea_id  text not null references public.tareas_equipo(id) on delete cascade,
  persona   text not null,
  inicio    timestamptz not null,
  fin       timestamptz,
  segundos  integer not null default 0,
  en_curso  boolean not null default false
);
create index if not exists tareas_tiempo_tarea on public.tareas_tiempo(tarea_id);

alter table public.tareas_tiempo enable row level security;
drop policy if exists "ver" on public.tareas_tiempo;
drop policy if exists "crear" on public.tareas_tiempo;
drop policy if exists "editar" on public.tareas_tiempo;
drop policy if exists "borrar" on public.tareas_tiempo;
-- Todos lo ven; cada uno apunta y cambia solo su tiempo (los admin, el de todos)
create policy "ver"    on public.tareas_tiempo for select to authenticated using (public.es_miembro());
create policy "crear"  on public.tareas_tiempo for insert to authenticated with check (public.es_miembro() and public.puede_gestionar() and (persona = public.mi_nombre() or public.es_admin()));
create policy "editar" on public.tareas_tiempo for update to authenticated using (public.es_miembro() and (persona = public.mi_nombre() or public.es_admin())) with check (public.es_miembro() and (persona = public.mi_nombre() or public.es_admin()));
create policy "borrar" on public.tareas_tiempo for delete to authenticated using (public.es_miembro() and (persona = public.mi_nombre() or public.es_admin()));

do $$ begin
  alter publication supabase_realtime add table public.tareas_tiempo;
exception when duplicate_object then null; end $$;

-- Lo que se contó desde las tarjetas cuando aún iba a ⏱ Horas pasa también al contador de la tarea
insert into public.tareas_tiempo (id, tarea_id, persona, inicio, fin, segundos, en_curso)
select 'h_' || (val->>'id'), val->>'tarea', val->>'persona', (val->>'inicio')::timestamptz, (val->>'fin')::timestamptz,
       coalesce((val->>'segundos')::numeric, 0)::int, false
from public.audit_progress
where key like 'horas|%' and val ? 'tarea' and exists (select 1 from public.tareas_equipo t where t.id = val->>'tarea')
on conflict (id) do nothing;
