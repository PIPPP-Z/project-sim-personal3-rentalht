"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/customer/Navbar";
import Footer from "@/components/customer/Footer";
import { createClient } from "@/lib/supabase-browser";

interface DetailPenyewaanRow {
  id_perangkat: string;
  jumlah_unit: number;
  subtotal: number;
  perangkat_ht?: {
    model_seri?: string | null;
    tipe_frekuensi?: string | null;
    stok_tersedia?: number | null;
  } | null;
}

interface AdminPenyewaanItem {
  id_penyewaan: string;
  kode_penyewaan: string | null;
  tanggal_sewa: string;
  tanggal_kembali: string;
  total_biaya: number;
  status_transaksi: string | null;
  lokasi_event: string | null;
  catatan: string | null;
  pelanggan?: {
    nama_pelanggan?: string | null;
    nomor_kontak?: string | null;
  } | null;
  detail_penyewaan?: DetailPenyewaanRow[] | null;
}

function formatTanggalIndo(dateStr: string): string {
  if (!dateStr) return "-";
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getStatusBadge(status: string | null) {
  const s = (status || "pending").toLowerCase();
  if (s === "confirmed") {
    return {
      label: "Dikonfirmasi",
      className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    };
  }
  if (s === "ongoing") {
    return {
      label: "Sedang Disewa",
      className: "bg-blue-50 text-blue-700 border-blue-200",
    };
  }
  if (s === "completed") {
    return {
      label: "Selesai",
      className: "bg-[#173D2D]/10 text-[#173D2D] border-[#173D2D]/20",
    };
  }
  if (s === "cancelled") {
    return {
      label: "Dibatalkan",
      className: "bg-red-50 text-red-700 border-red-200",
    };
  }
  return {
    label: "Menunggu Konfirmasi",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  };
}

export default function AdminBookingPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [bookings, setBookings] = useState<AdminPenyewaanItem[]>([]);
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  async function fetchBookings() {
    setLoading(true);
    setErrorMsg(null);

    const { data, error } = await supabase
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
        catatan,
        pelanggan (
          nama_pelanggan,
          nomor_kontak
        ),
        detail_penyewaan (
          id_perangkat,
          jumlah_unit,
          subtotal,
          perangkat_ht (
            model_seri,
            tipe_frekuensi,
            stok_tersedia
          )
        )
      `,
      )
      .order("tanggal_sewa", { ascending: false });

    if (error) {
      setErrorMsg(error.message || "Gagal memuat daftar penyewaan.");
      setBookings([]);
    } else {
      setBookings((data as unknown as AdminPenyewaanItem[] | null) ?? []);
    }

    setLoading(false);
  }

  useEffect(() => {
    let active = true;

    async function initAdminBooking() {
      setCheckingAuth(true);

      // Izinkan akses langsung jika masuk lewat tombol Demo Admin
      if (
        typeof window !== "undefined" &&
        localStorage.getItem("demo_role") === "admin"
      ) {
        setAuthorized(true);
        setCheckingAuth(false);
        await fetchBookings();
        return;
      }

      const { data: authData } = await supabase.auth.getUser();
      const user = authData.user;

      if (!user) {
        router.push("/login?next=%2Fadmin%2Fbooking");
        return;
      }

      const { data: profileData } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (!active) return;

      const role = (profileData as { role?: string | null } | null)?.role;
      if (role === "admin") {
        setAuthorized(true);
        setCheckingAuth(false);
        await fetchBookings();
      } else {
        setAuthorized(false);
        setCheckingAuth(false);
      }
    }

    initAdminBooking();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabase, router]);

  async function handleStatusChange(
    booking: AdminPenyewaanItem,
    nextStatus: string,
  ) {
    const oldStatus = (booking.status_transaksi || "pending").toLowerCase();
    if (oldStatus === nextStatus) return;

    setUpdatingId(booking.id_penyewaan);
    setErrorMsg(null);
    setInfoMsg(null);

    const { data: updatedRows, error } = await supabase
      .from("penyewaan")
      .update({ status_transaksi: nextStatus } as never)
      .eq("id_penyewaan", booking.id_penyewaan)
      .select("id_penyewaan");

    if (error) {
      setErrorMsg(error.message || "Gagal mengubah status penyewaan.");
      setUpdatingId(null);
      return;
    }

    if (!updatedRows || updatedRows.length === 0) {
      setErrorMsg(
        "Perubahan ditolak oleh database (0 baris ter-update). Pastikan policy RLS UPDATE pada tabel penyewaan sudah aktif untuk admin.",
      );
      setUpdatingId(null);
      return;
    }

    // Sesuaikan stok tersedia saat status berpindah antara tidak aktif <-> aktif disewa
    const activeStates = ["confirmed", "ongoing"];
    const wasActive = activeStates.includes(oldStatus);
    const willBeActive = activeStates.includes(nextStatus);

    if (!wasActive && willBeActive) {
      for (const det of booking.detail_penyewaan ?? []) {
        const currentStock = Number(det.perangkat_ht?.stok_tersedia ?? 0);
        const nextStock = Math.max(
          0,
          currentStock - Number(det.jumlah_unit || 0),
        );
        await supabase
          .from("perangkat_ht")
          .update({ stok_tersedia: nextStock } as never)
          .eq("id_perangkat", det.id_perangkat);
      }
    } else if (wasActive && !willBeActive) {
      for (const det of booking.detail_penyewaan ?? []) {
        const currentStock = Number(det.perangkat_ht?.stok_tersedia ?? 0);
        const nextStock = currentStock + Number(det.jumlah_unit || 0);
        await supabase
          .from("perangkat_ht")
          .update({ stok_tersedia: nextStock } as never)
          .eq("id_perangkat", det.id_perangkat);
      }
    }

    setInfoMsg(
      `Penyewaan ${booking.kode_penyewaan || ""} diperbarui menjadi status "${nextStatus}".`,
    );
    await fetchBookings();
    setUpdatingId(null);
  }

  const filteredBookings = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return bookings.filter((b) => {
      const st = (b.status_transaksi || "pending").toLowerCase();
      const matchStatus = filterStatus === "ALL" || st === filterStatus;

      const unitNames = (b.detail_penyewaan ?? [])
        .map((d) => d.perangkat_ht?.model_seri ?? "")
        .join(" ")
        .toLowerCase();

      const matchQuery =
        !q ||
        (b.kode_penyewaan ?? "").toLowerCase().includes(q) ||
        (b.pelanggan?.nama_pelanggan ?? "").toLowerCase().includes(q) ||
        (b.lokasi_event ?? "").toLowerCase().includes(q) ||
        unitNames.includes(q);

      return matchStatus && matchQuery;
    });
  }, [bookings, filterStatus, searchTerm]);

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
              Halaman manajemen booking ini hanya dapat diakses oleh akun admin.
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
        <section className="relative overflow-hidden bg-[#173D2D] text-white py-12 sm:py-16">
          <div
            className="pointer-events-none absolute -top-20 -right-20 w-80 h-80 rounded-full bg-[#FF791A]/15 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div>
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-orange-300 hover:text-orange-200 mb-3"
              >
                ← Kembali ke Dashboard Admin
              </Link>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
                Manajemen Booking
              </h1>
              <p className="mt-2 text-sm sm:text-base text-white/80">
                Kelola konfirmasi pesanan, jadwal sewa, dan status pengembalian
                unit HT.
              </p>
            </div>

            <button
              type="button"
              onClick={fetchBookings}
              disabled={loading}
              className="inline-flex items-center justify-center rounded-lg bg-[#FF791A] hover:bg-[#E5650B] disabled:opacity-60 text-white font-semibold px-5 py-3 text-sm transition-colors shrink-0 cursor-pointer"
            >
              {loading ? "Memuat..." : "Refresh Booking"}
            </button>
          </div>
        </section>

        <section className="py-10 sm:py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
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

            <div className="bg-white rounded-2xl border border-gray-200/80 p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap gap-2">
                {[
                  { key: "ALL", label: "Semua" },
                  { key: "pending", label: "Pending" },
                  { key: "confirmed", label: "Confirmed" },
                  { key: "ongoing", label: "Ongoing" },
                  { key: "completed", label: "Completed" },
                  { key: "cancelled", label: "Cancelled" },
                ].map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setFilterStatus(f.key)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      filterStatus === f.key
                        ? "bg-[#173D2D] text-white"
                        : "bg-[#F5F6F4] text-gray-700 hover:bg-gray-200/70"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari kode booking, pemesan, lokasi, atau unit..."
                className="w-full md:w-72 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm focus:border-[#173D2D] focus:outline-none"
              />
            </div>

            {filteredBookings.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-200/80 p-10 text-center text-sm text-gray-500 shadow-xs">
                Tidak ada data booking yang cocok.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredBookings.map((b) => {
                  const currentStatus = (
                    b.status_transaksi || "pending"
                  ).toLowerCase();
                  const badge = getStatusBadge(currentStatus);
                  const busy = updatingId === b.id_penyewaan;
                  const details = b.detail_penyewaan ?? [];

                  const ringkasanUnit =
                    details.length > 0
                      ? details
                          .map(
                            (d) =>
                              `${d.perangkat_ht?.model_seri || "Unit HT"} (${d.jumlah_unit} Unit)`,
                          )
                          .join(", ")
                      : "Unit HT";

                  return (
                    <article
                      key={b.id_penyewaan}
                      className="bg-white rounded-2xl border border-gray-200/80 p-6 shadow-xs space-y-4"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-gray-100">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#173D2D] bg-[#173D2D]/10 px-3 py-1 rounded-full">
                              {b.kode_penyewaan ||
                                b.id_penyewaan.slice(0, 8).toUpperCase()}
                            </span>
                            <span
                              className={`text-xs font-semibold px-3 py-1 rounded-full border ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <h2 className="text-lg font-bold text-gray-900 pt-1">
                            {ringkasanUnit}
                          </h2>
                        </div>

                        <div className="lg:text-right">
                          <p className="text-xs text-gray-500">Total Sewa</p>
                          <p className="text-xl font-bold text-[#173D2D]">
                            Rp {Number(b.total_biaya).toLocaleString("id-ID")}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                        <div>
                          <p className="text-xs text-gray-500">
                            Pemesan &amp; WhatsApp
                          </p>
                          <p className="font-semibold text-gray-900">
                            {b.pelanggan?.nama_pelanggan || "-"}
                          </p>
                          <p className="text-xs text-gray-600">
                            {b.pelanggan?.nomor_kontak || "-"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">Jadwal Sewa</p>
                          <p className="font-semibold text-gray-900">
                            {formatTanggalIndo(b.tanggal_sewa)} –{" "}
                            {formatTanggalIndo(b.tanggal_kembali)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">Lokasi Event</p>
                          <p className="font-semibold text-gray-900">
                            {b.lokasi_event || "-"}
                          </p>
                        </div>
                      </div>

                      {b.catatan && (
                        <div className="rounded-xl bg-[#F5F6F4] px-4 py-2.5 text-xs text-gray-700">
                          <span className="font-semibold">Catatan:</span>{" "}
                          {b.catatan}
                        </div>
                      )}

                      <div className="pt-3 border-t border-gray-100 flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          disabled={busy || currentStatus === "confirmed"}
                          onClick={() => handleStatusChange(b, "confirmed")}
                          className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
                        >
                          Konfirmasi
                        </button>
                        <button
                          type="button"
                          disabled={busy || currentStatus === "ongoing"}
                          onClick={() => handleStatusChange(b, "ongoing")}
                          className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
                        >
                          Sedang Disewa
                        </button>
                        <button
                          type="button"
                          disabled={busy || currentStatus === "completed"}
                          onClick={() => handleStatusChange(b, "completed")}
                          className="px-3.5 py-2 rounded-lg bg-[#173D2D] hover:bg-[#22543F] disabled:opacity-45 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
                        >
                          Selesai Dikembalikan
                        </button>
                        <button
                          type="button"
                          disabled={busy || currentStatus === "cancelled"}
                          onClick={() => handleStatusChange(b, "cancelled")}
                          className="px-3.5 py-2 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 disabled:opacity-45 text-red-700 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
                        >
                          Batalkan
                        </button>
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