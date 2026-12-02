// ============================================================
// lib/supabase.ts — Koneksi ke Supabase
// ============================================================
// Penjelasan untuk pemula:
// File ini membuat "jembatan" antara Next.js dan Supabase.
// Ada 2 jenis koneksi:
//   1. createBrowserClient → dipakai di halaman (browser/client)
//   2. createServerClient  → dipakai di API route & Server Component
// Kenapa harus 2? Karena Next.js App Router punya server & client component.
// ============================================================

import { createBrowserClient } from '@supabase/ssr'
import { createServerClient as createSSRServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { Database } from './database.types'

// URL dan Key Supabase dari file .env.local
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''

function warnJikaBelumKonfigurasi() {
  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn(
      '⚠️ [PIPHT RENT] Environment variables Supabase (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY) belum dikonfigurasi di .env.local.'
    )
  }
}

// ─────────────────────────────────────────
// 1. CLIENT untuk komponen browser (use client)
// Dipakai di file yang ada "use client" di baris pertama
// ─────────────────────────────────────────
export function createClient() {
  warnJikaBelumKonfigurasi()
  return createBrowserClient<Database>(supabaseUrl, supabaseAnonKey)
}

// ─────────────────────────────────────────
// 2. SERVER CLIENT untuk Server Component & API Route
// Dipakai di file yang TIDAK ada "use client"
// ─────────────────────────────────────────
export async function createServerClient() {
  warnJikaBelumKonfigurasi()
  const cookieStore = await cookies()

  return createSSRServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          )
        } catch {
          // Server Component tidak bisa set cookie — ini normal, abaikan error ini
        }
      },
    },
  })
}
