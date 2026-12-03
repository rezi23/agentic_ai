-- ============================================================================
-- DATABASE SCHEMA BLUEPRINT (LOCAL SANDBOX & DOCUMENTATION ONLY)
-- Project   : ProposalEngine Demo (PT Contoh Sejahtera)
-- Target DB : PostgreSQL 15+ / Supabase Compatible
-- Notice    : File ini adalah cetak biru (blueprint) arsitektur database lokal.
--             TIDAK dieksekusi ke server eksternal mana pun pada tahap simulasi.
-- ============================================================================

-- Aktifkan ekstensi standar untuk UUID dan kriptografi jika diperlukan
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. ENUMERATED TYPES (TIPE DATA TERSTRUKTUR)
-- ============================================================================

DO $$ BEGIN
    -- Jalur Pengajuan: A = Properti, B = Non-Properti
    CREATE TYPE public.proposal_track AS ENUM ('property', 'non_property');

    -- Sub-kategori Jalur A (Properti)
    CREATE TYPE public.property_subtype AS ENUM ('land', 'building', 'estate_area');

    -- 6 Sektor Prioritas MVP Jalur B (Non-Properti)
    CREATE TYPE public.business_sector AS ENUM (
        'fnb',
        'manufacturing',
        'technology_digital',
        'healthcare',
        'renewable_energy',
        'logistics_aviation'
    );

    -- Pilihan Bahasa Dokumen
    CREATE TYPE public.document_language AS ENUM ('id', 'en', 'bilingual');

    -- 4 Skala Harga Proyek
    CREATE TYPE public.pricing_tier AS ENUM ('small', 'medium', 'large', 'giant');

    -- Tipe Lisensi Output
    CREATE TYPE public.license_type AS ENUM ('watermark', 'white_label');

    -- Status Siklus Proposal (Pemetaan 9 Langkah)
    CREATE TYPE public.submission_status AS ENUM (
        'draft_step1_track',
        'draft_step2_form',
        'layer0_validated',
        'calculated_and_generated',
        'ai_verified',
        'preview_ready',
        'awaiting_payment',
        'paid_generating_files',
        'completed_delivered',
        'verification_failed'
    );

    -- Status Pembayaran
    CREATE TYPE public.payment_status AS ENUM (
        'pending',
        'paid',
        'failed',
        'expired',
        'refunded'
    );

    -- Metode Pembayaran
    CREATE TYPE public.payment_method_type AS ENUM (
        'qris',
        'virtual_account',
        'credit_card',
        'sandbox_simulation'
    );

    -- Jenis Artefak Output MVP
    CREATE TYPE public.artifact_kind AS ENUM (
        'investment_teaser_docx',
        'investment_teaser_pdf',
        'draft_term_sheet_docx',
        'draft_term_sheet_pdf',
        'standard_pitch_deck_pptx',
        'digital_poster_4x5_png',
        'digital_roll_banner_png',
        'digital_spanduk_png'
    );

    -- Status Pemesanan Cetak
    CREATE TYPE public.print_order_status AS ENUM (
        'requested',
        'quoted',
        'in_production',
        'shipped',
        'completed',
        'cancelled'
    );

    -- Status Minat Matchmaking
    CREATE TYPE public.matchmaking_status AS ENUM (
        'submitted',
        'under_review',
        'approved_for_catalog',
        'matched_with_investor',
        'declined'
    );
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- ============================================================================
-- 2. HELPER FUNCTION UNTUK UPDATED_AT TRIGGER & ADMIN CHECK
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$;

-- Helper untuk memeriksa klaim admin dari app_metadata (bukan user_metadata!)
-- Sesuai aturan keamanan Supabase: raw_app_meta_data tidak bisa diubah oleh user sendiri.
CREATE OR REPLACE FUNCTION public.is_app_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
    SELECT COALESCE(
        (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin',
        false
    );
$$;

-- ============================================================================
-- 3. CORE TABLES (TABEL UTAMA)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 3.1. user_profiles
-- Menyimpan profil pemohon proposal (terhubung dengan auth.users).
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    company_name TEXT NOT NULL DEFAULT 'PT Contoh Sejahtera',
    email TEXT NOT NULL,
    phone_number TEXT,
    custom_logo_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ----------------------------------------------------------------------------
-- 3.2. pricing_tiers_config
-- Menyimpan konfigurasi 4 skala harga (Kecil, Sedang, Besar, Raksasa) & lisensi.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pricing_tiers_config (
    tier_code public.pricing_tier PRIMARY KEY,
    display_name TEXT NOT NULL,
    min_project_value_idr NUMERIC(18, 2) NOT NULL CHECK (min_project_value_idr >= 0),
    max_project_value_idr NUMERIC(18, 2),
    teaser_price_idr NUMERIC(14, 2) NOT NULL CHECK (teaser_price_idr >= 0),
    term_sheet_price_idr NUMERIC(14, 2) NOT NULL CHECK (term_sheet_price_idr >= 0),
    pitch_deck_price_idr NUMERIC(14, 2) NOT NULL CHECK (pitch_deck_price_idr >= 0),
    digital_design_price_idr NUMERIC(14, 2) NOT NULL CHECK (digital_design_price_idr >= 0),
    bundle_all_price_idr NUMERIC(14, 2) NOT NULL CHECK (bundle_all_price_idr >= 0),
    white_label_addon_idr NUMERIC(14, 2) NOT NULL CHECK (white_label_addon_idr >= 0),
    is_active BOOLEAN NOT NULL DEFAULT true,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ----------------------------------------------------------------------------
-- 3.3. proposal_submissions
-- Tabel induk yang merepresentasikan 1 proyek pengajuan (Jalur A atau Jalur B)
-- beserta penyimpanan draft formulir dan validasi Lapis 0 (Langkah 01 - 02).
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.proposal_submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    project_title TEXT NOT NULL,
    track public.proposal_track NOT NULL,
    property_subtype public.property_subtype,
    business_sector public.business_sector,
    language public.document_language NOT NULL DEFAULT 'id',
    current_step SMALLINT NOT NULL DEFAULT 1 CHECK (current_step BETWEEN 1 AND 9),
    status public.submission_status NOT NULL DEFAULT 'draft_step1_track',

    -- Nilai total proyek / kebutuhan investasi untuk penentuan 4 skala harga
    project_valuation_idr NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (project_valuation_idr >= 0),
    funding_ask_idr NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (funding_ask_idr >= 0),
    assigned_pricing_tier public.pricing_tier NOT NULL DEFAULT 'small',

    -- Payload formulir dinamis (disimpan sebagai JSONB agar mendukung save-draft fleksibel)
    form_payload JSONB NOT NULL DEFAULT '{}'::jsonb,

    -- Hasil Validasi Lapis 0 (Layer 0 Validation)
    layer0_passed BOOLEAN NOT NULL DEFAULT false,
    layer0_validation_report JSONB NOT NULL DEFAULT '{}'::jsonb,
    test_case_reference_code TEXT, -- Opsional: penanda jika menggunakan 10 Test Case standar

    -- Ràng buộc (Constraint): Jalur Properti wajib mengisi property_subtype, Non-properti wajib mengisi business_sector
    CONSTRAINT chk_track_subtype_consistency CHECK (
        (track = 'property' AND property_subtype IS NOT NULL AND business_sector IS NULL) OR
        (track = 'non_property' AND business_sector IS NOT NULL AND property_subtype IS NULL)
    ),

    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ----------------------------------------------------------------------------
-- 3.4. financial_calculations
-- Menyimpan hasil Kalkulator Finansial 2 Mode secara deterministik (Langkah 03).
-- Angka di tabel ini dikunci (locked) sebagai acuan kebenaran untuk AI Verifier.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.financial_calculations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id UUID NOT NULL UNIQUE REFERENCES public.proposal_submissions(id) ON DELETE CASCADE,
    calculator_mode public.proposal_track NOT NULL,
    engine_version TEXT NOT NULL DEFAULT 'v1.0.0-sandbox',

    -- Ringkasan Metrik Utama (Kolom Eksplisit untuk Query & Indexing Cepat)
    total_capex_idr NUMERIC(18, 2) NOT NULL DEFAULT 0,
    annual_opex_idr NUMERIC(18, 2) NOT NULL DEFAULT 0,
    projected_annual_revenue_idr NUMERIC(18, 2) NOT NULL DEFAULT 0,
    projected_noi_or_ebitda_idr NUMERIC(18, 2) NOT NULL DEFAULT 0,
    roi_percentage NUMERIC(8, 4) NOT NULL DEFAULT 0,
    irr_percentage NUMERIC(8, 4) NOT NULL DEFAULT 0,
    npv_idr NUMERIC(18, 2) NOT NULL DEFAULT 0,
    payback_period_months NUMERIC(8, 2) NOT NULL DEFAULT 0,
    cap_rate_percentage NUMERIC(8, 4), -- Khusus Mode Properti

    -- Detail Tabel Proyeksi Multi-Tahun & Arus Kas Lengkap
    cashflow_projection_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    assumptions_snapshot_json JSONB NOT NULL DEFAULT '{}'::jsonb,

    -- Hash integritas angka untuk memastikan tidak ada perubahan saat Generate Dokumen Final
    numbers_integrity_hash TEXT NOT NULL,
    calculated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ----------------------------------------------------------------------------
-- 3.5. ai_processing_runs
-- Menyimpan log & hasil kerja AI Generator (Provider A) dan AI Verifier/Red-Team
-- (Provider B) secara terpisah untuk transparansi audit (Langkah 03 - 04).
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_processing_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id UUID NOT NULL REFERENCES public.proposal_submissions(id) ON DELETE CASCADE,

    -- AI Generator (Provider A)
    generator_provider_name TEXT NOT NULL DEFAULT 'mock-provider-a',
    generator_model_name TEXT NOT NULL DEFAULT 'sandbox-narrative-v1',
    generated_narrative_json JSONB NOT NULL DEFAULT '{}'::jsonb,

    -- AI Verifier / Red-Team (Provider B - wajib berbeda dari Provider A)
    verifier_provider_name TEXT NOT NULL DEFAULT 'mock-provider-b',
    verifier_model_name TEXT NOT NULL DEFAULT 'sandbox-redteam-v1',
    verification_passed BOOLEAN NOT NULL DEFAULT false,
    verification_score SMALLINT NOT NULL DEFAULT 0 CHECK (verification_score BETWEEN 0 AND 100),
    numerical_match_passed BOOLEAN NOT NULL DEFAULT false,
    fact_consistency_passed BOOLEAN NOT NULL DEFAULT false,
    narrative_quality_passed BOOLEAN NOT NULL DEFAULT false,
    verifier_audit_report_json JSONB NOT NULL DEFAULT '{}'::jsonb,

    CONSTRAINT chk_distinct_ai_providers CHECK (generator_provider_name <> verifier_provider_name),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ----------------------------------------------------------------------------
-- 3.6. orders_and_payments
-- Menyimpan pilihan produk, skala harga, lisensi (Watermark vs White-Label),
-- dan transaksi Payment Gateway (Langkah 06 - 07).
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.orders_and_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_number TEXT NOT NULL UNIQUE,
    submission_id UUID NOT NULL REFERENCES public.proposal_submissions(id) ON DELETE RESTRICT,
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE RESTRICT,

    -- Detail Paket & Lisensi
    pricing_tier_applied public.pricing_tier NOT NULL,
    license_selected public.license_type NOT NULL DEFAULT 'watermark',
    include_investment_teaser BOOLEAN NOT NULL DEFAULT true,
    include_term_sheet BOOLEAN NOT NULL DEFAULT true,
    include_pitch_deck BOOLEAN NOT NULL DEFAULT true,
    include_digital_design BOOLEAN NOT NULL DEFAULT true,

    -- Rincian Nilai Transaksi
    subtotal_idr NUMERIC(14, 2) NOT NULL CHECK (subtotal_idr >= 0),
    license_fee_idr NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (license_fee_idr >= 0),
    total_amount_idr NUMERIC(14, 2) NOT NULL CHECK (total_amount_idr >= 0),

    -- Informasi Payment Gateway (Simulasi / Midtrans Compatible)
    payment_method public.payment_method_type NOT NULL DEFAULT 'sandbox_simulation',
    payment_status public.payment_status NOT NULL DEFAULT 'pending',
    gateway_reference_id TEXT,
    gateway_payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    paid_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ----------------------------------------------------------------------------
-- 3.7. document_verifications
-- Menyimpan kode verifikasi unik & QR Code dinamis untuk setiap proposal yang
-- telah lunas dan lolos Final Checking (Langkah 08).
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.document_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    verification_code TEXT NOT NULL UNIQUE, -- Contoh: PE-2026-8F4A9C
    submission_id UUID NOT NULL UNIQUE REFERENCES public.proposal_submissions(id) ON DELETE CASCADE,
    order_id UUID NOT NULL REFERENCES public.orders_and_payments(id) ON DELETE RESTRICT,
    qr_target_url TEXT NOT NULL,
    numbers_integrity_hash TEXT NOT NULL,
    public_summary_json JSONB NOT NULL DEFAULT '{}'::jsonb, -- Ringkasan aman untuk halaman verifikasi QR publik
    is_revoked BOOLEAN NOT NULL DEFAULT false,
    issued_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ----------------------------------------------------------------------------
-- 3.8. generated_artifacts
-- Menyimpan daftar file output MVP (DOCX, PDF, PPTX, Poster/Banner PNG)
-- serta status pengiriman email otomatis (Langkah 08 - 09).
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.generated_artifacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id UUID NOT NULL REFERENCES public.proposal_submissions(id) ON DELETE CASCADE,
    order_id UUID NOT NULL REFERENCES public.orders_and_payments(id) ON DELETE CASCADE,
    verification_id UUID NOT NULL REFERENCES public.document_verifications(id) ON DELETE CASCADE,
    artifact_type public.artifact_kind NOT NULL,
    license_applied public.license_type NOT NULL,
    file_name TEXT NOT NULL,
    storage_path TEXT NOT NULL,
    file_size_bytes BIGINT NOT NULL DEFAULT 0,
    final_check_passed BOOLEAN NOT NULL DEFAULT true,
    email_delivered_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ----------------------------------------------------------------------------
-- 3.9. print_orders
-- Menyimpan formulir pemesanan cetak fisik (Hardcopy Proposal, Roll Banner,
-- Spanduk) setelah dokumen selesai dibuat (Langkah 09).
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.print_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id UUID NOT NULL REFERENCES public.proposal_submissions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    recipient_name TEXT NOT NULL,
    recipient_phone TEXT NOT NULL,
    shipping_address TEXT NOT NULL,
    city_and_postal_code TEXT NOT NULL,
    printed_proposal_qty SMALLINT NOT NULL DEFAULT 0 CHECK (printed_proposal_qty >= 0),
    roll_banner_qty SMALLINT NOT NULL DEFAULT 0 CHECK (roll_banner_qty >= 0),
    spanduk_qty SMALLINT NOT NULL DEFAULT 0 CHECK (spanduk_qty >= 0),
    special_notes TEXT,
    estimated_print_cost_idr NUMERIC(14, 2) NOT NULL DEFAULT 0,
    order_status public.print_order_status NOT NULL DEFAULT 'requested',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ----------------------------------------------------------------------------
-- 3.10. matchmaking_interests
-- Menyimpan formulir minat pengguna untuk dipertemukan dengan investor
-- (Matchmaking Interest Form - Langkah 09).
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.matchmaking_interests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id UUID NOT NULL UNIQUE REFERENCES public.proposal_submissions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    target_investor_type TEXT NOT NULL, -- Contoh: Angel, VC, Family Office, Strategic Partner
    investment_scheme_offered TEXT NOT NULL, -- Contoh: Equity, Revenue Sharing, Joint Venture
    minimum_ticket_size_idr NUMERIC(18, 2) NOT NULL DEFAULT 0,
    pitch_contact_person TEXT NOT NULL,
    pitch_contact_whatsapp TEXT NOT NULL,
    consent_to_share_teaser BOOLEAN NOT NULL DEFAULT false,
    status public.matchmaking_status NOT NULL DEFAULT 'submitted',
    admin_review_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ----------------------------------------------------------------------------
-- 3.11. activity_audit_logs
-- Menyimpan jejak audit (log aktivitas & keamanan) untuk pengguna dan admin.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.activity_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_user_id UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
    submission_id UUID REFERENCES public.proposal_submissions(id) ON DELETE SET NULL,
    action_code TEXT NOT NULL, -- Contoh: LAYER0_VALIDATED, AI_VERIFIED, PAYMENT_CONFIRMED, DOC_GENERATED
    action_description TEXT NOT NULL,
    metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ============================================================================
-- 4. INDEXES (OPTIMASI PERFORMA QUERY & FOREIGN KEYS)
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_submissions_user_id ON public.proposal_submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_submissions_track_status ON public.proposal_submissions(track, status);
CREATE INDEX IF NOT EXISTS idx_submissions_created_at ON public.proposal_submissions(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_ai_runs_submission_id ON public.ai_processing_runs(submission_id);

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders_and_payments(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_submission_id ON public.orders_and_payments(submission_id);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON public.orders_and_payments(payment_status);

CREATE INDEX IF NOT EXISTS idx_verifications_code ON public.document_verifications(verification_code);

CREATE INDEX IF NOT EXISTS idx_artifacts_submission_id ON public.generated_artifacts(submission_id);
CREATE INDEX IF NOT EXISTS idx_artifacts_order_id ON public.generated_artifacts(order_id);

CREATE INDEX IF NOT EXISTS idx_print_orders_user_id ON public.print_orders(user_id);
CREATE INDEX IF NOT EXISTS idx_print_orders_status ON public.print_orders(order_status);

CREATE INDEX IF NOT EXISTS idx_matchmaking_user_id ON public.matchmaking_interests(user_id);
CREATE INDEX IF NOT EXISTS idx_matchmaking_status ON public.matchmaking_interests(status);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_id ON public.activity_audit_logs(actor_user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_submission_id ON public.activity_audit_logs(submission_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.activity_audit_logs(created_at DESC);

-- ============================================================================
-- 5. TRIGGERS UNTUK AUTO-UPDATE TIMESTAMPS
-- ============================================================================

CREATE TRIGGER trg_user_profiles_updated_at
    BEFORE UPDATE ON public.user_profiles
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER trg_pricing_tiers_updated_at
    BEFORE UPDATE ON public.pricing_tiers_config
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER trg_proposal_submissions_updated_at
    BEFORE UPDATE ON public.proposal_submissions
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER trg_orders_and_payments_updated_at
    BEFORE UPDATE ON public.orders_and_payments
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER trg_print_orders_updated_at
    BEFORE UPDATE ON public.print_orders
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER trg_matchmaking_interests_updated_at
    BEFORE UPDATE ON public.matchmaking_interests
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 6. ROW LEVEL SECURITY (RLS) POLICIES — SUPABASE BEST PRACTICES
-- Menggunakan klausa `TO authenticated` / `TO anon` dan `(select auth.uid())`
-- untuk mencegah evaluasi berulang per baris (InitPlan caching).
-- ============================================================================

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_tiers_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proposal_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_calculations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_processing_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders_and_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.generated_artifacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.print_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matchmaking_interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_audit_logs ENABLE ROW LEVEL SECURITY;

-- 6.1. Policies untuk user_profiles
CREATE POLICY "Users can view own profile or admin all"
    ON public.user_profiles FOR SELECT
    TO authenticated
    USING ((SELECT auth.uid()) = id OR (SELECT public.is_app_admin()));

CREATE POLICY "Users can insert own profile"
    ON public.user_profiles FOR INSERT
    TO authenticated
    WITH CHECK ((SELECT auth.uid()) = id);

CREATE POLICY "Users can update own profile"
    ON public.user_profiles FOR UPDATE
    TO authenticated
    USING ((SELECT auth.uid()) = id)
    WITH CHECK ((SELECT auth.uid()) = id);

-- 6.2. Policies untuk pricing_tiers_config (Publik bisa baca harga, hanya Admin bisa ubah)
CREATE POLICY "Anyone can view active pricing tiers"
    ON public.pricing_tiers_config FOR SELECT
    TO anon, authenticated
    USING (is_active = true OR (SELECT public.is_app_admin()));

CREATE POLICY "Admins can manage pricing tiers"
    ON public.pricing_tiers_config FOR ALL
    TO authenticated
    USING ((SELECT public.is_app_admin()))
    WITH CHECK ((SELECT public.is_app_admin()));

-- 6.3. Policies untuk proposal_submissions
CREATE POLICY "Users can view own submissions or admin all"
    ON public.proposal_submissions FOR SELECT
    TO authenticated
    USING ((SELECT auth.uid()) = user_id OR (SELECT public.is_app_admin()));

CREATE POLICY "Users can create own submissions"
    ON public.proposal_submissions FOR INSERT
    TO authenticated
    WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can update own submissions"
    ON public.proposal_submissions FOR UPDATE
    TO authenticated
    USING ((SELECT auth.uid()) = user_id OR (SELECT public.is_app_admin()))
    WITH CHECK ((SELECT auth.uid()) = user_id OR (SELECT public.is_app_admin()));

-- 6.4. Policies untuk financial_calculations
CREATE POLICY "Users can view calculations of own submissions"
    ON public.financial_calculations FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.proposal_submissions s
            WHERE s.id = financial_calculations.submission_id
              AND (s.user_id = (SELECT auth.uid()) OR (SELECT public.is_app_admin()))
        )
    );

-- 6.5. Policies untuk ai_processing_runs
CREATE POLICY "Users can view AI runs of own submissions"
    ON public.ai_processing_runs FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.proposal_submissions s
            WHERE s.id = ai_processing_runs.submission_id
              AND (s.user_id = (SELECT auth.uid()) OR (SELECT public.is_app_admin()))
        )
    );

-- 6.6. Policies untuk orders_and_payments
CREATE POLICY "Users can view own orders or admin all"
    ON public.orders_and_payments FOR SELECT
    TO authenticated
    USING ((SELECT auth.uid()) = user_id OR (SELECT public.is_app_admin()));

CREATE POLICY "Users can create own orders"
    ON public.orders_and_payments FOR INSERT
    TO authenticated
    WITH CHECK ((SELECT auth.uid()) = user_id);

-- 6.7. Policies untuk document_verifications (Bisa dicek publik lewat QR Code jika tidak di-revoke)
CREATE POLICY "Public can verify non-revoked QR documents"
    ON public.document_verifications FOR SELECT
    TO anon, authenticated
    USING (is_revoked = false OR (SELECT public.is_app_admin()));

-- 6.8. Policies untuk generated_artifacts
CREATE POLICY "Users can view artifacts of own paid orders"
    ON public.generated_artifacts FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.proposal_submissions s
            WHERE s.id = generated_artifacts.submission_id
              AND (s.user_id = (SELECT auth.uid()) OR (SELECT public.is_app_admin()))
        )
    );

-- 6.9. Policies untuk print_orders
CREATE POLICY "Users can view own print orders or admin all"
    ON public.print_orders FOR SELECT
    TO authenticated
    USING ((SELECT auth.uid()) = user_id OR (SELECT public.is_app_admin()));

CREATE POLICY "Users can create own print orders"
    ON public.print_orders FOR INSERT
    TO authenticated
    WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Admins can update print orders"
    ON public.print_orders FOR UPDATE
    TO authenticated
    USING ((SELECT public.is_app_admin()))
    WITH CHECK ((SELECT public.is_app_admin()));

-- 6.10. Policies untuk matchmaking_interests
CREATE POLICY "Users can view own matchmaking interest or admin all"
    ON public.matchmaking_interests FOR SELECT
    TO authenticated
    USING ((SELECT auth.uid()) = user_id OR (SELECT public.is_app_admin()));

CREATE POLICY "Users can submit own matchmaking interest"
    ON public.matchmaking_interests FOR INSERT
    TO authenticated
    WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users or admins can update matchmaking interest"
    ON public.matchmaking_interests FOR UPDATE
    TO authenticated
    USING ((SELECT auth.uid()) = user_id OR (SELECT public.is_app_admin()))
    WITH CHECK ((SELECT auth.uid()) = user_id OR (SELECT public.is_app_admin()));

-- 6.11. Policies untuk activity_audit_logs
CREATE POLICY "Users can view own audit logs or admin all"
    ON public.activity_audit_logs FOR SELECT
    TO authenticated
    USING ((SELECT auth.uid()) = actor_user_id OR (SELECT public.is_app_admin()));

-- ============================================================================
-- 7. SEED DATA DUMMY (4 SKALA HARGA SIMULASI — PT CONTOH SEJAHTERA)
-- ============================================================================

INSERT INTO public.pricing_tiers_config (
    tier_code,
    display_name,
    min_project_value_idr,
    max_project_value_idr,
    teaser_price_idr,
    term_sheet_price_idr,
    pitch_deck_price_idr,
    digital_design_price_idr,
    bundle_all_price_idr,
    white_label_addon_idr,
    is_active
) VALUES
    ('small',  'Skala Kecil (< Rp 1 Miliar)',          0,            1000000000,   150000, 150000, 250000, 100000,  499000,  150000, true),
    ('medium', 'Skala Sedang (Rp 1 M - Rp 10 Miliar)', 1000000001,   10000000000,  300000, 300000, 500000, 200000,  999000,  300000, true),
    ('large',  'Skala Besar (Rp 10 M - Rp 50 Miliar)', 10000000001,  50000000000,  600000, 600000, 950000, 350000, 1999000,  600000, true),
    ('giant',  'Skala Raksasa (> Rp 50 Miliar)',       50000000001,  NULL,        1200000, 1200000, 1800000, 600000, 3899000, 1200000, true)
ON CONFLICT (tier_code) DO NOTHING;
