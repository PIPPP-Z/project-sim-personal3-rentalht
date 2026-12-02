# PIPHT RENT — Panduan Setup Supabase (Langkah demi Langkah)

Dokumen ini menjelaskan cara menyiapkan database Supabase untuk project PIPHT RENT.
Ikuti langkah-langkah ini dengan urutan yang benar.

---

## LANGKAH 1: Buat Akun & Project Supabase

1. Buka https://supabase.com
2. Klik **"Start your project"** → daftar dengan akun GitHub atau email
3. Setelah masuk, klik **"New project"**
4. Isi form:
   - **Organization**: pilih akun kamu
   - **Name**: `pipht-rent`
   - **Database Password**: buat password yang kuat, **catat password ini!**
   - **Region**: pilih `Southeast Asia (Singapore)`
5. Klik **"Create new project"**
6. Tunggu sekitar 1-2 menit sampai project siap

---

## LANGKAH 2: Ambil API Keys

1. Di Supabase Dashboard, klik **Settings** (ikon gear di sidebar kiri)
2. Pilih **API**
3. Catat dua nilai ini:
   - **Project URL** → contoh: `https://abcdefghij.supabase.co`
   - **anon public** key → string panjang yang dimulai dengan `eyJ...`
   - **service_role** key → string panjang lainnya (**RAHASIA, jangan share!**)

---

## LANGKAH 3: Buat File .env.local

1. Di VS Code, buka folder project `rental_outdoor`
2. Lihat ada file `.env.example`
3. **Duplikat / salin** file tersebut
4. Rename salinannya menjadi `.env.local` (perhatikan ada titik di depan!)
5. Isi nilainya dengan data dari Langkah 2:

```
NEXT_PUBLIC_SUPABASE_URL=https://abcdefghij.supabase.co   ← ganti dengan URL-mu
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...                       ← ganti dengan anon key-mu
SUPABASE_SERVICE_ROLE_KEY=eyJ...                           ← ganti dengan service role key-mu
```

> ⚠️ **PENTING**: File `.env.local` sudah ada di `.gitignore` — tidak akan ter-upload ke GitHub. Ini untuk melindungi keamanan data.

---

## LANGKAH 4: Jalankan SQL Schema di Supabase

1. Di Supabase Dashboard, klik **SQL Editor** di sidebar kiri
2. Klik **"New query"**
3. Buka file `supabase/schema.sql` di VS Code
4. **Copy SEMUA** isinya (Ctrl+A → Ctrl+C)
5. **Paste** di SQL Editor Supabase
6. Klik tombol **"Run"** (atau tekan Ctrl+Enter)
7. Tunggu sampai muncul pesan sukses

**Yang akan dibuat:**
- 7 tabel (users, ht_unit, aksesoris, paket, paket_item, booking, booking_item)
- 3 SQL Function (cek_ketersediaan_ht, generate_kode_booking, update_updated_at)
- Row Level Security (RLS) untuk keamanan data
- Data dummy: 2 model HT + 2 paket event

---

## LANGKAH 5: Verifikasi Database Berhasil Dibuat

1. Di Supabase Dashboard, klik **Table Editor** di sidebar kiri
2. Pastikan kamu melihat semua tabel ini:
   - ✅ users
   - ✅ ht_unit
   - ✅ aksesoris
   - ✅ paket
   - ✅ paket_item
   - ✅ booking
   - ✅ booking_item
3. Klik tabel `ht_unit` → pastikan ada 2 baris data HT (Motorola XT660 dan Kenwood TK-3000)
4. Klik tabel `paket` → pastikan ada 2 baris (Paket Event Basic dan Paket Event Pro)

---

## LANGKAH 6: Setup Supabase Auth

1. Di Supabase Dashboard, klik **Authentication** di sidebar kiri
2. Klik **Providers**
3. Pastikan **Email** sudah enabled (default sudah on)
4. Klik **URL Configuration**
5. Isi **Site URL**: `http://localhost:3000` (untuk development)
6. Di **Redirect URLs**, tambahkan: `http://localhost:3000/**`
7. Klik **Save**

---

## LANGKAH 7: Buat User Admin Pertama

Setelah website bisa dijalankan, kita perlu buat 1 akun admin:

1. Daftar akun baru lewat website (halaman `/login`)
2. Setelah berhasil daftar, buka Supabase → **SQL Editor**
3. Jalankan query ini (ganti `email_admin_kamu@gmail.com` dengan email yang kamu daftarkan):

```sql
UPDATE users
SET role = 'admin'
WHERE email = 'email_admin_kamu@gmail.com';
```

4. Sekarang akun tersebut bisa mengakses halaman `/admin`

---

## Troubleshooting (Jika Ada Error)

### Error: "relation users does not exist"
→ Schema belum dijalankan. Ulangi Langkah 4.

### Error: "Invalid API key"
→ API key di `.env.local` salah. Periksa lagi dari Supabase Settings → API.

### Error: "Failed to fetch"
→ URL Supabase salah, atau file `.env.local` belum dibuat.

### Tabel ada tapi kosong
→ Bagian INSERT data dummy di schema.sql mungkin gagal.
   Coba jalankan hanya bagian INSERT-nya di SQL Editor.
