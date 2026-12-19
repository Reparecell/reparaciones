-- ===== Base de datos para el seguimiento de reparaciones =====
-- Pégalo completo en Supabase > SQL Editor > New query > Run.

create table if not exists public.ordenes (
  id           uuid primary key default gen_random_uuid(),
  folio        text not null unique,
  token        text not null unique,           -- código secreto que va dentro del QR
  cliente      text not null,
  telefono     text not null,
  equipo       text not null,
  falla        text,
  accesorios   text,
  estado       text not null default 'recibido'
               check (estado in ('recibido','diagnostico','esperando_pieza','reparando','listo','entregado')),
  nota_cliente text,
  costo        numeric,
  anticipo     numeric,
  historial    jsonb not null default '[]'::jsonb,
  creado       timestamptz not null default now(),
  actualizado  timestamptz not null default now()
);

-- Guarda automáticamente cada cambio de estado con su fecha
create or replace function public.ordenes_historial() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.historial := jsonb_build_array(jsonb_build_object('estado', new.estado, 'fecha', now()));
  elsif new.estado is distinct from old.estado then
    new.historial := coalesce(old.historial, '[]'::jsonb) || jsonb_build_object('estado', new.estado, 'fecha', now());
  end if;
  new.actualizado := now();
  return new;
end $$;

drop trigger if exists trg_ordenes_historial on public.ordenes;
create trigger trg_ordenes_historial before insert or update on public.ordenes
for each row execute function public.ordenes_historial();

-- Seguridad: solo los correos que estén en la tabla "personal" pueden ver y editar órdenes
create table if not exists public.personal (email text primary key);
alter table public.personal enable row level security;

create or replace function public.es_personal() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.personal p where lower(p.email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
revoke all on function public.es_personal() from public;
grant execute on function public.es_personal() to authenticated;

alter table public.ordenes enable row level security;
drop policy if exists "personal del taller" on public.ordenes;
create policy "personal del taller" on public.ordenes
  for all to authenticated using (public.es_personal()) with check (public.es_personal());

-- Para dar acceso a alguien del taller:
-- insert into public.personal (email) values ('correo@ejemplo.com');

-- Consulta para clientes: solo devuelve SU orden si el folio coincide con
-- los últimos 4 dígitos del celular, o con el código secreto del QR.
-- No expone el teléfono completo ni el nombre completo.
create or replace function public.consultar_orden(p_folio text, p_tel text, p_token text)
returns table (folio text, equipo text, estado text, nota_cliente text, costo numeric, anticipo numeric,
               creado timestamptz, actualizado timestamptz, historial jsonb, nombre text)
language sql security definer set search_path = public as $$
  select o.folio, o.equipo, o.estado, o.nota_cliente, o.costo, o.anticipo,
         o.creado, o.actualizado, o.historial, split_part(trim(o.cliente), ' ', 1)
  from public.ordenes o
  where upper(o.folio) = upper(trim(p_folio))
    and (
      (coalesce(p_token, '') <> '' and o.token = p_token)
      or (length(regexp_replace(coalesce(p_tel, ''), '\D', '', 'g')) >= 4
          and right(regexp_replace(o.telefono, '\D', '', 'g'), 4) = right(regexp_replace(p_tel, '\D', '', 'g'), 4))
    )
  limit 1;
$$;

revoke all on function public.consultar_orden(text, text, text) from public;
grant execute on function public.consultar_orden(text, text, text) to anon, authenticated;
-- Funciones nuevas: técnico, garantía, fotos, firmas, inventario
alter table public.ordenes
  add column if not exists tecnico text,
  add column if not exists garantia_dias integer not null default 30,
  add column if not exists fotos jsonb not null default '[]'::jsonb,
  add column if not exists firma_recibe text,
  add column if not exists firma_entrega text,
  add column if not exists entregado_en timestamptz;

create or replace function public.ordenes_historial() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.historial := jsonb_build_array(jsonb_build_object('estado', new.estado, 'fecha', now()));
    if new.estado = 'entregado' then new.entregado_en := now(); end if;
  elsif new.estado is distinct from old.estado then
    new.historial := coalesce(old.historial, '[]'::jsonb) || jsonb_build_object('estado', new.estado, 'fecha', now());
    if new.estado = 'entregado' then new.entregado_en := now();
    elsif old.estado = 'entregado' then new.entregado_en := null; end if;
  end if;
  new.actualizado := now();
  return new;
end $$;

create or replace function public.consultar_orden_v2(p_folio text, p_tel text, p_token text)
returns table (folio text, equipo text, estado text, nota_cliente text, costo numeric, anticipo numeric,
               creado timestamptz, actualizado timestamptz, historial jsonb, nombre text,
               garantia_dias integer, entregado_en timestamptz)
language sql security definer set search_path = public as $$
  select o.folio, o.equipo, o.estado, o.nota_cliente, o.costo, o.anticipo,
         o.creado, o.actualizado, o.historial, split_part(trim(o.cliente), ' ', 1),
         o.garantia_dias, o.entregado_en
  from public.ordenes o
  where upper(o.folio) = upper(trim(p_folio))
    and (
      (coalesce(p_token, '') <> '' and o.token = p_token)
      or (length(regexp_replace(coalesce(p_tel, ''), '\D', '', 'g')) >= 4
          and right(regexp_replace(o.telefono, '\D', '', 'g'), 4) = right(regexp_replace(p_tel, '\D', '', 'g'), 4))
    )
  limit 1;
$$;
revoke all on function public.consultar_orden_v2(text, text, text) from public;
grant execute on function public.consultar_orden_v2(text, text, text) to anon, authenticated;

create table if not exists public.refacciones (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  cantidad integer not null default 0 check (cantidad >= 0),
  minimo integer not null default 1 check (minimo >= 0),
  costo numeric,
  creado timestamptz not null default now()
);
alter table public.refacciones enable row level security;
create policy "personal refacciones" on public.refacciones
  for all to authenticated using (public.es_personal()) with check (public.es_personal());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('evidencias', 'evidencias', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "personal lee evidencias" on storage.objects for select to authenticated
  using (bucket_id = 'evidencias' and public.es_personal());
create policy "personal sube evidencias" on storage.objects for insert to authenticated
  with check (bucket_id = 'evidencias' and public.es_personal());
create policy "personal borra evidencias" on storage.objects for delete to authenticated
  using (bucket_id = 'evidencias' and public.es_personal());

-- ===== Notificaciones push (ver función Edge "notificar") =====
-- Las llaves VAPID y el secreto del trigger se guardan en public.config_privada (no van en el repositorio).
create extension if not exists pg_net with schema extensions;
create table if not exists public.config_privada (clave text primary key, valor text not null);
alter table public.config_privada enable row level security;
create table if not exists public.push_subs (
  id uuid primary key default gen_random_uuid(),
  orden_id uuid not null references public.ordenes(id) on delete cascade,
  endpoint text not null, p256dh text not null, auth text not null,
  creado timestamptz not null default now(), unique (orden_id, endpoint)
);
alter table public.push_subs enable row level security;
-- Funciones: consultar_orden_v3, suscribir_push, desuscribir_push, ordenes_avisar (trigger) y bucket público "publico".
