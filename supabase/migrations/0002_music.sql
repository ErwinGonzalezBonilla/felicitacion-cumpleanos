-- =====================================================================
-- Felicitación de cumpleaños · música de fondo opcional
-- No borra datos. Re-ejecutable.
-- =====================================================================

-- 1. Ruta del archivo de música (null = sin música).
alter table public.greetings
  add column if not exists music_path text;

-- 2. Bucket "audio": público para escuchar por URL directa (nombres UUID),
--    15 MB, solo mp3 / m4a / aac. Sin SELECT para anon → no se puede listar.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'audio', 'audio', true, 15728640,
  array['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a', 'audio/m4a', 'audio/aac', 'audio/x-aac']
)
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 3. Mismas reglas que "photos": solo administradores ven el listado, suben, cambian y borran.
drop policy if exists "audio_bucket_admin_select" on storage.objects;
create policy "audio_bucket_admin_select" on storage.objects
  for select to authenticated
  using (bucket_id = 'audio' and (select public.is_admin()));

drop policy if exists "audio_bucket_admin_insert" on storage.objects;
create policy "audio_bucket_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'audio' and (select public.is_admin()));

drop policy if exists "audio_bucket_admin_update" on storage.objects;
create policy "audio_bucket_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'audio' and (select public.is_admin()))
  with check (bucket_id = 'audio' and (select public.is_admin()));

drop policy if exists "audio_bucket_admin_delete" on storage.objects;
create policy "audio_bucket_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'audio' and (select public.is_admin()));
