'use client'

import { useState } from 'react'
import Link from 'next/link'

const NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Katalog HT', href: '/katalog' },
  { label: 'Cara Sewa', href: '/#cara-sewa' },
  { label: 'Kontak', href: '/#kontak' },
]

export default function Navbar() {
  const [menuTerbuka, setMenuTerbuka] = useState(false)

  return (
    <header className="sticky top-0 z-50 w-full">
      {/* Top utility bar — terinspirasi gaya header TrailPeak */}
      <div className="bg-[#173D2D] text-white/85 text-xs py-2 px-4 border-b border-white/10">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span className="hidden sm:inline">
            Solusi Komunikasi Event • EO • Wedding • Konser • Lapangan
          </span>
          <span className="sm:hidden font-medium">
            Rental HT Khusus Event & Operasional
          </span>
          <span className="text-white/75">
            Unit Terawat &amp; Siap Pakai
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
          <nav className="hidden md:flex items-center gap-8" aria-label="Navigasi utama">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="text-sm font-medium text-gray-700 hover:text-[#173D2D] transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Desktop CTA + Mobile Hamburger */}
          <div className="flex items-center gap-3">
            <Link
              href="/katalog"
              className="hidden sm:inline-flex items-center justify-center bg-[#FF791A] hover:bg-[#E5650B] text-white text-sm font-semibold px-5 py-2.5 rounded-lg shadow-xs transition-colors"
            >
              Booking Sekarang
            </Link>

            <button
              type="button"
              onClick={() => setMenuTerbuka((prev) => !prev)}
              className="md:hidden inline-flex items-center justify-center p-2 rounded-lg text-[#173D2D] hover:bg-gray-100 transition-colors cursor-pointer"
              aria-label={menuTerbuka ? 'Tutup menu' : 'Buka menu'}
              aria-expanded={menuTerbuka}
            >
              {menuTerbuka ? (
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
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
            <Link
              href="/katalog"
              onClick={() => setMenuTerbuka(false)}
              className="block w-full text-center bg-[#FF791A] hover:bg-[#E5650B] text-white text-sm font-semibold px-5 py-3 rounded-lg transition-colors mt-2"
            >
              Booking Sekarang
            </Link>
          </div>
        )}
      </div>
    </header>
  )
}
