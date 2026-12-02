'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Navbar from '@/components/customer/Navbar'
import Footer from '@/components/customer/Footer'
import { createClient } from '@/lib/supabase-browser'

interface DetailPenyewaanItem {
  id_detail: string
  jumlah_unit: number
  subtotal: number
  id_perangkat: string
  perangkat_ht?: {
    id_perangkat?: string
    model_seri?: string | null
    tipe_frekuensi?: string | null
  } | null
}

interface PenyewaanRow {
  id_penyewaan: string
  kode_penyewaan: string | null
  tanggal_sewa: string
  tanggal_kembali: string
  total_biaya: number
  mode_transaksi: string | null
  status_transaksi: string | null
  lokasi_event: string | null
  catatan: string | null
  created_at?: string | null
  pelanggan?: {
    nama_pelanggan?: string | null
    nomor_kontak?: string | null
  } | null
  detail_penyewaan?: DetailPenyewaanItem[] | null
}

function formatTanggalIndo(dateStr: string): string {
  if (!dateStr) return '-'
  const d = new Date(`${dateStr}T00:00:00`)
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function getStatusBadge(status: string | null) {
  const normalized = (status || 'pending').toLowerCase()

  if (normalized === 'confirmed' || normalized === 'ongoing') {
    return {
      label: normalized === 'ongoing' ? 'Sedang Berjalan' : 'Dikonfirmasi',
      className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    }
  }
  if (normalized === 'completed') {
    return {
      label: 'Selesai',
      className: 'bg-[#173D2D]/10 text-[#173D2D] border-[#173D2D]/20',
    }
  }
  if (normalized === 'cancelled') {
    return {
      label: 'Dibatalkan',
      className: 'bg-red-50 text-red-700 border-red-200',
    }
  }
  return {
    label: 'Menunggu Konfirmasi',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  }
}

export default function BookingSayaPage() {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])

  const [bookings, setBookings] = useState<PenyewaanRow[]>([])
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [loading, setLoading] = useState(true)
  const [cancellingId, setCancellingId] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [infoMsg, setInfoMsg] = useState<string | null>(null)

  async function loadMyBookings() {
    setLoading(true)
    setErrorMsg(null)

    const { data: authData } = await supabase.auth.getUser()
    const user = authData.user

    if (!user) {
      router.push('/login?next=%2Fbooking-saya')
      return
    }

    // 1. Cari id_pelanggan milik user yang sedang login
    const { data: pelangganList, error: pelangganError } = await supabase
      .from('pelanggan')
      .select('id_pelanggan')
      .eq('user_id', user.id)

    if (pelangganError) {
      setErrorMsg(pelangganError.message || 'Gagal memuat profil pelanggan.')
      setBookings([])
      setLoading(false)
      return
    }

    const pelangganRows = (pelangganList as unknown as { id_pelanggan: string }[] | null) ?? []
    const pelangganIds = pelangganRows.map((p) => p.id_pelanggan)

    if (pelangganIds.length === 0) {
      setBookings([])
      setLoading(false)
      return
    }

    // 2. Ambil data penyewaan + detail perangkat_ht
    const { data, error } = await supabase
      .from('penyewaan')
      .select(`
        id_penyewaan,
        kode_penyewaan,
        tanggal_sewa,
        tanggal_kembali,
        total_biaya,
        mode_transaksi,
        status_transaksi,
        lokasi_event,
        catatan,
        created_at,
        pelanggan (
          nama_pelanggan,
          nomor_kontak
        ),
        detail_penyewaan (
          id_detail,
          jumlah_unit,
          subtotal,
          id_perangkat,
          perangkat_ht (
            id_perangkat,
            model_seri,
            tipe_frekuensi
          )
        )
      `)
      .in('id_pelanggan', pelangganIds)
      .order('tanggal_sewa', { ascending: false })

    if (error) {
      setErrorMsg(error.message || 'Gagal memuat riwayat booking Anda.')
      setBookings([])
    } else {
      setBookings((data as unknown as PenyewaanRow[] | null) ?? [])
    }

    setLoading(false)
  }

  useEffect(() => {
    loadMyBookings()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleCancelBooking(penyewaanId: string) {
    setCancellingId(penyewaanId)
    setErrorMsg(null)
    setInfoMsg(null)

    const { error } = await supabase
      .from('penyewaan')
      .update({ status_transaksi: 'cancelled' } as never)
      .eq('id_penyewaan', penyewaanId)

    if (error) {
      setErrorMsg(error.message || 'Tidak dapat membatalkan booking ini.')
    } else {
      setInfoMsg('Status booking berhasil diperbarui menjadi dibatalkan.')
      setBookings((prev) =>
        prev.map((item) =>
          item.id_penyewaan === penyewaanId
            ? { ...item, status_transaksi: 'cancelled' }
            : item
        )
      )
    }

    setCancellingId(null)
  }

  const filteredBookings = useMemo(() => {
    if (statusFilter === 'ALL') return bookings
    return bookings.filter(
      (b) => (b.status_transaksi || 'pending').toLowerCase() === statusFilter
    )
  }, [bookings, statusFilter])

  const ringkasan = useMemo(() => {
    const total = bookings.length
    const aktif = bookings.filter((b) => {
      const st = (b.status_transaksi || 'pending').toLowerCase()
      return st === 'pending' || st === 'confirmed' || st === 'ongoing'
    }).length
    const selesai = bookings.filter((b) => {
      const st = (b.status_transaksi || '').toLowerCase()
      return st === 'completed'
    }).length
    return { total, aktif, selesai }
  }, [bookings])

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F6F4] text-gray-900">
      <Navbar />

      <main className="flex-1">
        {/* Header Hero */}
        <section className="relative overflow-hidden bg-[#173D2D] text-white py-12 sm:py-16">
          <div
            className="pointer-events-none absolute -top-20 -right-20 w-80 h-80 rounded-full bg-[#FF791A]/15 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold tracking-wide text-orange-300 mb-4">
                <span className="w-2 h-2 rounded-full bg-[#FF791A]" />
                RIWAYAT &amp; STATUS SEWA
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
                Booking Saya
              </h1>
              <p className="mt-2 text-sm sm:text-base text-white/80 max-w-2xl">
                Pantau jadwal pemakaian unit Handy Talky, kode booking, estimasi
                biaya, dan status verifikasi pesanan event Anda.
              </p>
            </div>

            <Link
              href="/booking"
              className="inline-flex items-center justify-center rounded-lg bg-[#FF791A] hover:bg-[#E5650B] text-white font-semibold px-5 py-3 text-sm transition-colors shrink-0"
            >
              + Buat Booking Baru
            </Link>
          </div>
        </section>

        {/* Konten Utama */}
        <section className="py-10 sm:py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            {/* Ringkasan Singkat */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl border border-gray-200/80 p-5 shadow-xs">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Total Pesanan
                </p>
                <p className="mt-1 text-2xl font-bold text-[#173D2D]">
                  {ringkasan.total} Booking
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-gray-200/80 p-5 shadow-xs">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Sedang Berjalan / Menunggu
                </p>
                <p className="mt-1 text-2xl font-bold text-[#FF791A]">
                  {ringkasan.aktif} Booking
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-gray-200/80 p-5 shadow-xs">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Selesai
                </p>
                <p className="mt-1 text-2xl font-bold text-gray-900">
                  {ringkasan.selesai} Booking
                </p>
              </div>
            </div>

            {/* Filter Tab */}
            <div className="bg-white rounded-2xl border border-gray-200/80 p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {[
                  { key: 'ALL', label: 'Semua' },
                  { key: 'pending', label: 'Menunggu Konfirmasi' },
                  { key: 'confirmed', label: 'Dikonfirmasi' },
                  { key: 'ongoing', label: 'Sedang Berjalan' },
                  { key: 'completed', label: 'Selesai' },
                  { key: 'cancelled', label: 'Dibatalkan' },
                ].map((tab) => {
                  const active = statusFilter === tab.key
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setStatusFilter(tab.key)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#173D2D] text-white'
                          : 'bg-[#F5F6F4] text-gray-700 hover:bg-gray-200/70'
                      }`}
                    >
                      {tab.label}
                    </button>
                  )
                })}
              </div>

              <button
                type="button"
                onClick={loadMyBookings}
                className="text-xs font-semibold text-[#173D2D] hover:text-[#FF791A] transition-colors cursor-pointer"
              >
                Muat Ulang Data
              </button>
            </div>

            {errorMsg && (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
                {errorMsg}
              </div>
            )}

            {infoMsg && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-800">
                {infoMsg}
              </div>
            )}

            {/* Daftar Booking */}
            {loading ? (
              <div className="space-y-4">
                {[1, 2].map((n) => (
                  <div
                    key={n}
                    className="h-44 rounded-2xl bg-white border border-gray-200/80 p-6 animate-pulse"
                  />
                ))}
              </div>
            ) : filteredBookings.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-200/80 p-10 text-center space-y-3 shadow-xs">
                <p className="text-base font-bold text-[#173D2D]">
                  Belum ada data booking
                </p>
                <p className="text-sm text-gray-600 max-w-md mx-auto">
                  Anda belum memiliki riwayat pemesanan unit Handy Talky pada filter
                  status ini.
                </p>
                <div className="pt-2">
                  <Link
                    href="/katalog"
                    className="inline-flex items-center justify-center rounded-lg bg-[#FF791A] hover:bg-[#E5650B] text-white text-sm font-semibold px-5 py-2.5 transition-colors"
                  >
                    Jelajahi Katalog HT
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {filteredBookings.map((item) => {
                  const badge = getStatusBadge(item.status_transaksi)
                  const isPending =
                    (item.status_transaksi || 'pending').toLowerCase() === 'pending'

                  const details = item.detail_penyewaan ?? []
                  const firstDetail = details[0]
                  const unitTitle =
                    details.length > 1
                      ? `${firstDetail?.perangkat_ht?.model_seri || 'Unit HT'} (+${details.length - 1} tipe lainnya)`
                      : firstDetail?.perangkat_ht?.model_seri || 'Unit Handy Talky'
                  const unitFreq =
                    firstDetail?.perangkat_ht?.tipe_frekuensi || 'UHF/VHF'
                  const totalUnits = details.reduce(
                    (sum, d) => sum + Number(d.jumlah_unit || 0),
                    0
                  )

                  return (
                    <article
                      key={item.id_penyewaan}
                      className="bg-white rounded-2xl border border-gray-200/80 p-6 shadow-xs hover:shadow-md transition-shadow"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-gray-100">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#173D2D] bg-[#173D2D]/10 px-3 py-1 rounded-full">
                              {item.kode_penyewaan ||
                                item.id_penyewaan.slice(0, 8).toUpperCase()}
                            </span>
                            <span
                              className={`text-xs font-semibold px-3 py-1 rounded-full border ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <h2 className="text-xl font-bold text-gray-900 pt-1">
                            {unitTitle}{' '}
                            <span className="text-sm font-medium text-gray-500">
                              ({unitFreq})
                            </span>
                          </h2>
                        </div>

                        <div className="lg:text-right">
                          <p className="text-xs text-gray-500">Total Estimasi Sewa</p>
                          <p className="text-xl font-bold text-[#173D2D]">
                            Rp {Number(item.total_biaya).toLocaleString('id-ID')}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 py-4 text-sm">
                        <div>
                          <p className="text-xs text-gray-500">Jadwal Sewa</p>
                          <p className="font-semibold text-gray-900 mt-0.5">
                            {formatTanggalIndo(item.tanggal_sewa)} –{' '}
                            {formatTanggalIndo(item.tanggal_kembali)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">Jumlah Unit</p>
                          <p className="font-semibold text-gray-900 mt-0.5">
                            {totalUnits} Unit
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">Pemesan &amp; WA</p>
                          <p className="font-semibold text-gray-900 mt-0.5">
                            {item.pelanggan?.nama_pelanggan || '-'}
                          </p>
                          <p className="text-xs text-gray-600">
                            {item.pelanggan?.nomor_kontak || '-'}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">Lokasi Event</p>
                          <p className="font-semibold text-gray-900 mt-0.5">
                            {item.lokasi_event || '-'}
                          </p>
                        </div>
                      </div>

                      {details.length > 1 && (
                        <div className="rounded-xl bg-[#F5F6F4] px-4 py-3 text-xs text-gray-700 mb-4 space-y-1">
                          <p className="font-semibold text-gray-900">
                            Rincian Perangkat:
                          </p>
                          {details.map((d) => (
                            <div
                              key={d.id_detail}
                              className="flex justify-between gap-2"
                            >
                              <span>
                                • {d.perangkat_ht?.model_seri || 'Unit HT'} ({d.jumlah_unit}{' '}
                                unit)
                              </span>
                              <span className="font-medium">
                                Rp {Number(d.subtotal).toLocaleString('id-ID')}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {item.catatan && (
                        <div className="rounded-xl bg-[#F5F6F4] px-4 py-2.5 text-xs text-gray-700 mb-4">
                          <span className="font-semibold">Catatan:</span>{' '}
                          {item.catatan}
                        </div>
                      )}

                      <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                        {firstDetail?.id_perangkat ? (
                          <Link
                            href={`/ht/${firstDetail.id_perangkat}`}
                            className="text-xs sm:text-sm font-semibold text-[#173D2D] hover:text-[#FF791A] transition-colors"
                          >
                            Lihat Detail Unit →
                          </Link>
                        ) : (
                          <span />
                        )}

                        {isPending && (
                          <button
                            type="button"
                            disabled={cancellingId === item.id_penyewaan}
                            onClick={() => handleCancelBooking(item.id_penyewaan)}
                            className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 disabled:opacity-60 text-red-700 text-xs font-semibold px-4 py-2 transition-colors cursor-pointer"
                          >
                            {cancellingId === item.id_penyewaan
                              ? 'Membatalkan...'
                              : 'Batalkan Booking'}
                          </button>
                        )}
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}