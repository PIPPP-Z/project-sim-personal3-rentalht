// ============================================================
// lib/database.types.ts — Tipe struktur database Supabase (ERD Baru)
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
      profiles: {
        Row: {
          id: string
          full_name: string | null
          phone_number: string | null
          role: 'customer' | 'admin' | null
          created_at: string | null
        }
        Insert: {
          id: string
          full_name?: string | null
          phone_number?: string | null
          role?: 'customer' | 'admin' | null
          created_at?: string | null
        }
        Update: {
          id?: string
          full_name?: string | null
          phone_number?: string | null
          role?: 'customer' | 'admin' | null
          created_at?: string | null
        }
        Relationships: []
      }
      pelanggan: {
        Row: {
          id_pelanggan: string
          user_id: string | null
          nama_pelanggan: string
          kartu_identitas: string | null
          nomor_kontak: string
          created_at: string | null
        }
        Insert: {
          id_pelanggan?: string
          user_id?: string | null
          nama_pelanggan: string
          kartu_identitas?: string | null
          nomor_kontak: string
          created_at?: string | null
        }
        Update: {
          id_pelanggan?: string
          user_id?: string | null
          nama_pelanggan?: string
          kartu_identitas?: string | null
          nomor_kontak?: string
          created_at?: string | null
        }
        Relationships: []
      }
      marketing: {
        Row: {
          id_kampanye: string
          nama_kampanye: string
          platform_promosi: string | null
          jenis_kampanye: string | null
          biaya_anggaran: number
          tanggal_mulai: string | null
          tanggal_selesai: string | null
          created_at: string | null
        }
        Insert: {
          id_kampanye?: string
          nama_kampanye: string
          platform_promosi?: string | null
          jenis_kampanye?: string | null
          biaya_anggaran?: number
          tanggal_mulai?: string | null
          tanggal_selesai?: string | null
          created_at?: string | null
        }
        Update: {
          id_kampanye?: string
          nama_kampanye?: string
          platform_promosi?: string | null
          jenis_kampanye?: string | null
          biaya_anggaran?: number
          tanggal_mulai?: string | null
          tanggal_selesai?: string | null
          created_at?: string | null
        }
        Relationships: []
      }
      perangkat_ht: {
        Row: {
          id_perangkat: string
          model_seri: string
          tipe_frekuensi: string | null
          tarif_perhari: number
          tahun_unit: number | null
          stok_tersedia: number
          deskripsi: string | null
          image_url: string | null
          created_at: string | null
        }
        Insert: {
          id_perangkat?: string
          model_seri: string
          tipe_frekuensi?: string | null
          tarif_perhari: number
          tahun_unit?: number | null
          stok_tersedia?: number
          deskripsi?: string | null
          image_url?: string | null
          created_at?: string | null
        }
        Update: {
          id_perangkat?: string
          model_seri?: string
          tipe_frekuensi?: string | null
          tarif_perhari?: number
          tahun_unit?: number | null
          stok_tersedia?: number
          deskripsi?: string | null
          image_url?: string | null
          created_at?: string | null
        }
        Relationships: []
      }
      penyewaan: {
        Row: {
          id_penyewaan: string
          kode_penyewaan: string | null
          tanggal_sewa: string
          tanggal_kembali: string
          total_biaya: number
          mode_transaksi: string
          status_transaksi: 'pending' | 'confirmed' | 'ongoing' | 'completed' | 'cancelled'
          id_pelanggan: string
          id_kampanye: string | null
          lokasi_event: string | null
          catatan: string | null
          created_at: string | null
        }
        Insert: {
          id_penyewaan?: string
          kode_penyewaan?: string | null
          tanggal_sewa: string
          tanggal_kembali: string
          total_biaya?: number
          mode_transaksi?: string
          status_transaksi?: 'pending' | 'confirmed' | 'ongoing' | 'completed' | 'cancelled'
          id_pelanggan: string
          id_kampanye?: string | null
          lokasi_event?: string | null
          catatan?: string | null
          created_at?: string | null
        }
        Update: {
          id_penyewaan?: string
          kode_penyewaan?: string | null
          tanggal_sewa?: string
          tanggal_kembali?: string
          total_biaya?: number
          mode_transaksi?: string
          status_transaksi?: 'pending' | 'confirmed' | 'ongoing' | 'completed' | 'cancelled'
          id_pelanggan?: string
          id_kampanye?: string | null
          lokasi_event?: string | null
          catatan?: string | null
          created_at?: string | null
        }
        Relationships: []
      }
      detail_penyewaan: {
        Row: {
          id_detail: string
          jumlah_unit: number
          subtotal: number
          id_penyewaan: string
          id_perangkat: string
          created_at: string | null
        }
        Insert: {
          id_detail?: string
          jumlah_unit: number
          subtotal: number
          id_penyewaan: string
          id_perangkat: string
          created_at?: string | null
        }
        Update: {
          id_detail?: string
          jumlah_unit?: number
          subtotal?: number
          id_penyewaan?: string
          id_perangkat?: string
          created_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      cek_ketersediaan_ht: {
        Args: {
          p_ht_unit_id: string
          p_tanggal_mulai: string
          p_tanggal_selesai: string
          p_booking_id_exclude?: string | null
        }
        Returns: number
      }
      generate_kode_booking: {
        Args: Record<string, never>
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}