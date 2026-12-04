'use client'

import { Suspense, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import Navbar from '@/components/customer/Navbar'
import Footer from '@/components/customer/Footer'
import { createClient } from '@/lib/supabase-browser'

type ModeAuth = 'login' | 'register'
type LoginPortal = 'customer' | 'admin'

interface ProfileRoleRow {
  role: string | null
}

function LoginFormContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const nextUrl = searchParams.get('next')

  const [portal, setPortal] = useState<LoginPortal>(
    nextUrl?.startsWith('/admin') ? 'admin' : 'customer'
  )
  const [mode, setMode] = useState<ModeAuth>('login')
  const [fullName, setFullName] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [infoMsg, setInfoMsg] = useState<string | null>(null)

  function handleDemoAccess(targetRole: "customer" | "admin") {
    document.cookie = `demo_role=${targetRole}; path=/; max-age=86400`;
    localStorage.setItem("demo_role", targetRole);
    window.location.href = targetRole === "admin" ? "/admin" : "/katalog";
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErrorMsg(null)
    setInfoMsg(null)
    setLoading(true)

    try {
      const supabase = createClient()

      if (mode === 'login') {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })

        if (error) {
          setErrorMsg(error.message || 'Email atau kata sandi tidak sesuai.')
          return
        }

        const userId = data.user?.id
        let userRole = 'customer'

        if (userId) {
          const { data: profileData } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', userId)
            .single()

          const profile = profileData as ProfileRoleRow | null
          if (profile?.role) {
            userRole = profile.role
          }
        }

        if (portal === 'admin' && userRole !== 'admin') {
          await supabase.auth.signOut()
          setErrorMsg(
            'Akun ini terdaftar sebagai Customer, bukan Admin. Silakan masuk melalui tab Customer.'
          )
          return
        }

        if (userRole === 'admin') {
          const targetAdmin =
            nextUrl && nextUrl.startsWith('/admin') ? nextUrl : '/admin'
          window.location.href = targetAdmin
          return
        }

        const targetCustomer =
          nextUrl && !nextUrl.startsWith('/admin') ? nextUrl : '/katalog'
        window.location.href = targetCustomer
        return
      } else {
        if (!fullName.trim()) {
          setErrorMsg('Nama lengkap wajib diisi.')
          return
        }

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              phone_number: phoneNumber.trim(),
            },
          },
        })

        if (error) {
          setErrorMsg(error.message || 'Registrasi gagal dilakukan.')
          return
        }

        if (data.user?.id) {
          await supabase.from('profiles').upsert({
            id: data.user.id,
            full_name: fullName.trim(),
            phone_number: phoneNumber.trim() || null,
            role: 'customer',
          } as never)
        }

        if (data.session) {
          router.refresh()
          window.location.href = nextUrl || '/katalog'
          return
        } else {
          setInfoMsg(
            'Akun berhasil didaftarkan. Silakan cek email untuk verifikasi lalu masuk ke akun Anda.'
          )
          setMode('login')
        }
      }
    } catch {
      setErrorMsg('Terjadi kendala saat menghubungkan ke layanan autentikasi.')
    } finally {
      setLoading(false)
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
              {portal === "admin"
                ? "PORTAL ADMIN PIPHT RENT"
                : "AKUN PENYEWA PIPHT RENT"}
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
              {portal === "admin"
                ? "Masuk ke Dashboard Admin"
                : mode === "login"
                  ? "Masuk ke Akun Penyewa"
                  : "Daftar Akun Penyewa"}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-white/80 max-w-xl">
              {portal === "admin"
                ? "Kelola stok perangkat HT, konfirmasi pesanan penyewaan, dan pantau transaksi operasional."
                : "Kelola pemesanan unit Handy Talky, pantau jadwal event, dan akses riwayat sewa PIPHT RENT."}
            </p>
          </div>
        </section>

        <section className="py-12 sm:py-16">
          <div className="max-w-lg mx-auto px-4 sm:px-6">
            <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs p-6 sm:p-8">
              {/* Akses Cepat Mode Demo */}
              <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-900 mb-2.5">
                  Akses Cepat Mode Demo (Tanpa Login)
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleDemoAccess("customer")}
                    className="py-2.5 px-3 rounded-lg bg-[#FF791A] hover:bg-[#E5650B] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Demo Customer
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDemoAccess("admin")}
                    className="py-2.5 px-3 rounded-lg bg-[#173D2D] hover:bg-[#22543F] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Demo Admin
                  </button>
                </div>
              </div>

              {/* Pilihan Portal: Customer vs Admin */}
              <div className="mb-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-2">
                  Pilih Jenis Akun
                </p>
                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F5F6F4] border border-gray-200/70">
                  <button
                    type="button"
                    onClick={() => {
                      setPortal("customer");
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      portal === "customer"
                        ? "bg-[#FF791A] text-white shadow-xs"
                        : "text-gray-700 hover:text-[#173D2D]"
                    }`}
                  >
                    Penyewa / Customer
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPortal("admin");
                      setMode("login");
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      portal === "admin"
                        ? "bg-[#173D2D] text-white shadow-xs"
                        : "text-gray-700 hover:text-[#173D2D]"
                    }`}
                  >
                    Admin Pengelola
                  </button>
                </div>
              </div>

              {/* Tab Masuk / Daftar (khusus Customer) */}
              {portal === "customer" ? (
                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F5F6F4] border border-gray-200/70 mb-6">
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className={`py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                      mode === "login"
                        ? "bg-[#173D2D] text-white shadow-xs"
                        : "text-gray-700 hover:text-[#173D2D]"
                    }`}
                  >
                    Masuk
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("register");
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className={`py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                      mode === "register"
                        ? "bg-[#173D2D] text-white shadow-xs"
                        : "text-gray-700 hover:text-[#173D2D]"
                    }`}
                  >
                    Daftar Akun
                  </button>
                </div>
              ) : (
                <div className="mb-6 rounded-xl bg-[#173D2D]/5 border border-[#173D2D]/15 px-4 py-3 text-xs text-[#173D2D]">
                  Gunakan email dan kata sandi akun yang terdaftar dengan role{" "}
                  <span className="font-bold">admin</span>.
                </div>
              )}

              {errorMsg && (
                <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {errorMsg}
                </div>
              )}

              {infoMsg && (
                <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                  {infoMsg}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {portal === "customer" && mode === "register" && (
                  <>
                    <div>
                      <label
                        htmlFor="fullName"
                        className="block text-sm font-semibold text-gray-800 mb-1.5"
                      >
                        Nama Lengkap / Nama EO
                      </label>
                      <input
                        id="fullName"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Contoh: Afif Alayubi / Tim Event"
                        className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#173D2D] focus:outline-none focus:ring-2 focus:ring-[#173D2D]/15"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="phoneNumber"
                        className="block text-sm font-semibold text-gray-800 mb-1.5"
                      >
                        Nomor WhatsApp Aktif
                      </label>
                      <input
                        id="phoneNumber"
                        type="tel"
                        required
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="Contoh: 081234567890"
                        className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#173D2D] focus:outline-none focus:ring-2 focus:ring-[#173D2D]/15"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label
                    htmlFor="email"
                    className="block text-sm font-semibold text-gray-800 mb-1.5"
                  >
                    Alamat Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      portal === "admin" ? "admin@pipht.com" : "nama@email.com"
                    }
                    className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#173D2D] focus:outline-none focus:ring-2 focus:ring-[#173D2D]/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="password"
                    className="block text-sm font-semibold text-gray-800 mb-1.5"
                  >
                    Kata Sandi
                  </label>
                  <input
                    id="password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#173D2D] focus:outline-none focus:ring-2 focus:ring-[#173D2D]/15"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full mt-2 inline-flex items-center justify-center rounded-lg text-white font-semibold py-3 px-5 text-sm sm:text-base transition-colors cursor-pointer disabled:opacity-60 ${
                    portal === "admin"
                      ? "bg-[#173D2D] hover:bg-[#22543F]"
                      : "bg-[#FF791A] hover:bg-[#E5650B]"
                  }`}
                >
                  {loading
                    ? mode === "login"
                      ? "Memproses Masuk..."
                      : "Mendaftarkan Akun..."
                    : portal === "admin"
                      ? "Masuk sebagai Admin"
                      : mode === "login"
                        ? "Masuk Sekarang"
                        : "Buat Akun Baru"}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-gray-100 flex items-center justify-between text-xs sm:text-sm text-gray-600">
                <Link
                  href="/"
                  className="font-medium text-[#173D2D] hover:text-[#FF791A] transition-colors"
                >
                  ← Kembali ke Beranda
                </Link>
                <Link
                  href="/katalog"
                  className="font-medium text-[#173D2D] hover:text-[#FF791A] transition-colors"
                >
                  Lihat Katalog HT →
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F5F6F4] text-sm text-gray-600">
          Memuat halaman akun...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  )
}