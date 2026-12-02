'use client'

import { Suspense, useEffect, useMemo, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import Navbar from '@/components/customer/Navbar'
import Footer from '@/components/customer/Footer'
import HTVisualPlaceholder from '@/components/customer/HTVisualPlaceholder'
import { createClient } from '@/lib/supabase-browser'

interface PerangkatHtRow {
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
  if (!start || !end) return 1
  const s = new Date(`${start}T00:00:00`)
  const e = new Date(`${end}T00:00:00`)
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) {
    return 0
  }
  const diffDays = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1
  return Math.max(1, diffDays)
}

function BookingContent() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const initialUnitId = searchParams.get('unitId') || ''
  const initialStart = searchParams.get('startDate') || getTodayDateInput()
  const initialEnd = searchParams.get('endDate') || getDefaultEndDateInput()
  const initialQtyParam = Number(searchParams.get('qty') || '1')
  const initialQty = Number.isNaN(initialQtyParam) ? 1 : Math.max(1, initialQtyParam)

  const supabase = useMemo(() => createClient(), [])

  const [units, setUnits] = useState<PerangkatHtRow[]>([])
  const [selectedUnitId, setSelectedUnitId] = useState(initialUnitId)
  const [startDate, setStartDate] = useState(initialStart)
  const [endDate, setEndDate] = useState(initialEnd)
  const [quantity, setQuantity] = useState(initialQty)

  const [customerName, setCustomerName] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [eventLocation, setEventLocation] = useState('')
  const [notes, setNotes] = useState('')

  const [availableStock, setAvailableStock] = useState<number>(0)
  const [loadingUnits, setLoadingUnits] = useState(true)
  const [checkingStock, setCheckingStock] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successBooking, setSuccessBooking] = useState<{
    code: string
    totalPrice: number
    days: number
    qty: number
    unitName: string
  } | null>(null)

  useEffect(() => {
    let active = true

    async function initPage() {
      setLoadingUnits(true)

      const [{ data: unitData, error: unitError }, { data: authData }] =
        await Promise.all([
          supabase
            .from('perangkat_ht')
            .select('id_perangkat, model_seri, tipe_frekuensi, tarif_perhari, stok_tersedia, deskripsi')
            .order('tarif_perhari', { ascending: true }),
          supabase.auth.getUser(),
        ])

      if (!active) return

      if (!unitError && unitData) {
        const list = unitData as PerangkatHtRow[]
        setUnits(list)
        if (initialUnitId && list.some((u) => u.id_perangkat === initialUnitId)) {
          setSelectedUnitId(initialUnitId)
        } else if (list.length > 0) {
          setSelectedUnitId(list[0].id_perangkat)
        }
      }

      if (authData.user) {
        const { data: pelangganData } = await supabase
          .from('pelanggan')
          .select('nama_pelanggan, nomor_kontak')
          .eq('user_id', authData.user.id)
          .maybeSingle()

        if (active && pelangganData) {
          const pel = pelangganData as {
            nama_pelanggan?: string | null
            nomor_kontak?: string | null
          }
          if (pel.nama_pelanggan) {
            setCustomerName((prev) => prev || pel.nama_pelanggan || '')
          }
          if (pel.nomor_kontak) {
            setWhatsapp((prev) => prev || pel.nomor_kontak || '')
          }
        }

        if (active && (!pelangganData || !(pelangganData as { nama_pelanggan?: string }).nama_pelanggan)) {
          const { data: profileData } = await supabase
            .from('profiles')
            .select('full_name, phone_number')
            .eq('id', authData.user.id)
            .maybeSingle()

          if (active && profileData) {
            const p = profileData as {
              full_name?: string | null
              phone_number?: string | null
            }
            if (p.full_name) setCustomerName((prev) => prev || p.full_name || '')
            if (p.phone_number) setWhatsapp((prev) => prev || p.phone_number || '')
          }
        }
      }

      setLoadingUnits(false)
    }

    initPage()
    return () => {
      active = false
    }
  }, [supabase, initialUnitId])

  const selectedUnit = useMemo(
    () => units.find((u) => u.id_perangkat === selectedUnitId) || null,
    [units, selectedUnitId]
  )

  useEffect(() => {
    if (!selectedUnit) {
      setAvailableStock(0)
      return
    }

    const durasi = hitungDurasiHari(startDate, endDate)
    if (durasi <= 0) {
      setAvailableStock(0)
      return
    }

    let active = true

    async function checkAvailability() {
      setCheckingStock(true)
      const { data, error } = await supabase.rpc('cek_ketersediaan_ht', {
        p_ht_unit_id: selectedUnit!.id_perangkat,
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
        setAvailableStock(selectedUnit!.stok_tersedia)
      }

      setCheckingStock(false)
    }

    checkAvailability()
    return () => {
      active = false
    }
  }, [selectedUnit, startDate, endDate, supabase])

  const days = useMemo(() => hitungDurasiHari(startDate, endDate), [startDate, endDate])
  const dateValid = days > 0 && Boolean(startDate) && Boolean(endDate)
  const stockValid =
    !checkingStock && availableStock > 0 && quantity >= 1 && quantity <= availableStock
  const totalPrice = useMemo(() => {
    if (!selectedUnit || !dateValid) return 0
    return Number(selectedUnit.tarif_perhari) * quantity * days
  }, [selectedUnit, dateValid, quantity, days])

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErrorMsg(null)

    if (!selectedUnit) {
      setErrorMsg('Silakan pilih tipe atau paket HT terlebih dahulu.')
      return
    }
    if (!dateValid) {
      setErrorMsg(
        'Rentang tanggal sewa tidak valid. Pastikan tanggal selesai tidak sebelum tanggal mulai.'
      )
      return
    }
    if (!stockValid) {
      setErrorMsg('Jumlah unit melebihi sisa stok tersedia pada tanggal yang dipilih.')
      return
    }
    if (!customerName.trim() || !whatsapp.trim() || !eventLocation.trim()) {
      setErrorMsg('Nama pemesan, nomor WhatsApp aktif, dan lokasi event wajib diisi.')
      return
    }

    setSubmitting(true)

    try {
      const { data: authData } = await supabase.auth.getUser()
      const currentUser = authData.user

      if (!currentUser) {
        const currentQuery = searchParams.toString()
        const targetNext = `${pathname}${currentQuery ? `?${currentQuery}` : ''}`
        router.push(`/login?next=${encodeURIComponent(targetNext)}`)
        return
      }

      // 1. Cek ulang stok terbaru via RPC
      const { data: latestStock } = await supabase.rpc('cek_ketersediaan_ht', {
        p_ht_unit_id: selectedUnit.id_perangkat,
        p_tanggal_mulai: startDate,
        p_tanggal_selesai: endDate,
        p_booking_id_exclude: null,
      } as never)

      if (typeof latestStock === 'number' && quantity > latestStock) {
        const safeLatest = Math.max(0, latestStock)
        setAvailableStock(safeLatest)
        setErrorMsg(
          `Stok baru saja berubah. Sisa unit tersedia untuk tanggal tersebut: ${safeLatest} unit.`
        )
        return
      }

      // 2. Buat / perbarui data pelanggan untuk mendapatkan id_pelanggan
      const { data: existingPelanggan, error: findPelangganError } = await supabase
        .from('pelanggan')
        .select('id_pelanggan')
        .eq('user_id', currentUser.id)
        .maybeSingle()

      if (findPelangganError) {
        setErrorMsg(findPelangganError.message || 'Gagal memeriksa data pelanggan.')
        return
      }

      let idPelanggan: string | null =
        (existingPelanggan as { id_pelanggan?: string } | null)?.id_pelanggan ?? null

      if (idPelanggan) {
        const { error: updatePelangganError } = await supabase
          .from('pelanggan')
          .update({
            nama_pelanggan: customerName.trim(),
            nomor_kontak: whatsapp.trim(),
          } as never)
          .eq('id_pelanggan', idPelanggan)

        if (updatePelangganError) {
          setErrorMsg(
            updatePelangganError.message || 'Gagal memperbarui data pelanggan.'
          )
          return
        }
      } else {
        const { data: insertedPelanggan, error: insertPelangganError } = await supabase
          .from('pelanggan')
          .insert({
            user_id: currentUser.id,
            nama_pelanggan: customerName.trim(),
            nomor_kontak: whatsapp.trim(),
          } as never)
          .select('id_pelanggan')
          .single()

        if (insertPelangganError || !insertedPelanggan) {
          setErrorMsg(
            insertPelangganError?.message || 'Gagal menyimpan data pelanggan.'
          )
          return
        }

        idPelanggan = (insertedPelanggan as { id_pelanggan: string }).id_pelanggan
      }

      // 3. Generate kode penyewaan
      let bookingCode = `PIPHT-${Date.now().toString().slice(-6)}`
      const { data: rpcCode, error: codeError } = await supabase.rpc(
        'generate_kode_booking' as never
      )
      const generatedCode = rpcCode as unknown
      if (!codeError && typeof generatedCode === 'string' && generatedCode.trim()) {
        bookingCode = generatedCode.trim()
      }

      // 4. Insert ke tabel penyewaan
      const penyewaanPayload = {
        kode_penyewaan: bookingCode,
        tanggal_sewa: startDate,
        tanggal_kembali: endDate,
        total_biaya: totalPrice,
        mode_transaksi: 'online',
        status_transaksi: 'pending',
        id_pelanggan: idPelanggan,
        lokasi_event: eventLocation.trim(),
        catatan: notes.trim() || null,
      }

      const { data: insertedPenyewaan, error: insertPenyewaanError } = await supabase
        .from('penyewaan')
        .insert(penyewaanPayload as never)
        .select('id_penyewaan')
        .single()

      if (insertPenyewaanError || !insertedPenyewaan) {
        setErrorMsg(
          insertPenyewaanError?.message ||
            'Gagal menyimpan transaksi penyewaan. Periksa kembali data dan kebijakan akses database.'
        )
        return
      }

      const idPenyewaan = (insertedPenyewaan as { id_penyewaan: string }).id_penyewaan

      // 5. Insert rincian unit ke tabel detail_penyewaan
      const detailPayload = {
        id_penyewaan: idPenyewaan,
        id_perangkat: selectedUnit.id_perangkat,
        jumlah_unit: quantity,
        subtotal: totalPrice,
      }

      const { error: insertDetailError } = await supabase
        .from('detail_penyewaan')
        .insert(detailPayload as never)

      if (insertDetailError) {
        // Bersihkan header penyewaan jika insert detail gagal
        await supabase.from('penyewaan').delete().eq('id_penyewaan', idPenyewaan)
        setErrorMsg(
          insertDetailError.message || 'Gagal menyimpan rincian unit penyewaan.'
        )
        return
      }

      setSuccessBooking({
        code: bookingCode,
        totalPrice,
        days,
        qty: quantity,
        unitName: selectedUnit.model_seri,
      })
    } catch {
      setErrorMsg('Terjadi kesalahan saat memproses pemesanan.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F6F4] text-gray-900">
      <Navbar />

      <main className="flex-1">
        <section className="relative overflow-hidden bg-[#173D2D] text-white py-12 sm:py-16">
          <div
            className="pointer-events-none absolute -top-20 -right-20 w-80 h-80 rounded-full bg-[#FF791A]/15 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold tracking-wide text-orange-300 mb-4">
              <span className="w-2 h-2 rounded-full bg-[#FF791A]" />
              FORM PEMESANAN UNIT HT
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Booking Unit Handy Talky
            </h1>
            <p className="mt-2 text-sm sm:text-base text-white/80 max-w-2xl">
              Tentukan jadwal acara, jumlah unit, dan detail koordinasi lapangan.
              Ketersediaan stok dicek otomatis agar tidak terjadi bentrok jadwal.
            </p>
          </div>
        </section>

        <section className="py-10 sm:py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {successBooking ? (
              <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-gray-200/80 shadow-xs p-6 sm:p-8 space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                  Booking Berhasil Dicatat
                </div>

                <div className="space-y-2">
                  <h2 className="text-2xl font-bold text-[#173D2D]">
                    Kode Booking: {successBooking.code}
                  </h2>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    Pemesanan untuk{' '}
                    <span className="font-semibold text-gray-900">
                      {successBooking.unitName}
                    </span>{' '}
                    ({successBooking.qty} unit, {successBooking.days} hari) telah
                    tersimpan dengan estimasi total{' '}
                    <span className="font-bold text-[#173D2D]">
                      Rp {successBooking.totalPrice.toLocaleString('id-ID')}
                    </span>
                    . Tim kami akan memverifikasi jadwal dan detail kebutuhan acara Anda.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    href="/booking-saya"
                    className="inline-flex items-center justify-center rounded-lg bg-[#FF791A] hover:bg-[#E5650B] text-white font-semibold px-5 py-3 text-sm transition-colors"
                  >
                    Lihat Booking Saya
                  </Link>
                  <Link
                    href="/katalog"
                    className="inline-flex items-center justify-center rounded-lg bg-[#173D2D] hover:bg-[#22543F] text-white font-semibold px-5 py-3 text-sm transition-colors"
                  >
                    Kembali ke Katalog
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200/80 shadow-xs p-6 sm:p-8">
                  <h2 className="text-xl font-bold text-[#173D2D] mb-6">
                    Detail Jadwal &amp; Pemesan
                  </h2>

                  {errorMsg && (
                    <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                      {errorMsg}
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                      <label
                        htmlFor="unitSelect"
                        className="block text-sm font-semibold text-gray-800 mb-1.5"
                      >
                        Pilih Tipe / Paket HT
                      </label>
                      <select
                        id="unitSelect"
                        value={selectedUnitId}
                        onChange={(e) => setSelectedUnitId(e.target.value)}
                        disabled={loadingUnits || units.length === 0}
                        className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#173D2D] focus:outline-none focus:ring-2 focus:ring-[#173D2D]/15"
                      >
                        {units.map((u) => (
                          <option key={u.id_perangkat} value={u.id_perangkat}>
                            {u.model_seri} — Rp{' '}
                            {Number(u.tarif_perhari).toLocaleString('id-ID')}/hari
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="startDate"
                          className="block text-sm font-semibold text-gray-800 mb-1.5"
                        >
                          Tanggal Mulai Sewa
                        </label>
                        <input
                          id="startDate"
                          type="date"
                          required
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                          className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#173D2D] focus:outline-none focus:ring-2 focus:ring-[#173D2D]/15"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="endDate"
                          className="block text-sm font-semibold text-gray-800 mb-1.5"
                        >
                          Tanggal Selesai Sewa
                        </label>
                        <input
                          id="endDate"
                          type="date"
                          required
                          value={endDate}
                          min={startDate || undefined}
                          onChange={(e) => setEndDate(e.target.value)}
                          className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#173D2D] focus:outline-none focus:ring-2 focus:ring-[#173D2D]/15"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor="quantity"
                          className="block text-sm font-semibold text-gray-800"
                        >
                          Jumlah Unit
                        </label>
                        <span className="text-xs font-medium text-gray-600">
                          {checkingStock
                            ? 'Mengecek stok...'
                            : `Tersedia: ${availableStock} unit`}
                        </span>
                      </div>
                      <input
                        id="quantity"
                        type="number"
                        min={1}
                        max={Math.max(1, availableStock)}
                        required
                        disabled={availableStock === 0}
                        value={quantity}
                        onChange={(e) => {
                          const val = Number(e.target.value)
                          setQuantity(Number.isNaN(val) ? 1 : Math.max(1, val))
                        }}
                        className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#173D2D] focus:outline-none focus:ring-2 focus:ring-[#173D2D]/15"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="customerName"
                          className="block text-sm font-semibold text-gray-800 mb-1.5"
                        >
                          Nama Pemesan / Penanggung Jawab
                        </label>
                        <input
                          id="customerName"
                          type="text"
                          required
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="Nama lengkap atau nama tim"
                          className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#173D2D] focus:outline-none focus:ring-2 focus:ring-[#173D2D]/15"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="whatsapp"
                          className="block text-sm font-semibold text-gray-800 mb-1.5"
                        >
                          Nomor WhatsApp Aktif
                        </label>
                        <input
                          id="whatsapp"
                          type="tel"
                          required
                          value={whatsapp}
                          onChange={(e) => setWhatsapp(e.target.value)}
                          placeholder="08xxxxxxxxxx"
                          className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#173D2D] focus:outline-none focus:ring-2 focus:ring-[#173D2D]/15"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="eventLocation"
                        className="block text-sm font-semibold text-gray-800 mb-1.5"
                      >
                        Lokasi / Venue Event
                      </label>
                      <input
                        id="eventLocation"
                        type="text"
                        required
                        value={eventLocation}
                        onChange={(e) => setEventLocation(e.target.value)}
                        placeholder="Contoh: Gedung Auditorium / Venue Pernikahan"
                        className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#173D2D] focus:outline-none focus:ring-2 focus:ring-[#173D2D]/15"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="notes"
                        className="block text-sm font-semibold text-gray-800 mb-1.5"
                      >
                        Catatan Kebutuhan Acara (Opsional)
                      </label>
                      <textarea
                        id="notes"
                        rows={3}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Contoh: Butuh pengaturan channel terpisah untuk divisi acara dan perlengkapan..."
                        className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#173D2D] focus:outline-none focus:ring-2 focus:ring-[#173D2D]/15"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting || !stockValid || !dateValid}
                      className="w-full inline-flex items-center justify-center rounded-lg bg-[#FF791A] hover:bg-[#E5650B] disabled:opacity-60 text-white font-semibold py-3.5 px-6 text-sm sm:text-base transition-colors cursor-pointer"
                    >
                      {submitting ? 'Memproses Booking...' : 'Konfirmasi Pemesanan'}
                    </button>
                  </form>
                </div>

                <aside className="lg:col-span-5 bg-white rounded-2xl border border-gray-200/80 shadow-xs p-6 sm:p-7 space-y-6">
                  <h2 className="text-lg font-bold text-[#173D2D]">
                    Ringkasan Sewa
                  </h2>

                  {selectedUnit ? (
                    <>
                      <HTVisualPlaceholder
                        variant="card-1"
                        label={`Visual ${selectedUnit.model_seri}`}
                      />

                      <div className="space-y-2">
                        <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full bg-[#173D2D]/10 text-[#173D2D]">
                          {selectedUnit.tipe_frekuensi || 'UHF/VHF'}
                        </span>
                        <h3 className="text-xl font-bold text-gray-900">
                          {selectedUnit.model_seri}
                        </h3>
                        <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                          {selectedUnit.deskripsi ||
                            'Unit HT siap pakai untuk koordinasi event.'}
                        </p>
                      </div>

                      <div className="border-t border-gray-100 pt-4 space-y-2.5 text-sm">
                        <div className="flex justify-between text-gray-600">
                          <span>Tarif / hari / unit</span>
                          <span className="font-semibold text-gray-900">
                            Rp{' '}
                            {Number(selectedUnit.tarif_perhari).toLocaleString(
                              'id-ID'
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between text-gray-600">
                          <span>Durasi sewa</span>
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
                          <span>Stok tersedia</span>
                          <span className="font-semibold text-gray-900">
                            {checkingStock ? 'Mengecek...' : `${availableStock} unit`}
                          </span>
                        </div>
                      </div>

                      <div className="border-t border-gray-200 pt-4 flex items-baseline justify-between">
                        <span className="text-sm font-bold text-gray-800">
                          Estimasi Total
                        </span>
                        <span className="text-2xl font-bold text-[#173D2D]">
                          Rp {totalPrice.toLocaleString('id-ID')}
                        </span>
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-gray-500">
                      {loadingUnits
                        ? 'Memuat detail unit...'
                        : 'Pilih unit HT di samping.'}
                    </p>
                  )}

                  <div className="pt-2">
                    <Link
                      href="/katalog"
                      className="text-xs sm:text-sm font-semibold text-[#173D2D] hover:text-[#FF791A] transition-colors"
                    >
                      ← Kembali ke Katalog HT
                    </Link>
                  </div>
                </aside>
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}

export default function BookingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F5F6F4] text-sm text-gray-600">
          Memuat form booking...
        </div>
      }
    >
      <BookingContent />
    </Suspense>
  )
}