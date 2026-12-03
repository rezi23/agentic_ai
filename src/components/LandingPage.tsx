import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Building2,
  Calculator,
  Check,
  ChevronDown,
  Eye,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Image as ImageIcon,
  LayoutGrid,
  Menu,
  Package,
  Presentation,
  ShieldCheck,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import { APP_CONFIG } from '../config/app.config';
import { ProposalTrack } from '../types/proposal.types';
import { VdeLogo } from './VdeLogo';

interface LandingPageProps {
  onStartProposal: (preselectedTrack?: ProposalTrack) => void;
  onOpenDashboard: () => void;
  onOpenProducts: () => void;
  proposalCount: number;
}

const COMPARISON_OLD = [
  {
    title: 'Perhitungan Keuangan',
    desc: 'Hitung manual di Excel; salah rumus bisa terbawa ke proposal.',
  },
  {
    title: 'Konsistensi Antar-Dokumen',
    desc: 'Copy-paste satu-satu ke Word dan PPT; angka sering berbeda setelah revisi.',
  },
  {
    title: 'Audit Kewajaran & Klaim',
    desc: 'AI chat bisa mengarang angka atau data pasar jika tidak diperiksa terhadap sumber.',
  },
  {
    title: 'Kelengkapan Standar Investor',
    desc: 'Mulai dari desain kosong; Term Sheet dan materi campaign harus disusun sendiri.',
  },
  {
    title: 'Siap Edit & White-Label',
    desc: 'Rapikan format dan branding lagi pada tiap dokumen sebelum dibagikan.',
  },
];

const COMPARISON_NEW = [
  {
    title: 'Perhitungan Keuangan',
    desc: 'Otomatis menghitung proyeksi 5 tahun, BEP dan balik modal sesuai data serta skenario yang didukung.',
  },
  {
    title: 'Konsistensi Antar-Dokumen',
    desc: 'Satu kali input, dokumen dan slide memakai sumber angka yang sama—tidak perlu menyalin angka satu-satu.',
  },
  {
    title: 'Audit Kewajaran & Klaim',
    desc: 'Diaudit pemeriksa agar klaim konsisten dengan data proyek dan tidak menjadi fakta tanpa sumber.',
  },
  {
    title: 'Kelengkapan Standar Investor',
    desc: 'Empat keluaran terintegrasi: Teaser, Pitch Deck, Term Sheet, serta poster/banner dengan opsi cetak.',
  },
  {
    title: 'Siap Edit & White-Label',
    desc: 'DOCX dan PPTX bisa diedit ulang, dengan pilihan White-Label serta logo perusahaan sendiri.',
  },
];

const FOUR_PRODUCTS_SUMMARY = [
  {
    num: '01',
    title: 'Investment Teaser',
    format: 'DOCX • Siap Edit',
    desc: 'Ringkasan peluang investasi 1–2 halaman untuk membuka minat awal investor secara cepat dan padat.',
    icon: <FileText className="w-4 h-4" />,
  },
  {
    num: '02',
    title: 'Pitch Deck 10 Slide',
    format: 'PPTX • 16:9 Widescreen',
    desc: 'Presentasi visual terstruktur berisi tesis bisnis, proyeksi finansial 5 tahun, dan penawaran investasi.',
    icon: <Presentation className="w-4 h-4" />,
  },
  {
    num: '03',
    title: 'Indicative Term Sheet',
    format: 'DOCX • Struktur Transaksi',
    desc: 'Kerangka awal ketentuan investasi, pembagian porsi, dan tata kelola sebelum masuk diskusi lanjutan.',
    icon: <FileSpreadsheet className="w-4 h-4" />,
  },
  {
    num: '04',
    title: 'Materi Promosi Campaign',
    format: 'PNG & PPTX • QR Code',
    desc: 'Poster vertikal 4:5 siap distribusi digital atau cetak lengkap dengan kode verifikasi & QR proyek.',
    icon: <ImageIcon className="w-4 h-4" />,
  },
];

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Pilih jalur proposal',
    desc: 'Properti atau Non-Properti, sesuai proyek Anda.',
    icon: <FolderKanban className="w-4 h-4" />,
  },
  {
    num: '02',
    title: 'Isi data proyek',
    desc: 'Formulir dan dokumen pendukung sebagai dasar penyusunan.',
    icon: <FileText className="w-4 h-4" />,
  },
  {
    num: '03',
    title: 'Kalkulasi finansial',
    desc: 'Angka dihitung dari data dan asumsi yang ditampilkan.',
    icon: <Calculator className="w-4 h-4" />,
  },
  {
    num: '04',
    title: 'Penyusunan konten',
    desc: 'Konten bersumber dari formulir dan kalkulasi tersimpan.',
    icon: <Sparkles className="w-4 h-4" />,
  },
  {
    num: '05',
    title: 'Pemeriksaan hasil',
    desc: 'Pemeriksaan independen sebelum hasil menjadi final.',
    icon: <ShieldCheck className="w-4 h-4" />,
  },
  {
    num: '06',
    title: 'Lihat Live Preview',
    desc: 'Tinjau dokumen, slide, dan materi promosi Anda.',
    icon: <Eye className="w-4 h-4" />,
  },
  {
    num: '07',
    title: 'Pilih produk & lisensi',
    desc: 'Pilih keluaran yang Anda butuhkan, lalu unduh.',
    icon: <Package className="w-4 h-4" />,
  },
];

const FAQ_ITEMS = [
  {
    question: 'Apakah data proyek saya aman?',
    answer:
      'Data proyek yang Anda masukkan digunakan khusus untuk kebutuhan kalkulasi finansial, verifikasi konsistensi Lapis 0, dan penyusunan dokumen proposal Anda. Sistem menjaga kerahasiaan parameter proyek serta tidak membagikan data finansial Anda kepada pihak ketiga.',
  },
  {
    question: 'Bagaimana cara melihat pratinjau gratis sebelum bayar?',
    answer:
      'Anda dapat langsung menekan tombol "Coba Susun Proposal Sekarang", melengkapi identitas dasar di Modul 0, dan mengisi parameter proyek. Sistem akan langsung menampilkan hasil perhitungan dan Live Preview untuk Teaser, Term Sheet, Pitch Deck, dan Poster secara gratis sebelum Anda memutuskan memilih paket unduhan.',
  },
  {
    question: 'Bisakah dokumen memakai logo perusahaan saya?',
    answer:
      'Bisa. Melalui opsi lisensi White-Label, Anda dapat mengunggah logo perusahaan sendiri dan mencantumkan nama entitas bisnis Anda pada sampul dokumen, header/footer halaman, serta slide presentasi tanpa kredit platform.',
  },
  {
    question: 'Apakah hasilnya bisa diedit setelah diunduh?',
    answer:
      'Ya. Keluaran Investment Teaser dan Indicative Term Sheet diunduh dalam format Microsoft Word (.DOCX), sedangkan Pitch Deck diunduh dalam format PowerPoint (.PPTX) yang sepenuhnya dapat diedit kembali sesuai kebutuhan rapat atau penyesuaian internal tim Anda.',
  },
  {
    question: 'Apakah proyeksi menjamin kelayakan atau keuntungan proyek?',
    answer:
      'Tidak. Seluruh metrik seperti IRR, NPV, Payback Period, dan arus kas 5 tahun dihitung secara deterministik dari data serta asumsi yang Anda masukkan. Hasil kalkulasi dan pemeriksaan konsistensi bersifat indikatif sebagai alat bantu penyusunan proposal, bukan jaminan imbal hasil maupun pengganti due diligence independen.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartProposal,
  onOpenDashboard,
  onOpenProducts,
  proposalCount,
}) => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const scrollToSection = (sectionId: string) => {
    setMobileNavOpen(false);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F5F4] text-[#111315] font-sans antialiased selection:bg-[#111315] selection:text-white">
      {/* ================================================================== */}
      {/* 1. STICKY TOP NAVIGATION BAR (Minimalist Website.jpg Editorial)    */}
      {/* ================================================================== */}
      <header className="sticky top-0 z-40 bg-[#F2F5F4]/90 backdrop-blur-md border-b border-black/[0.08]">
        <div className="max-w-7xl mx-auto px-4 lg:px-6 h-16 flex items-center justify-between gap-4">
          {/* Left: Geometric Brand Logo */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-3 text-left cursor-pointer group"
          >
            <VdeLogo
              variant="cream-on-dark"
              className="w-9 h-9 rounded-xl shrink-0 transition-transform duration-200 group-hover:scale-[1.03]"
            />
            <div>
              <div className="font-display font-bold text-sm sm:text-[15px] text-[#111315] leading-tight">
                {APP_CONFIG.appName}
              </div>
              <div className="font-mono text-[10px] text-[#52525B] tracking-wider uppercase">
                {APP_CONFIG.appSubtitle}
              </div>
            </div>
          </button>

          {/* Center (Desktop): Smooth-Scroll Anchor Links */}
          <nav className="hidden lg:flex items-center gap-7 text-xs font-medium text-[#52525B]">
            <button
              type="button"
              onClick={() => scrollToSection('keunggulan')}
              className="hover:text-[#111315] transition-colors cursor-pointer"
            >
              Keunggulan
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('jalur')}
              className="hover:text-[#111315] transition-colors cursor-pointer"
            >
              Jalur
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('cara-kerja')}
              className="hover:text-[#111315] transition-colors cursor-pointer"
            >
              Cara Kerja
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('produk')}
              className="hover:text-[#111315] transition-colors cursor-pointer"
            >
              Produk
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('faq')}
              className="hover:text-[#111315] transition-colors cursor-pointer"
            >
              FAQ
            </button>
          </nav>

          {/* Right (Desktop): Dashboard + Primary CTA */}
          <div className="hidden lg:flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenDashboard}
              className="h-9 px-3.5 rounded-lg text-xs font-semibold text-[#111315] hover:bg-black/[0.06] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-[#52525B]" />
              <span>Dashboard</span>
              {proposalCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#111315] text-white font-mono text-[10px] tabular-nums">
                  {proposalCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onStartProposal()}
              className="h-9 px-4 rounded-lg bg-[#111315] hover:bg-[#27272A] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>Mulai Gratis</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Mobile Hamburger Trigger (< lg) */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              type="button"
              onClick={onOpenDashboard}
              className="h-8 px-3 rounded-lg border border-black/15 bg-white text-xs font-semibold text-[#111315] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label="Toggle Menu"
              className="w-9 h-9 rounded-lg bg-[#111315] text-white flex items-center justify-center cursor-pointer"
            >
              {mobileNavOpen ? (
                <X className="w-4 h-4" />
              ) : (
                <Menu className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Navigation (< lg) */}
        {mobileNavOpen && (
          <div className="lg:hidden bg-white border-b border-black/[0.08] px-4 py-4 space-y-3 shadow-lg">
            <div className="grid grid-cols-2 gap-1.5 text-xs font-medium text-[#111315]">
              <button
                type="button"
                onClick={() => scrollToSection('keunggulan')}
                className="text-left px-3 py-2 rounded-lg hover:bg-[#F2F5F4] cursor-pointer"
              >
                Keunggulan
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('jalur')}
                className="text-left px-3 py-2 rounded-lg hover:bg-[#F2F5F4] cursor-pointer"
              >
                Dua Jalur Spesialis
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('cara-kerja')}
                className="text-left px-3 py-2 rounded-lg hover:bg-[#F2F5F4] cursor-pointer"
              >
                Cara Kerja 7 Tahap
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('produk')}
                className="text-left px-3 py-2 rounded-lg hover:bg-[#F2F5F4] cursor-pointer"
              >
                4 Keluaran Produk
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('faq')}
                className="text-left px-3 py-2 rounded-lg hover:bg-[#F2F5F4] cursor-pointer"
              >
                FAQ
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  onOpenDashboard();
                }}
                className="text-left px-3 py-2 rounded-lg hover:bg-[#F2F5F4] font-semibold cursor-pointer"
              >
                Buka Dashboard →
              </button>
            </div>
            <div className="pt-2 border-t border-black/[0.08] flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  onStartProposal();
                }}
                className="w-full h-10 px-4 rounded-lg bg-[#111315] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Coba Susun Proposal Sekarang (Pratinjau Gratis)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* ================================================================== */}
      {/* 2. HERO SECTION (Architectural Monochrome Card like Website.jpg)   */}
      {/* ================================================================== */}
      <section className="max-w-7xl mx-auto px-4 lg:px-6 pt-5 lg:pt-7">
        <div className="relative rounded-2xl overflow-hidden min-h-[460px] lg:min-h-[540px] bg-[#111315] border border-black/[0.08] flex items-center">
          {/* Architectural Background Image (Monochrome Modern Facade matching Website.jpg) */}
          <img
            src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1800&q=85"
            alt="Arsitektur Korporat Modern VDE Corpora"
            className="absolute inset-0 w-full h-full object-cover object-center grayscale contrast-125 opacity-65 select-none pointer-events-none"
          />
          {/* Dark Left-to-Right Editorial Gradient Overlay for High Text Contrast */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0D0F12]/95 via-[#111315]/85 to-[#111315]/30" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D0F12]/80 via-transparent to-transparent lg:hidden" />

          {/* Left Content Over Photo */}
          <div className="relative z-10 w-full max-w-3xl px-6 py-10 sm:px-10 lg:px-14 lg:py-14 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15">
              <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
              <span className="font-mono text-[10px] sm:text-[11px] font-medium tracking-wider uppercase text-zinc-200">
                MESIN PROPOSAL • BY VDE CORPORA
              </span>
            </div>

            <h1 className="font-display font-bold text-2xl sm:text-4xl lg:text-[42px] text-white leading-[1.16] tracking-normal">
              Bukan Sekadar Template Desain. Ubah Data Proyek Anda Menjadi
              Proposal Investasi Siap Presentasi.
            </h1>

            <p className="text-xs sm:text-sm lg:text-[15px] text-zinc-200/90 leading-relaxed max-w-2xl font-normal">
              Berbeda dengan aplikasi desain biasa yang memberi Anda halaman
              kosong, Mesin Proposal menghitung kelayakan finansial, menulis
              narasi konsultan investasi, mengaudit konsistensi angka, dan
              menghasilkan Teaser, Pitch Deck, Term Sheet, hingga materi promosi
              secara terintegrasi.
            </p>

            {/* 2 Aligned CTA Buttons (White Solid Pill + Glassy Secondary — Single Line) */}
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={() => onStartProposal()}
                className="h-11 px-6 rounded-full bg-white hover:bg-zinc-100 text-[#111315] font-semibold text-xs sm:text-[13px] inline-flex items-center justify-center gap-2 shadow-sm transition-all whitespace-nowrap cursor-pointer"
              >
                <span>Susun Proposal (Pratinjau Gratis)</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('keunggulan')}
                className="h-11 px-5 rounded-full bg-white/10 hover:bg-white/15 backdrop-blur-sm border border-white/25 text-white font-medium text-xs sm:text-[13px] inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap cursor-pointer"
              >
                <span>Bandingkan Cara Manual</span>
                <ArrowDown className="w-3.5 h-3.5 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/* 3. RINGKASAN NILAI & METRIK UTAMA (About Us + 2x2 Big Stats)       */}
      {/* ================================================================== */}
      <section className="max-w-7xl mx-auto px-4 lg:px-6 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column: Platform Narrative (About Us style in Website.jpg) */}
          <div className="lg:col-span-6 space-y-3.5">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#52525B]">
              ARSITEKTUR PENYUSUNAN PROPOSAL INVESTASI
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#111315] leading-tight">
              Standar Konsultan Investasi dalam Satu Alur Kerja Terstruktur
            </h2>
            <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">
              Mesin Proposal dirancang untuk pengembang properti, pemilik lahan,
              dan pelaku usaha yang membutuhkan dokumen penawaran investasi
              dengan dasar angka yang dapat dipertanggungjawabkan. Setiap klaim
              dan proyeksi bersumber langsung dari parameter proyek Anda,
              divalidasi melalui gerbang Lapis 0, dan disinkronkan otomatis ke
              seluruh dokumen keluaran.
            </p>
          </div>

          {/* Right Column: 2x2 Big Stats Grid (Exact Website.jpg Rhythm) */}
          <div className="lg:col-span-6 grid grid-cols-2 gap-6 sm:gap-8">
            <div className="border-l-2 border-[#111315] pl-4 space-y-1">
              <div className="font-display font-bold text-3xl sm:text-4xl text-[#111315] tabular-nums">
                2 Jalur
              </div>
              <div className="text-xs sm:text-[13px] text-[#52525B] font-medium">
                Properti &amp; 6 Sektor Non-Properti
              </div>
            </div>

            <div className="border-l-2 border-[#111315] pl-4 space-y-1">
              <div className="font-display font-bold text-3xl sm:text-4xl text-[#111315] tabular-nums">
                4 Output
              </div>
              <div className="text-xs sm:text-[13px] text-[#52525B] font-medium">
                Teaser, Pitch Deck, Term Sheet &amp; Campaign
              </div>
            </div>

            <div className="border-l-2 border-[#111315] pl-4 space-y-1">
              <div className="font-display font-bold text-3xl sm:text-4xl text-[#111315] tabular-nums">
                100%
              </div>
              <div className="text-xs sm:text-[13px] text-[#52525B] font-medium">
                Kalkulasi Finansial Deterministik
              </div>
            </div>

            <div className="border-l-2 border-[#111315] pl-4 space-y-1">
              <div className="font-display font-bold text-3xl sm:text-4xl text-[#111315] tabular-nums">
                7 Tahap
              </div>
              <div className="text-xs sm:text-[13px] text-[#52525B] font-medium">
                Alur Terstruktur &amp; Audit Red-Team
              </div>
            </div>
          </div>
        </div>

        {/* Clean Pillar Strip (Replacing Logoipsum row in Website.jpg with real capabilities) */}
        <div className="mt-10 pt-7 border-t border-black/[0.08] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            'Validasi Lapis 0',
            'Kalkulator IRR & NPV',
            'Audit Red-Team AI',
            'DOCX & PPTX Editable',
            'Lisensi White-Label',
            'Kode Verifikasi QR',
          ].map((tag) => (
            <div
              key={tag}
              className="px-3 py-2 rounded-lg bg-white/70 border border-black/[0.06] flex items-center justify-center gap-2 text-xs font-semibold text-[#111315]"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#111315] shrink-0" />
              <span className="truncate">{tag}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ================================================================== */}
      {/* 4. PERBANDINGAN: KENAPA TIDAK PAKAI TEMPLATE DESAIN BIASA SAJA?    */}
      {/* ================================================================== */}
      <section
        id="keunggulan"
        className="scroll-mt-20 max-w-7xl mx-auto px-4 lg:px-6 py-12 lg:py-16 border-t border-black/[0.08]"
      >
        <div className="max-w-3xl space-y-2.5 mb-8 lg:mb-10">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#52525B]">
            DARI PEKERJAAN TERPISAH KE SATU ALUR
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-[32px] text-[#111315] leading-tight">
            Kenapa Tidak Pakai Template Desain Biasa Saja?
          </h2>
          <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">
            Bukan hanya soal tampilan. Proposal investasi membutuhkan dasar
            angka, argumen bisnis, dan konsistensi antar-dokumen.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Left Card: CARA LAMA */}
          <div className="rounded-xl bg-[#E8ECEB]/75 border border-black/[0.08] p-6 sm:p-7 flex flex-col justify-between space-y-6">
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-black/[0.08]">
                <div>
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-md bg-black/[0.07] text-[#52525B]">
                    CARA LAMA
                  </span>
                  <h3 className="font-display font-bold text-lg text-[#111315] mt-2">
                    Pakai Template / Chat AI Biasa
                  </h3>
                </div>
                <span className="w-8 h-8 rounded-full bg-rose-100 text-rose-700 font-bold text-sm flex items-center justify-center shrink-0">
                  ✕
                </span>
              </div>

              <div className="space-y-4">
                {COMPARISON_OLD.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <span className="w-5 h-5 rounded-full bg-rose-100/90 text-rose-700 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      ✕
                    </span>
                    <div className="text-xs sm:text-[13px] leading-relaxed">
                      <strong className="font-semibold text-[#111315]">
                        {item.title}:
                      </strong>{' '}
                      <span className="text-[#52525B]">{item.desc}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Card: CARA BARU (Mesin Proposal) */}
          <div className="rounded-xl bg-white border-2 border-[#111315] p-6 sm:p-7 flex flex-col justify-between space-y-6 shadow-sm">
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-black/[0.08]">
                <div>
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-md bg-[#111315] text-white">
                    CARA BARU
                  </span>
                  <h3 className="font-display font-bold text-lg text-[#111315] mt-2">
                    Mesin Proposal — BY VDE CORPORA
                  </h3>
                </div>
                <span className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-bold text-sm flex items-center justify-center shrink-0">
                  <Check className="w-4 h-4 stroke-[2.5]" />
                </span>
              </div>

              <div className="space-y-4">
                {COMPARISON_NEW.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </span>
                    <div className="text-xs sm:text-[13px] leading-relaxed">
                      <strong className="font-semibold text-[#111315]">
                        {item.title}:
                      </strong>{' '}
                      <span className="text-[#52525B]">{item.desc}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <p className="mt-4 text-[11px] sm:text-xs text-[#52525B] italic">
          *Ketersediaan metrik mengikuti kelengkapan input dan dukungan
          skenario. Proyeksi bukan jaminan imbal hasil; pemeriksaan konsistensi
          bukan due diligence independen atas proyek.
        </p>
      </section>

      {/* ================================================================== */}
      {/* 5. DUA JALUR SPESIALIS (Clean Photo Catalog like Website.jpg)      */}
      {/* ================================================================== */}
      <section
        id="jalur"
        className="scroll-mt-20 max-w-7xl mx-auto px-4 lg:px-6 py-12 lg:py-16 border-t border-black/[0.08]"
      >
        <div className="max-w-3xl space-y-2.5 mb-8 lg:mb-10">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#52525B]">
            LOGIKA SESUAI MODEL PROYEK
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-[32px] text-[#111315] leading-tight">
            Dua Jalur Spesialis
          </h2>
          <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">
            Karena bisnis properti dan usaha operasional tidak seharusnya
            memakai asumsi hitungan yang sama.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Card 1: Jalur A - Properti */}
          <div className="rounded-xl bg-white border border-black/[0.08] overflow-hidden flex flex-col justify-between group">
            <div>
              {/* Top Architectural Photo */}
              <div className="relative h-56 sm:h-64 overflow-hidden bg-[#111315]">
                <img
                  src="https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80"
                  alt="Jalur A - Properti & Pengembangan Lahan"
                  className="w-full h-full object-cover object-center grayscale contrast-125 group-hover:scale-[1.02] transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111315]/80 via-[#111315]/20 to-transparent" />
                <div className="absolute top-4 left-4 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#111315]/90 backdrop-blur-sm text-white font-mono text-[11px] font-semibold">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>JALUR A — PROPERTI</span>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-6 sm:p-7 space-y-5">
                <div className="space-y-2">
                  <h3 className="font-display font-bold text-xl text-[#111315]">
                    Pengembang Properti &amp; Pemilik Lahan
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#52525B] leading-relaxed">
                    Susun peluang lahan, pembangunan, atau transaksi properti
                    dengan dasar biaya dan struktur kerja sama yang jelas.
                  </p>
                </div>

                <ul className="space-y-2.5">
                  {[
                    'GDV dan nilai pengembangan sesuai skenario',
                    'CapEx lahan serta kebutuhan konstruksi',
                    'Skema JV, inbreng, atau jual putus',
                    'Legalitas, lokasi, risiko, dan struktur transaksi',
                  ].map((point) => (
                    <li
                      key={point}
                      className="flex items-center gap-2.5 text-xs sm:text-[13px] text-[#111315]"
                    >
                      <span className="w-4 h-4 rounded-full bg-[#111315] text-white flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="px-6 pb-6 sm:px-7 sm:pb-7 pt-2">
              <button
                type="button"
                onClick={() => onStartProposal('property')}
                className="w-full h-10 px-4 rounded-lg bg-[#111315] hover:bg-[#27272A] text-white font-semibold text-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>Mulai dengan jalur ini</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Card 2: Jalur B - Non-Properti */}
          <div className="rounded-xl bg-white border border-black/[0.08] overflow-hidden flex flex-col justify-between group">
            <div>
              {/* Top Business/Industrial Photo */}
              <div className="relative h-56 sm:h-64 overflow-hidden bg-[#111315]">
                <img
                  src="https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80"
                  alt="Jalur B - Non-Properti & Ekspansi Bisnis"
                  className="w-full h-full object-cover object-center grayscale contrast-125 group-hover:scale-[1.02] transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111315]/80 via-[#111315]/20 to-transparent" />
                <div className="absolute top-4 left-4 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#111315]/90 backdrop-blur-sm text-white font-mono text-[11px] font-semibold">
                  <Store className="w-3.5 h-3.5" />
                  <span>JALUR B — NON-PROPERTI</span>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-6 sm:p-7 space-y-5">
                <div className="space-y-2">
                  <h3 className="font-display font-bold text-xl text-[#111315]">
                    Pelaku Usaha &amp; Ekspansi Bisnis
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#52525B] leading-relaxed">
                    Jelaskan model bisnis, kebutuhan modal, dan strategi
                    pertumbuhan usaha dalam bahasa yang relevan bagi investor.
                  </p>
                </div>

                <ul className="space-y-2.5">
                  {[
                    'F&B, ritel, jasa, dan manufaktur',
                    'Proyeksi pendapatan, biaya, dan laba 5 tahun',
                    'Struktur bagi hasil atau ekuitas',
                    'Tim, pasar, penggunaan dana, dan mitigasi risiko',
                  ].map((point) => (
                    <li
                      key={point}
                      className="flex items-center gap-2.5 text-xs sm:text-[13px] text-[#111315]"
                    >
                      <span className="w-4 h-4 rounded-full bg-[#111315] text-white flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="px-6 pb-6 sm:px-7 sm:pb-7 pt-2">
              <button
                type="button"
                onClick={() => onStartProposal('non_property')}
                className="w-full h-10 px-4 rounded-lg bg-[#111315] hover:bg-[#27272A] text-white font-semibold text-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>Mulai dengan jalur ini</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/* 6. RINGKASAN 4 KELUARAN PRODUK (Compact 4-Card Catalog Strip)      */}
      {/* ================================================================== */}
      <section
        id="produk"
        className="scroll-mt-20 max-w-7xl mx-auto px-4 lg:px-6 py-12 lg:py-16 border-t border-black/[0.08]"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="space-y-2">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#52525B]">
              4 DOKUMEN TERINTEGRASI DARI SATU SUMBER DATA
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#111315] leading-tight">
              Empat Keluaran Siap Presentasi &amp; Distribusi
            </h2>
          </div>

          <button
            type="button"
            onClick={onOpenProducts}
            className="h-9 px-4 rounded-lg border border-black/15 bg-white hover:bg-[#111315] hover:text-white text-xs font-semibold text-[#111315] inline-flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-auto shrink-0"
          >
            <span>Lihat detail lengkap Produk</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FOUR_PRODUCTS_SUMMARY.map((prod) => (
            <div
              key={prod.num}
              className="rounded-xl bg-white border border-black/[0.08] p-5 flex flex-col justify-between space-y-4 hover:border-[#111315]/40 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#F2F5F4] text-[#111315]">
                    {prod.num}
                  </span>
                  <span className="w-8 h-8 rounded-lg bg-[#111315] text-white flex items-center justify-center">
                    {prod.icon}
                  </span>
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-[#111315]">
                    {prod.title}
                  </h3>
                  <div className="font-mono text-[11px] text-[#52525B] mt-0.5">
                    {prod.format}
                  </div>
                </div>
                <p className="text-xs text-[#52525B] leading-relaxed">
                  {prod.desc}
                </p>
              </div>

              <button
                type="button"
                onClick={onOpenProducts}
                className="pt-2 border-t border-black/[0.06] text-left text-xs font-semibold text-[#111315] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Spesifikasi &amp; Skala Harga</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* ================================================================== */}
      {/* 7. CARA KERJA 7 TAHAP (Exact "How we work" Layout from Website.jpg)*/}
      {/* ================================================================== */}
      <section
        id="cara-kerja"
        className="scroll-mt-20 max-w-7xl mx-auto px-4 lg:px-6 py-12 lg:py-16 border-t border-black/[0.08]"
      >
        <div className="max-w-2xl space-y-2 mb-8 lg:mb-10">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#52525B]">
            PROSES YANG TERARAH
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-[32px] text-[#111315] leading-tight">
            Dari Ide sampai Siap Dipresentasikan
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column (Sticky on Desktop): Vertical Architectural Building Photo + Floating Badge */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="relative rounded-2xl overflow-hidden bg-[#111315] border border-black/[0.08] aspect-[4/5] max-h-[540px] w-full">
              <img
                src="https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1000&q=85"
                alt="Gedung Arsitektur Modern VDE Corpora"
                className="w-full h-full object-cover object-center grayscale contrast-125 opacity-85"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#111315]/90 via-[#111315]/20 to-transparent" />

              {/* Floating Circular/Pill Badge in Top-Right Corner (Inspired by Website.jpg) */}
              <div className="absolute top-4 right-4 px-3.5 py-2 rounded-xl bg-[#111315]/90 backdrop-blur-md border border-white/15 text-white shadow-lg">
                <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-300">
                  Pratinjau Gratis
                </div>
                <div className="font-display font-bold text-xs text-white mt-0.5">
                  7 Tahap Terverifikasi
                </div>
              </div>

              {/* Bottom Caption Inside Photo */}
              <div className="absolute bottom-5 left-5 right-5 text-white space-y-2">
                <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-300">
                  VERIFIKASI BERLAPIS (LAPIS 0 + RED-TEAM)
                </div>
                <div className="font-display font-semibold text-base leading-snug">
                  Satu kali pengisian parameter untuk menghasilkan keempat
                  dokumen investasi yang saling sinkron.
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Vertical List of 7 Steps with Solid Black Icon Circles */}
          <div className="lg:col-span-7 divide-y divide-black/[0.08] border-t border-b border-black/[0.08]">
            {WORKFLOW_STEPS.map((step) => (
              <div
                key={step.num}
                className="py-4 sm:py-5 flex items-start gap-4 group"
              >
                {/* Solid Obsidian Circle Icon matching Website.jpg */}
                <div className="w-10 h-10 rounded-full bg-[#111315] text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                  {step.icon}
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold text-[#52525B] tabular-nums">
                      {step.num}
                    </span>
                    <h3 className="font-display font-bold text-[15px] sm:text-base text-[#111315]">
                      {step.title}
                    </h3>
                  </div>
                  <p className="text-xs sm:text-[13px] text-[#52525B] leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/* 8. FAQ INTERAKTIF (2-Column Layout + 5 Accordion Items)            */}
      {/* ================================================================== */}
      <section
        id="faq"
        className="scroll-mt-20 max-w-7xl mx-auto px-4 lg:px-6 py-12 lg:py-16 border-t border-black/[0.08]"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column */}
          <div className="lg:col-span-5 space-y-2.5">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#52525B]">
              SEBELUM ANDA MULAI
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#111315] leading-tight">
              Pertanyaan yang Sering Diajukan
            </h2>
            <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">
              Data, pratinjau, identitas, dan batasan hasil—jelas sejak awal.
            </p>
          </div>

          {/* Right Column: 5 Accordion Items */}
          <div className="lg:col-span-7 space-y-2.5">
            {FAQ_ITEMS.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  className="rounded-xl bg-white border border-black/[0.08] overflow-hidden transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-black/[0.015]"
                  >
                    <span className="font-display font-semibold text-sm sm:text-[15px] text-[#111315]">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#52525B] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#111315]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 pt-0.5 text-xs sm:text-[13px] text-[#52525B] leading-relaxed border-t border-black/[0.05]">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/* 9. BANNER PENUTUP CTA & FOOTER MINIMALIS                           */}
      {/* ================================================================== */}
      <section className="max-w-7xl mx-auto px-4 lg:px-6 pt-4 pb-12 lg:pb-16">
        <div className="rounded-2xl bg-[#111315] text-white p-8 lg:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6 border border-black/15">
          <div className="space-y-2.5 max-w-2xl">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              MULAI DARI PROYEK ANDA SENDIRI
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white leading-tight">
              Uji Data Proyek Anda Sekarang — Lihat Pratinjaunya Gratis
            </h2>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              Tinjau hasil terlebih dahulu. Pilih produk, lisensi, dan paket
              unduhan setelah Anda siap.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onStartProposal()}
              className="h-11 px-6 rounded-full bg-white hover:bg-zinc-100 text-[#111315] font-semibold text-xs sm:text-[13px] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>Coba Susun Proposal Sekarang</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </section>

      {/* Minimalist Editorial Footer */}
      <footer className="border-t border-black/[0.08] bg-[#EBEOE9]/40">
        <div className="max-w-7xl mx-auto px-4 lg:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <VdeLogo
                variant="cream-on-dark"
                className="w-7 h-7 rounded-lg shrink-0"
              />
              <span className="font-display font-bold text-sm text-[#111315]">
                {APP_CONFIG.appName} — {APP_CONFIG.appSubtitle}
              </span>
            </div>
            <p className="text-xs text-[#52525B]">
              Ubah Ide dan Data Bisnis Menjadi Proposal Investasi yang
              Terstruktur.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#52525B]">
            <button
              type="button"
              onClick={() => scrollToSection('keunggulan')}
              className="hover:text-[#111315] cursor-pointer"
            >
              Keunggulan
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('jalur')}
              className="hover:text-[#111315] cursor-pointer"
            >
              Jalur
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('cara-kerja')}
              className="hover:text-[#111315] cursor-pointer"
            >
              Cara Kerja
            </button>
            <button
              type="button"
              onClick={onOpenProducts}
              className="hover:text-[#111315] cursor-pointer"
            >
              Produk
            </button>
            <button
              type="button"
              onClick={onOpenDashboard}
              className="hover:text-[#111315] font-semibold text-[#111315] cursor-pointer"
            >
              Dashboard
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 lg:px-6 py-4 border-t border-black/[0.06] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#52525B]">
          <div>© 2026 VDE Corpora. Seluruh hak dilindungi.</div>
          <div className="font-mono text-[10px]">
            MESIN PROPOSAL •LAPIS 0 DETERMINISTIC ENGINE
          </div>
        </div>
      </footer>
    </div>
  );
};
