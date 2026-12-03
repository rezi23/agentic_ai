export type ProposalTrack = 'property' | 'non_property';

export type PropertySubtype = 'land' | 'building' | 'estate_area';

export type BusinessSector =
  | 'fnb'
  | 'manufacturing'
  | 'technology_digital'
  | 'healthcare'
  | 'renewable_energy'
  | 'logistics_aviation';

export type DocumentLanguage = 'id' | 'en' | 'bilingual';

export type LicenseMode = 'watermark' | 'white_label';

export type PricingTierCode = 'small' | 'medium' | 'large' | 'giant';

export type ProposalWorkflowStatus =
  | 'draft_modul0'
  | 'in_progress'
  | 'verified_ready'
  | 'action_required';

export interface Modul0Consents {
  termsAccepted: boolean;
  privacyAccepted: boolean;
  dataTruthfulnessAccepted: boolean;
  authorityAccepted: boolean;
}

export interface ProposalFormData {
  id: string;
  proposalCode: string; // Format: MP-YYYYMMDD-XXXXXX
  createdAt: string;
  updatedAt: string;
  workflowStatus: ProposalWorkflowStatus;
  modul0Completed: boolean;
  modul0CurrentStep: number; // 1..5
  presetName?: string;

  // Modul 0 — Gerbang & Identitas (Pertanyaan 0.1 - 0.8)
  applicantPic: string; // 0.1 Nama lengkap / nama perusahaan pengusul
  applicantEmail: string; // 0.2 Email pengiriman dokumen
  applicantWhatsapp: string; // 0.3 Nomor WhatsApp aktif
  track: ProposalTrack; // 0.4 Jenis pengajuan (Properti / Non-Properti)
  proposerCapacity: string; // 0.5 Kapasitas sebagai pengusul
  selectedScaleTier: PricingTierCode; // 0.6 Skala pengajuan (<2M, 2-20M, 20-200M, >200M)
  language: DocumentLanguage; // 0.7 Bahasa dokumen proposal
  applicantCompany: string; // Sub-panel Opsional: Nama perusahaan (White-Label)
  companyLogoDataUrl?: string; // Sub-panel Opsional: Upload Logo White-Label (Base64/DataURL)
  companyLogoFileName?: string;
  consents: Modul0Consents; // 0.8 4 Checkbox persetujuan wajib

  // Project & Sub-sector Identity
  projectTitle: string;
  locationCity: string;
  propertySubtype?: PropertySubtype;
  businessSector?: BusinessSector;
  licenseMode: LicenseMode;

  // Financial & Physical Parameters (Lapis 0 & Kalkulator 2 Mode)
  landAreaSqm: number;
  buildingAreaSqm: number;
  totalCapexIdr: number;
  workingCapitalOpexIdr: number;
  fundingAskIdr: number;
  equityOfferedPct: number;
  projectedAnnualRevenueIdr: number;
  annualOperatingCostIdr: number;
  annualGrowthRatePct: number;
  projectDurationYears: number;

  // Qualitative Inputs
  uniqueValueProposition: string;
  targetMarketSummary: string;
  collateralOrAssetNote: string;
  useOfFundsSummary: string;
}

export interface Layer0ValidationIssue {
  field: string;
  severity: 'error' | 'warning';
  message: string;
}

export interface Layer0ValidationResult {
  passed: boolean;
  score: number;
  checkedAt: string;
  issues: Layer0ValidationIssue[];
  passedRules: string[];
}

export interface YearlyCashflowRow {
  year: number;
  revenueIdr: number;
  opexIdr: number;
  noiOrEbitdaIdr: number;
  netCashflowIdr: number;
  cumulativeCashflowIdr: number;
}

export interface FinancialCalculationResult {
  mode: ProposalTrack;
  totalProjectValueIdr: number;
  totalCapexIdr: number;
  annualOpexIdr: number;
  year1RevenueIdr: number;
  year1NoiOrEbitdaIdr: number;
  ebitdaMarginPct: number;
  roiPct: number;
  irrPct: number;
  irrValid: boolean;
  irrLabel: string;
  npvIdr: number;
  discountRatePct: number;
  paybackYears: number;
  paybackAchieved: boolean;
  paybackLabelId: string;
  paybackLabelEn: string;
  capRatePct: number | null; // Khusus Properti
  benchmarkRatePct: number; // Benchmark Cap Rate (Jalur A) atau Benchmark EBITDA Margin (Jalur B)
  benchmarkLabel: string;
  impliedValuationIdr: number;
  assignedTier: PricingTierCode;
  assignedTierLabel: string;
  bundlePriceIdr: number;
  whiteLabelAddonIdr: number;
  integrityHash: string;
  verificationCode: string;
  cashflowTable: YearlyCashflowRow[];
}

export interface LocalizedSection {
  title: string;
  paragraphs: string[];
  bulletPoints: string[];
}

export interface GeneratedNarrativeResult {
  providerName: string;
  modelName: string;
  generatedAt: string;
  executiveSummary: LocalizedSection;
  marketAndSectorOpportunity: LocalizedSection;
  financialAndInvestmentStructure: LocalizedSection;
  termSheetClauses: {
    label: string;
    value: string;
  }[];
  pitchDeckSlides: {
    slideNumber: number;
    title: string;
    subtitle: string;
    keyMetrics: { label: string; value: string }[];
    bullets: string[];
  }[];
}

export interface AiVerificationCheck {
  id: string;
  category: 'NUMERICAL_MATCH' | 'FACT_CONSISTENCY' | 'NARRATIVE_QUALITY';
  label: string;
  expectedValue: string;
  verifiedValue: string;
  passed: boolean;
}

export interface AiVerificationReport {
  providerName: string;
  modelName: string;
  verifiedAt: string;
  overallPassed: boolean;
  overallScore: number;
  summaryNote: string;
  checks: AiVerificationCheck[];
}
