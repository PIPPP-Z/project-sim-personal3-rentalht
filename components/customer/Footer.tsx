import Link from 'next/link'

export default function Footer() {
  return (
    <footer id="kontak" className="bg-[#173D2D] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Kolom 1: Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-[#FF791A] flex items-center justify-center text-white">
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
                </svg>
              </div>
              <span className="text-lg font-bold tracking-tight">PIPHT RENT</span>
            </div>
            <p className="text-sm text-white/75 leading-relaxed">
              Layanan penyewaan Handy Talky (HT) untuk mendukung kelancaran
              komunikasi event, konser, wedding, pameran, dan operasional lapangan.
            </p>
          </div>

          {/* Kolom 2: Navigasi */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white/90 mb-4">
              Navigasi
            </h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li>
                <Link href="/" className="hover:text-white transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/katalog" className="hover:text-white transition-colors">
                  Katalog HT
                </Link>
              </li>
              <li>
                <Link href="/#cara-sewa" className="hover:text-white transition-colors">
                  Cara Sewa
                </Link>
              </li>
              <li>
                <Link href="/booking-saya" className="hover:text-white transition-colors">
                  Booking Saya
                </Link>
              </li>
            </ul>
          </div>

          {/* Kolom 3: Kebutuhan Event */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white/90 mb-4">
              Cocok Untuk
            </h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li>Event Organizer &amp; Panitia</li>
              <li>Wedding Organizer</li>
              <li>Konser &amp; Pameran</li>
              <li>Corporate Event &amp; Lapangan</li>
            </ul>
          </div>

          {/* Kolom 4: Kontak Placeholder */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white/90 mb-4">
              Kontak
            </h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li>WhatsApp: +62 812-159-370-33</li>
              <li>Email: piprentht@gmail.com</li>
              <li>Lokasi: Bringin, Ngaliyan, Kota Semarang</li>
              <li>Jam Layanan: Senin – Sabtu</li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/60">
          <p>© 2026 PIPHT RENT. Rental Handy Talky Khusus Event.</p>
        </div>
      </div>
    </footer>
  )
}
