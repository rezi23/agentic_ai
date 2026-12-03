import { ProposalFormData } from '../types/proposal.types';

export const DUMMY_PRESETS: ProposalFormData[] = [
  {
    id: 'TC-PROP-01',
    proposalCode: 'MP-20261126-8F4A9C',
    createdAt: '25 Nov 2026 • 14.20',
    updatedAt: '26 Nov 2026 • 10.15',
    workflowStatus: 'verified_ready',
    modul0Completed: true,
    modul0CurrentStep: 5,
    presetName: 'Test Case #1 (Properti - Gedung Komersial & Co-Living Hub)',
    projectTitle: "Pengembangan Gedung Komersial & Smart Co-Living 'Griya Sentral Harmoni'",
    applicantCompany: 'PT Sentral Harmoni Propertindo',
    applicantPic: 'Budi Santoso, M.B.A.',
    applicantEmail: 'budi.santoso@sentralharmoni.co.id',
    applicantWhatsapp: '+62 811 9200 4500',
    proposerCapacity: 'Developer / pengembang',
    selectedScaleTier: 'large',
    consents: {
      termsAccepted: true,
      privacyAccepted: true,
      dataTruthfulnessAccepted: true,
      authorityAccepted: true,
    },
    locationCity: 'Jakarta Selatan (Koridor TB Simatupang)',
    track: 'property',
    propertySubtype: 'building',
    language: 'bilingual',
    licenseMode: 'watermark',
    landAreaSqm: 1800,
    buildingAreaSqm: 5400,
    totalCapexIdr: 22_000_000_000,
    workingCapitalOpexIdr: 3_000_000_000,
    fundingAskIdr: 15_000_000_000,
    equityOfferedPct: 35,
    projectedAnnualRevenueIdr: 9_600_000_000,
    annualOperatingCostIdr: 3_360_000_000,
    annualGrowthRatePct: 8,
    projectDurationYears: 5,
    uniqueValueProposition:
      'Gedung mixed-use 6 lantai dengan 120 unit smart co-living eksekutif dan area ritel F&B lantai dasar, berjarak 350 meter dari stasiun MRT dengan tingkat okupansi korporat rata-rata 88%.',
    targetMarketSummary:
      'Profesional muda, ekspatriat korporat multinasional, serta tenant F&B nasional di koridor bisnis Jakarta Selatan.',
    collateralOrAssetNote:
      'Sertifikat HGB Clean & Clear di atas lahan 1.800 m2 senilai appraisal independen Rp 14,5 Miliar serta jaminan buyback bertahap.',
    useOfFundsSummary:
      '68% Konstruksi struktur & MEP gedung, 20% Interior modular & smart-building IoT, 12% Modal kerja pra-operasional & pemasaran tenant.',
  },
  {
    id: 'TC-PROP-02',
    proposalCode: 'MP-20261125-3C9E1B',
    createdAt: '24 Nov 2026 • 16.45',
    updatedAt: '25 Nov 2026 • 19.10',
    workflowStatus: 'verified_ready',
    modul0Completed: true,
    modul0CurrentStep: 5,
    presetName: 'Test Case #2 (Properti - Kawasan Pergudangan Modern Eco-Park)',
    projectTitle: "Kawasan Pergudangan Modern & Green Logistics Hub 'Nusantara Industrial Estate'",
    applicantCompany: 'PT Nusantara Kawasan Terpadu',
    applicantPic: 'Ir. Hendra Wijaya',
    applicantEmail: 'hendra.wijaya@nusantaraestate.id',
    applicantWhatsapp: '+62 812 8100 3322',
    proposerCapacity: 'Pemilik lahan / aset langsung',
    selectedScaleTier: 'giant',
    consents: {
      termsAccepted: true,
      privacyAccepted: true,
      dataTruthfulnessAccepted: true,
      authorityAccepted: true,
    },
    locationCity: 'Karawang Timur, Jawa Barat',
    track: 'property',
    propertySubtype: 'estate_area',
    language: 'id',
    licenseMode: 'watermark',
    landAreaSqm: 85000,
    buildingAreaSqm: 52000,
    totalCapexIdr: 210_000_000_000,
    workingCapitalOpexIdr: 25_000_000_000,
    fundingAskIdr: 150_000_000_000,
    equityOfferedPct: 40,
    projectedAnnualRevenueIdr: 86_000_000_000,
    annualOperatingCostIdr: 27_520_000_000,
    annualGrowthRatePct: 9,
    projectDurationYears: 5,
    uniqueValueProposition:
      'Kawasan pergudangan modern terintegrasi solar-roof dengan akses tol langsung (2 km dari gerbang tol) dan fasilitas bongkar muat kontainer 40-feet 24 jam.',
    targetMarketSummary:
      'Perusahaan 3PL multinasional, distributor FMCG nasional, dan pusat pemenuhan e-commerce regional.',
    collateralOrAssetNote:
      'Aset lahan utama 8,5 Hektare berstatus SHGB atas nama SPV proyek serta kontrak pre-commitment sewa 45% luasan.',
    useOfFundsSummary:
      '72% Konstruksi 18 blok gudang high-ceiling, 16% Infrastruktur jalan beton kawasan & drainase, 12% Operasional & perizinan kawasan.',
  },
  {
    id: 'TC-BIZ-01',
    proposalCode: 'MP-20261126-7A2D5F',
    createdAt: '26 Nov 2026 • 09.12',
    updatedAt: '26 Nov 2026 • 11.40',
    workflowStatus: 'in_progress',
    modul0Completed: true,
    modul0CurrentStep: 5,
    presetName: 'Test Case #3 (Non-Properti - F&B Central Kitchen & 15 Outlet)',
    projectTitle: "Ekspansi Jaringan Restoran Cepat Saji Nusantara & Central Kitchen 'RasaNusa'",
    applicantCompany: 'PT Kuliner Rasa Nusantara',
    applicantPic: 'Clarissa Putri, S.E.',
    applicantEmail: 'clarissa@rasanusa.co.id',
    applicantWhatsapp: '+62 813 7788 9900',
    proposerCapacity: 'Pendiri / pemilik usaha',
    selectedScaleTier: 'medium',
    consents: {
      termsAccepted: true,
      privacyAccepted: true,
      dataTruthfulnessAccepted: true,
      authorityAccepted: true,
    },
    locationCity: 'Jabodetabek & Bandung',
    track: 'non_property',
    businessSector: 'fnb',
    language: 'id',
    licenseMode: 'watermark',
    landAreaSqm: 0,
    buildingAreaSqm: 850,
    totalCapexIdr: 4_200_000_000,
    workingCapitalOpexIdr: 1_300_000_000,
    fundingAskIdr: 4_500_000_000,
    equityOfferedPct: 30,
    projectedAnnualRevenueIdr: 11_400_000_000,
    annualOperatingCostIdr: 8_322_000_000,
    annualGrowthRatePct: 14,
    projectDurationYears: 5,
    uniqueValueProposition:
      'Standarisasi bumbu berbasis teknologi retort di Central Kitchen bersertifikat Halal & HACCP yang memangkas food-waste hingga di bawah 2,5% di 15 titik gerai.',
    targetMarketSummary:
      'Segmen pekerja kantoran, keluarga urban kelas menengah, dan pesanan katering korporat harian.',
    collateralOrAssetNote:
      'Peralatan mesin Central Kitchen industrial stainless, HAKI merek terdaftar, dan rekening escrow revenue-sharing otomatis.',
    useOfFundsSummary:
      '55% Fit-out & peralatan 15 outlet baru, 25% Upgrade mesin Central Kitchen otomatis, 20% Modal kerja bahan baku & kampanye digital.',
  },
  {
    id: 'TC-BIZ-02',
    proposalCode: 'MP-20261124-9B1F4E',
    createdAt: '24 Nov 2026 • 11.05',
    updatedAt: '25 Nov 2026 • 15.30',
    workflowStatus: 'verified_ready',
    modul0Completed: true,
    modul0CurrentStep: 5,
    presetName: 'Test Case #4 (Non-Properti - Energi Terbarukan Commercial Solar PV)',
    projectTitle: "Portofolio Instalasi PLTS Atap Industri 5 MWp 'SuryaMandiri Energi'",
    applicantCompany: 'PT Surya Mandiri Cleantech',
    applicantPic: 'Dr. Eng. Raka Pratama',
    applicantEmail: 'raka.pratama@suryamandiri.energy',
    applicantWhatsapp: '+62 811 1020 3040',
    proposerCapacity: 'Direksi',
    selectedScaleTier: 'large',
    consents: {
      termsAccepted: true,
      privacyAccepted: true,
      dataTruthfulnessAccepted: true,
      authorityAccepted: true,
    },
    locationCity: 'Kawasan Industri Cikarang & Gresik',
    track: 'non_property',
    businessSector: 'renewable_energy',
    language: 'en',
    licenseMode: 'white_label',
    landAreaSqm: 0,
    buildingAreaSqm: 0,
    totalCapexIdr: 32_000_000_000,
    workingCapitalOpexIdr: 3_000_000_000,
    fundingAskIdr: 25_000_000_000,
    equityOfferedPct: 35,
    projectedAnnualRevenueIdr: 13_800_000_000,
    annualOperatingCostIdr: 3_450_000_000,
    annualGrowthRatePct: 7,
    projectDurationYears: 5,
    uniqueValueProposition:
      'Kontrak Power Purchase Agreement (PPA) jangka panjang 15 tahun dengan 6 pabrik manufaktur Tier-1 (skema zero-capex bagi klien industri, penghematan tarif listrik 18%).',
    targetMarketSummary:
      'Pabrik manufaktur berorientasi ekspor yang wajib memenuhi standar ESG dan pengurangan jejak karbon.',
    collateralOrAssetNote:
      'Jaminan fidusia seluruh modul panel Tier-1 & inverter, serta pengalihan piutang kontrak PPA (cessie) melalui rekening penampungan.',
    useOfFundsSummary:
      '78% Pengadaan panel surya Tier-1 & smart inverter, 14% EPC instalasi & integrasi SCADA, 8% Asuransi performa & modal operasional.',
  },
  {
    id: 'TC-BIZ-03',
    proposalCode: 'MP-20261126-5E8C2A',
    createdAt: '26 Nov 2026 • 08.00',
    updatedAt: '26 Nov 2026 • 12.25',
    workflowStatus: 'action_required',
    modul0Completed: true,
    modul0CurrentStep: 5,
    presetName: 'Test Case #5 (Non-Properti - Logistik Rantai Dingin & Aviasi Kargo)',
    projectTitle: "Ekspansi Hub Cold-Chain Terintegrasi & Air-Cargo Feeder 'AeroFreeze Logistics'",
    applicantCompany: 'PT AeroFreeze Logistik Nusantara',
    applicantPic: 'Capt. Dimas Prakoso',
    applicantEmail: 'dimas.prakoso@aerofreeze.id',
    applicantWhatsapp: '+62 815 9000 8111',
    proposerCapacity: 'Konsultan / advisor bermandat',
    selectedScaleTier: 'medium',
    consents: {
      termsAccepted: true,
      privacyAccepted: true,
      dataTruthfulnessAccepted: true,
      authorityAccepted: true,
    },
    locationCity: 'Bandara Soekarno-Hatta & Surabaya',
    track: 'non_property',
    businessSector: 'logistics_aviation',
    language: 'bilingual',
    licenseMode: 'watermark',
    landAreaSqm: 0,
    buildingAreaSqm: 2200,
    totalCapexIdr: 14_500_000_000,
    workingCapitalOpexIdr: 3_500_000_000,
    fundingAskIdr: 12_000_000_000,
    equityOfferedPct: 28,
    projectedAnnualRevenueIdr: 19_200_000_000,
    annualOperatingCostIdr: 13_824_000_000,
    annualGrowthRatePct: 12,
    projectDurationYears: 5,
    uniqueValueProposition:
      'Layanan logistik berpendingin (-25°C) end-to-end dengan sensor IoT real-time yang menghubungkan gudang transit bandara dan armada truk reefer untuk komoditas laut & farmasi.',
    targetMarketSummary:
      'Eksportir hasil laut bernilai tinggi, distributor vaksin/farmasi nasional, dan jaringan supermarket premium.',
    collateralOrAssetNote:
      '14 unit truk berpendingin (reefer truck), fasilitas cold-room modular, dan kontrak kargo tahunan dengan 4 klien B2B utama.',
    useOfFundsSummary:
      '60% Akuisisi armada reefer & cold-storage ruang transit, 22% Sistem telematika IoT & sertifikasi GDP, 18% Modal kerja rute aviasi kargo.',
  },
];

export function generateProposalCode(seed?: string): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const randomHex = seed
    ? seed.slice(0, 6).toUpperCase()
    : Math.floor(100000 + Math.random() * 900000)
        .toString(16)
        .toUpperCase()
        .padStart(6, '0')
        .slice(0, 6);
  return `MP-${yyyy}${mm}${dd}-${randomHex}`;
}
