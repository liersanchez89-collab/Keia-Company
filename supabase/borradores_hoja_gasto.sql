-- 30/11/2026: borradores de hojas de gasto.
-- Cada miembro puede guardar su hoja durante el mes sin enviarla. Al pulsar "Generar y enviar"
-- se crea la solicitud (pendiente) para que la líder financiera la apruebe y el borrador se borra.
create table if not exists public.borradores_hoja_gasto (
  id bigserial primary key,
  autor text not null default public.mi_nombre(),
  datos jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.borradores_hoja_gasto enable row level security;

-- Cada uno ve y gestiona solo sus borradores (los admin, todos)
drop policy if exists "ver mis borradores" on public.borradores_hoja_gasto;
create policy "ver mis borradores" on public.borradores_hoja_gasto for select
  using (es_miembro() and (autor = mi_nombre() or es_admin()));
drop policy if exists "crear mi borrador" on public.borradores_hoja_gasto;
create policy "crear mi borrador" on public.borradores_hoja_gasto for insert
  with check (es_miembro() and mi_nombre() is not null and autor = mi_nombre());
drop policy if exists "editar mi borrador" on public.borradores_hoja_gasto;
create policy "editar mi borrador" on public.borradores_hoja_gasto for update
  using (es_miembro() and (autor = mi_nombre() or es_admin()))
  with check (es_miembro() and (autor = mi_nombre() or es_admin()));
drop policy if exists "borrar mi borrador" on public.borradores_hoja_gasto;
create policy "borrar mi borrador" on public.borradores_hoja_gasto for delete
  using (es_miembro() and (autor = mi_nombre() or es_admin()));
