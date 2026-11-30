// ============================================================
// types/index.ts — Semua definisi tipe TypeScript untuk PIPHT RENT
// ============================================================
// Penjelasan untuk pemula:
// "Type" di TypeScript = aturan bentuk data.
// Misal: tipe HTUnit bilang "objek HT harus punya id, nama_model, harga_per_hari, dst."
// Kalau kamu salah tulis nama field, TypeScript langsung kasih error — ini mencegah bug!
// ============================================================

// ─────────────────────────────────────────
// TIPE: User (pengguna / customer / admin)
// ─────────────────────────────────────────
export type UserRole = 'customer' | 'admin'

export type User = {
  id: string
  email: string
  nama_lengkap: string
  no_whatsapp: string | null
  role: UserRole
  created_at: string
}

// ─────────────────────────────────────────
// TIPE: HT Unit (produk utama)
// ─────────────────────────────────────────
export type KategoriHT = 'ht_analog' | 'ht_digital' | 'ht_longrange'
export type KondisiHT = 'baru' | 'baik' | 'cukup'

export type SpesifikasiHT = {
  jangkauan?: string      // contoh: "5 km"
  baterai?: string        // contoh: "16 jam"
  channel?: number        // contoh: 16
  waterproof?: boolean
  frekuensi?: string      // contoh: "UHF 400-470 MHz"
  berat?: string          // contoh: "270 gram"
  dimensi?: string        // contoh: "12.5 x 5.8 x 3.2 cm"
  [key: string]: unknown  // field spesifikasi tambahan lainnya
}

export type HTUnit = {
  id: string
  nama_model: string
  merk: string
  kategori: KategoriHT
  deskripsi: string | null
  spesifikasi: SpesifikasiHT
  foto_url: string[]       // array foto (bisa lebih dari 1)
  harga_per_hari: number   // dalam rupiah
  stok_total: number
  kondisi: KondisiHT
  is_aktif: boolean
  created_at: string
  updated_at: string
  // Field tambahan saat data diambil dengan kalkulasi ketersediaan
  stok_tersedia?: number
}

// ─────────────────────────────────────────
// TIPE: Aksesoris
// ─────────────────────────────────────────
export type Aksesoris = {
  id: string
  nama: string
  deskripsi: string | null
  foto_url: string | null
  harga_per_hari: number
  stok_total: number
  is_aktif: boolean
  created_at: string
}

// ─────────────────────────────────────────
// TIPE: Paket (bundling HT + aksesoris)
// ─────────────────────────────────────────
export type PaketItem = {
  id: string
  paket_id: string
  ht_unit_id: string | null
  aksesoris_id: string | null
  kuantitas: number
  // Data join untuk ditampilkan
  ht_unit?: HTUnit
  aksesoris?: Aksesoris
}

export type Paket = {
  id: string
  nama_paket: string
  deskripsi: string | null
  foto_url: string | null
  harga_per_hari: number
  is_aktif: boolean
  created_at: string
  // Data join
  paket_item?: PaketItem[]
}

// ─────────────────────────────────────────
// TIPE: Booking
// ─────────────────────────────────────────
export type StatusBooking = 'pending' | 'dikonfirmasi' | 'diambil' | 'selesai' | 'dibatalkan'
export type StatusPayment = 'unpaid' | 'paid' | 'expired' | 'refunded'

export type Booking = {
  id: string
  user_id: string | null
  kode_booking: string         // contoh: "HT-20241130-001"

  // Data customer
  nama_pemesan: string
  no_whatsapp: string
  lokasi_event: string
  catatan: string

  // Waktu rental
  tanggal_mulai: string        // format: "YYYY-MM-DD"
  tanggal_selesai: string      // format: "YYYY-MM-DD"
  total_hari: number

  // Status
  status: StatusBooking
  total_harga: number

  // Payment
  payment_status: StatusPayment
  payment_method: string | null
  payment_id: string | null
  payment_url: string | null
  paid_at: string | null

  created_at: string
  updated_at: string

  // Data join
  booking_item?: BookingItem[]
  user?: User
}

export type BookingItem = {
  id: string
  booking_id: string
  ht_unit_id: string | null
  paket_id: string | null
  kuantitas: number
  harga_saat_booking: number   // snapshot harga saat transaksi
  subtotal: number

  // Data join
  ht_unit?: HTUnit
  paket?: Paket
}

// ─────────────────────────────────────────
// TIPE: Form input dari customer
// ─────────────────────────────────────────

// Data yang diisi customer saat booking
export type FormDataCustomer = {
  nama_pemesan: string
  no_whatsapp: string
  lokasi_event: string
  catatan: string
}

// Item yang dipilih customer (sebelum jadi booking)
export type ItemPesanan = {
  tipe: 'ht_unit' | 'paket'
  id: string                   // id HT atau id paket
  nama: string
  kuantitas: number
  harga_per_hari: number
  // Data objek lengkap (untuk tampilan)
  ht_unit?: HTUnit
  paket?: Paket
}

// Kalkulasi harga yang ditampilkan real-time
export type KalkulasiHarga = {
  items: Array<{
    nama: string
    kuantitas: number
    harga_per_hari: number
    total_hari: number
    subtotal: number
  }>
  total_hari: number
  total_harga: number
}

// ─────────────────────────────────────────
// TIPE: Response dari API
// ─────────────────────────────────────────
export type APIResponse<T = unknown> = {
  success: boolean
  data?: T
  error?: string
  message?: string
}

// Response dari cek ketersediaan
export type HasilCekKetersediaan = {
  ht_unit_id: string
  tanggal_mulai: string
  tanggal_selesai: string
  stok_total: number
  unit_terpakai: number
  stok_tersedia: number
  tersedia: boolean           // true jika stok_tersedia >= kuantitas yang diminta
}
