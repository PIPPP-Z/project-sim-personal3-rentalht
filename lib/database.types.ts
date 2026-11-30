// ============================================================
// lib/database.types.ts — Tipe otomatis dari struktur database Supabase
// ============================================================
// Penjelasan untuk pemula:
// File ini memberi tahu TypeScript tentang bentuk tabel di Supabase.
// Idealnya di-generate otomatis dengan perintah:
//   npx supabase gen types typescript --project-id <id_project_mu>
// Tapi untuk awal, kita buat manual dulu sesuai schema.sql kita.
// ============================================================

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          nama_lengkap: string
          no_whatsapp: string | null
          role: string
          created_at: string
        }
        Insert: {
          id: string
          email: string
          nama_lengkap: string
          no_whatsapp?: string | null
          role?: string
          created_at?: string
        }
        Update: {
          id?: string
          email?: string
          nama_lengkap?: string
          no_whatsapp?: string | null
          role?: string
          created_at?: string
        }
      }
      ht_unit: {
        Row: {
          id: string
          nama_model: string
          merk: string
          kategori: string
          deskripsi: string | null
          spesifikasi: Json
          foto_url: string[]
          harga_per_hari: number
          stok_total: number
          kondisi: string
          is_aktif: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          nama_model: string
          merk: string
          kategori?: string
          deskripsi?: string | null
          spesifikasi?: Json
          foto_url?: string[]
          harga_per_hari: number
          stok_total: number
          kondisi?: string
          is_aktif?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          nama_model?: string
          merk?: string
          kategori?: string
          deskripsi?: string | null
          spesifikasi?: Json
          foto_url?: string[]
          harga_per_hari?: number
          stok_total?: number
          kondisi?: string
          is_aktif?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      aksesoris: {
        Row: {
          id: string
          nama: string
          deskripsi: string | null
          foto_url: string | null
          harga_per_hari: number
          stok_total: number
          is_aktif: boolean
          created_at: string
        }
        Insert: {
          id?: string
          nama: string
          deskripsi?: string | null
          foto_url?: string | null
          harga_per_hari?: number
          stok_total?: number
          is_aktif?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          nama?: string
          deskripsi?: string | null
          foto_url?: string | null
          harga_per_hari?: number
          stok_total?: number
          is_aktif?: boolean
          created_at?: string
        }
      }
      paket: {
        Row: {
          id: string
          nama_paket: string
          deskripsi: string | null
          foto_url: string | null
          harga_per_hari: number
          is_aktif: boolean
          created_at: string
        }
        Insert: {
          id?: string
          nama_paket: string
          deskripsi?: string | null
          foto_url?: string | null
          harga_per_hari: number
          is_aktif?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          nama_paket?: string
          deskripsi?: string | null
          foto_url?: string | null
          harga_per_hari?: number
          is_aktif?: boolean
          created_at?: string
        }
      }
      paket_item: {
        Row: {
          id: string
          paket_id: string
          ht_unit_id: string | null
          aksesoris_id: string | null
          kuantitas: number
        }
        Insert: {
          id?: string
          paket_id: string
          ht_unit_id?: string | null
          aksesoris_id?: string | null
          kuantitas?: number
        }
        Update: {
          id?: string
          paket_id?: string
          ht_unit_id?: string | null
          aksesoris_id?: string | null
          kuantitas?: number
        }
      }
      booking: {
        Row: {
          id: string
          user_id: string | null
          kode_booking: string
          nama_pemesan: string
          no_whatsapp: string
          lokasi_event: string
          catatan: string
          tanggal_mulai: string
          tanggal_selesai: string
          total_hari: number
          status: string
          total_harga: number
          payment_status: string
          payment_method: string | null
          payment_id: string | null
          payment_url: string | null
          paid_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id?: string | null
          kode_booking: string
          nama_pemesan: string
          no_whatsapp: string
          lokasi_event: string
          catatan?: string
          tanggal_mulai: string
          tanggal_selesai: string
          total_hari: number
          status?: string
          total_harga: number
          payment_status?: string
          payment_method?: string | null
          payment_id?: string | null
          payment_url?: string | null
          paid_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string | null
          kode_booking?: string
          nama_pemesan?: string
          no_whatsapp?: string
          lokasi_event?: string
          catatan?: string
          tanggal_mulai?: string
          tanggal_selesai?: string
          total_hari?: number
          status?: string
          total_harga?: number
          payment_status?: string
          payment_method?: string | null
          payment_id?: string | null
          payment_url?: string | null
          paid_at?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      booking_item: {
        Row: {
          id: string
          booking_id: string
          ht_unit_id: string | null
          paket_id: string | null
          kuantitas: number
          harga_saat_booking: number
          subtotal: number
        }
        Insert: {
          id?: string
          booking_id: string
          ht_unit_id?: string | null
          paket_id?: string | null
          kuantitas: number
          harga_saat_booking: number
          subtotal: number
        }
        Update: {
          id?: string
          booking_id?: string
          ht_unit_id?: string | null
          paket_id?: string | null
          kuantitas?: number
          harga_saat_booking?: number
          subtotal?: number
        }
      }
    }
    Functions: {
      cek_ketersediaan_ht: {
        Args: {
          p_ht_unit_id: string
          p_tanggal_mulai: string
          p_tanggal_selesai: string
          p_booking_id_exclude?: string
        }
        Returns: number
      }
      generate_kode_booking: {
        Args: Record<string, never>
        Returns: string
      }
    }
  }
}
