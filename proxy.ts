// ============================================================
// proxy.ts — Penjaga Halaman (Route Guard / Next.js 16 Proxy)
// ============================================================

import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

let sudahWarnSupabase = false

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const demoRole = request.cookies.get("demo_role")?.value;

  // ─────────────────────────────────────────
  // BYPASS MODE DEMO (Tanpa Login Supabase)
  // ─────────────────────────────────────────
  if (demoRole === "admin") {
    if (pathname === "/login") {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/admin";
      return NextResponse.redirect(redirectUrl);
    }
    return NextResponse.next({ request });
  }

  if (demoRole === "customer") {
    if (pathname.startsWith("/admin")) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/katalog";
      return NextResponse.redirect(redirectUrl);
    }
    if (pathname === "/login") {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/katalog";
      return NextResponse.redirect(redirectUrl);
    }
    return NextResponse.next({ request });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    if (!sudahWarnSupabase) {
      console.warn(
        "\n⚠️  [PIPHT RENT] NEXT_PUBLIC_SUPABASE_URL atau NEXT_PUBLIC_SUPABASE_ANON_KEY belum dikonfigurasi di .env.local.\n",
      );
      sudahWarnSupabase = true;
    }
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // ─────────────────────────────────────────
  // ATURAN 1: Halaman yang butuh login
  // /booking dan /booking-saya butuh login
  // ─────────────────────────────────────────
  if (
    !user &&
    (pathname.startsWith("/booking") || pathname.startsWith("/booking-saya"))
  ) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/login";
    redirectUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(redirectUrl);
  }

  // Ambil role user dari tabel profiles jika sudah login
  let userRole: string | null = null;
  if (user) {
    const { data: profileData } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    userRole =
      (profileData as { role?: string | null } | null)?.role ?? "customer";
  }

  // ─────────────────────────────────────────
  // ATURAN 2: Halaman admin butuh role 'admin'
  // ─────────────────────────────────────────
  if (pathname.startsWith("/admin")) {
    if (!user) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/login";
      redirectUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(redirectUrl);
    }

    if (userRole !== "admin") {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/";
      return NextResponse.redirect(redirectUrl);
    }
  }

  // ─────────────────────────────────────────
  // ATURAN 3: Sudah login tapi buka /login
  // Admin → /admin | Customer → /katalog
  // ─────────────────────────────────────────
  if (user && pathname === "/login") {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = userRole === "admin" ? "/admin" : "/katalog";
    return NextResponse.redirect(redirectUrl);
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|images|api/webhooks).*)",
  ],
};