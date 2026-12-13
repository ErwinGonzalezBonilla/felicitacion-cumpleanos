-- =====================================================================
-- Felicitación de cumpleaños · esquema inicial
-- Se puede pegar ENTERO en Supabase → SQL Editor → Run.
-- Es re-ejecutable: no borra datos ni duplica nada si se lanza otra vez.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Tablas
-- ---------------------------------------------------------------------

-- Usuarios con permiso para editar (se añaden a mano desde el SQL Editor).
create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- La felicitación (una sola fila, garantizado por la columna "singleton").
create table if not exists public.greetings (
  id            uuid primary key default gen_random_uuid(),
  singleton     boolean not null default true,
  honoree_name  text not null default '',
  title         text not null default '',
  cover_message text not null default '',
  letter        text not null default '',
  final_message text not null default '',
  author_name   text not null default '',
  is_published  boolean not null default false,
  updated_at    timestamptz not null default now(),
  constraint greetings_singleton_unique unique (singleton),
  constraint greetings_singleton_true check (singleton)
);

-- Fotos de la galería.
create table if not exists public.photos (
  id           uuid primary key default gen_random_uuid(),
  greeting_id  uuid not null references public.greetings (id) on delete cascade,
  storage_path text not null unique,
  caption      text not null default '',
  position     integer not null default 0,
  created_at   timestamptz not null default now()
);

create index if not exists photos_greeting_position_idx
  on public.photos (greeting_id, position);

-- Foto destacada (se añade después porque depende de "photos").
alter table public.greetings
  add column if not exists featured_photo_id uuid
  references public.photos (id) on delete set null;

-- ---------------------------------------------------------------------
-- 2. updated_at automático
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists greetings_set_updated_at on public.greetings;
create trigger greetings_set_updated_at
  before update on public.greetings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 3. Fila inicial (textos vacíos, oculta)
-- ---------------------------------------------------------------------
insert into public.greetings (singleton)
values (true)
on conflict (singleton) do nothing;

-- ---------------------------------------------------------------------
-- 4. ¿El usuario actual es administrador?
-- ---------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins a where a.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------
-- 5. Permisos de tabla + Row Level Security
-- ---------------------------------------------------------------------
alter table public.admins    enable row level security;
alter table public.greetings enable row level security;
alter table public.photos    enable row level security;

revoke all on public.admins from anon, authenticated;
grant select on public.admins to authenticated;

grant select on public.greetings, public.photos to anon;
grant select, insert, update, delete on public.greetings, public.photos to authenticated;

-- admins: cada usuario solo ve su propia fila; nadie escribe desde el cliente.
drop policy if exists "admins_select_own" on public.admins;
create policy "admins_select_own" on public.admins
  for select to authenticated
  using (user_id = (select auth.uid()));

-- greetings: lectura pública solo si está publicada; todo si eres admin.
drop policy if exists "greetings_public_read" on public.greetings;
create policy "greetings_public_read" on public.greetings
  for select to anon, authenticated
  using (is_published);

drop policy if exists "greetings_admin_all" on public.greetings;
create policy "greetings_admin_all" on public.greetings
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- photos: lectura pública solo si su felicitación está publicada; todo si eres admin.
drop policy if exists "photos_public_read" on public.photos;
create policy "photos_public_read" on public.photos
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.greetings g
      where g.id = photos.greeting_id and g.is_published
    )
  );

drop policy if exists "photos_admin_all" on public.photos;
create policy "photos_admin_all" on public.photos
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- ---------------------------------------------------------------------
-- 6. Storage: bucket "photos"
--    Público para LEER por URL directa (nombres UUID, no adivinables).
--    Sin política SELECT para anon → nadie puede LISTAR el bucket.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Solo admins pueden ver el listado (lo necesita Storage para borrar), subir, cambiar y borrar.
drop policy if exists "photos_bucket_admin_select" on storage.objects;
create policy "photos_bucket_admin_select" on storage.objects
  for select to authenticated
  using (bucket_id = 'photos' and (select public.is_admin()));

drop policy if exists "photos_bucket_admin_insert" on storage.objects;
create policy "photos_bucket_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'photos' and (select public.is_admin()));

drop policy if exists "photos_bucket_admin_update" on storage.objects;
create policy "photos_bucket_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'photos' and (select public.is_admin()))
  with check (bucket_id = 'photos' and (select public.is_admin()));

drop policy if exists "photos_bucket_admin_delete" on storage.objects;
create policy "photos_bucket_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'photos' and (select public.is_admin()));

-- ---------------------------------------------------------------------
-- 7. Dar permisos al administrador (ejecutar DESPUÉS de crear su usuario
--    en Authentication → Users). Cambia el correo:
--
-- insert into public.admins (user_id)
-- select id from auth.users where email = 'CORREO_DE_MI_HERMANO'
-- on conflict do nothing;
-- ---------------------------------------------------------------------
