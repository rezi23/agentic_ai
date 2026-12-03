# ARCHITECTURE & SYSTEM BLUEPRINT
## ProposalEngine Demo — PT Contoh Sejahtera (100% Local Sandbox Mode)

> **NOTICE (SANDBOX & DUMMY MODE):**
> Seluruh arsitektur ini dirancang untuk berjalan **100% secara lokal (Offline/Sandbox Simulation)** tanpa koneksi ke database eksternal, API AI berbayar, maupun payment gateway live. Seluruh konfigurasi merek (*branding*), aturan validasi Lapis 0, rumus finansial, 10 skenario uji (*test cases*), respons AI Generator/Verifier, dan simulator pembayaran diisolasi di dalam modul konfigurasi terpusat (`src/config/` dan `src/mocks/`) sehingga dapat diganti dengan satu langkah (*drop-in replacement*) saat masuk ke tahap produksi.

---

## 1. Sitemap Lengkap Aplikasi

Aplikasi dibagi menjadi 4 area utama: **Public Area**, **9-Step Proposal Wizard (Core Engine)**, **Verification & Public Portal**, dan **Backoffice Admin Panel**.

```mermaid
flowchart TD
    subgraph PUBLIC["1. Public & Entry Area"]
        LP["/ (Landing Page)\nHero, Fitur, 2 Jalur, Simulasi Harga, FAQ"]
        AUTH["/auth (Local Mock Auth)\nSimulasi Login Pemohon / Admin"]
        DASH["/dashboard (User Workspace)\nDaftar Draft Tersimpan, Riwayat Transaksi & Dokumen"]
    end

    subgraph WIZARD["2. Core 9-Step Proposal Wizard (/wizard)"]
        S1["Step 01: /wizard/track\nPilih Jalur (A: Properti | B: Non-Properti 6 Sektor) & Bahasa (ID/EN/Bilingual)"]
        S2["Step 02: /wizard/form\nFormulir Dinamis + Validasi Lapis 0 + Auto-Save Draft"]
        S3["Step 03: /wizard/engine\nKalkulator Finansial 2 Mode (10 Test Case) + Mock AI Generator (Provider A)"]
        S4["Step 04: /wizard/verify\nMock AI Verifier / Red-Team (Provider B) - Audit Angka, Fakta & Narasi"]
        S5["Step 05: /wizard/preview\nLive Preview Interaktif (Dokumen & Slide Terkunci/Watermark)"]
        S6["Step 06: /wizard/package\nPilih Produk, Skala Harga (Kecil/Sedang/Besar/Raksasa) & Lisensi (Watermark/White-Label)"]
        S7["Step 07: /wizard/checkout\nSimulasi Payment Gateway (Mock QRIS, Virtual Account, Kartu Kredit)"]
        S8["Step 08: /wizard/generate\nFinal Document Generation & Re-check (DOCX, PDF, PPTX, Poster/Banner QR)"]
        S9["Step 09: /wizard/delivery\nSimulasi Automatic Email Delivery, Unduh File, Form Cetak & Matchmaking"]
    end

    subgraph PORTAL["3. Public Verification Portal"]
        VER["/verify/:verificationCode\nHalaman Validasi QR Code Dokumen & Ringkasan Proyek Terverifikasi"]
    end

    subgraph ADMIN["4. Backoffice Admin Panel (/admin)"]
        AD_OVERVIEW["/admin/overview\nMetrik Pengajuan, Konversi Pembayaran & Status AI Engine"]
        AD_SUB["/admin/submissions\nDaftar Proyek, Audit Log Lapis 0, Kalkulator & Hasil Verifikasi AI"]
        AD_FIN["/admin/pricing-config\nManajemen 4 Skala Harga, Biaya Lisensi & Paket Bundling"]
        AD_PRINT["/admin/orders-matchmaking\nAntrean Pemesanan Cetak (Print Order) & Minat Matchmaking Investor"]
        AD_LOG["/admin/audit-logs\nLog Aktivitas Sistem & Keamanan"]
    end

    LP --> AUTH --> DASH
    LP --> S1
    DASH --> S1
    S1 --> S2 --> S3 --> S4 --> S5 --> S6 --> S7 --> S8 --> S9
    S8 -. "QR Code Embedded" .-> VER
    S9 -. "Data Masuk ke Backoffice" .-> ADMIN
```

---

## 2. Struktur Folder Proyek (React + Vite + Tailwind CSS)

Arsitektur folder dirancang **modular dan berlapis (*Clean Layered Architecture*)**. Pemisahan antara konfigurasi merek (`src/config/`), mesin kalkulasi & data dummy (`src/mocks/`), layanan abstraksi (`src/services/`), serta antarmuka (`src/features/` & `src/pages/`) menjamin aplikasi berjalan 100% lokal sekarang namun siap dihubungkan ke layanan nyata di masa depan.

```text
proposal-engine-sandbox/
├── docs/
│   ├── ARCHITECTURE.md                 # Dokumen arsitektur, sitemap & alur 9 langkah
│   └── DATABASE_SCHEMA.sql             # Blueprint skema PostgreSQL + RLS (Lokal)
├── public/
│   └── assets/
│       ├── dummy-logo.svg              # Logo generik "ProposalEngine Demo"
│       └── templates/                  # Aset statis untuk preview dokumen & banner
├── src/
│   ├── config/                         # [PUSAT KONFIGURASI - SINGLE SOURCE OF TRUTH]
│   │   ├── app.config.ts               # Nama aplikasi, perusahaan ("PT Contoh Sejahtera"), kontak, mode=SANDBOX
│   │   ├── pricing.config.ts           # Konfigurasi 4 skala harga (Kecil, Sedang, Besar, Raksasa) & lisensi
│   │   ├── sectors.config.ts           # Konfigurasi Jalur A (3 tipe properti) & Jalur B (6 sektor prioritas)
│   │   └── validation.config.ts        # Parameter ambang batas (threshold) validasi Lapis 0
│   │
│   ├── mocks/                          # [100% DUMMY & SIMULATION DATA]
│   │   ├── testCases.mock.ts           # 10 Test Case standar (5 Properti + 5 Non-Properti) beserta expected output
│   │   ├── aiGenerator.mock.ts         # Simulasi respons AI Provider A (ID, EN, Bilingual)
│   │   ├── aiVerifier.mock.ts          # Simulasi respons AI Provider B (Red-Team Audit & Skor Konsistensi)
│   │   ├── paymentGateway.mock.ts      # Simulasi payload QRIS, VA, Kartu & Webhook Sukses/Gagal
│   │   └── seedDatabase.mock.ts        # Data awal (seed) untuk LocalStorage / IndexedDB sandbox
│   │
│   ├── types/                          # [TYPESCRIPT INTERFACES]
│   │   ├── proposal.types.ts           # Tipe data form Jalur A & B, bahasa, status langkah
│   │   ├── financial.types.ts          # Tipe input/output kalkulator finansial 2 mode
│   │   ├── ai.types.ts                 # Kontrak JSON AI Generator & AI Verifier
│   │   └── transaction.types.ts        # Tipe produk, lisensi, pembayaran, print order & matchmaking
│   │
│   ├── engines/                        # [CORE DETERMINISTIC & SIMULATION ENGINES]
│   │   ├── layer0/
│   │   │   └── layer0Validator.ts      # Mesin validasi Lapis 0 (rasio logis, kelengkapan, anti-anomali)
│   │   ├── calculator/
│   │   │   ├── propertyCalculator.ts   # Mode A: Kalkulator Properti (Cap Rate, GDV, ROI, IRR, NPV, Payback)
│   │   │   ├── businessCalculator.ts   # Mode B: Kalkulator Non-Properti 6 Sektor (EBITDA, BEP, IRR, NPV, Cashflow)
│   │   │   └── calculatorRunner.ts     # Penguji otomatis terhadap 10 Test Case (100% Match Checker)
│   │   ├── ai/
│   │   │   ├── generatorSimulator.ts   # Orkestrator narasi bisnis berbasis angka kalkulator
│   │   │   └── verifierSimulator.ts    # Red-Team cross-checker (mendeteksi selisih angka & klaim berlebihan)
│   │   └── exporters/
│   │       ├── docxGenerator.ts        # Generator Investment Teaser & Draft Term Sheet (.docx)
│   │       ├── pptxGenerator.ts        # Generator Standard Pitch Deck (.pptx)
│   │       ├── pdfGenerator.ts         # Generator dokumen PDF + Watermark / White-label handler
│   │       └── bannerQrGenerator.ts    # Generator desain digital (Poster 4:5, Roll Banner, Spanduk + QR Dinamis)
│   │
│   ├── services/                       # [ADAPTER LAYER - LOCAL STORAGE SANDBOX]
│   │   ├── storage.service.ts          # Abstraksi database lokal (LocalStorage/IndexedDB) meniru tabel SQL
│   │   ├── draft.service.ts            # Simpan & muat draft formulir secara otomatis
│   │   ├── payment.service.ts          # Simulasi transaksi & trigger webhook lokal
│   │   ├── delivery.service.ts         # Simulasi pengiriman email + log notifikasi lokal
│   │   └── audit.service.ts            # Pencatatan log aktivitas user & sistem
│   │
│   ├── components/                     # [REUSABLE UI COMPONENTS]
│   │   ├── ui/                         # Komponen dasar (Button, Card, Input, Modal, Badge, Stepper, Toast)
│   │   ├── layout/                     # Navbar, Sidebar Wizard, Footer, SandboxBanner ("MODE SIMULASI LOKAL")
│   │   └── shared/                     # QRCodeBadge, WatermarkOverlay, LanguageSwitcher, CurrencyInput
│   │
│   ├── features/                       # [FEATURE MODULES PER STEP]
│   │   ├── wizard/
│   │   │   ├── Step1TrackSelect.tsx    # Pemilihan Jalur A/B, Sektor, dan Bahasa Dokumen
│   │   │   ├── Step2DynamicForm.tsx    # Form Properti/Non-properti + Preset 10 Test Case + Alert Layer 0
│   │   │   ├── Step3CalcAndGen.tsx     # Visualisasi Kalkulator Finansial & Proses AI Generator
│   │   │   ├── Step4AiVerification.tsx # Panel Audit AI Red-Team (Skor, Checklist Angka & Narasi)
│   │   │   ├── Step5LivePreview.tsx    # Preview Teaser, Term Sheet, Pitch Deck & Poster (Watermarked)
│   │   │   ├── Step6ProductSelect.tsx  # Kalkulasi Skala Harga (4 Tier) + Pilihan Lisensi & Bundling
│   │   │   ├── Step7MockPayment.tsx    # Simulator Pembayaran Interaktif (Klik "Simulasi Bayar Lunas")
│   │   │   ├── Step8FinalGenerate.tsx  # Re-verifikasi & Pembuatan File Akhir (DOCX/PDF/PPTX/PNG)
│   │   │   └── Step9DeliveryExtras.tsx # Simulasi Inbox Email, Form Print Order & Form Matchmaking
│   │   ├── admin/                      # Komponen tabel & kontrol untuk Backoffice Admin Panel
│   │   └── verification/               # Komponen halaman cek keaslian QR Code dokumen
│   │
│   ├── pages/                          # [ROUTE PAGES]
│   │   ├── LandingPage.tsx
│   │   ├── WizardPage.tsx
│   │   ├── DashboardPage.tsx
│   │   ├── VerifyDocumentPage.tsx
│   │   └── AdminDashboardPage.tsx
│   │
│   ├── App.tsx                         # Router utama & Global Sandbox Context
│   └── main.tsx                        # Entry point React
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

---

## 3. Pemetaan Alur 9 Langkah User & Sistem (100% Mock/Sandbox Workflow)

Tabel dan rincian di bawah ini memetakan bagaimana setiap langkah dari 9 alur pengguna bekerja di dalam **Mode Simulasi Lokal**, mulai dari input, pemrosesan mesin lokal, hingga data dummy yang dihasilkan.

```mermaid
sequenceDiagram
    autonumber
    actor User as Pengguna (Pemohon)
    participant UI as Wizard UI (React)
    participant L0 as Layer 0 & Calc Engine
    participant AI as Dual-AI Simulator (Gen + RedTeam)
    participant Pay as Mock Payment & Exporter
    participant DB as Local Sandbox Store

    User->>UI: 01. Pilih Jalur (A: Properti / B: Non-Properti 6 Sektor) & Bahasa
    UI->>DB: Inisialisasi sesi draft baru
    User->>UI: 02. Isi Formulir (atau Muat dari 10 Preset Test Case)
    UI->>L0: Jalankan Validasi Lapis 0 (Cek rasio & logika input)
    L0-->>UI: Status Valid + Simpan Draft Otomatis ke DB Lokal
    User->>UI: 03. Klik "Proses Kalkulasi & Susun Narasi"
    UI->>L0: Hitung metrik finansial (Mode Properti / Mode Bisnis)
    L0-->>AI: Kirim JSON Angka Terkunci ke Mock AI Generator (Provider A)
    AI-->>UI: Hasilkan draf narasi sesuai bahasa (ID / EN / Bilingual)
    UI->>AI: 04. Kirim Angka + Narasi ke Mock AI Verifier (Provider B)
    AI-->>UI: Laporan Red-Team (Cek konsistensi angka, fakta & kualitas narasi)
    User->>UI: 05. Lihat Live Preview (Dokumen, Slide & Poster dgn Watermark)
    User->>UI: 06. Pilih Produk, Skala Proyek (4 Tier) & Lisensi (Watermark/White-Label)
    UI->>Pay: 07. Buat Invoice Simulasi (QRIS / VA / Kartu)
    User->>Pay: Klik tombol "Simulasi Konfirmasi Pembayaran"
    Pay->>DB: Update status transaksi = PAID
    Pay->>UI: 08. Trigger Final File Generation & Final Checking
    UI->>Pay: Render file DOCX, PDF, PPTX & Poster PNG ber-QR Dinamis
    Pay->>UI: 09. Tampilkan Simulasi Email Terkirim + Tombol Unduh + Form Cetak & Matchmaking
```

### Rincian Teknis Per Langkah:

#### **Langkah 01 — Pilih Jalur Pengajuan (`Step1TrackSelect`)**
* **Input Pengguna:**
  * Memilih **Jalur A (Properti)**: Sub-kategori *Lahan (Land)*, *Gedung Komersial (Building)*, atau *Kawasan Terpadu (Area/Estate)*.
  * Atau memilih **Jalur B (Non-Properti)**: Wajib memilih satu dari **6 Sektor Prioritas MVP** (*F&B, Manufaktur, Teknologi/Digital, Kesehatan, Energi Terbarukan, Logistik & Aviasi*).
  * Memilih **Bahasa Output**: *Bahasa Indonesia*, *English*, atau *Bilingual (ID + EN)*.
* **Proses Lokal:** Sistem menyiapkan skema formulir kondisional (*conditional logic*) dan parameter tolok ukur industri (*industry benchmark*) yang sesuai dari `sectors.config.ts`.

#### **Langkah 02 — Isi Formulir & Validasi Lapis 0 (`Step2DynamicForm`)**
* **Input Pengguna:**
  * Mengisi profil proyek, lokasi/pasar, struktur aset/bisnis, parameter pendapatan, biaya modal (CAPEX), biaya operasional (OPEX), dan kebutuhan pendanaan (*funding ask* & skema bagi hasil/ekuitas).
  * **Fitur Akselerasi Sandbox:** Tersedia dropdown **"Muat Preset 10 Test Case Dummy"** agar reviewer dapat langsung menguji 10 skenario standar dalam 1 klik tanpa mengetik manual.
  * **Fitur Save Draft:** Setiap perubahan disimpan otomatis ke `storage.service.ts` (LocalStorage) dan dapat dilanjutkan kapan saja.
* **Proses Validasi Lapis 0 (`layer0Validator.ts`):**
  * Memeriksa kewajaran matematis sebelum masuk ke kalkulator/AI (contoh: *Apakah total kebutuhan dana = alokasi CAPEX + OPEX modal kerja? Apakah luas bangunan terhadap luas lahan memenuhi KDB/KLB wajar? Apakah asumsi pertumbuhan atau margin berada dalam batas rasional sektor tersebut?*).
  * Jika ditemukan anomali, sistem memblokir lanjut ke Langkah 03 dan menampilkan pesan koreksi spesifik.

#### **Langkah 03 — AI & Financial Calculation (`Step3CalcAndGen`)**
* **Mesin Kalkulator Finansial 2 Mode (100% Deterministik):**
  * **Mode A (Properti):** Menghitung *Total Project Cost (Land + Construction + Soft Cost)*, *Gross Development Value (GDV)* atau *Annual Net Operating Income (NOI)*, *Capitalization Rate (Cap Rate)*, *Net Present Value (NPV)*, *Internal Rate of Return (IRR)*, *Return on Investment (ROI)*, dan *Payback Period*.
  * **Mode B (Non-Properti 6 Sektor):** Menghitung *Proyeksi Pendapatan 5 Tahun*, *COGS & Gross Margin*, *EBITDA*, *Free Cash Flow*, *Break-Even Point (BEP)*, *NPV*, *IRR*, *ROI*, dan *Valuasi Implied Equity*.
  * **Jaminan Akurasi:** Output angka dikunci (*immutable financial object*) dan diverifikasi 100% identik dengan kunci jawaban pada `testCases.mock.ts`.
* **Mock AI Generator (`generatorSimulator.ts` - Simulasi Provider A):**
  * Menerima objek finansial yang telah dikunci dan menyusun narasi terstruktur (*Executive Summary, Market Opportunity, Business/Asset Model, Financial Highlights, Investment Offer & Use of Funds*) dalam bahasa pilihan pengguna (ID/EN/Bilingual).

#### **Langkah 04 — AI Verification / Red-Team (`Step4AiVerification`)**
* **Proses Lokal (`verifierSimulator.ts` - Simulasi Provider B):**
  * Bertindak sebagai auditor independen (*AI Red-Team*) yang memeriksa draf dari Provider A.
  * **3 Pemeriksaan Utama:**
    1. *Numerical Consistency Check:* Memastikan setiap angka di dalam teks narasi 100% sama dengan output Kalkulator Finansial (0% toleransi selisih/halusinasi angka).
    2. *Fact & Sector Logic Check:* Memastikan klaim bisnis konsisten dengan data input formulir Lapis 0 dan karakteristik sektor.
    3. *Narrative Quality & Bilingual Completeness:* Memastikan struktur bahasa profesional, bebas klaim menyesatkan, dan terjemahan dwibahasa akurat.
  * Menampilkan kartu skor audit (misal: *Verification Score: 98/100 — PASSED*) beserta daftar ceklis item yang lolos atau otomatis dikoreksi.

#### **Langkah 05 — Live Preview (`Step5LivePreview`)**
* **Proses Lokal:**
  * Menampilkan pratinjau visual interaktif dari 4 output dokumen di layar browser:
    1. *Investment Teaser* (tampilan halaman dokumen).
    2. *Draft Term Sheet* (tampilan klausul investasi & tabel ringkasan).
    3. *Standard Pitch Deck* (tampilan karusel 8–10 slide presentasi).
    4. *Digital Design Promosi* (pratinjau Poster 4:5, Roll Banner, dan Spanduk dengan QR Code).
  * Pada tahap pratinjau ini, seluruh tampilan dilapisi pelindung visual (*Preview Watermark Overlay: "PREVIEW — PROPOSALENGINE DEMO"*) dan fitur salin teks dinonaktifkan.

#### **Langkah 06 — Pilih Produk, Skala Harga & Lisensi (`Step6ProductSelect`)**
* **Penentuan Skala Harga Otomatis (4 Skala Proyek):**
  * Berdasarkan total nilai proyek / kebutuhan investasi dari Kalkulator Finansial, sistem mengklasifikasikan proyek ke dalam salah satu dari **4 Skala Harga**:
    1. **Skala Kecil** (misal: nilai proyek `< Rp 1 Miliar`)
    2. **Skala Sedang** (misal: nilai proyek `Rp 1 Miliar – Rp 10 Miliar`)
    3. **Skala Besar** (misal: nilai proyek `> Rp 10 Miliar – Rp 50 Miliar`)
    4. **Skala Raksasa** (misal: nilai proyek `> Rp 50 Miliar`)
* **Input Pengguna:**
  * Memilih produk satuan (*Investment Teaser*, *Draft Term Sheet*, *Pitch Deck*, *Digital Design*) atau **Paket Bundling Lengkap**.
  * Memilih jenis lisensi:
    * **Lisensi Standar (Ber-Watermark):** Mencantumkan identitas platform *"Generated by ProposalEngine Demo"*.
    * **Lisensi White-Label (Tanpa Watermark Platform):** Menggunakan logo dan identitas penuh milik pengguna/perusahaan pengaju.

#### **Langkah 07 — Payment Gateway Simulation (`Step7MockPayment`)**
* **Proses Lokal (`paymentGateway.mock.ts`):**
  * Menampilkan antarmuka *checkout* bergaya *payment gateway* Indonesia (pilihan **QRIS**, **Virtual Account Bank**, atau **Kartu Kredit/Debit**).
  * Dilengkapi panel kontrol simulasi khusus sandbox: tombol **"Simulasi Pembayaran Berhasil (Instant Webhook)"**, **"Simulasi Pending"**, dan **"Simulasi Gagal/Expired"** untuk menguji seluruh cabang logika transaksi secara lokal tanpa koneksi internet.

#### **Langkah 08 — Generate Final Document & Final File Checking (`Step8FinalGenerate`)**
* **Proses Lokal (`exporters/`):**
  * Begitu webhook simulasi mengonfirmasi status `PAID`, sistem melakukan *Final File Checking* (memastikan *hash* angka kalkulator tidak berubah dan kode verifikasi unik beserta QR Code telah dibuat, contoh: `PE-2026-XXXX`).
  * Menghasilkan berkas lokal yang benar-benar dapat diunduh dari browser:
    * `Investment_Teaser_[Kode].docx` & `.pdf`
    * `Draft_Term_Sheet_[Kode].docx` & `.pdf`
    * `Standard_Pitch_Deck_[Kode].pptx`
    * `Digital_Promo_Poster_4x5_[Kode].png`, `Roll_Banner_[Kode].png`, `Spanduk_[Kode].png` (dengan QR Code aktif yang mengarah ke `/verify/:verificationCode`).
  * Menerapkan aturan *Watermark* atau *White-Label* sesuai lisensi yang dibayar pada Langkah 06.

#### **Langkah 09 — Automatic Delivery, Print Order & Matchmaking (`Step9DeliveryExtras`)**
* **Proses Lokal:**
  * **Simulasi Automatic Email Delivery:** Menampilkan kartu *"Simulated Email Inbox"* yang memperlihatkan wujud email transaksional berisi tautan unduhan dokumen, ringkasan transaksi, dan **ID Verifikasi Dokumen** resmi.
  * **Form Pemesanan Cetak (*Print Order*):** Formulir opsional bagi pengguna yang ingin memesan cetakan fisik (*hardcopy* proposal eksklusif, *roll banner*, atau spanduk) lengkap dengan kalkulasi estimasi cetak dummy dan alamat pengiriman.
  * **Form Minat Matchmaking (*Investor Matchmaking Interest*):** Formulir persetujuan (*opt-in*) bagi pengguna yang berminat agar proposal terverifikasinya dimasukkan ke dalam katalog kurasi investor di backoffice admin.

---

## 4. Strategi Modularitas & Konfigurasi Branding Terpusat

Agar transisi dari **Mode Simulasi Lokal (Sandbox)** ke **Produksi Klien** di kemudian hari tidak memerlukan perombakan kode UI atau logika bisnis, seluruh variabel sensitif dipisahkan ke dalam `src/config/app.config.ts`:

| Komponen | Nilai Saat Ini (100% Dummy Sandbox) | Cara Penggantian Saat Kontrak Resmi |
| :--- | :--- | :--- |
| **Nama Platform & Perusahaan** | `"ProposalEngine Demo"` oleh `"PT Contoh Sejahtera"` | Ubah konstanta di `src/config/app.config.ts` atau `.env` |
| **Domain & URL Verifikasi QR** | `http://localhost:5173/verify/{code}` | Ubah `VITE_PUBLIC_VERIFY_BASE_URL` di `.env` |
| **Rumus & 10 Test Case** | `src/mocks/testCases.mock.ts` & `src/engines/calculator/` | Sesuaikan parameter konstanta di `validation.config.ts` |
| **AI Generator & Verifier** | `generatorSimulator.ts` & `verifierSimulator.ts` (Lokal) | Ganti adapter di `src/services/` ke endpoint Cloudflare Workers / API AI |
| **Database & Storage** | `storage.service.ts` (LocalStorage / IndexedDB) | Ganti adapter ke Supabase Client menggunakan skema `docs/DATABASE_SCHEMA.sql` |
| **Payment Gateway** | `paymentGateway.mock.ts` (Tombol Simulasi Lokal) | Ganti adapter ke Snap/Core API Payment Gateway menggunakan webhook nyata |
