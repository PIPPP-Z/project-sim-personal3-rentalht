'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'

import Navbar from '@/components/customer/Navbar'
import Footer from '@/components/customer/Footer'
import HTVisualPlaceholder from '@/components/customer/HTVisualPlaceholder'
import { createClient } from '@/lib/supabase-browser'

interface PerangkatHtDetail {
  id_perangkat: string
  model_seri: string
  tipe_frekuensi: string | null
  tarif_perhari: number
  stok_tersedia: number
  deskripsi: string | null
}

function getTodayDateInput(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getDefaultEndDateInput(): string {
  const now = new Date()
  now.setDate(now.getDate() + 2)
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function hitungDurasiHari(start: string, end: string): number {
  if (!start || !end) return 0
  const s = new Date(`${start}T00:00:00`)
  const e = new Date(`${end}T00:00:00`)
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) {
    return 0
  }
  return Math.max(1, Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1)
}

export default function HtDetailClient({ id: unitId }: { id: string }) {
  const supabase = useMemo(() => createClient(), [])

  const [unit, setUnit] = useState<PerangkatHtDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const [startDate, setStartDate] = useState(getTodayDateInput)
  const [endDate, setEndDate] = useState(getDefaultEndDateInput)
  const [quantity, setQuantity] = useState(1)
  const [availableStock, setAvailableStock] = useState<number>(0)
  const [checkingStock, setCheckingStock] = useState(false)

  // 1. Ambil data unit berdasarkan id_perangkat
  useEffect(() => {
    if (!unitId) return
    let active = true

    async function fetchUnit() {
      setLoading(true)
      setErrorMsg(null)
      setNotFound(false)

      const { data, error } = await supabase
        .from('perangkat_ht')
        .select(
          'id_perangkat, model_seri, tipe_frekuensi, tarif_perhari, stok_tersedia, deskripsi'
        )
        .eq('id_perangkat', unitId)
        .single()

      if (!active) return

      if (error || !data) {
        setNotFound(true)
        setUnit(null)
      } else {
        const detail = data as PerangkatHtDetail
        setUnit(detail)
        setAvailableStock(detail.stok_tersedia)
      }

      setLoading(false)
    }

    fetchUnit()
    return () => {
      active = false
    }
  }, [unitId, supabase])

  // 2. Cek stok tersedia berdasarkan rentang tanggal
  useEffect(() => {
    if (!unit) return

    const durasi = hitungDurasiHari(startDate, endDate)
    if (durasi <= 0) {
      setAvailableStock(0)
      return
    }

    let active = true

    async function checkAvailability() {
      setCheckingStock(true)
      const { data, error } = await supabase.rpc('cek_ketersediaan_ht', {
        p_ht_unit_id: unit!.id_perangkat,
        p_tanggal_mulai: startDate,
        p_tanggal_selesai: endDate,
        p_booking_id_exclude: null,
      } as never)

      if (!active) return

      if (!error && typeof data === 'number') {
        const safeStock = Math.max(0, data)
        setAvailableStock(safeStock)
        setQuantity((prev) => {
          if (safeStock === 0) return 1
          return Math.min(Math.max(1, prev), safeStock)
        })
      } else {
        setAvailableStock(unit!.stok_tersedia)
      }

      setCheckingStock(false)
    }

    checkAvailability()
    return () => {
      active = false
    }
  }, [unit, startDate, endDate, supabase])

  const days = useMemo(() => hitungDurasiHari(startDate, endDate), [startDate, endDate])
  const dateValid = days > 0 && Boolean(startDate) && Boolean(endDate)
  const canBook =
    Boolean(unit) &&
    dateValid &&
    !checkingStock &&
    availableStock > 0 &&
    quantity >= 1 &&
    quantity <= availableStock

  const estimatedTotal = useMemo(() => {
    if (!unit || !dateValid) return 0
    return Number(unit.tarif_perhari) * quantity * days
  }, [unit, dateValid, quantity, days])

  const bookingUrl = useMemo(() => {
    if (!unit) return '/booking'
    const q = new URLSearchParams({
      unitId: unit.id_perangkat,
      startDate,
      endDate,
      qty: String(quantity),
    })
    return `/booking?${q.toString()}`
  }, [unit, startDate, endDate, quantity])

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F6F4] text-gray-900">
      <Navbar />

      <main className="flex-1">
        {/* Header Banner */}
        <section className="relative overflow-hidden bg-[#173D2D] text-white py-12 sm:py-16">
          <div
            className="pointer-events-none absolute -top-20 -right-20 w-80 h-80 rounded-full bg-[#FF791A]/15 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Link
              href="/katalog"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-orange-300 hover:text-orange-200 transition-colors mb-4"
            >
              ← Kembali ke Katalog HT
            </Link>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
              {loading
                ? 'Memuat Detail Unit HT...'
                : unit
                  ? unit.model_seri
                  : 'Detail Unit Handy Talky'}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-white/80 max-w-2xl">
              Periksa ketersediaan stok sesuai jadwal acara, hitung estimasi biaya
              sewa, dan lanjutkan ke form pemesanan.
            </p>
          </div>
        </section>

        {/* Konten Detail */}
        <section className="py-10 sm:py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {errorMsg && (
              <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
                {errorMsg}
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-6 h-96 rounded-2xl bg-white border border-gray-200/80 p-6 animate-pulse" />
                <div className="lg:col-span-6 h-96 rounded-2xl bg-white border border-gray-200/80 p-6 animate-pulse" />
              </div>
            ) : notFound || !unit ? (
              <div className="max-w-xl mx-auto bg-white rounded-2xl border border-gray-200/80 p-8 text-center space-y-4">
                <h2 className="text-xl font-bold text-[#173D2D]">
                  Unit HT Tidak Ditemukan
                </h2>
                <p className="text-sm text-gray-600">
                  Data unit atau paket HT dengan ID tersebut tidak tersedia atau sudah
                  dihapus dari katalog.
                </p>
                <div className="pt-2 flex justify-center gap-3">
                  <Link
                    href="/katalog"
                    className="inline-flex items-center justify-center rounded-lg bg-[#FF791A] hover:bg-[#E5650B] text-white text-sm font-semibold px-5 py-2.5 transition-colors"
                  >
                    Lihat Katalog HT
                  </Link>
                  <Link
                    href="/"
                    className="inline-flex items-center justify-center rounded-lg bg-[#173D2D] hover:bg-[#22543F] text-white text-sm font-semibold px-5 py-2.5 transition-colors"
                  >
                    Ke Beranda
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Kolom Kiri: Visual & Informasi Unit */}
                <div className="lg:col-span-6 bg-white rounded-2xl border border-gray-200/80 shadow-xs p-6 sm:p-8 space-y-6">
                  <HTVisualPlaceholder
                    variant="hero"
                    label={`Visual ${unit.model_seri}`}
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full bg-[#173D2D]/10 text-[#173D2D]">
                      Frekuensi: {unit.tipe_frekuensi || 'UHF/VHF'}
                    </span>
                    <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full bg-orange-50 text-[#FF791A] border border-orange-200">
                      Total Armada: {unit.stok_tersedia} Unit
                    </span>
                  </div>

                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                      {unit.model_seri}
                    </h2>
                    <p className="mt-3 text-sm sm:text-base text-gray-600 leading-relaxed">
                      {unit.deskripsi ||
                        'Unit Handy Talky terawat dan siap digunakan untuk koordinasi Event Organizer, wedding organizer, panitia acara, maupun tim operasional lapangan.'}
                    </p>
                  </div>

                  <div className="border-t border-gray-100 pt-5 grid grid-cols-2 gap-4">
                    <div className="rounded-xl bg-[#F5F6F4] p-4">
                      <p className="text-xs text-gray-500">Tarif Sewa Harian</p>
                      <p className="mt-1 text-xl font-bold text-[#173D2D]">
                        Rp {Number(unit.tarif_perhari).toLocaleString('id-ID')}
                      </p>
                      <p className="text-[11px] text-gray-500">/ hari per unit</p>
                    </div>

                    <div className="rounded-xl bg-[#F5F6F4] p-4">
                      <p className="text-xs text-gray-500">Ketersediaan Jadwal</p>
                      <p className="mt-1 text-xl font-bold text-[#173D2D]">
                        {checkingStock ? '...' : `${availableStock} Unit`}
                      </p>
                      <p className="text-[11px] text-gray-500">
                        {dateValid ? `${startDate} s/d ${endDate}` : 'Pilih tanggal valid'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Kolom Kanan: Kalkulator & Lanjut Booking */}
                <div className="lg:col-span-6 bg-white rounded-2xl border border-gray-200/80 shadow-xs p-6 sm:p-8 space-y-6">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-[#FF791A] mb-1">
                      Cek Jadwal &amp; Estimasi
                    </p>
                    <h2 className="text-xl font-bold text-[#173D2D]">
                      Siapkan Pemesanan Unit Ini
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="detailStartDate"
                        className="block text-sm font-semibold text-gray-800 mb-1.5"
                      >
                        Tanggal Mulai Sewa
                      </label>
                      <input
                        id="detailStartDate"
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#173D2D] focus:outline-none focus:ring-2 focus:ring-[#173D2D]/15"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="detailEndDate"
                        className="block text-sm font-semibold text-gray-800 mb-1.5"
                      >
                        Tanggal Selesai Sewa
                      </label>
                      <input
                        id="detailEndDate"
                        type="date"
                        value={endDate}
                        min={startDate || undefined}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#173D2D] focus:outline-none focus:ring-2 focus:ring-[#173D2D]/15"
                      />
                    </div>
                  </div>

                  {!dateValid && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs sm:text-sm text-amber-800">
                      Tanggal selesai tidak boleh lebih awal dari tanggal mulai.
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="detailQty"
                        className="block text-sm font-semibold text-gray-800"
                      >
                        Jumlah Unit Dibutuhkan
                      </label>
                      <span className="text-xs text-gray-600">
                        {checkingStock
                          ? 'Mengecek ketersediaan...'
                          : `Maksimal tersedia: ${availableStock} unit`}
                      </span>
                    </div>
                    <input
                      id="detailQty"
                      type="number"
                      min={1}
                      max={Math.max(1, availableStock)}
                      disabled={availableStock === 0}
                      value={quantity}
                      onChange={(e) => {
                        const val = Number(e.target.value)
                        setQuantity(Number.isNaN(val) ? 1 : Math.max(1, val))
                      }}
                      className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#173D2D] focus:outline-none focus:ring-2 focus:ring-[#173D2D]/15"
                    />
                  </div>

                  <div className="border-t border-gray-100 pt-4 space-y-2.5 text-sm">
                    <div className="flex justify-between text-gray-600">
                      <span>Durasi pemakaian</span>
                      <span className="font-semibold text-gray-900">
                        {dateValid ? `${days} hari` : '-'}
                      </span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Jumlah unit</span>
                      <span className="font-semibold text-gray-900">
                        {quantity} unit
                      </span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Tarif harian</span>
                      <span className="font-semibold text-gray-900">
                        Rp {Number(unit.tarif_perhari).toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-gray-200 pt-4 flex items-baseline justify-between">
                    <span className="text-sm font-bold text-gray-800">
                      Estimasi Total Sewa
                    </span>
                    <span className="text-2xl font-bold text-[#173D2D]">
                      Rp {estimatedTotal.toLocaleString('id-ID')}
                    </span>
                  </div>

                  <div className="pt-1">
                    {canBook ? (
                      <Link
                        href={bookingUrl}
                        className="w-full inline-flex items-center justify-center rounded-lg bg-[#FF791A] hover:bg-[#E5650B] text-white font-semibold py-3.5 px-6 text-sm sm:text-base transition-colors"
                      >
                        Lanjutkan ke Form Booking
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="w-full inline-flex items-center justify-center rounded-lg bg-gray-200 text-gray-500 font-semibold py-3.5 px-6 text-sm sm:text-base cursor-not-allowed"
                      >
                        {checkingStock
                          ? 'Mengecek Stok...'
                          : 'Unit Tidak Tersedia pada Tanggal Ini'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}