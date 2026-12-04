'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Navbar from '@/components/customer/Navbar'
import Footer from '@/components/customer/Footer'
import { createClient } from '@/lib/supabase-browser'

interface RecentPenyewaan {
  id_penyewaan: string
  kode_penyewaan: string | null
  tanggal_sewa: string
  tanggal_kembali: string
  total_biaya: number
  status_transaksi: string | null
  lokasi_event: string | null
  pelanggan?: {
    nama_pelanggan?: string | null
    nomor_kontak?: string | null
  } | null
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
  const s = (status || 'pending').toLowerCase()
  if (s === 'confirmed') {
    return {
      label: 'Dikonfirmasi',
      className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    }
  }
  if (s === 'ongoing') {
    return {
      label: 'Sedang Disewa',
      className: 'bg-blue-50 text-blue-700 border-blue-200',
    }
  }
  if (s === 'completed') {
    return {
      label: 'Selesai',
      className: 'bg-[#173D2D]/10 text-[#173D2D] border-[#173D2D]/20',
    }
  }
  if (s === 'cancelled') {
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

export default function AdminDashboardPage() {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])

  const [checkingAuth, setCheckingAuth] = useState(true)
  const [authorized, setAuthorized] = useState(false)
  const [adminName, setAdminName] = useState('Admin')
  const [loadingStats, setLoadingStats] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const [totalJenisHt, setTotalJenisHt] = useState(0)
  const [totalStokArmada, setTotalStokArmada] = useState(0)
  const [totalBooking, setTotalBooking] = useState(0)
  const [pendingBooking, setPendingBooking] = useState(0)
  const [totalPendapatan, setTotalPendapatan] = useState(0)
  const [recentBookings, setRecentBookings] = useState<RecentPenyewaan[]>([])

  async function handleLogoutAdmin() {
    if (typeof window !== "undefined") {
      document.cookie = "demo_role=; path=/; max-age=0";
      localStorage.removeItem("demo_role");
    }
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  async function loadDashboardData() {
    setLoadingStats(true);
    setErrorMsg(null);

    const [htRes, sewaRes, recentRes] = await Promise.all([
      supabase.from("perangkat_ht").select("id_perangkat, stok_tersedia"),
      supabase
        .from("penyewaan")
        .select("id_penyewaan, status_transaksi, total_biaya"),
      supabase
        .from("penyewaan")
        .select(
          `
          id_penyewaan,
          kode_penyewaan,
          tanggal_sewa,
          tanggal_kembali,
          total_biaya,
          status_transaksi,
          lokasi_event,
          pelanggan (
            nama_pelanggan,
            nomor_kontak
          )
        `,
        )
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

    if (htRes.error || sewaRes.error || recentRes.error) {
      setErrorMsg(
        htRes.error?.message ||
          sewaRes.error?.message ||
          recentRes.error?.message ||
          "Gagal memuat ringkasan data dashboard.",
      );
    }

    const htList =
      (htRes.data as Array<{
        id_perangkat: string;
        stok_tersedia: number;
      }> | null) ?? [];
    setTotalJenisHt(htList.length);
    setTotalStokArmada(
      htList.reduce((acc, item) => acc + (Number(item.stok_tersedia) || 0), 0),
    );

    const sewaList =
      (sewaRes.data as Array<{
        id_penyewaan: string;
        status_transaksi: string | null;
        total_biaya: number;
      }> | null) ?? [];

    setTotalBooking(sewaList.length);
    setPendingBooking(
      sewaList.filter(
        (s) => (s.status_transaksi || "pending").toLowerCase() === "pending",
      ).length,
    );
    setTotalPendapatan(
      sewaList
        .filter((s) =>
          ["confirmed", "ongoing", "completed"].includes(
            (s.status_transaksi || "").toLowerCase(),
          ),
        )
        .reduce((acc, s) => acc + (Number(s.total_biaya) || 0), 0),
    );

    setRecentBookings(
      (recentRes.data as unknown as RecentPenyewaan[] | null) ?? [],
    );
    setLoadingStats(false);
  }

  useEffect(() => {
    let active = true;

    async function initAdminDashboard() {
      setCheckingAuth(true);

      // Izinkan akses langsung jika masuk lewat tombol Demo Admin
      if (
        typeof window !== "undefined" &&
        localStorage.getItem("demo_role") === "admin"
      ) {
        setAdminName("Admin Demo");
        setAuthorized(true);
        setCheckingAuth(false);
        await loadDashboardData();
        return;
      }

      const { data: authData } = await supabase.auth.getUser();
      const user = authData.user;

      if (!user) {
        router.push("/login?next=%2Fadmin");
        return;
      }

      const { data: profileData } = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", user.id)
        .single();

      if (!active) return;

      const profile = profileData as {
        full_name?: string | null;
        role?: string | null;
      } | null;

      if (profile?.role === "admin") {
        setAdminName(profile.full_name || user.email?.split("@")[0] || "Admin");
        setAuthorized(true);
        setCheckingAuth(false);
        await loadDashboardData();
      } else {
        setAuthorized(false);
        setCheckingAuth(false);
      }
    }

    initAdminDashboard();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabase, router]);

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F6F4] text-sm text-gray-600">
        Memverifikasi akses admin...
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F5F6F4] text-gray-900">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="max-w-md w-full bg-white rounded-2xl border border-gray-200/80 p-8 text-center space-y-4 shadow-xs">
            <h1 className="text-xl font-bold text-[#173D2D]">
              Akses Khusus Admin
            </h1>
            <p className="text-sm text-gray-600">
              Halaman Dashboard Admin ini hanya dapat diakses oleh akun dengan
              peran admin.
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
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F6F4] text-gray-900">
      <Navbar />

      <main className="flex-1">
        {/* Hero Header */}
        <section className="relative overflow-hidden bg-[#173D2D] text-white py-12 sm:py-16">
          <div
            className="pointer-events-none absolute -top-20 -right-20 w-80 h-80 rounded-full bg-[#FF791A]/15 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold tracking-wide text-orange-300 mb-4">
                <span className="w-2 h-2 rounded-full bg-[#FF791A]" />
                PANEL KENDALI OPERASIONAL
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
                Dashboard Admin
              </h1>
              <p className="mt-2 text-sm sm:text-base text-white/80">
                Selamat datang,{" "}
                <span className="font-semibold text-white">{adminName}</span>.
                Pantau stok perangkat HT dan kelola seluruh transaksi penyewaan
                di satu tempat.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={loadDashboardData}
                disabled={loadingStats}
                className="inline-flex items-center justify-center rounded-lg bg-[#FF791A] hover:bg-[#E5650B] disabled:opacity-60 text-white font-semibold px-5 py-3 text-sm transition-colors cursor-pointer"
              >
                {loadingStats ? "Memperbarui..." : "Refresh Data"}
              </button>
              <button
                type="button"
                onClick={handleLogoutAdmin}
                className="inline-flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold px-4 py-3 text-sm transition-colors cursor-pointer"
              >
                Keluar
              </button>
            </div>
          </div>
        </section>

        {/* Konten Utama */}
        <section className="py-10 sm:py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            {errorMsg && (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
                {errorMsg}
              </div>
            )}

            {/* Kartu Ringkasan Statistik */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-white rounded-2xl border border-gray-200/80 p-6 shadow-xs">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Total Armada HT
                </p>
                <p className="mt-2 text-3xl font-bold text-[#173D2D]">
                  {totalStokArmada}{" "}
                  <span className="text-sm font-medium text-gray-500">
                    Unit
                  </span>
                </p>
                <p className="mt-1 text-xs text-gray-600">
                  Tersebar dalam {totalJenisHt} tipe/paket perangkat
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-gray-200/80 p-6 shadow-xs">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Menunggu Konfirmasi
                </p>
                <p className="mt-2 text-3xl font-bold text-[#FF791A]">
                  {pendingBooking}{" "}
                  <span className="text-sm font-medium text-gray-500">
                    Pesanan
                  </span>
                </p>
                <p className="mt-1 text-xs text-gray-600">
                  Perlu verifikasi jadwal &amp; ketersediaan
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-gray-200/80 p-6 shadow-xs">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Total Transaksi Sewa
                </p>
                <p className="mt-2 text-3xl font-bold text-[#173D2D]">
                  {totalBooking}
                </p>
                <p className="mt-1 text-xs text-gray-600">
                  Seluruh riwayat pemesanan masuk
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-gray-200/80 p-6 shadow-xs">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Pendapatan Terkonfirmasi
                </p>
                <p className="mt-2 text-2xl font-bold text-emerald-700">
                  Rp {totalPendapatan.toLocaleString("id-ID")}
                </p>
                <p className="mt-1 text-xs text-gray-600">
                  Status confirmed, ongoing &amp; completed
                </p>
              </div>
            </div>

            {/* Menu Manajemen Utama */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Link
                href="/admin/booking"
                className="group bg-white rounded-2xl border border-gray-200/80 hover:border-[#173D2D]/40 p-6 sm:p-7 shadow-xs transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#FF791A] bg-[#FF791A]/10 px-3 py-1 rounded-full">
                    Operasional Sewa
                  </span>
                  <h2 className="text-xl font-bold text-[#173D2D] group-hover:text-[#FF791A] transition-colors">
                    Manajemen Booking &amp; Jadwal →
                  </h2>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    Konfirmasi pesanan baru, tandai unit sedang disewa, atau
                    selesaikan pengembalian perangkat HT setelah acara selesai.
                  </p>
                </div>
                <div className="text-xs font-semibold text-[#173D2D]">
                  {pendingBooking > 0
                    ? `${pendingBooking} pesanan menunggu tindakan`
                    : "Buka daftar penyewaan"}
                </div>
              </Link>

              <Link
                href="/admin/ht"
                className="group bg-white rounded-2xl border border-gray-200/80 hover:border-[#173D2D]/40 p-6 sm:p-7 shadow-xs transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#173D2D] bg-[#173D2D]/10 px-3 py-1 rounded-full">
                    Inventaris Armada
                  </span>
                  <h2 className="text-xl font-bold text-[#173D2D] group-hover:text-[#FF791A] transition-colors">
                    Kelola Unit &amp; Stok HT →
                  </h2>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    Tambah tipe perangkat atau paket HT baru, sesuaikan jumlah
                    stok armada tersedia, dan perbarui tarif sewa harian.
                  </p>
                </div>
                <div className="text-xs font-semibold text-[#173D2D]">
                  {totalJenisHt} tipe perangkat terdaftar ({totalStokArmada}{" "}
                  unit)
                </div>
              </Link>
            </div>

            {/* Tabel Ringkas 5 Transaksi Terbaru */}
            <div className="bg-white rounded-2xl border border-gray-200/80 p-6 sm:p-7 shadow-xs space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-[#173D2D]">
                    Transaksi Penyewaan Terbaru
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500">
                    5 pesanan terakhir yang masuk ke sistem
                  </p>
                </div>
                <Link
                  href="/admin/booking"
                  className="text-xs sm:text-sm font-semibold text-[#FF791A] hover:text-[#E5650B]"
                >
                  Lihat Semua →
                </Link>
              </div>

              {recentBookings.length === 0 ? (
                <div className="rounded-xl bg-[#F5F6F4] p-8 text-center text-sm text-gray-500">
                  Belum ada data transaksi penyewaan.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500">
                        <th className="py-3 pr-4">Kode</th>
                        <th className="py-3 pr-4">Pemesan</th>
                        <th className="py-3 pr-4">Jadwal Sewa</th>
                        <th className="py-3 pr-4">Total Biaya</th>
                        <th className="py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {recentBookings.map((item) => {
                        const badge = getStatusBadge(item.status_transaksi);
                        return (
                          <tr
                            key={item.id_penyewaan}
                            className="hover:bg-[#F5F6F4]/60"
                          >
                            <td className="py-3.5 pr-4 font-bold text-[#173D2D]">
                              {item.kode_penyewaan ||
                                item.id_penyewaan.slice(0, 8).toUpperCase()}
                            </td>
                            <td className="py-3.5 pr-4">
                              <div className="font-semibold text-gray-900">
                                {item.pelanggan?.nama_pelanggan || "-"}
                              </div>
                              <div className="text-xs text-gray-500">
                                {item.lokasi_event || "-"}
                              </div>
                            </td>
                            <td className="py-3.5 pr-4 text-gray-700 whitespace-nowrap">
                              {formatTanggalIndo(item.tanggal_sewa)} –{" "}
                              {formatTanggalIndo(item.tanggal_kembali)}
                            </td>
                            <td className="py-3.5 pr-4 font-semibold text-gray-900 whitespace-nowrap">
                              Rp{" "}
                              {Number(item.total_biaya).toLocaleString("id-ID")}
                            </td>
                            <td className="py-3.5">
                              <span
                                className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full border ${badge.className}`}
                              >
                                {badge.label}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}