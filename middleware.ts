// ============================================================
// middleware.ts — Penjaga Halaman (Route Guard)
// ============================================================
// Penjelasan untuk pemula:
// Middleware adalah kode yang berjalan SEBELUM halaman dimuat.
// Fungsinya: memeriksa apakah user sudah login atau belum,
// lalu memutuskan apakah user boleh mengakses halaman tersebut.
//
// Contoh:
// - User belum login coba akses /booking → redirect ke /login
// - User sudah login coba akses /login → redirect ke /
// - User bukan admin coba akses /admin → redirect ke /
// ============================================================

import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  // Buat koneksi Supabase di middleware
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Ambil data user yang sedang login
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl

  // ─────────────────────────────────────────
  // ATURAN 1: Halaman yang butuh login
  // /booking dan /booking-saya butuh login
  // ─────────────────────────────────────────
  if (!user && (pathname.startsWith('/booking') || pathname.startsWith('/booking-saya'))) {
    const redirectUrl = request.nextUrl.clone()
    redirectUrl.pathname = '/login'
    // Simpan tujuan asal agar setelah login bisa redirect balik
    redirectUrl.searchParams.set('redirect', pathname)
    return NextResponse.redirect(redirectUrl)
  }

  // ─────────────────────────────────────────
  // ATURAN 2: Halaman admin butuh role 'admin'
  // ─────────────────────────────────────────
  if (pathname.startsWith('/admin')) {
    if (!user) {
      // Belum login → ke halaman login
      const redirectUrl = request.nextUrl.clone()
      redirectUrl.pathname = '/login'
      redirectUrl.searchParams.set('redirect', pathname)
      return NextResponse.redirect(redirectUrl)
    }

    // Cek role user dari tabel users
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single()

    if (!userData || userData.role !== 'admin') {
      // Bukan admin → ke halaman utama
      const redirectUrl = request.nextUrl.clone()
      redirectUrl.pathname = '/'
      return NextResponse.redirect(redirectUrl)
    }
  }

  // ─────────────────────────────────────────
  // ATURAN 3: Sudah login tapi buka /login
  // → redirect ke halaman utama
  // ─────────────────────────────────────────
  if (user && pathname === '/login') {
    const redirectUrl = request.nextUrl.clone()
    redirectUrl.pathname = '/'
    return NextResponse.redirect(redirectUrl)
  }

  return supabaseResponse
}

// Tentukan halaman mana yang diproses oleh middleware ini
// (jangan proses file statis dan gambar — tidak perlu dicek)
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|images|api/webhooks).*)',
  ],
}
