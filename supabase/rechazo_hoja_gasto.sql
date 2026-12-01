-- 01/12/2026: la líder financiera escribe el motivo al rechazar una hoja de gastos,
-- y quien la envió puede corregirla y volver a enviarla (vuelve a "pendiente", la misma solicitud).
alter table public.solicitudes_hoja_gasto add column if not exists motivo_rechazo text;
alter table public.solicitudes_hoja_gasto add column if not exists rechazada_at timestamptz;
alter table public.solicitudes_hoja_gasto add column if not exists reenviada_at timestamptz;
alter table public.solicitudes_hoja_gasto add column if not exists autor text default public.mi_nombre();

-- Reenviar una hoja rechazada: solo quien la envió (o finanzas/admin), y solo si está rechazada.
create or replace function public.reenviar_hoja_gasto(p_id bigint, p_datos text, p_nombre_archivo text)
returns boolean
language plpgsql
security definer
set search_path to 'public'
as $$
declare r public.solicitudes_hoja_gasto;
begin
  select * into r from public.solicitudes_hoja_gasto where id = p_id for update;
  if not found then raise exception 'No existe la hoja'; end if;
  if r.estado <> 'rechazada' then raise exception 'Solo se pueden reenviar hojas rechazadas'; end if;
  if not (public.es_finanzas()
          or (public.mi_nombre() is not null
              and public.mi_nombre() = coalesce(r.autor, (r.datos::json->>'nombre')))) then
    raise exception 'Solo quien envió la hoja puede corregirla';
  end if;
  update public.solicitudes_hoja_gasto
     set datos = p_datos, nombre_archivo = coalesce(p_nombre_archivo, nombre_archivo),
         estado = 'pendiente', reenviada_at = now()
   where id = p_id;
  return true;
end $$;
revoke all on function public.reenviar_hoja_gasto(bigint, text, text) from public, anon;
grant execute on function public.reenviar_hoja_gasto(bigint, text, text) to authenticated;
