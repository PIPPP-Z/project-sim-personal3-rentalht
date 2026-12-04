'use client'

import { useEffect, useMemo, useState } from "react";
import Link from 'next/link'
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";

const NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Katalog HT', href: '/katalog' },
  { label: 'Cara Sewa', href: '/#cara-sewa' },
  { label: 'Kontak', href: '/#kontak' },
]

export default function Navbar() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [menuTerbuka, setMenuTerbuka] = useState(false);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [role, setRole] = useState<"admin" | "customer" | null>(null);

  useEffect(() => {
    let active = true;

    async function loadSession() {
      // Cek sesi mode demo terlebih dahulu
      if (typeof window !== "undefined") {
        const demoRole = localStorage.getItem("demo_role");
        if (demoRole === "admin" || demoRole === "customer") {
          setUserId(`demo-${demoRole}`);
          setDisplayName(demoRole === "admin" ? "Admin Demo" : "Customer Demo");
          setRole(demoRole);
          setAuthLoaded(true);
          return;
        }
      }

      const { data: authData } = await supabase.auth.getUser();
      const user = authData.user;

      if (!active) return;

      if (!user) {
        setUserId(null);
        setDisplayName(null);
        setRole(null);
        setAuthLoaded(true);
        return;
      }

      setUserId(user.id);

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

      setDisplayName(
        profile?.full_name || user.email?.split("@")[0] || "Pengguna",
      );
      setRole(profile?.role === "admin" ? "admin" : "customer");
      setAuthLoaded(true);
    }

    loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      loadSession();
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  async function handleLogout() {
    if (typeof window !== "undefined") {
      document.cookie = "demo_role=; path=/; max-age=0"; // <--- TAMBAHKAN BARIS INI
      localStorage.removeItem("demo_role");
    }
    await supabase.auth.signOut();
    setMenuTerbuka(false);
    setUserId(null);
    setDisplayName(null);
    setRole(null);
    router.refresh();
    window.location.href = "/login";
  }

  return (
    <header className="sticky top-0 z-50 w-full">
      {/* Top utility bar */}
      <div className="bg-[#173D2D] text-white/85 text-xs py-2 px-4 border-b border-white/10">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span className="hidden sm:inline">
            Solusi Komunikasi Event • EO • Wedding • Konser • Lapangan
          </span>
          <span className="sm:hidden font-medium">
            Rental HT Khusus Event &amp; Operasional
          </span>
          <span className="text-white/75">
            {role === "admin"
              ? "Mode Pengelola • Dashboard Admin Aktif"
              : "Unit Terawat & Siap Pakai"}
          </span>
        </div>
      </div>

      {/* Main Navigation */}
      <div className="bg-white/95 backdrop-blur-md border-b border-gray-200/80 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Logo PIPHT RENT */}
          <Link href="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-9 h-9 rounded-lg bg-[#173D2D] flex items-center justify-center text-white shadow-xs group-hover:bg-[#22543F] transition-colors">
              <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 3v4" />
                <rect x="7" y="7" width="10" height="14" rx="2" />
                <path d="M10 11h4" />
                <path d="M10 15h4" />
                <path d="M16.5 4.5a5 5 0 0 1 0 7" />
                <path d="M19 2a8.5 8.5 0 0 1 0 12" />
              </svg>
            </div>
            <div className="leading-tight">
              <span className="block text-base sm:text-lg font-bold tracking-tight text-[#173D2D]">
                PIPHT RENT
              </span>
              <span className="block text-[10px] font-medium uppercase tracking-widest text-gray-500">
                Event HT Rental
              </span>
            </div>
          </Link>

          {/* Desktop Menu */}
          <nav
            className="hidden md:flex items-center gap-6 lg:gap-7"
            aria-label="Navigasi utama"
          >
            {NAV_LINKS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="text-sm font-medium text-gray-700 hover:text-[#173D2D] transition-colors"
              >
                {item.label}
              </Link>
            ))}

            {authLoaded && userId && role === "customer" && (
              <Link
                href="/booking-saya"
                className="text-sm font-semibold text-[#173D2D] hover:text-[#FF791A] transition-colors"
              >
                Booking Saya
              </Link>
            )}
          </nav>

          {/* Desktop CTA + Role Switcher + Mobile Hamburger */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {authLoaded && !userId && (
              <>
                <Link
                  href="/login"
                  className="hidden sm:inline-flex items-center justify-center border border-gray-300 hover:border-[#173D2D] text-gray-800 hover:text-[#173D2D] text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
                >
                  Masuk
                </Link>
                <Link
                  href="/katalog"
                  className="hidden sm:inline-flex items-center justify-center bg-[#FF791A] hover:bg-[#E5650B] text-white text-sm font-semibold px-4 py-2 rounded-lg shadow-xs transition-colors"
                >
                  Booking Sekarang
                </Link>
              </>
            )}

            {authLoaded && userId && role === "admin" && (
              <>
                <Link
                  href="/admin"
                  className="hidden sm:inline-flex items-center gap-2 bg-[#173D2D] hover:bg-[#22543F] text-white text-sm font-semibold px-4 py-2 rounded-lg shadow-xs transition-colors"
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-[#FF791A] text-white px-1.5 py-0.5 rounded">
                    Admin
                  </span>
                  <span>Dashboard</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="hidden sm:inline-flex items-center justify-center border border-gray-300 hover:border-red-300 hover:bg-red-50 text-gray-700 hover:text-red-700 text-xs font-semibold px-3 py-2 rounded-lg transition-colors cursor-pointer"
                >
                  Keluar
                </button>
              </>
            )}

            {authLoaded && userId && role === "customer" && (
              <>
                <span className="hidden lg:inline-block text-xs font-medium text-gray-600 max-w-32 truncate">
                  Halo, <strong className="text-gray-900">{displayName}</strong>
                </span>
                <Link
                  href="/katalog"
                  className="hidden sm:inline-flex items-center justify-center bg-[#FF791A] hover:bg-[#E5650B] text-white text-sm font-semibold px-4 py-2 rounded-lg shadow-xs transition-colors"
                >
                  Booking Sekarang
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="hidden sm:inline-flex items-center justify-center border border-gray-300 hover:border-red-300 hover:bg-red-50 text-gray-700 hover:text-red-700 text-xs font-semibold px-3 py-2 rounded-lg transition-colors cursor-pointer"
                >
                  Keluar
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setMenuTerbuka((prev) => !prev)}
              className="md:hidden inline-flex items-center justify-center p-2 rounded-lg text-[#173D2D] hover:bg-gray-100 transition-colors cursor-pointer"
              aria-label={menuTerbuka ? "Tutup menu" : "Buka menu"}
              aria-expanded={menuTerbuka}
            >
              {menuTerbuka ? (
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
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              ) : (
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
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {menuTerbuka && (
          <div className="md:hidden border-t border-gray-100 bg-white px-4 py-4 space-y-2">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMenuTerbuka(false)}
                className="block px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-[#F5F6F4] hover:text-[#173D2D] transition-colors"
              >
                {item.label}
              </Link>
            ))}

            {authLoaded && userId && role === "customer" && (
              <Link
                href="/booking-saya"
                onClick={() => setMenuTerbuka(false)}
                className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-[#173D2D] bg-[#F5F6F4]"
              >
                Booking Saya
              </Link>
            )}

            {authLoaded && userId && role === "admin" && (
              <Link
                href="/admin"
                onClick={() => setMenuTerbuka(false)}
                className="flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#173D2D]"
              >
                <span>Dashboard Admin</span>
                <span className="text-[10px] font-bold uppercase bg-[#FF791A] px-2 py-0.5 rounded">
                  Admin
                </span>
              </Link>
            )}

            <div className="pt-2 border-t border-gray-100 space-y-2">
              {authLoaded && !userId ? (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMenuTerbuka(false)}
                    className="block w-full text-center border border-gray-300 text-gray-800 text-sm font-semibold px-5 py-2.5 rounded-lg"
                  >
                    Masuk / Daftar Akun
                  </Link>
                  <Link
                    href="/katalog"
                    onClick={() => setMenuTerbuka(false)}
                    className="block w-full text-center bg-[#FF791A] hover:bg-[#E5650B] text-white text-sm font-semibold px-5 py-3 rounded-lg transition-colors"
                  >
                    Booking Sekarang
                  </Link>
                </>
              ) : (
                authLoaded && (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="block w-full text-center border border-red-200 bg-red-50 text-red-700 text-sm font-semibold px-5 py-2.5 rounded-lg cursor-pointer"
                  >
                    Keluar ({displayName})
                  </button>
                )
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}