# EduCloud - Bucket Storage

Aplikasi web Bucket Storage untuk UAS Cloud Computing. Frontend Vite/JavaScript, deployment Vercel, database dan object storage Supabase.

## Isi project
- 5 bucket awal: Akademik, Dosen, Materi, Administrasi, Arsip
- Tambah bucket dan folder
- Upload banyak file (maksimum 4 MB per file pada demo ini)
- Cari file berdasarkan nama
- Unduh dan hapus file

## Persiapan
1. Buat project Supabase.
2. Buka SQL Editor, jalankan semua isi `supabase/schema.sql`.
3. Salin Project URL dan anon/public key dari Project Settings > API.
4. Di Vercel Project Settings > Environment Variables, buat:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Redeploy project.

## Lokal
`npm install` lalu `npm run dev`.

## Catatan keamanan
Versi tugas ini memakai kebijakan demo publik tanpa login agar mudah diuji. Jangan unggah dokumen pribadi/rahasia. Siapa pun yang mengetahui URL dapat mengelola data demo.
