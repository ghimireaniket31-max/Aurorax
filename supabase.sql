-- Run this in Supabase Dashboard > SQL Editor.
-- Create a public bucket with a 20 MB per-object limit.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('aurorax-pastes', 'aurorax-pastes', true, 20971520, null)
on conflict (id) do update
set public = true, file_size_limit = 20971520;

-- Guest uploads: anyone with the public anon key can upload.
-- Public bucket reads are available through Supabase public object URLs.
create policy "Anyone can upload AuroraX files"
on storage.objects for insert
to anon, authenticated
with check (bucket_id = 'aurorax-pastes');

-- Optional: allow users to delete only if you later add ownership/auth.
-- Deliberately no public update/delete policy is created.
