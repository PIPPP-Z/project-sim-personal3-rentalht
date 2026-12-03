'use client'

import { Suspense, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import Navbar from '@/components/customer/Navbar'
import Footer from '@/components/customer/Footer'
import HTVisualPlaceholder from '@/components/customer/HTVisualPlaceholder'
import { createClient } from '@/lib/supabase-browser'

interface PerangkatHtRow {
  id_perangkat: string;
  model_seri: string;
  tipe_frekuensi: string | null;
  tarif_perhari: number;
  stok_tersedia: number;
  deskripsi: string | null;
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

function KatalogContent() {
  const searchParams = useSearchParams()
  const highlightedUnitId = searchParams.get('unitId')

  const [units, setUnits] = useState<PerangkatHtRow[]>([]);
  const [availabilities, setAvailabilities] = useState<Record<string, number>>(
    {},
  );
  const [loadingUnits, setLoadingUnits] = useState(true);
  const [checkingStock, setCheckingStock] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFrequency, setSelectedFrequency] = useState("ALL");
  const [startDate, setStartDate] = useState(getTodayDateInput);
  const [endDate, setEndDate] = useState(getDefaultEndDateInput);

  const supabase = useMemo(() => createClient(), []);

  // 1. Ambil daftar unit HT dari tabel perangkat_ht
  useEffect(() => {
    let active = true;

    async function loadUnits() {
      setLoadingUnits(true);
      setErrorMsg(null);

      const { data, error } = await supabase
        .from("perangkat_ht")
        .select(
          "id_perangkat, model_seri, tipe_frekuensi, tarif_perhari, stok_tersedia, deskripsi",
        )
        .order("tarif_perhari", { ascending: true });

      if (!active) return;

      if (error) {
        console.error("Detail error Supabase:", error);
        setErrorMsg(
          `Gagal memuat katalog: ${error.message} (Code: ${error.code || "-"})`,
        );
        setUnits([]);
      } else {
        const list = (data as PerangkatHtRow[] | null) ?? [];
        setUnits(list);

        const initialStock: Record<string, number> = {};
        for (const item of list) {
          initialStock[item.id_perangkat] = item.stok_tersedia;
        }
        setAvailabilities(initialStock);
      }

      setLoadingUnits(false);
    }

    loadUnits();
    return () => {
      active = false;
    };
  }, [supabase]);

  // 2. Hitung sisa stok berdasarkan rentang tanggal via RPC cek_ketersediaan_ht
  useEffect(() => {
    if (units.length === 0) return
    if (!startDate || !endDate || endDate < startDate) return

    let active = true

    async function refreshAvailability() {
      setCheckingStock(true)
      const nextStock: Record<string, number> = {}

      await Promise.all(
        units.map(async (unit) => {
          const { data, error } = await supabase.rpc("cek_ketersediaan_ht", {
            p_ht_unit_id: unit.id_perangkat,
            p_tanggal_mulai: startDate,
            p_tanggal_selesai: endDate,
            p_booking_id_exclude: null,
          } as never);

          if (error || typeof data !== 'number') {
            nextStock[unit.id_perangkat] = unit.stok_tersedia;
          } else {
            nextStock[unit.id_perangkat] = Math.max(0, data);
          }
        })
      )

      if (active) {
        setAvailabilities(nextStock)
        setCheckingStock(false)
      }
    }

    refreshAvailability()
    return () => {
      active = false
    }
  }, [units, startDate, endDate, supabase])

  const frequencies = useMemo(() => {
    const set = new Set<string>();
    for (const u of units) {
      if (u.tipe_frekuensi && u.tipe_frekuensi.trim()) {
        set.add(u.tipe_frekuensi.trim());
      }
    }
    return ["ALL", ...Array.from(set)];
  }, [units]);

  const filteredUnits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return units.filter((u) => {
      const matchFrequency =
        selectedFrequency === "ALL" ||
        (u.tipe_frekuensi ?? "").toLowerCase() ===
          selectedFrequency.toLowerCase();

      const matchQuery =
        !q ||
        u.model_seri.toLowerCase().includes(q) ||
        (u.deskripsi ?? "").toLowerCase().includes(q) ||
        (u.tipe_frekuensi ?? "").toLowerCase().includes(q);

      return matchFrequency && matchQuery;
    });
  }, [units, searchQuery, selectedFrequency]);

  const dateInvalid = Boolean(startDate && endDate && endDate < startDate)

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F6F4] text-gray-900">
      <Navbar />

      <main className="flex-1">
        {/* Hero Header Katalog */}
        <section className="relative overflow-hidden bg-[#173D2D] text-white py-12 sm:py-16">
          <div
            className="pointer-events-none absolute -top-20 -right-20 w-80 h-80 rounded-full bg-[#FF791A]/15 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold tracking-wide text-orange-300 mb-4">
              <span className="w-2 h-2 rounded-full bg-[#FF791A]" />
              KATALOG UNIT &amp; PAKET HT
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
              Pilih Unit Handy Talky Sesuai Event
            </h1>
            <p className="mt-3 text-sm sm:text-base text-white/80 max-w-2xl leading-relaxed">
              Cek ketersediaan stok berdasarkan tanggal pemakaian event Anda,
              bandingkan tarif harian, lalu lanjutkan ke form pemesanan.
            </p>
          </div>
        </section>

        {/* Filter & Cek Tanggal */}
        <section className="py-8 sm:py-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs p-5 sm:p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="md:col-span-2">
                  <label
                    htmlFor="search-ht"
                    className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1.5"
                  >
                    Cari Tipe / Paket HT
                  </label>
                  <input
                    id="search-ht"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama unit, frekuensi, atau kebutuhan acara..."
                    className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#173D2D] focus:outline-none focus:ring-2 focus:ring-[#173D2D]/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="start-date"
                    className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1.5"
                  >
                    Tanggal Mulai Sewa
                  </label>
                  <input
                    id="start-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#173D2D] focus:outline-none focus:ring-2 focus:ring-[#173D2D]/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="end-date"
                    className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1.5"
                  >
                    Tanggal Selesai Sewa
                  </label>
                  <input
                    id="end-date"
                    type="date"
                    value={endDate}
                    min={startDate || undefined}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#173D2D] focus:outline-none focus:ring-2 focus:ring-[#173D2D]/15"
                  />
                </div>
              </div>

              {dateInvalid && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs sm:text-sm text-amber-800">
                  Tanggal selesai sewa tidak boleh lebih awal dari tanggal mulai
                  sewa.
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100">
                <div className="flex flex-wrap items-center gap-2">
                  {frequencies.map((freq) => {
                    const active = selectedFrequency === freq;
                    return (
                      <button
                        key={freq}
                        type="button"
                        onClick={() => setSelectedFrequency(freq)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? "bg-[#173D2D] text-white"
                            : "bg-[#F5F6F4] text-gray-700 hover:bg-gray-200/70"
                        }`}
                      >
                        {freq === "ALL" ? "Semua Frekuensi" : freq}
                      </button>
                    );
                  })}
                </div>

                <p className="text-xs text-gray-500">
                  {checkingStock
                    ? "Memperbarui sisa stok sesuai tanggal..."
                    : `Menampilkan ${filteredUnits.length} dari ${units.length} tipe/paket`}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Daftar Produk Katalog */}
        <section className="pb-16 sm:pb-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {errorMsg && (
              <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
                {errorMsg}
              </div>
            )}

            {loadingUnits ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-96 rounded-2xl bg-white border border-gray-200/80 p-6 animate-pulse"
                  />
                ))}
              </div>
            ) : filteredUnits.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-200/80 p-10 text-center space-y-3">
                <p className="text-base font-semibold text-gray-900">
                  Unit HT tidak ditemukan
                </p>
                <p className="text-sm text-gray-600">
                  Coba ubah kata kunci pencarian atau pilih filter frekuensi
                  lain.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedFrequency("ALL");
                  }}
                  className="inline-flex items-center justify-center rounded-lg bg-[#173D2D] text-white text-sm font-semibold px-4 py-2 cursor-pointer"
                >
                  Reset Filter
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {filteredUnits.map((unit, idx) => {
                  const availableStock =
                    availabilities[unit.id_perangkat] ?? unit.stok_tersedia;
                  const isAvailable = !dateInvalid && availableStock > 0;
                  const isHighlighted = highlightedUnitId === unit.id_perangkat;

                  const bookingHref = `/booking?unitId=${encodeURIComponent(
                    unit.id_perangkat,
                  )}&startDate=${encodeURIComponent(
                    startDate,
                  )}&endDate=${encodeURIComponent(endDate)}`;

                  return (
                    <article
                      key={unit.id_perangkat}
                      className={`rounded-2xl bg-white p-6 flex flex-col justify-between transition-shadow border ${
                        isHighlighted
                          ? "border-[#FF791A] ring-2 ring-[#FF791A]/20 shadow-md"
                          : "border-gray-200/80 shadow-xs hover:shadow-lg"
                      }`}
                    >
                      <div>
                        <HTVisualPlaceholder
                          variant={idx % 2 === 0 ? "card-1" : "card-2"}
                          label={`Visual ${unit.model_seri}`}
                        />

                        <div className="mt-6 flex flex-wrap items-center gap-2">
                          <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full bg-[#173D2D]/10 text-[#173D2D]">
                            {unit.tipe_frekuensi || "UHF/VHF"}
                          </span>
                          <span
                            className={`inline-block text-xs font-semibold px-3 py-1 rounded-full ${
                              isAvailable
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-red-50 text-red-700 border border-red-200"
                            }`}
                          >
                            {dateInvalid
                              ? `Stok: ${unit.stok_tersedia} Unit`
                              : `Tersedia: ${availableStock} / ${unit.stok_tersedia} Unit`}
                          </span>
                        </div>

                        <h2 className="mt-3 text-xl font-bold text-gray-900">
                          {unit.model_seri}
                        </h2>
                        <p className="mt-2 text-sm text-gray-600 leading-relaxed">
                          {unit.deskripsi ||
                            "Unit Handy Talky terawat untuk kebutuhan koordinasi acara dan tim lapangan."}
                        </p>
                      </div>

                      <div className="mt-6 pt-5 border-t border-gray-100 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-lg font-bold text-[#173D2D]">
                            Rp{" "}
                            {Number(unit.tarif_perhari).toLocaleString("id-ID")}
                          </p>
                          <p className="text-xs text-gray-500">
                            / hari per unit
                          </p>
                        </div>

                        {isAvailable ? (
                          <Link
                            href={bookingHref}
                            className="inline-flex items-center justify-center rounded-lg bg-[#FF791A] hover:bg-[#E5650B] text-white text-sm font-semibold px-5 py-2.5 transition-colors shrink-0"
                          >
                            Sewa Sekarang
                          </Link>
                        ) : (
                          <button
                            type="button"
                            disabled
                            className="inline-flex items-center justify-center rounded-lg bg-gray-200 text-gray-500 text-sm font-semibold px-5 py-2.5 cursor-not-allowed shrink-0"
                          >
                            Penuh
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default function KatalogPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F5F6F4] text-sm text-gray-600">
          Memuat katalog HT...
        </div>
      }
    >
      <KatalogContent />
    </Suspense>
  )
}