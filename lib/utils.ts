// ============================================================
// lib/utils.ts — Fungsi-fungsi pembantu (helper)
// ============================================================
// Penjelasan untuk pemula:
// File ini berisi fungsi kecil yang sering dipakai di banyak tempat.
// Daripada menulis logika yang sama berulang-ulang, kita simpan di sini
// dan tinggal import saat dibutuhkan.
// ============================================================

// ─────────────────────────────────────────
// FORMAT RUPIAH
// Input : 75000
// Output: "Rp75.000"
// ─────────────────────────────────────────
export function formatRupiah(angka: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(angka)
}

// ─────────────────────────────────────────
// FORMAT TANGGAL
// Input : "2024-11-30"
// Output: "30 November 2024"
// ─────────────────────────────────────────
export function formatTanggal(tanggal: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(tanggal))
}

// ─────────────────────────────────────────
// HITUNG TOTAL HARI
// Input : tanggal_mulai="2024-12-01", tanggal_selesai="2024-12-04"
// Output: 3 (hari)
// Catatan: 1 Des s/d 4 Des = 3 hari rental
// ─────────────────────────────────────────
export function hitungTotalHari(tanggalMulai: string, tanggalSelesai: string): number {
  const mulai = new Date(tanggalMulai)
  const selesai = new Date(tanggalSelesai)
  const selisihMs = selesai.getTime() - mulai.getTime()
  const selisihHari = Math.ceil(selisihMs / (1000 * 60 * 60 * 24))
  return Math.max(selisihHari, 0)
}

// ─────────────────────────────────────────
// HITUNG SUBTOTAL
// hargaPerHari × kuantitas × totalHari
// ─────────────────────────────────────────
export function hitungSubtotal(
  hargaPerHari: number,
  kuantitas: number,
  totalHari: number
): number {
  return hargaPerHari * kuantitas * totalHari
}

// ─────────────────────────────────────────
// FORMAT TANGGAL KE FORMAT INPUT DATE (YYYY-MM-DD)
// Dipakai untuk mengisi default value input type="date"
// ─────────────────────────────────────────
export function formatTanggalInput(date: Date): string {
  const tahun = date.getFullYear()
  const bulan = String(date.getMonth() + 1).padStart(2, '0')
  const hari = String(date.getDate()).padStart(2, '0')
  return `${tahun}-${bulan}-${hari}`
}

// ─────────────────────────────────────────
// TANGGAL HARI INI (untuk default min date)
// Output: "2024-11-30"
// ─────────────────────────────────────────
export function getTanggalHariIni(): string {
  return formatTanggalInput(new Date())
}

// ─────────────────────────────────────────
// CEK APAKAH DUA RENTANG TANGGAL OVERLAP
// Dipakai untuk validasi frontend
// ─────────────────────────────────────────
export function isTanggalOverlap(
  mulai1: string, selesai1: string,
  mulai2: string, selesai2: string
): boolean {
  return mulai1 < selesai2 && selesai1 > mulai2
}

// ─────────────────────────────────────────
// LABEL KATEGORI HT (untuk tampilan)
// ─────────────────────────────────────────
export function labelKategoriHT(kategori: string): string {
  const labels: Record<string, string> = {
    ht_analog: 'HT Analog',
    ht_digital: 'HT Digital',
    ht_longrange: 'HT Long Range',
  }
  return labels[kategori] ?? kategori
}

// ─────────────────────────────────────────
// LABEL & WARNA STATUS BOOKING
// ─────────────────────────────────────────
export function getStatusBookingConfig(status: string) {
  const configs: Record<string, { label: string; warna: string; warnaText: string }> = {
    pending: {
      label: 'Menunggu Konfirmasi',
      warna: 'bg-yellow-100',
      warnaText: 'text-yellow-800',
    },
    dikonfirmasi: {
      label: 'Dikonfirmasi',
      warna: 'bg-blue-100',
      warnaText: 'text-blue-800',
    },
    diambil: {
      label: 'Sedang Digunakan',
      warna: 'bg-orange-100',
      warnaText: 'text-orange-800',
    },
    selesai: {
      label: 'Selesai',
      warna: 'bg-green-100',
      warnaText: 'text-green-800',
    },
    dibatalkan: {
      label: 'Dibatalkan',
      warna: 'bg-red-100',
      warnaText: 'text-red-800',
    },
  }
  return configs[status] ?? { label: status, warna: 'bg-gray-100', warnaText: 'text-gray-800' }
}

// ─────────────────────────────────────────
// LABEL & WARNA STATUS PEMBAYARAN
// ─────────────────────────────────────────
export function getStatusPaymentConfig(status: string) {
  const configs: Record<string, { label: string; warna: string; warnaText: string }> = {
    unpaid: {
      label: 'Belum Dibayar',
      warna: 'bg-red-100',
      warnaText: 'text-red-700',
    },
    paid: {
      label: 'Lunas',
      warna: 'bg-green-100',
      warnaText: 'text-green-700',
    },
    expired: {
      label: 'Kedaluwarsa',
      warna: 'bg-gray-100',
      warnaText: 'text-gray-600',
    },
    refunded: {
      label: 'Dana Dikembalikan',
      warna: 'bg-purple-100',
      warnaText: 'text-purple-700',
    },
  }
  return configs[status] ?? { label: status, warna: 'bg-gray-100', warnaText: 'text-gray-600' }
}

// ─────────────────────────────────────────
// GENERATE PLACEHOLDER FOTO HT
// Dipakai saat HT tidak punya foto
// ─────────────────────────────────────────
export function getFotoHTUrl(fotoUrl: string[] | null | undefined): string {
  if (fotoUrl && fotoUrl.length > 0 && fotoUrl[0]) {
    return fotoUrl[0]
  }
  return '/images/ht-placeholder.png'
}

// ─────────────────────────────────────────
// NOMOR WA: Format untuk link WhatsApp
// Input : "08123456789"
// Output: "628123456789"
// ─────────────────────────────────────────
export function formatNomorWA(nomor: string): string {
  const bersih = nomor.replace(/\D/g, '') // hapus semua non-angka
  if (bersih.startsWith('0')) {
    return '62' + bersih.slice(1)
  }
  if (bersih.startsWith('62')) {
    return bersih
  }
  return '62' + bersih
}

export function buatLinkWA(nomor: string, pesan?: string): string {
  const nomorFormatted = formatNomorWA(nomor)
  const pesanEncoded = pesan ? encodeURIComponent(pesan) : ''
  return `https://wa.me/${nomorFormatted}${pesanEncoded ? '?text=' + pesanEncoded : ''}`
}
