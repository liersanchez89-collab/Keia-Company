-- Mis gastos: pégalo entero en Supabase → SQL Editor → Run. Se puede ejecutar más de una vez.
-- Úsalo en un proyecto de Supabase propio, no en el de KEIA.

create table if not exists public.movimientos (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  cuenta_id   text not null,               -- cuenta del banco, 'manual' o 'importado'
  ref         text not null,               -- identifica el movimiento dentro de la cuenta (evita duplicados)
  fecha       date not null,
  centimos    bigint not null,             -- negativo = gasto
  moneda      text not null default 'EUR',
  comercio    text not null default '',
  concepto    text not null default '',
  mcc         text,                        -- tipo de comercio según la tarjeta (ISO 18245)
  pendiente   boolean not null default false,
  sync_id     uuid,
  categoria   text,                        -- solo si la has elegido tú; si no, la calcula la app
  nota        text not null default '',
  creado      timestamptz not null default now(),
  unique (user_id, cuenta_id, ref)
);
create index if not exists movimientos_fecha on public.movimientos (user_id, fecha desc);

create table if not exists public.reglas (
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  patron    text not null,
  categoria text not null,
  primary key (user_id, patron)
);

create table if not exists public.presupuestos (
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  categoria text not null,
  centimos  bigint not null check (centimos > 0),
  primary key (user_id, categoria)
);

-- Permisos con el banco. El navegador NO puede leerla (sin políticas): solo el servidor.
create table if not exists public.conexiones (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  banco        text not null,
  pais         text not null,
  estado       text not null default 'pendiente' check (estado in ('pendiente','activa','caducada')),
  state        text unique,
  session_id   text,
  valido_hasta timestamptz,
  error        text,
  creado       timestamptz not null default now()
);

create table if not exists public.cuentas (
  user_id     uuid not null references auth.users(id) on delete cascade,
  id          text not null,
  conexion_id uuid references public.conexiones(id) on delete set null,
  uid         text,
  nombre      text not null,
  tipo        text,
  moneda      text,
  saldo       bigint,
  ultima_sync timestamptz,
  primary key (user_id, id)
);

alter table public.movimientos  enable row level security;
alter table public.reglas       enable row level security;
alter table public.presupuestos enable row level security;
alter table public.conexiones   enable row level security;
alter table public.cuentas      enable row level security;

drop policy if exists "lo mio" on public.movimientos;
create policy "lo mio" on public.movimientos for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "lo mio" on public.reglas;
create policy "lo mio" on public.reglas for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "lo mio" on public.presupuestos;
create policy "lo mio" on public.presupuestos for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "ver lo mio" on public.cuentas;
create policy "ver lo mio" on public.cuentas for select to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.movimientos, public.reglas, public.presupuestos, public.conexiones, public.cuentas from anon, authenticated;
grant select, insert, update, delete on public.movimientos, public.reglas, public.presupuestos to authenticated;
grant select on public.cuentas to authenticated;
grant all on public.movimientos, public.reglas, public.presupuestos, public.conexiones, public.cuentas to service_role;
