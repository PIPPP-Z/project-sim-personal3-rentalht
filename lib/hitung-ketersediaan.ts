// ============================================================
// lib/hitung-ketersediaan.ts — Logika cek stok HT
// ============================================================
// Penjelasan untuk pemula:
// File ini berisi fungsi untuk bertanya ke database:
// "Di tanggal ini, berapa unit HT yang masih tersedia?"
//
// Ini adalah bagian PALING KRITIS dari sistem booking.
// Fungsi ini dipanggil dari 2 tempat:
// 1. Halaman detail HT (saat user pilih tanggal) — untuk tampilan real-time
// 2. API submit booking — validasi terakhir sebelum disimpan
// ============================================================

import { createServerClient } from './supabase'

// ─────────────────────────────────────────
// CEK KETERSEDIAAN 1 UNIT HT
// Memanggil SQL Function yang sudah dibuat di schema.sql
// ─────────────────────────────────────────
export async function cekKetersediaanHT(params: {
  htUnitId: string
  tanggalMulai: string    // format: "YYYY-MM-DD"
  tanggalSelesai: string  // format: "YYYY-MM-DD"
  bookingIdExclude?: string // untuk edit booking (kecualikan booking yang sedang diedit)
}): Promise<{
  stokTersedia: number
  tersedia: boolean
  error?: string
}> {
  try {
    const supabase = await createServerClient();

    // Panggil SQL Function cek_ketersediaan_ht yang sudah kita buat di Supabase
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any).rpc("cek_ketersediaan_ht", {
      p_ht_unit_id: params.htUnitId,
      p_tanggal_mulai: params.tanggalMulai,
      p_tanggal_selesai: params.tanggalSelesai,
      p_booking_id_exclude: params.bookingIdExclude ?? null,
    });

    if (error) {
      console.error("Error cek ketersediaan:", error);
      return { stokTersedia: 0, tersedia: false, error: error.message };
    }

    const stokTersedia = data as number;
    return {
      stokTersedia,
      tersedia: stokTersedia > 0,
    };
  } catch (err) {
    console.error('Error tidak terduga:', err)
    return { stokTersedia: 0, tersedia: false, error: 'Terjadi kesalahan sistem' }
  }
}

// ─────────────────────────────────────────
// VALIDASI BOOKING SEBELUM SUBMIT
// Cek semua item dalam pesanan apakah stoknya mencukupi
// ─────────────────────────────────────────
export async function validasiKetersediaanBooking(params: {
  items: Array<{
    htUnitId: string
    kuantitas: number
    namaModel: string
  }>
  tanggalMulai: string
  tanggalSelesai: string
}): Promise<{
  valid: boolean
  errors: string[]
}> {
  const errors: string[] = []

  // Cek satu per satu setiap HT yang dipesan
  for (const item of params.items) {
    const hasil = await cekKetersediaanHT({
      htUnitId: item.htUnitId,
      tanggalMulai: params.tanggalMulai,
      tanggalSelesai: params.tanggalSelesai,
    })

    if (hasil.error) {
      errors.push(`Gagal cek stok ${item.namaModel}: ${hasil.error}`)
      continue
    }

    if (hasil.stokTersedia < item.kuantitas) {
      errors.push(
        `${item.namaModel}: stok tersedia hanya ${hasil.stokTersedia} unit, kamu memesan ${item.kuantitas} unit`
      )
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

// ─────────────────────────────────────────
// GENERATE KODE BOOKING UNIK
// Memanggil SQL Function generate_kode_booking
// ─────────────────────────────────────────
export async function generateKodeBooking(): Promise<string> {
  const supabase = await createServerClient()

  const { data, error } = await supabase.rpc('generate_kode_booking')

  if (error || !data) {
    // Fallback: generate manual jika SQL function gagal
    const now = new Date()
    const tanggalStr = now.toISOString().slice(0, 10).replace(/-/g, '')
    const random = Math.floor(Math.random() * 999).toString().padStart(3, '0')
    return `HT-${tanggalStr}-${random}`
  }

  return data as string
}


