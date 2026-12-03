import { BusinessSector, PricingTierCode, PropertySubtype } from '../types/proposal.types';

export interface SubtypeMeta {
  code: PropertySubtype;
  labelId: string;
  labelEn: string;
  description: string;
  benchmarkCapRatePct: number;
  maxFarRatio: number;
}

export interface SectorMeta {
  code: BusinessSector;
  labelId: string;
  labelEn: string;
  description: string;
  benchmarkMarginPct: number;
  iconName: string;
}

export const PROPERTY_SUBTYPES: SubtypeMeta[] = [
  {
    code: 'land',
    labelId: 'Akuisisi & Pengembangan Lahan',
    labelEn: 'Land Acquisition & Development',
    description: 'Kavling komersial, land-banking strategis, dan pematangan lahan siap bangun.',
    benchmarkCapRatePct: 9.5,
    maxFarRatio: 3.5,
  },
  {
    code: 'building',
    labelId: 'Gedung Komersial & Perkantoran',
    labelEn: 'Commercial & Hospitality Building',
    description: 'Gedung perkantoran, hotel bisnis, pusat ritel, klinik, atau co-living vertikal.',
    benchmarkCapRatePct: 11.2,
    maxFarRatio: 6.0,
  },
  {
    code: 'estate_area',
    labelId: 'Kawasan Terpadu & Industri',
    labelEn: 'Integrated Estate & Industrial Park',
    description: 'Kawasan pergudangan modern, residensial klaster, atau eco-tourism resort.',
    benchmarkCapRatePct: 12.8,
    maxFarRatio: 4.0,
  },
];

// Enam Sektor Prioritas Non-Properti
export const NON_PROPERTY_SECTORS: SectorMeta[] = [
  {
    code: 'fnb',
    labelId: 'F&B (Kuliner & Rantai Restoran)',
    labelEn: 'Food & Beverage (Cloud Kitchen & Retail Chain)',
    description: 'Ekspansi gerai F&B, sentra produksi katering industri, dan pengolahan pangan.',
    benchmarkMarginPct: 24,
    iconName: 'Utensils',
  },
  {
    code: 'manufacturing',
    labelId: 'Manufaktur & Pengolahan',
    labelEn: 'Light & Advanced Manufacturing',
    description: 'Pabrik pengolahan bahan baku, kemasan ramah lingkungan, dan perakitan komponen.',
    benchmarkMarginPct: 26,
    iconName: 'Factory',
  },
  {
    code: 'technology_digital',
    labelId: 'Teknologi & Platform Digital',
    labelEn: 'Technology, SaaS & AI Platforms',
    description: 'Aplikasi B2B SaaS, infrastruktur enterprise digital, dan otomasi berbasis AI.',
    benchmarkMarginPct: 38,
    iconName: 'Cpu',
  },
  {
    code: 'healthcare',
    labelId: 'Kesehatan & Klinik Medis',
    labelEn: 'Healthcare, Diagnostics & Medical Clinics',
    description: 'Jaringan klinik spesialis, laboratorium diagnostik, dan distribusi alat kesehatan.',
    benchmarkMarginPct: 29,
    iconName: 'HeartPulse',
  },
  {
    code: 'renewable_energy',
    labelId: 'Energi Terbarukan & Cleantech',
    labelEn: 'Renewable Energy & Solar Infrastructure',
    description: 'PLTS Atap komersial, pengolahan biomassa, dan infrastruktur pengisian daya EV.',
    benchmarkMarginPct: 42,
    iconName: 'Sun',
  },
  {
    code: 'logistics_aviation',
    labelId: 'Logistik & Rantai Dingin Aviasi',
    labelEn: 'Cold-Chain Logistics & Charter Aviation',
    description: 'Armada distribusi rantai dingin (cold storage), hub kargo, dan layanan penunjang aviasi.',
    benchmarkMarginPct: 25,
    iconName: 'Plane',
  },
];

// Opsi Pertanyaan 0.5: Kapasitas sebagai Pengusul (Dinamis sesuai Jalur)
export const PROPOSER_CAPACITIES = {
  non_property: [
    'Pendiri / pemilik usaha',
    'Direksi',
    'Konsultan / advisor bermandat',
    'Calon pendiri (masih ide)',
  ],
  property: [
    'Pemilik lahan / aset langsung',
    'Developer / pengembang',
    'Kuasa jual / advisor bermandat',
    'Perwakilan perusahaan / institusi',
  ],
} as const;

export interface PricingTierMeta {
  code: PricingTierCode;
  label: string;
  shortLabel: string;
  rangeText: string;
  minProjectIdr: number;
  maxProjectIdr: number | null;
  teaserPriceIdr: number;
  termSheetPriceIdr: number;
  pitchDeckPriceIdr: number;
  digitalDesignPriceIdr: number;
  bundlePriceIdr: number;
  whiteLabelAddonIdr: number;
}

// Empat Skala Pengajuan Resmi VDE Corpora (Pertanyaan 0.6):
// Kecil (< Rp 2 M), Sedang (Rp 2–20 M), Besar (Rp 20–200 M), Raksasa (> Rp 200 M)
export const PRICING_TIERS: PricingTierMeta[] = [
  {
    code: 'small',
    label: 'Skala Kecil',
    shortLabel: 'Kecil',
    rangeText: '< Rp 2 M',
    minProjectIdr: 0,
    maxProjectIdr: 2_000_000_000,
    teaserPriceIdr: 150_000,
    termSheetPriceIdr: 150_000,
    pitchDeckPriceIdr: 250_000,
    digitalDesignPriceIdr: 100_000,
    bundlePriceIdr: 499_000,
    whiteLabelAddonIdr: 150_000,
  },
  {
    code: 'medium',
    label: 'Skala Sedang',
    shortLabel: 'Sedang',
    rangeText: 'Rp 2–20 M',
    minProjectIdr: 2_000_000_001,
    maxProjectIdr: 20_000_000_000,
    teaserPriceIdr: 300_000,
    termSheetPriceIdr: 300_000,
    pitchDeckPriceIdr: 500_000,
    digitalDesignPriceIdr: 200_000,
    bundlePriceIdr: 999_000,
    whiteLabelAddonIdr: 300_000,
  },
  {
    code: 'large',
    label: 'Skala Besar',
    shortLabel: 'Besar',
    rangeText: 'Rp 20–200 M',
    minProjectIdr: 20_000_000_001,
    maxProjectIdr: 200_000_000_000,
    teaserPriceIdr: 600_000,
    termSheetPriceIdr: 600_000,
    pitchDeckPriceIdr: 950_000,
    digitalDesignPriceIdr: 350_000,
    bundlePriceIdr: 1_999_000,
    whiteLabelAddonIdr: 600_000,
  },
  {
    code: 'giant',
    label: 'Skala Raksasa',
    shortLabel: 'Raksasa',
    rangeText: '> Rp 200 M',
    minProjectIdr: 200_000_000_001,
    maxProjectIdr: null,
    teaserPriceIdr: 1_200_000,
    termSheetPriceIdr: 1_200_000,
    pitchDeckPriceIdr: 1_800_000,
    digitalDesignPriceIdr: 600_000,
    bundlePriceIdr: 3_899_000,
    whiteLabelAddonIdr: 1_200_000,
  },
];
