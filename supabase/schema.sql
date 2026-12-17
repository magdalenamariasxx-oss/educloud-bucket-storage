-- Jalankan seluruh SQL ini di Supabase > SQL Editor.
create table if not exists public.buckets (
  id text primary key,
  name text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.folders (
  id uuid primary key default gen_random_uuid(),
  bucket_id text not null references public.buckets(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.files (
  id uuid primary key default gen_random_uuid(),
  bucket_id text not null references public.buckets(id) on delete cascade,
  folder_id uuid references public.folders(id) on delete set null,
  folder_name text,
  name text not null,
  size bigint not null default 0,
  storage_path text not null,
  created_at timestamptz not null default now()
);
alter table public.buckets enable row level security;
alter table public.folders enable row level security;
alter table public.files enable row level security;
-- Untuk demo UAS tanpa login: akses publik. Jangan gunakan untuk file pribadi/rahasia.
create policy "public read buckets" on public.buckets for select to anon using (true);
create policy "public insert buckets" on public.buckets for insert to anon with check (true);
create policy "public read folders" on public.folders for select to anon using (true);
create policy "public insert folders" on public.folders for insert to anon with check (true);
create policy "public read files" on public.files for select to anon using (true);
create policy "public insert files" on public.files for insert to anon with check (true);
create policy "public delete files" on public.files for delete to anon using (true);
insert into public.buckets(id,name) values
('bucket-akademik','Akademik'),('bucket-dosen','Dosen'),('bucket-materi','Materi'),
('bucket-administrasi','Administrasi'),('bucket-arsip','Arsip')
on conflict (id) do nothing;
insert into storage.buckets(id,name,public,file_size_limit)
values ('educloud-files','educloud-files',false,4194304)
on conflict (id) do nothing;
create policy "public upload educloud" on storage.objects for insert to anon with check (bucket_id='educloud-files');
create policy "public read educloud" on storage.objects for select to anon using (bucket_id='educloud-files');
create policy "public delete educloud" on storage.objects for delete to anon using (bucket_id='educloud-files');
