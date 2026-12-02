# 📻 PIPHT RENT — Project Roadmap & Progress Checklist

> **Dokumen ini adalah acuan resmi pengerjaan project PIPHT RENT** dari tahap awal hingga siap produksi.
> Setiap tahap dikerjakan satu per satu: **Implementasi → Test → Review → Lanjut**.

---

## Ringkasan Project

| Item | Detail |
|---|---|
| **Brand** | PIPHT RENT |
| **Bisnis** | Rental Handy Talky (HT) khusus kebutuhan event |
| **Target Customer** | Event Organizer, wedding organizer, panitia konser, pameran, corporate event, dan operasional lapangan |
| **Produk** | 2 jenis produk HT (+ opsi paket/aksesoris bila tersedia) |
| **Tech Stack** | Next.js App Router, TypeScript, Tailwind CSS, Supabase, Vercel |
| **Payment Gateway** | Wajib terintegrasi (dikerjakan pada Tahap 7) |

---

## Status Progress Saat Ini

| Tahap | Nama Tahap | Status |
|---|---|---|
| **Tahap 1** | Setup Project & Pondasi Awal | ✅ Selesai |
| **Tahap 2** | UI Homepage Customer | 🔍 Selesai (Menunggu Review User) |
| **Tahap 3** | Database & Backend | ⬜ Belum Dikerjakan |
| **Tahap 4** | Katalog Dinamis | ⬜ Belum Dikerjakan |
| **Tahap 5** | Booking Engine | ⬜ Belum Dikerjakan |
| **Tahap 6** | Customer Authentication | ⬜ Belum Dikerjakan |
| **Tahap 7** | Checkout & Payment | ⬜ Belum Dikerjakan |
| **Tahap 8** | Admin Dashboard | ⬜ Belum Dikerjakan |
| **Tahap 9** | Notifications | ⬜ Belum Dikerjakan |
| **Tahap 10** | Testing & Security | ⬜ Belum Dikerjakan |
| **Tahap 11** | Deployment | ⬜ Belum Dikerjakan |
| **Tahap 12** | Final QA | ⬜ Belum Dikerjakan |

---

## Aturan Penting Pengerjaan

1. Jangan implementasikan semua tahap sekaligus.
2. Gunakan roadmap ini sebagai checklist project yang diperbarui setiap tahap selesai.
3. Implementasikan satu tahap, test, review bersama, baru lanjut ke tahap berikutnya.
4. Jelaskan setiap perubahan kode dengan bahasa sederhana untuk pemula.
5. Jangan mengubah kode yang sudah berhasil tanpa alasan yang jelas.
6. Jangan mengarang harga, spesifikasi, kontak, atau kebijakan bisnis.
7. Payment gateway harus benar-benar terintegrasi ketika Tahap 7 dikerjakan, bukan sekadar tombol dummy.
8. Sistem booking wajib mencegah double booking melalui validasi backend/database, bukan frontend saja.
9. Prioritaskan customer flow sampai booking benar-benar tersimpan sebelum membuat fitur admin yang kompleks.
10. Berikan laporan progress dan checklist yang dapat diperbarui di setiap akhir tahap.

---

## Checklist Tahap Sebelumnya

### TAHAP 1 — SETUP PROJECT & PONDASI AWAL ✅
- [x] Inisialisasi Next.js App Router + TypeScript + Tailwind CSS
- [x] Install dependensi Supabase (`@supabase/supabase-js`, `@supabase/ssr`)
- [x] Struktur folder `app/`, `components/`, `lib/`, `types/`, `supabase/`
- [x] File koneksi Supabase (`lib/supabase.ts`) & route guard (`proxy.ts`) aman jika `.env.local` belum diisi
- [x] Template `.env.example` & panduan setup Supabase (`supabase/PANDUAN_SETUP.md`)

### TAHAP 2 — UI HOMEPAGE CUSTOMER 🔍 *(Menunggu Review)*
- [x] Navbar (Logo PIPHT RENT, menu Home, Katalog HT, Cara Sewa, Kontak, CTA Booking Sekarang)
- [x] Hero section dengan headline kuat & visual placeholder HT
- [x] Section Keunggulan (4 poin utama)
- [x] Section Produk Unggulan (tepat 2 tipe HT placeholder tanpa mengarang spek/harga aktual)
- [x] Section Cara Booking (4 langkah)
- [x] Section CTA Booking
- [x] Footer dengan info brand & kontak placeholder
- [x] Fix prerendering copyright tahun statis `2026` di `Footer.tsx`

---

## Roadmap Pengerjaan Lanjutan (Tahap 3 – 12)

### TAHAP 3 — DATABASE & BACKEND
- [ ] Setup Supabase (project aktif + `.env.local` terisi)
- [ ] Database schema dan relasi
- [ ] RLS policies (Row Level Security)
- [ ] Server-side Supabase client
- [ ] CRUD produk
- [ ] Data customer
- [ ] Data booking
- [ ] Booking items
- [ ] Data pembayaran
- [ ] Validasi server-side

### TAHAP 4 — KATALOG DINAMIS
- [ ] Produk berasal dari database
- [ ] Search
- [ ] Filter
- [ ] Detail produk
- [ ] Harga dan ketersediaan
- [ ] Admin dapat mengelola produk

### TAHAP 5 — BOOKING ENGINE
- [ ] Kalender tanggal rental
- [ ] Tanggal mulai dan selesai
- [ ] Quantity
- [ ] Kalkulasi durasi dan harga
- [ ] Cek ketersediaan stok
- [ ] Pencegahan double booking
- [ ] Validasi stok secara atomic di database/server
- [ ] Booking expiration jika booking belum dibayar
- [ ] Cancellation flow

### TAHAP 6 — CUSTOMER AUTHENTICATION
- [ ] Register
- [ ] Login
- [ ] Logout
- [ ] Session
- [ ] Profile
- [ ] My bookings
- [ ] Booking history
- [ ] Status booking
- [ ] Protected customer routes

### TAHAP 7 — CHECKOUT & PAYMENT
- [ ] Checkout
- [ ] Ringkasan order
- [ ] DP atau pembayaran penuh
- [ ] Integrasi payment gateway Indonesia
- [ ] Sandbox/testing terlebih dahulu
- [ ] Webhook verification
- [ ] Idempotency
- [ ] Payment status (`failed`, `pending`, `paid`, `refunded`)
- [ ] Jangan pernah mempercayai status pembayaran hanya dari frontend

### TAHAP 8 — ADMIN DASHBOARD
- [ ] Protected admin routes
- [ ] Role admin
- [ ] Dashboard statistik
- [ ] CRUD produk
- [ ] Manajemen stok
- [ ] Kondisi unit
- [ ] Maintenance
- [ ] Booking management
- [ ] Pembayaran
- [ ] Pengambilan
- [ ] Pengembalian
- [ ] Kerusakan dan denda jika diperlukan

### TAHAP 9 — NOTIFICATIONS
- [ ] Booking confirmation
- [ ] Payment status
- [ ] Reminder rental
- [ ] Pengembalian
- [ ] Email dan WhatsApp jika provider tersedia
- [ ] Jangan membuat integrasi palsu

### TAHAP 10 — TESTING & SECURITY
- [ ] Customer flow end-to-end
- [ ] Stok
- [ ] Double booking
- [ ] Pembayaran
- [ ] Authentication
- [ ] Authorization
- [ ] RLS
- [ ] Validation
- [ ] Error handling
- [ ] Responsive
- [ ] Security review

### TAHAP 11 — DEPLOYMENT
- [ ] Git
- [ ] GitHub
- [ ] Vercel
- [ ] Production Supabase
- [ ] Environment variables
- [ ] Domain
- [ ] Production build
- [ ] Deployment verification

### TAHAP 12 — FINAL QA
- [ ] Simulasi customer dari katalog sampai booking selesai
- [ ] Simulasi admin
- [ ] Uji payment sandbox
- [ ] Uji cancellation
- [ ] Uji stok
- [ ] Fix bugs
- [ ] Dokumentasi penggunaan customer dan admin
