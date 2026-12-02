import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import Navbar from "@/components/customer/Navbar";
import Footer from "@/components/customer/Footer";
import HTVisualPlaceholder from "@/components/customer/HTVisualPlaceholder";
import { createServerClient } from "@/lib/supabase";

interface PerangkatHt {
  id_perangkat: string;
  model_seri: string;
  tipe_frekuensi: string | null;
  tarif_perhari: number;
  stok_tersedia: number;
  deskripsi: string | null;
}

const KEUNGGULAN_LIST = [
  {
    judul: "Unit Terawat",
    deskripsi:
      "Setiap unit HT diperiksa kebersihan, fungsi tombol, dan kesiapannya secara berkala sebelum diserahkan ke penyewa.",
    ikon: (
      <svg
        className="w-6 h-6"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    ),
  },
  {
    judul: "Siap untuk Kebutuhan Event",
    deskripsi:
      "Dirancang untuk membantu koordinasi Event Organizer, wedding organizer, panitia konser, pameran, hingga corporate event.",
    ikon: (
      <svg
        className="w-6 h-6"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
        />
      </svg>
    ),
  },
  {
    judul: "Pilihan Paket",
    deskripsi:
      "Tersedia pilihan sewa unit HT maupun opsi paket event sesuai skala acara dan kebutuhan koordinasi tim Anda.",
    ikon: (
      <svg
        className="w-6 h-6"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
        />
      </svg>
    ),
  },
  {
    judul: "Dukungan Kebutuhan Komunikasi",
    deskripsi:
      "Membantu menyesuaikan jumlah unit dan pengaturan dasar agar komunikasi panitia di lapangan berjalan lebih lancar.",
    ikon: (
      <svg
        className="w-6 h-6"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M18.364 5.636a9 9 0 010 12.728m-3.536-9.192a4 4 0 010 5.656M6.343 6.343a9 9 0 000 11.314m3.536-7.778a4 4 0 000 4.242M12 12h.01"
        />
      </svg>
    ),
  },
];

const LANGKAH_BOOKING = [
  {
    nomor: "01",
    judul: "Pilih HT",
    deskripsi:
      "Pilih tipe HT yang paling sesuai dengan kebutuhan komunikasi acara atau tim lapangan Anda.",
  },
  {
    nomor: "02",
    judul: "Tentukan Tanggal dan Jumlah",
    deskripsi:
      "Atur tanggal mulai, tanggal selesai sewa, serta jumlah unit HT yang dibutuhkan untuk event.",
  },
  {
    nomor: "03",
    judul: "Isi Detail Kebutuhan",
    deskripsi:
      "Lengkapi data pemesan, nomor WhatsApp aktif, lokasi event, dan catatan kebutuhan acara.",
  },
  {
    nomor: "04",
    judul: "Tunggu Konfirmasi",
    deskripsi:
      "Tim kami akan memverifikasi jadwal dan ketersediaan unit sebelum konfirmasi pemesanan Anda.",
  },
];

async function fetchPerangkatHt(): Promise<{
  units: PerangkatHt[];
  hasError: boolean;
}> {
  await connection();

  try {
    const supabase = await createServerClient();

    const { data, error } = await supabase
      .from("perangkat_ht")
      .select(
        "id_perangkat, model_seri, tipe_frekuensi, tarif_perhari, stok_tersedia, deskripsi"
      )
      .order("tarif_perhari", { ascending: true });

    if (error) {
      console.error("Error fetching perangkat_ht:", error);
      return { units: [], hasError: true };
    }

    return {
      units: (data as PerangkatHt[] | null) ?? [],
      hasError: false,
    };
  } catch (err) {
    console.error("Unexpected error fetching perangkat_ht:", err);
    return {
      units: [],
      hasError: true,
    };
  }
}

async function HeroUnitCountBadge() {
  const { units } = await fetchPerangkatHt();
  return (
    <p className="text-sm font-semibold text-white">
      {units.length} Tipe HT Tersedia
    </p>
  );
}

async function FeaturedProductsSection() {
  const { units: htUnits, hasError } = await fetchPerangkatHt();

  return (
    <section
      id="produk"
      className="py-16 sm:py-20 bg-white border-y border-gray-200/70"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#FF791A] mb-2">
              Produk Unggulan
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#173D2D] tracking-tight">
              Pilihan Unit Handy Talky
            </h2>
            <p className="text-sm sm:text-base text-gray-600 mt-2 max-w-xl">
              Pilih tipe HT dan paket sewa yang siap mendukung koordinasi acara
              Anda.
            </p>
          </div>
          <Link
            href="/katalog"
            className="text-sm font-semibold text-[#173D2D] hover:text-[#FF791A] transition-colors shrink-0"
          >
            Lihat Semua di Katalog →
          </Link>
        </div>

        {hasError ? (
          <div className="rounded-2xl border border-red-200 bg-red-50/60 p-8 text-center text-red-700">
            Gagal memuat katalog unit HT dari database.
          </div>
        ) : htUnits.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 p-8 text-center text-gray-500">
            Belum ada produk di database Supabase.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {htUnits.map((produk, idx) => (
              <article
                key={produk.id_perangkat}
                className="rounded-2xl border border-gray-200 bg-white p-6 flex flex-col justify-between hover:shadow-lg transition-shadow"
              >
                <div>
                  <HTVisualPlaceholder
                    variant={idx % 2 === 0 ? "card-1" : "card-2"}
                    label={`Visual ${produk.model_seri}`}
                  />

                  <div className="mt-6">
                    <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full bg-[#173D2D]/10 text-[#173D2D] mb-3">
                      {produk.tipe_frekuensi || "UHF/VHF"} • Stok:{" "}
                      {produk.stok_tersedia} Unit
                    </span>
                    <h3 className="text-xl font-bold text-gray-900">
                      {produk.model_seri}
                    </h3>
                    <p className="mt-2 text-sm text-gray-600 leading-relaxed line-clamp-3">
                      {produk.deskripsi ||
                        "Unit HT siap pakai untuk koordinasi event."}
                    </p>
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-lg font-bold text-[#173D2D]">
                      Rp {Number(produk.tarif_perhari).toLocaleString("id-ID")}
                    </p>
                    <p className="text-xs text-gray-500">/ hari per unit</p>
                  </div>

                  <Link
                    href={`/katalog?unitId=${produk.id_perangkat}`}
                    className="inline-flex items-center justify-center bg-[#173D2D] hover:bg-[#22543F] text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors"
                  >
                    Sewa Sekarang
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F5F6F4] text-gray-900">
      {/* 1. NAVBAR */}
      <Navbar />

      <main className="flex-1">
        {/* 2. HERO SECTION */}
        <section className="relative overflow-hidden bg-[#173D2D] text-white">
          <div
            className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#FF791A]/15 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-emerald-400/10 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              {/* Konten Teks Hero */}
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold tracking-wide text-orange-300">
                  <span className="w-2 h-2 rounded-full bg-[#FF791A]" />
                  RENTAL HANDY TALKY KHUSUS EVENT
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.15]">
                  Komunikasi Event Lebih Terkoordinasi
                </h1>

                <p className="text-base sm:text-lg text-white/80 leading-relaxed max-w-2xl">
                  PIPHT RENT menyediakan layanan penyewaan Handy Talky (HT)
                  untuk Event Organizer, wedding organizer, panitia konser,
                  pameran, corporate event, dan kebutuhan operasional lapangan.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <Link
                    href="/katalog"
                    className="inline-flex items-center justify-center bg-[#FF791A] hover:bg-[#E5650B] text-white font-semibold px-6 py-3.5 rounded-lg shadow-sm transition-colors text-sm sm:text-base"
                  >
                    Lihat Produk
                  </Link>
                  <Link
                    href="#produk"
                    className="inline-flex items-center justify-center bg-white/10 hover:bg-white/20 text-white border border-white/25 font-semibold px-6 py-3.5 rounded-lg transition-colors text-sm sm:text-base"
                  >
                    Booking Sekarang
                  </Link>
                </div>

                {/* Tag segmen acara */}
                <div className="pt-4 flex flex-wrap gap-2 text-xs text-white/75">
                  {[
                    "Event Organizer",
                    "Wedding Organizer",
                    "Konser & Pameran",
                    "Corporate Event",
                    "Operasional Lapangan",
                  ].map((segmen) => (
                    <span
                      key={segmen}
                      className="px-3 py-1 rounded-md bg-white/5 border border-white/10"
                    >
                      {segmen}
                    </span>
                  ))}
                </div>
              </div>

              {/* Visual HT Hero */}
              <div className="lg:col-span-5">
                <div className="relative rounded-2xl bg-white/5 border border-white/15 p-6 sm:p-8 backdrop-blur-xs">
                  <HTVisualPlaceholder
                    variant="hero"
                    label="Placeholder Visual Perangkat HT"
                  />

                  <div className="mt-4 grid grid-cols-2 gap-3 text-left">
                    <div className="rounded-xl bg-white/10 border border-white/10 p-3">
                      <p className="text-[11px] text-white/65">
                        Pilihan Produk
                      </p>
                      <Suspense
                        fallback={
                          <p className="text-sm font-semibold text-white/70">
                            Memuat...
                          </p>
                        }
                      >
                        <HeroUnitCountBadge />
                      </Suspense>
                    </div>
                    <div className="rounded-xl bg-white/10 border border-white/10 p-3">
                      <p className="text-[11px] text-white/65">Sistem Sewa</p>
                      <p className="text-sm font-semibold text-white">
                        Sesuai Tanggal &amp; Unit
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. KEUNGGULAN */}
        <section className="py-16 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-bold uppercase tracking-widest text-[#FF791A] mb-2">
                Mengapa PIPHT RENT
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#173D2D] tracking-tight">
                Dirancang untuk Kelancaran Komunikasi Acara Anda
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {KEUNGGULAN_LIST.map((item) => (
                <div
                  key={item.judul}
                  className="bg-white rounded-2xl p-6 border border-gray-200/80 shadow-xs hover:shadow-md transition-shadow"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#173D2D]/10 text-[#173D2D] flex items-center justify-center mb-5">
                    {item.ikon}
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    {item.judul}
                  </h3>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    {item.deskripsi}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. PRODUK UNGGULAN (DARI SUPABASE) */}
        <Suspense
          fallback={
            <section
              id="produk"
              className="py-16 sm:py-20 bg-white border-y border-gray-200/70"
            >
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <p className="text-sm text-gray-500">
                  Memuat katalog unit HT...
                </p>
              </div>
            </section>
          }
        >
          <FeaturedProductsSection />
        </Suspense>

        {/* 5. CARA BOOKING */}
        <section id="cara-sewa" className="py-16 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <p className="text-xs font-bold uppercase tracking-widest text-[#FF791A] mb-2">
                Alur Pemesanan
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#173D2D] tracking-tight">
                Cara Booking HT di PIPHT RENT
              </h2>
              <p className="text-sm sm:text-base text-gray-600 mt-2">
                Proses pemesanan dibuat ringkas agar panitia event bisa segera
                mengamankan unit sesuai jadwal acara.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {LANGKAH_BOOKING.map((step) => (
                <div
                  key={step.nomor}
                  className="bg-white rounded-2xl p-6 border border-gray-200/80 relative"
                >
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#FF791A] text-white font-bold text-sm mb-5">
                    {step.nomor}
                  </span>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    {step.judul}
                  </h3>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    {step.deskripsi}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. CTA BOOKING */}
        <section className="pb-16 sm:pb-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-3xl bg-[#173D2D] text-white px-6 py-12 sm:px-12 sm:py-16">
              <div
                className="pointer-events-none absolute -right-16 -top-16 w-64 h-64 rounded-full bg-[#FF791A]/20 blur-2xl"
                aria-hidden="true"
              />

              <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                <div className="max-w-2xl space-y-3">
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                    Siap Mengamankan Unit HT untuk Event Anda?
                  </h2>
                  <p className="text-sm sm:text-base text-white/80 leading-relaxed">
                    Cek pilihan produk kami dan rencanakan jumlah unit serta
                    tanggal pemakaian agar koordinasi seluruh tim lapangan
                    berjalan rapi.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3 shrink-0">
                  <Link
                    href="/katalog"
                    className="inline-flex items-center justify-center bg-[#FF791A] hover:bg-[#E5650B] text-white font-semibold px-6 py-3.5 rounded-lg transition-colors text-sm sm:text-base"
                  >
                    Booking Sekarang
                  </Link>
                  <Link
                    href="/#kontak"
                    className="inline-flex items-center justify-center bg-white/10 hover:bg-white/20 text-white border border-white/25 font-semibold px-6 py-3.5 rounded-lg transition-colors text-sm sm:text-base"
                  >
                    Info Kontak
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 7. FOOTER */}
      <Footer />
    </div>
  );
}