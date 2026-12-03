'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Navbar from '@/components/customer/Navbar'
import Footer from '@/components/customer/Footer'
import { createClient } from '@/lib/supabase-browser'

interface AdminPerangkatHt {
  id_perangkat: string
  model_seri: string
  tipe_frekuensi: string | null
  tarif_perhari: number
  stok_tersedia: number
  deskripsi: string | null
}

export default function AdminHtPage() {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])

  const [checkingAuth, setCheckingAuth] = useState(true)
  const [authorized, setAuthorized] = useState(false)
  const [units, setUnits] = useState<AdminPerangkatHt[]>([])
  const [drafts, setDrafts] = useState<
    Record<
      string,
      {
        model_seri: string
        tipe_frekuensi: string
        tarif_perhari: number
        stok_tersedia: number
      }
    >
  >({})

  const [modelSeri, setModelSeri] = useState('')
  const [tipeFrekuensi, setTipeFrekuensi] = useState('UHF 400-470 MHz')
  const [tarifPerhari, setTarifPerhari] = useState('25000')
  const [stokTersedia, setStokTersedia] = useState('6')
  const [deskripsi, setDeskripsi] = useState('')
  const [creating, setCreating] = useState(false)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [infoMsg, setInfoMsg] = useState<string | null>(null)

  async function fetchUnits() {
    setErrorMsg(null)
    const { data, error } = await supabase
      .from('perangkat_ht')
      .select(
        'id_perangkat, model_seri, tipe_frekuensi, tarif_perhari, stok_tersedia, deskripsi'
      )
      .order('tarif_perhari', { ascending: true })

    if (error) {
      setErrorMsg(error.message || 'Gagal memuat daftar unit HT.')
      setUnits([])
      return
    }

    const list = (data as AdminPerangkatHt[] | null) ?? []
    setUnits(list)

    const nextDrafts: Record<
      string,
      {
        model_seri: string
        tipe_frekuensi: string
        tarif_perhari: number
        stok_tersedia: number
      }
    > = {}
    for (const u of list) {
      nextDrafts[u.id_perangkat] = {
        model_seri: u.model_seri,
        tipe_frekuensi: u.tipe_frekuensi || 'UHF 400-470 MHz',
        tarif_perhari: Number(u.tarif_perhari),
        stok_tersedia: Number(u.stok_tersedia),
      }
    }
    setDrafts(nextDrafts)
  }

  useEffect(() => {
    let active = true

    async function initAdminHt() {
      setCheckingAuth(true)
      const { data: authData } = await supabase.auth.getUser()
      const user = authData.user

      if (!user) {
        router.push('/login?next=%2Fadmin%2Fht')
        return
      }

      const { data: profileData } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()

      if (!active) return

      const role = (profileData as { role?: string | null } | null)?.role
      if (role === 'admin') {
        setAuthorized(true)
        setCheckingAuth(false)
        await fetchUnits()
      } else {
        setAuthorized(false)
        setCheckingAuth(false)
      }
    }

    initAdminHt()
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabase, router])

  async function handleCreateUnit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErrorMsg(null)
    setInfoMsg(null)

    const rateNum = Number(tarifPerhari)
    const stockNum = Number(stokTersedia)

    if (
      !modelSeri.trim() ||
      Number.isNaN(rateNum) ||
      rateNum <= 0 ||
      Number.isNaN(stockNum) ||
      stockNum < 0
    ) {
      setErrorMsg('Lengkapi model/nama unit, tarif harian valid, dan stok unit.')
      return
    }

    setCreating(true)

    const { error } = await supabase.from('perangkat_ht').insert({
      model_seri: modelSeri.trim(),
      tipe_frekuensi: tipeFrekuensi.trim() || 'UHF 400-470 MHz',
      tarif_perhari: rateNum,
      stok_tersedia: stockNum,
      deskripsi: deskripsi.trim() || null,
    } as never)

    if (error) {
      setErrorMsg(error.message || 'Gagal menambah unit HT.')
    } else {
      setInfoMsg('Unit HT baru berhasil ditambahkan.')
      setModelSeri('')
      setDeskripsi('')
      await fetchUnits()
    }

    setCreating(false)
  }

  async function handleSaveUnit(unitId: string) {
    const d = drafts[unitId]
    if (!d) return

    setSavingId(unitId)
    setErrorMsg(null)
    setInfoMsg(null)

    const { error } = await supabase
      .from('perangkat_ht')
      .update({
        model_seri: d.model_seri.trim(),
        tipe_frekuensi: d.tipe_frekuensi.trim() || 'UHF 400-470 MHz',
        tarif_perhari: Number(d.tarif_perhari),
        stok_tersedia: Number(d.stok_tersedia),
      } as never)
      .eq('id_perangkat', unitId)

    if (error) {
      setErrorMsg(error.message || 'Gagal menyimpan perubahan unit.')
    } else {
      setInfoMsg('Perubahan data unit HT berhasil disimpan.')
      await fetchUnits()
    }

    setSavingId(null)
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F6F4] text-sm text-gray-600">
        Memverifikasi akses admin...
      </div>
    )
  }

  if (!authorized) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F5F6F4] text-gray-900">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="max-w-md w-full bg-white rounded-2xl border border-gray-200/80 p-8 text-center space-y-4 shadow-xs">
            <h1 className="text-xl font-bold text-[#173D2D]">Akses Khusus Admin</h1>
            <p className="text-sm text-gray-600">
              Halaman kelola unit HT ini hanya dapat diakses oleh admin.
            </p>
            <Link
              href="/katalog"
              className="inline-flex items-center justify-center rounded-lg bg-[#173D2D] text-white text-sm font-semibold px-5 py-2.5"
            >
              Kembali ke Katalog
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    )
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
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-orange-300 hover:text-orange-200 mb-3"
            >
              ← Kembali ke Dashboard Admin
            </Link>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Kelola Unit &amp; Stok HT
            </h1>
            <p className="mt-2 text-sm sm:text-base text-white/80">
              Tambah unit/paket baru, atur jumlah stok armada, dan perbarui tarif sewa harian.
            </p>
          </div>
        </section>

        <section className="py-10 sm:py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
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

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-200/80 p-6 sm:p-7 shadow-xs">
                <h2 className="text-xl font-bold text-[#173D2D] mb-5">
                  Tambah Unit / Paket HT
                </h2>

                <form onSubmit={handleCreateUnit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="htName"
                      className="block text-xs font-semibold text-gray-700 mb-1"
                    >
                      Model / Nama Unit / Paket
                    </label>
                    <input
                      id="htName"
                      type="text"
                      required
                      value={modelSeri}
                      onChange={(e) => setModelSeri(e.target.value)}
                      placeholder="Contoh: WLN KD-C1 Ultra Thin"
                      className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:border-[#173D2D] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="htBrand"
                        className="block text-xs font-semibold text-gray-700 mb-1"
                      >
                        Tipe Frekuensi
                      </label>
                      <input
                        id="htBrand"
                        type="text"
                        value={tipeFrekuensi}
                        onChange={(e) => setTipeFrekuensi(e.target.value)}
                        placeholder="UHF 400-470 MHz"
                        className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:border-[#173D2D] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="htStock"
                        className="block text-xs font-semibold text-gray-700 mb-1"
                      >
                        Stok Tersedia
                      </label>
                      <input
                        id="htStock"
                        type="number"
                        min={0}
                        required
                        value={stokTersedia}
                        onChange={(e) => setStokTersedia(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:border-[#173D2D] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="htRate"
                      className="block text-xs font-semibold text-gray-700 mb-1"
                    >
                      Tarif per Hari (Rp)
                    </label>
                    <input
                      id="htRate"
                      type="number"
                      min={1000}
                      step={500}
                      required
                      value={tarifPerhari}
                      onChange={(e) => setTarifPerhari(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:border-[#173D2D] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="htDesc"
                      className="block text-xs font-semibold text-gray-700 mb-1"
                    >
                      Deskripsi
                    </label>
                    <textarea
                      id="htDesc"
                      rows={3}
                      value={deskripsi}
                      onChange={(e) => setDeskripsi(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:border-[#173D2D] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={creating}
                    className="w-full rounded-lg bg-[#FF791A] hover:bg-[#E5650B] disabled:opacity-60 text-white font-semibold py-2.5 px-4 text-sm transition-colors cursor-pointer"
                  >
                    {creating ? 'Menyimpan...' : '+ Tambah Unit HT'}
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200/80 p-6 sm:p-7 shadow-xs space-y-4">
                <h2 className="text-xl font-bold text-[#173D2D]">
                  Daftar Unit Armada ({units.length})
                </h2>

                {units.map((u) => {
                  const d = drafts[u.id_perangkat] ?? {
                    model_seri: u.model_seri,
                    tipe_frekuensi: u.tipe_frekuensi || 'UHF 400-470 MHz',
                    tarif_perhari: Number(u.tarif_perhari),
                    stok_tersedia: Number(u.stok_tersedia),
                  }
                  const saving = savingId === u.id_perangkat

                  return (
                    <div
                      key={u.id_perangkat}
                      className="rounded-xl border border-gray-200/80 bg-[#F5F6F4]/60 p-4 space-y-3"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                            Model / Nama Unit
                          </label>
                          <input
                            type="text"
                            value={d.model_seri}
                            onChange={(e) =>
                              setDrafts((prev) => ({
                                ...prev,
                                [u.id_perangkat]: { ...d, model_seri: e.target.value },
                              }))
                            }
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                            Tipe Frekuensi
                          </label>
                          <input
                            type="text"
                            value={d.tipe_frekuensi}
                            onChange={(e) =>
                              setDrafts((prev) => ({
                                ...prev,
                                [u.id_perangkat]: {
                                  ...d,
                                  tipe_frekuensi: e.target.value,
                                },
                              }))
                            }
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-end justify-between gap-3">
                        <div className="flex flex-wrap gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                              Stok Tersedia
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={d.stok_tersedia}
                              onChange={(e) =>
                                setDrafts((prev) => ({
                                  ...prev,
                                  [u.id_perangkat]: {
                                    ...d,
                                    stok_tersedia: Math.max(
                                      0,
                                      Number(e.target.value) || 0
                                    ),
                                  },
                                }))
                              }
                              className="w-24 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                              Tarif / Hari (Rp)
                            </label>
                            <input
                              type="number"
                              min={0}
                              step={500}
                              value={d.tarif_perhari}
                              onChange={(e) =>
                                setDrafts((prev) => ({
                                  ...prev,
                                  [u.id_perangkat]: {
                                    ...d,
                                    tarif_perhari: Math.max(
                                      0,
                                      Number(e.target.value) || 0
                                    ),
                                  },
                                }))
                              }
                              className="w-32 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-sm"
                            />
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleSaveUnit(u.id_perangkat)}
                          className="rounded-lg bg-[#173D2D] hover:bg-[#22543F] disabled:opacity-50 text-white text-xs font-semibold px-4 py-2 transition-colors cursor-pointer"
                        >
                          {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}