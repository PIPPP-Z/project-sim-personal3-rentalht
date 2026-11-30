-- ============================================================
-- PIPHT RENT — Database Schema
-- Jalankan file ini di Supabase SQL Editor
-- ============================================================

-- ─────────────────────────────────────────
-- LANGKAH 1: Aktifkan ekstensi UUID
-- ─────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─────────────────────────────────────────
-- TABEL 1: users (extend dari Supabase Auth)
-- Menyimpan data tambahan customer & admin
-- ─────────────────────────────────────────
CREATE TABLE users (
  id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email           TEXT NOT NULL,
  nama_lengkap    TEXT NOT NULL,
  no_whatsapp     TEXT,
  role            TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────
-- TABEL 2: ht_unit (produk utama: unit HT)
-- ─────────────────────────────────────────
CREATE TABLE ht_unit (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nama_model      TEXT NOT NULL,          -- contoh: "Motorola XT660"
  merk            TEXT NOT NULL,          -- contoh: "Motorola"
  kategori        TEXT NOT NULL DEFAULT 'ht_analog'
                  CHECK (kategori IN ('ht_analog', 'ht_digital', 'ht_longrange')),
  deskripsi       TEXT,
  spesifikasi     JSONB DEFAULT '{}',     -- { "jangkauan": "5km", "baterai": "16 jam", ... }
  foto_url        TEXT[] DEFAULT '{}',   -- array URL foto
  harga_per_hari  INTEGER NOT NULL DEFAULT 0, -- dalam rupiah
  stok_total      INTEGER NOT NULL DEFAULT 0,
  kondisi         TEXT NOT NULL DEFAULT 'baik'
                  CHECK (kondisi IN ('baru', 'baik', 'cukup')),
  is_aktif        BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────
-- TABEL 3: aksesoris
-- ─────────────────────────────────────────
CREATE TABLE aksesoris (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nama            TEXT NOT NULL,          -- contoh: "Earpiece Standard"
  deskripsi       TEXT,
  foto_url        TEXT,
  harga_per_hari  INTEGER NOT NULL DEFAULT 0,
  stok_total      INTEGER NOT NULL DEFAULT 0,
  is_aktif        BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────
-- TABEL 4: paket (bundling HT + aksesoris)
-- ─────────────────────────────────────────
CREATE TABLE paket (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nama_paket      TEXT NOT NULL,          -- contoh: "Paket Event Basic"
  deskripsi       TEXT,
  foto_url        TEXT,
  harga_per_hari  INTEGER NOT NULL DEFAULT 0, -- harga bundling (lebih murah dari satuan)
  is_aktif        BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────
-- TABEL 5: paket_item (isi setiap paket)
-- ─────────────────────────────────────────
CREATE TABLE paket_item (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  paket_id        UUID NOT NULL REFERENCES paket(id) ON DELETE CASCADE,
  ht_unit_id      UUID REFERENCES ht_unit(id) ON DELETE SET NULL,    -- bisa null jika item = aksesoris
  aksesoris_id    UUID REFERENCES aksesoris(id) ON DELETE SET NULL,  -- bisa null jika item = HT
  kuantitas       INTEGER NOT NULL DEFAULT 1,
  CONSTRAINT check_item_type CHECK (
    (ht_unit_id IS NOT NULL AND aksesoris_id IS NULL) OR
    (ht_unit_id IS NULL AND aksesoris_id IS NOT NULL)
  )
);

-- ─────────────────────────────────────────
-- TABEL 6: booking (transaksi utama)
-- ─────────────────────────────────────────
CREATE TABLE booking (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id             UUID REFERENCES users(id) ON DELETE SET NULL,
  kode_booking        TEXT UNIQUE NOT NULL,     -- contoh: "HT-20241130-001"

  -- Data customer (snapshot saat booking)
  nama_pemesan        TEXT NOT NULL,
  no_whatsapp         TEXT NOT NULL,
  lokasi_event        TEXT NOT NULL,
  catatan             TEXT DEFAULT '',

  -- Waktu rental
  tanggal_mulai       DATE NOT NULL,
  tanggal_selesai     DATE NOT NULL,
  total_hari          INTEGER NOT NULL,

  -- Status booking
  status              TEXT NOT NULL DEFAULT 'pending'
                      CHECK (status IN ('pending', 'dikonfirmasi', 'diambil', 'selesai', 'dibatalkan')),

  -- Pembayaran (Payment Gateway)
  total_harga         INTEGER NOT NULL DEFAULT 0,
  payment_status      TEXT NOT NULL DEFAULT 'unpaid'
                      CHECK (payment_status IN ('unpaid', 'paid', 'expired', 'refunded')),
  payment_method      TEXT,                     -- contoh: "bank_transfer", "qris", "credit_card"
  payment_id          TEXT,                     -- ID transaksi dari payment gateway
  payment_url         TEXT,                     -- URL halaman pembayaran (untuk redirect customer)
  paid_at             TIMESTAMPTZ,

  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW(),

  -- Validasi tanggal
  CONSTRAINT check_tanggal CHECK (tanggal_selesai > tanggal_mulai),
  CONSTRAINT check_total_hari CHECK (total_hari > 0)
);

-- ─────────────────────────────────────────
-- TABEL 7: booking_item (detail isi booking)
-- ─────────────────────────────────────────
CREATE TABLE booking_item (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_id            UUID NOT NULL REFERENCES booking(id) ON DELETE CASCADE,
  ht_unit_id            UUID REFERENCES ht_unit(id) ON DELETE SET NULL,  -- null jika paket
  paket_id              UUID REFERENCES paket(id) ON DELETE SET NULL,     -- null jika satuan
  kuantitas             INTEGER NOT NULL DEFAULT 1,
  harga_saat_booking    INTEGER NOT NULL,  -- SNAPSHOT! Tidak berubah walau harga HT diubah
  subtotal              INTEGER NOT NULL,  -- kuantitas × harga_saat_booking × total_hari
  CONSTRAINT check_booking_item_type CHECK (
    (ht_unit_id IS NOT NULL AND paket_id IS NULL) OR
    (ht_unit_id IS NULL AND paket_id IS NOT NULL)
  )
);

-- ============================================================
-- FUNCTION & TRIGGER: Auto-update kolom updated_at
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_ht_unit_updated_at
  BEFORE UPDATE ON ht_unit
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_booking_updated_at
  BEFORE UPDATE ON booking
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- FUNCTION: Generate kode booking unik
-- Format: HT-YYYYMMDD-XXX (XXX = nomor urut per hari)
-- ============================================================
CREATE OR REPLACE FUNCTION generate_kode_booking()
RETURNS TEXT AS $$
DECLARE
  tanggal_str TEXT;
  urutan      INTEGER;
  kode        TEXT;
BEGIN
  tanggal_str := TO_CHAR(NOW(), 'YYYYMMDD');

  SELECT COUNT(*) + 1 INTO urutan
  FROM booking
  WHERE kode_booking LIKE 'HT-' || tanggal_str || '-%';

  kode := 'HT-' || tanggal_str || '-' || LPAD(urutan::TEXT, 3, '0');
  RETURN kode;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- FUNCTION: Cek ketersediaan stok HT di rentang tanggal
-- Mengembalikan jumlah unit yang tersedia
-- ============================================================
CREATE OR REPLACE FUNCTION cek_ketersediaan_ht(
  p_ht_unit_id    UUID,
  p_tanggal_mulai DATE,
  p_tanggal_selesai DATE,
  p_booking_id_exclude UUID DEFAULT NULL  -- untuk mengecualikan booking yang sedang diedit
)
RETURNS INTEGER AS $$
DECLARE
  stok_total_unit   INTEGER;
  unit_terpakai     INTEGER;
  stok_tersedia     INTEGER;
BEGIN
  -- Ambil stok total HT
  SELECT stok_total INTO stok_total_unit
  FROM ht_unit
  WHERE id = p_ht_unit_id AND is_aktif = TRUE;

  -- Hitung unit yang sedang dipesan di tanggal yang overlap
  SELECT COALESCE(SUM(bi.kuantitas), 0) INTO unit_terpakai
  FROM booking_item bi
  JOIN booking b ON b.id = bi.booking_id
  WHERE bi.ht_unit_id = p_ht_unit_id
    AND b.status IN ('dikonfirmasi', 'diambil')  -- hanya booking aktif yang dihitung
    AND b.tanggal_mulai < p_tanggal_selesai      -- overlap check
    AND b.tanggal_selesai > p_tanggal_mulai      -- overlap check
    AND (p_booking_id_exclude IS NULL OR b.id != p_booking_id_exclude);

  stok_tersedia := COALESCE(stok_total_unit, 0) - COALESCE(unit_terpakai, 0);
  RETURN GREATEST(stok_tersedia, 0);  -- tidak boleh negatif
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- ROW LEVEL SECURITY (RLS) — Keamanan Data
-- ============================================================

-- Aktifkan RLS untuk semua tabel
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE ht_unit ENABLE ROW LEVEL SECURITY;
ALTER TABLE aksesoris ENABLE ROW LEVEL SECURITY;
ALTER TABLE paket ENABLE ROW LEVEL SECURITY;
ALTER TABLE paket_item ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_item ENABLE ROW LEVEL SECURITY;

-- users: Hanya bisa baca/ubah data diri sendiri
CREATE POLICY "users_read_own" ON users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "users_update_own" ON users FOR UPDATE USING (auth.uid() = id);

-- ht_unit: Semua bisa baca (katalog publik), hanya admin yang bisa ubah
CREATE POLICY "ht_unit_public_read" ON ht_unit FOR SELECT USING (is_aktif = TRUE);
CREATE POLICY "ht_unit_admin_all" ON ht_unit FOR ALL
  USING (EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'));

-- aksesoris: Sama seperti ht_unit
CREATE POLICY "aksesoris_public_read" ON aksesoris FOR SELECT USING (is_aktif = TRUE);
CREATE POLICY "aksesoris_admin_all" ON aksesoris FOR ALL
  USING (EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'));

-- paket & paket_item: Publik baca, admin ubah
CREATE POLICY "paket_public_read" ON paket FOR SELECT USING (is_aktif = TRUE);
CREATE POLICY "paket_admin_all" ON paket FOR ALL
  USING (EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "paket_item_public_read" ON paket_item FOR SELECT USING (TRUE);
CREATE POLICY "paket_item_admin_all" ON paket_item FOR ALL
  USING (EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'));

-- booking: Customer hanya bisa baca miliknya sendiri, admin bisa semua
CREATE POLICY "booking_customer_read_own" ON booking FOR SELECT
  USING (auth.uid() = user_id);
CREATE POLICY "booking_customer_insert" ON booking FOR INSERT
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "booking_admin_all" ON booking FOR ALL
  USING (EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'));

-- booking_item: Ikuti akses booking
CREATE POLICY "booking_item_customer_read" ON booking_item FOR SELECT
  USING (EXISTS (SELECT 1 FROM booking b WHERE b.id = booking_id AND b.user_id = auth.uid()));
CREATE POLICY "booking_item_customer_insert" ON booking_item FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM booking b WHERE b.id = booking_id AND b.user_id = auth.uid()));
CREATE POLICY "booking_item_admin_all" ON booking_item FOR ALL
  USING (EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'));

-- ============================================================
-- DATA DUMMY — 2 Model HT PIPHT RENT
-- (Jalankan setelah schema di atas berhasil)
-- ============================================================

INSERT INTO ht_unit (nama_model, merk, kategori, deskripsi, spesifikasi, harga_per_hari, stok_total, kondisi)
VALUES
(
  'Motorola XT660',
  'Motorola',
  'ht_analog',
  'HT analog profesional cocok untuk event indoor dan outdoor skala menengah. Daya tahan baterai panjang hingga 16 jam pemakaian aktif.',
  '{
    "jangkauan": "3-5 km (open area)",
    "baterai": "16 jam",
    "channel": 16,
    "waterproof": false,
    "frekuensi": "UHF 400-470 MHz",
    "berat": "270 gram",
    "dimensi": "12.5 x 5.8 x 3.2 cm"
  }',
  75000,
  10,
  'baik'
),
(
  'Kenwood TK-3000',
  'Kenwood',
  'ht_analog',
  'HT analog premium dengan jangkauan lebih luas, ideal untuk proyek konstruksi, keamanan gedung, dan event besar. Kokoh dan tahan cuaca.',
  '{
    "jangkauan": "5-8 km (open area)",
    "baterai": "14 jam",
    "channel": 22,
    "waterproof": true,
    "frekuensi": "UHF 450-520 MHz",
    "berat": "310 gram",
    "dimensi": "13.2 x 6.0 x 3.5 cm"
  }',
  100000,
  8,
  'baik'
);

-- Data dummy aksesoris
INSERT INTO aksesoris (nama, deskripsi, harga_per_hari, stok_total)
VALUES
  ('Earpiece Standard', 'Earpiece kawat dengan PTT button, cocok untuk semua tipe HT kami', 10000, 30),
  ('Multi-Charger 6 Slot', 'Charger desktop untuk 6 unit HT sekaligus, cocok untuk event besar', 25000, 5),
  ('Baterai Cadangan', 'Baterai pengganti untuk pemakaian seharian penuh', 15000, 20);

-- Data dummy paket event
INSERT INTO paket (nama_paket, deskripsi, harga_per_hari)
VALUES
(
  'Paket Event Basic',
  'Cocok untuk event 50-100 orang. Sudah termasuk 10 unit HT Motorola XT660 dan 10 earpiece. Harga lebih hemat dari sewa satuan.',
  650000
),
(
  'Paket Event Pro',
  'Untuk event besar 100-300 orang. Termasuk 20 unit HT Kenwood TK-3000, 20 earpiece, dan 2 multi-charger. Siap untuk operasional intensif.',
  1800000
);
