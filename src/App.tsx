import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cpu,
  CreditCard,
  Download,
  Edit3,
  Factory,
  FileSpreadsheet,
  FileText,
  Filter,
  FolderKanban,
  Globe,
  HeartPulse,
  Image as ImageIcon,
  LayoutGrid,
  LogOut,
  Menu,
  Package,
  Plane,
  Plus,
  Presentation,
  QrCode,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
  User,
  Utensils,
  X,
} from 'lucide-react';
import { APP_CONFIG } from './config/app.config';
import {
  NON_PROPERTY_SECTORS,
  PRICING_TIERS,
  PROPERTY_SUBTYPES,
  PROPOSER_CAPACITIES,
} from './config/sectors.config';
import { DUMMY_PRESETS, generateProposalCode } from './mocks/testCases.mock';
import {
  DocumentLanguage,
  LicenseMode,
  PricingTierCode,
  ProposalFormData,
  ProposalTrack,
} from './types/proposal.types';
import {
  formatIdr,
  formatIdrCompact,
  runFinancialCalculator,
  runLayer0Validation,
} from './engines/financialEngine';
import { simulateDualAiEngine } from './engines/aiSimulator';
import { exportInvestmentTeaserDocx } from './engines/exporters/docxExporter';
import { exportPitchDeckPptx } from './engines/exporters/pptxExporter';
import { exportWatermarkedPdf } from './engines/exporters/pdfExporter';
import {
  exportPromoPoster4x5Png,
  renderPoster4x5DataUrl,
} from './engines/exporters/posterQrExporter';
import { BentoAnalyticsGrid } from './components/BentoAnalyticsGrid';
import { AuthGatePage } from './components/AuthGatePage';
import { LandingPage } from './components/LandingPage';
import { VdeLogo } from './components/VdeLogo';
import { AuthUser, useAuth } from './context/AuthContext';

type WorkspaceMenu =
  | 'dashboard'
  | 'create_modul0'
  | 'proposal_list'
  | 'wizard_parameters'
  | 'wizard_preview'
  | 'products'
  | 'purchases'
  | 'profile';

type PreviewTab = 'teaser' | 'termsheet' | 'pitchdeck' | 'poster';

const LIST_STORAGE_KEY = 'mesin_proposal_vde_submissions_clean_v2';
const ACTIVE_ID_STORAGE_KEY = 'mesin_proposal_vde_active_id_clean_v2';
const PROFILE_STORAGE_KEY = 'mesin_proposal_vde_user_profile_clean_v2';
const DUMMY_PRESET_IDS = new Set([
  'TC-PROP-01',
  'TC-PROP-02',
  'TC-BIZ-01',
  'TC-BIZ-02',
  'TC-BIZ-03',
]);

interface UserProfileState {
  fullName: string;
  email: string;
  whatsapp: string;
  defaultCompanyName: string;
  roleLabel: string;
  defaultLogoDataUrl?: string;
  defaultLogoFileName?: string;
}

const formatLicenseLabel = (mode: LicenseMode): string =>
  mode === 'white_label' ? 'White-Label' : 'Standar (Watermark)';

const formatLanguageLabel = (lang: DocumentLanguage): string => {
  if (lang === 'id') return 'Indonesia';
  if (lang === 'en') return 'Inggris';
  return 'Bilingual (Indonesia dan Inggris)';
};

const formatNowTime = (): string => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}.${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
};

const formatNowDateShort = (): string => {
  const now = new Date();
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
  ];
  return `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()} • ${formatNowTime()}`;
};

function formatIdrShortM(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    const billions = abs / 1_000_000_000;
    const formatted = billions.toLocaleString('id-ID', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
    return `${sign}Rp ${formatted} M`;
  }
  if (abs >= 1_000_000) {
    const millions = abs / 1_000_000;
    return `${sign}Rp ${millions.toLocaleString('id-ID', {
      maximumFractionDigits: 0,
    })} Jt`;
  }
  return `${sign}Rp ${abs.toLocaleString('id-ID')}`;
}

function formatThousandDots(value: number): string {
  const num = Math.max(0, Math.round(Number(value) || 0));
  return num.toLocaleString('id-ID');
}

function parseThousandDots(raw: string): number {
  const digitsOnly = raw.replace(/[^\d]/g, '');
  if (!digitsOnly) return 0;
  return Number(digitsOnly) || 0;
}

function dedupeProposalsById(list: ProposalFormData[]): ProposalFormData[] {
  const seen = new Set<string>();
  const result: ProposalFormData[] = [];
  for (const item of list) {
    if (
      !item ||
      typeof item !== 'object' ||
      typeof item.id !== 'string' ||
      !item.id.trim() ||
      typeof item.projectTitle !== 'string'
    ) {
      continue;
    }
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    result.push(item);
  }
  return result;
}

export default function App() {
  const { user: authUser, isAuthenticated, logout } = useAuth();

  const [userProfile, setUserProfile] = useState<UserProfileState>(() => {
    try {
      const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {
      fullName: APP_CONFIG.defaultUser.fullName,
      email: APP_CONFIG.defaultUser.email,
      whatsapp: APP_CONFIG.defaultUser.whatsapp,
      defaultCompanyName: APP_CONFIG.defaultUser.companyName,
      roleLabel: APP_CONFIG.defaultUser.roleLabel,
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(userProfile));
    } catch {
      // ignore
    }
  }, [userProfile]);

  // Sinkronkan profil aktif dari sesi login/register AuthContext & bersihkan ephemeral workingDraft saat berganti akun
  const lastAuthEmailRef = useRef<string | undefined>(authUser?.email);
  useEffect(() => {
    if (!authUser) {
      lastAuthEmailRef.current = undefined;
      setWorkingDraft(null);
      return;
    }
    if (
      lastAuthEmailRef.current &&
      lastAuthEmailRef.current !== authUser.email
    ) {
      // Berganti akun email: bersihkan draft sementara yang belum disimpan
      setWorkingDraft(null);
    }
    lastAuthEmailRef.current = authUser.email;

    setUserProfile((prev) => ({
      ...prev,
      fullName: authUser.fullName || prev.fullName,
      email: authUser.email || prev.email,
      defaultCompanyName: authUser.companyName || prev.defaultCompanyName,
      whatsapp: authUser.whatsapp || prev.whatsapp,
      roleLabel: authUser.roleLabel || prev.roleLabel,
    }));
  }, [authUser]);

  const [proposals, setProposals] = useState<ProposalFormData[]>(() => {
    try {
      localStorage.removeItem('mesin_proposal_vde_submissions_v1');
      localStorage.removeItem('mesin_proposal_vde_submissions_v2');
      localStorage.removeItem('mesin_proposal_vde_submissions_clean_v1');
      const saved = localStorage.getItem(LIST_STORAGE_KEY);
      if (saved === null) {
        // Belum pernah inisialisasi: mulai dari array kosong [] (JANGAN auto-seed dummy)
        return [];
      }
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        // Bersihkan entri rusak/duplikat & dummy preset lama
        return dedupeProposalsById(
          parsed.filter((p) => p && !DUMMY_PRESET_IDS.has(p.id))
        );
      }
    } catch {
      // ignore
    }
    return [];
  });

  // Ephemeral working draft untuk Modul 0 Langkah 1-2 (TIDAK masuk ke proposals sebelum Simpan Draft / Langkah 3)
  const [workingDraft, setWorkingDraft] = useState<ProposalFormData | null>(
    null
  );

  const [activeId, setActiveId] = useState<string>(() => {
    try {
      const savedId = localStorage.getItem(ACTIVE_ID_STORAGE_KEY);
      if (savedId) return savedId;
    } catch {
      // ignore
    }
    return '';
  });

  const [showLanding, setShowLanding] = useState<boolean>(true);
  const [showAuthGate, setShowAuthGate] = useState<boolean>(false);
  const [pendingIntent, setPendingIntent] = useState<{
    action: 'start_proposal' | 'open_dashboard' | 'open_products';
    track?: ProposalTrack;
  } | null>(null);
  const [activeMenu, setActiveMenu] = useState<WorkspaceMenu>('dashboard');
  const [railExpanded, setRailExpanded] = useState<boolean>(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);
  const [dateRangeLabel, setDateRangeLabel] = useState<string>(
    '1 Sep – 26 Nov 2026'
  );
  const [modul0Step, setModul0Step] = useState<number>(1);
  const [lastSavedTime, setLastSavedTime] = useState<string>(formatNowTime());
  const [activeTab, setActiveTab] = useState<PreviewTab>('teaser');
  const [activeSlideIdx, setActiveSlideIdx] = useState<number>(0);
  const [posterPreviewUrl, setPosterPreviewUrl] = useState<string>('');
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [proposalToDelete, setProposalToDelete] =
    useState<ProposalFormData | null>(null);
  const pageSize = 5;

  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const navItemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [sliderStyle, setSliderStyle] = useState<{
    top: number;
    height: number;
    ready: boolean;
  }>({ top: 0, height: 40, ready: false });

  // Close Delete Confirmation Modal on Escape key
  useEffect(() => {
    if (!proposalToDelete) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProposalToDelete(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [proposalToDelete]);

  const handleConfirmDeleteProposal = () => {
    if (!proposalToDelete) return;
    const deletedId = proposalToDelete.id;
    const deletedTitle = proposalToDelete.projectTitle;
    const deletedCode = proposalToDelete.proposalCode || 'DRAFT-LOKAL';
    const remaining = dedupeProposalsById(
      proposals.filter((p) => p.id !== deletedId)
    );

    setProposals(remaining);
    try {
      localStorage.setItem(LIST_STORAGE_KEY, JSON.stringify(remaining));
    } catch {
      // ignore
    }

    if (workingDraft?.id === deletedId) {
      setWorkingDraft(null);
    }

    if (activeId === deletedId) {
      const nextActiveId = remaining.length > 0 ? remaining[0].id : '';
      setActiveId(nextActiveId);
      try {
        if (nextActiveId) {
          localStorage.setItem(ACTIVE_ID_STORAGE_KEY, nextActiveId);
        } else {
          localStorage.removeItem(ACTIVE_ID_STORAGE_KEY);
        }
      } catch {
        // ignore
      }
    }
    setProposalToDelete(null);
    setExportStatus(
      `Proposal "${deletedTitle}" (${deletedCode}) berhasil dihapus.`
    );
    setTimeout(() => setExportStatus(null), 3500);
  };

  const handleResetDemoProposals = () => {
    const cleanPresets = dedupeProposalsById(DUMMY_PRESETS);
    setProposals(cleanPresets);
    setWorkingDraft(null);
    setActiveId(cleanPresets[0]?.id || '');
    setCurrentPage(1);
    setExportStatus('5 contoh proposal simulasi berhasil dimuat kembali.');
    setTimeout(() => setExportStatus(null), 3500);
  };

  useEffect(() => {
    try {
      localStorage.setItem(
        LIST_STORAGE_KEY,
        JSON.stringify(dedupeProposalsById(proposals))
      );
    } catch {
      // ignore
    }
  }, [proposals]);

  useEffect(() => {
    try {
      if (activeId) {
        localStorage.setItem(ACTIVE_ID_STORAGE_KEY, activeId);
      } else {
        localStorage.removeItem(ACTIVE_ID_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  }, [activeId]);

  // Pastikan activeId selalu sinkron jika proposal dihapus dan tidak sedang mengedit workingDraft
  useEffect(() => {
    if (workingDraft && activeId === workingDraft.id) return;
    if (activeId && !proposals.some((p) => p.id === activeId)) {
      setActiveId(proposals[0]?.id || '');
    }
  }, [proposals, activeId, workingDraft]);

  const formData = useMemo(() => {
    const savedMatch = proposals.find((p) => p.id === activeId);
    if (savedMatch) return savedMatch;
    if (workingDraft && workingDraft.id === activeId) return workingDraft;
    if (activeMenu === 'create_modul0' && workingDraft) return workingDraft;
    return proposals[0] || workingDraft || DUMMY_PRESETS[0];
  }, [proposals, activeId, workingDraft, activeMenu]);

  /**
   * Mengubah state proposal aktif.
   * - Jika proposal belum tersimpan di `proposals` (masih berupa `workingDraft` di Modul 0 Langkah 1-2)
   *   dan `options.commitToStore` tidak diset `true`, maka HANYA meng-update `workingDraft` lokal
   *   tanpa menambah item ke `proposals` (Dashboard/Sidebar tetap bersih).
   * - Jika `options.commitToStore === true` (saat klik Simpan Draft, masuk Langkah 3, atau selesai Modul 0)
   *   ATAU proposal memang sudah ada di `proposals`, lakukan UPSERT (update jika ID sudah ada, insert 1x jika belum).
   */
  const updateActiveProposal = (
    updater:
      | Partial<ProposalFormData>
      | ((prev: ProposalFormData) => ProposalFormData),
    options?: { commitToStore?: boolean }
  ) => {
    const nowTime = formatNowTime();
    const nowDate = formatNowDateShort();
    setLastSavedTime(nowTime);

    const isAlreadyInStore = proposals.some((p) => p.id === formData.id);
    const shouldCommit = Boolean(options?.commitToStore) || isAlreadyInStore;

    // Jika sedang di workingDraft yang belum di-commit, cukup update workingDraft
    if (!shouldCommit) {
      setWorkingDraft((prevDraft) => {
        const base = prevDraft || formData;
        const next =
          typeof updater === 'function'
            ? updater(base)
            : { ...base, ...updater };
        return {
          ...next,
          updatedAt: nowDate,
        };
      });
      return;
    }

    // UPSERT ke proposals (Cegah duplikasi ID 100%)
    const targetId =
      formData.id && !DUMMY_PRESET_IDS.has(formData.id)
        ? formData.id
        : workingDraft?.id || `DRAFT-${Date.now()}`;

    const baseItem =
      proposals.find((p) => p.id === targetId) ||
      (workingDraft && workingDraft.id === targetId ? workingDraft : formData);

    const computedNext =
      typeof updater === 'function'
        ? updater(baseItem)
        : { ...baseItem, ...updater };

    const finalRecord: ProposalFormData = {
      ...computedNext,
      id: targetId,
      updatedAt: nowDate,
    };

    setProposals((prevList) => {
      const exists = prevList.some((item) => item.id === targetId);
      const updatedList = exists
        ? prevList.map((item) => (item.id === targetId ? finalRecord : item))
        : [finalRecord, ...prevList];
      return dedupeProposalsById(updatedList);
    });

    setWorkingDraft(finalRecord);
    if (activeId !== targetId) {
      setActiveId(targetId);
    }
  };

  // Core Deterministic & AI Simulation Engines (Untouched)
  const layer0 = useMemo(() => runLayer0Validation(formData), [formData]);
  const financial = useMemo(() => runFinancialCalculator(formData), [formData]);
  const dualAi = useMemo(
    () => simulateDualAiEngine(formData, financial),
    [formData, financial]
  );

  useEffect(() => {
    if (activeMenu === 'wizard_preview') {
      renderPoster4x5DataUrl(formData, financial)
        .then((url) => setPosterPreviewUrl(url))
        .catch(() => setPosterPreviewUrl(''));
    }
  }, [activeMenu, formData, financial]);

  const handleStartNewProposal = (
    preselectedTrackOrEvent?: ProposalTrack | React.MouseEvent,
    overrideAuthUser?: AuthUser
  ) => {
    const chosenTrack: ProposalTrack =
      preselectedTrackOrEvent === 'non_property' ? 'non_property' : 'property';
    const effectiveName =
      overrideAuthUser?.fullName || authUser?.fullName || userProfile.fullName;
    const effectiveEmail =
      overrideAuthUser?.email || authUser?.email || userProfile.email;
    const effectiveCompany =
      overrideAuthUser?.companyName ||
      authUser?.companyName ||
      userProfile.defaultCompanyName;
    const effectiveWhatsapp =
      overrideAuthUser?.whatsapp || authUser?.whatsapp || userProfile.whatsapp;

    // Jika sudah ada workingDraft yang belum pernah disimpan ke proposals, gunakan ulang ID-nya agar tidak menumpuk
    const existingUncommittedId =
      workingDraft && !proposals.some((p) => p.id === workingDraft.id)
        ? workingDraft.id
        : `DRAFT-${Date.now()}`;

    const baseTemplate =
      chosenTrack === 'non_property'
        ? DUMMY_PRESETS.find((p) => p.track === 'non_property') ||
          DUMMY_PRESETS[0]
        : DUMMY_PRESETS[0];
    const newDraft: ProposalFormData = {
      ...baseTemplate,
      id: existingUncommittedId,
      proposalCode: '', // Auto-issued at Step 3
      createdAt: formatNowDateShort(),
      updatedAt: formatNowDateShort(),
      workflowStatus: 'draft_modul0',
      modul0Completed: false,
      modul0CurrentStep: 1,
      projectTitle:
        chosenTrack === 'non_property'
          ? 'Usulan Ekspansi Usaha Baru'
          : 'Usulan Proyek Properti Baru',
      applicantPic: effectiveName,
      applicantEmail: effectiveEmail,
      applicantWhatsapp: effectiveWhatsapp,
      applicantCompany: effectiveCompany,
      companyLogoDataUrl: userProfile.defaultLogoDataUrl,
      companyLogoFileName: userProfile.defaultLogoFileName,
      track: chosenTrack,
      propertySubtype: chosenTrack === 'property' ? 'building' : undefined,
      businessSector: chosenTrack === 'non_property' ? 'fnb' : undefined,
      proposerCapacity:
        chosenTrack === 'non_property'
          ? PROPOSER_CAPACITIES.non_property[0]
          : PROPOSER_CAPACITIES.property[1],
      selectedScaleTier: 'medium',
      language: 'id',
      licenseMode: 'watermark',
      consents: {
        termsAccepted: false,
        privacyAccepted: false,
        dataTruthfulnessAccepted: false,
        authorityAccepted: false,
      },
    };

    // PENTING: JANGAN tambahkan ke `proposals` di sini! Simpan hanya di ephemeral `workingDraft`.
    setWorkingDraft(newDraft);
    setActiveId(existingUncommittedId);
    setModul0Step(1);
    setShowAuthGate(false);
    setShowLanding(false);
    setActiveMenu('create_modul0');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickFillModul0 = () => {
    const issuedCode =
      formData.proposalCode && formData.proposalCode.startsWith('MP-')
        ? formData.proposalCode
        : generateProposalCode();
    updateActiveProposal(
      {
        applicantPic: userProfile.fullName || 'Rizky Pratama',
        applicantEmail: userProfile.email || 'rizky.pratama@vdecorpora.id',
        applicantWhatsapp: userProfile.whatsapp || '+62 812 8899 7700',
        applicantCompany:
          userProfile.defaultCompanyName || 'PT Nusantara Kapital Mandiri',
        proposerCapacity:
          formData.track === 'property'
            ? 'Developer / pengembang'
            : 'Pendiri / pemilik usaha',
        selectedScaleTier: 'large',
        proposalCode: issuedCode,
        consents: {
          termsAccepted: true,
          privacyAccepted: true,
          dataTruthfulnessAccepted: true,
          authorityAccepted: true,
        },
      },
      { commitToStore: true }
    );
    setExportStatus(
      `Contoh cepat Modul 0 terisi & tersimpan (${issuedCode}). Anda dapat meninjau Langkah 1–5.`
    );
    setTimeout(() => setExportStatus(null), 3500);
  };

  const handleLoadDummyPreset = (presetId?: string) => {
    const target =
      (presetId && DUMMY_PRESETS.find((p) => p.id === presetId)) ||
      DUMMY_PRESETS[Math.floor(Math.random() * DUMMY_PRESETS.length)];

    const existingIndex = proposals.findIndex((p) => p.id === target.id);
    if (existingIndex >= 0 && presetId) {
      setActiveId(target.id);
    } else {
      updateActiveProposal(
        {
          ...target,
          id:
            formData.id && !DUMMY_PRESET_IDS.has(formData.id)
              ? formData.id
              : `DRAFT-${Date.now()}`,
          proposalCode:
            formData.proposalCode && formData.proposalCode.startsWith('MP-')
              ? formData.proposalCode
              : target.proposalCode,
          applicantEmail: formData.applicantEmail || target.applicantEmail,
          applicantWhatsapp:
            formData.applicantWhatsapp || target.applicantWhatsapp,
          companyLogoDataUrl: formData.companyLogoDataUrl,
          companyLogoFileName: formData.companyLogoFileName,
        },
        { commitToStore: true }
      );
    }
    setExportStatus(`Preset "${target.presetName}" berhasil dimuat.`);
    setTimeout(() => setExportStatus(null), 3500);
  };

  const handleModul0StepChange = (nextStep: number) => {
    if (nextStep < 1 || nextStep > 5) return;

    if (nextStep > 1) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const phoneClean = formData.applicantWhatsapp.replace(/\s|-/g, '');
      if (!formData.applicantPic.trim()) {
        setExportStatus('Mohon lengkapi 0.1 Nama lengkap / nama perusahaan.');
        return;
      }
      if (!emailRegex.test(formData.applicantEmail.trim())) {
        setExportStatus(
          'Mohon masukkan 0.2 Format email pengiriman yang valid.'
        );
        return;
      }
      if (
        !phoneClean.startsWith('+62') &&
        !phoneClean.startsWith('62') &&
        !phoneClean.startsWith('08')
      ) {
        setExportStatus(
          'Mohon masukkan 0.3 Nomor WhatsApp aktif dengan awalan +62 atau 08.'
        );
        return;
      }
    }

    let codeToAssign = formData.proposalCode;
    if (nextStep >= 3 && (!codeToAssign || !codeToAssign.startsWith('MP-'))) {
      codeToAssign = generateProposalCode();
    }

    // HANYA commit ke array proposals jika pengguna sudah masuk ke Langkah 3 ke atas (atau proposal sudah pernah disimpan)
    updateActiveProposal(
      {
        modul0CurrentStep: nextStep,
        proposalCode: codeToAssign,
      },
      { commitToStore: nextStep >= 3 }
    );
    setModul0Step(nextStep);
  };

  const handleSelectScaleTierInModul0 = (tierCode: PricingTierCode) => {
    const issuedCode =
      formData.proposalCode && formData.proposalCode.startsWith('MP-')
        ? formData.proposalCode
        : generateProposalCode();

    const scaleDefaults: Record<
      PricingTierCode,
      { capex: number; wc: number; ask: number; rev: number; opex: number }
    > = {
      small: {
        capex: 1_100_000_000,
        wc: 350_000_000,
        ask: 1_200_000_000,
        rev: 1_850_000_000,
        opex: 1_180_000_000,
      },
      medium: {
        capex: 6_500_000_000,
        wc: 1_500_000_000,
        ask: 6_000_000_000,
        rev: 11_400_000_000,
        opex: 7_800_000_000,
      },
      large: {
        capex: 22_000_000_000,
        wc: 3_000_000_000,
        ask: 15_000_000_000,
        rev: 9_600_000_000,
        opex: 3_360_000_000,
      },
      giant: {
        capex: 210_000_000_000,
        wc: 25_000_000_000,
        ask: 150_000_000_000,
        rev: 86_000_000_000,
        opex: 27_520_000_000,
      },
    };

    const nums = scaleDefaults[tierCode];
    updateActiveProposal({
      selectedScaleTier: tierCode,
      proposalCode: issuedCode,
      totalCapexIdr: nums.capex,
      workingCapitalOpexIdr: nums.wc,
      fundingAskIdr: nums.ask,
      projectedAnnualRevenueIdr: nums.rev,
      annualOperatingCostIdr: nums.opex,
    });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      updateActiveProposal({
        companyLogoDataUrl: dataUrl,
        companyLogoFileName: file.name,
      });
      setExportStatus(
        `Logo "${file.name}" berhasil disimpan untuk mode White-Label.`
      );
      setTimeout(() => setExportStatus(null), 3500);
    };
    reader.readAsDataURL(file);
  };

  const handleFinishModul0 = () => {
    const allChecked =
      formData.consents.termsAccepted &&
      formData.consents.privacyAccepted &&
      formData.consents.dataTruthfulnessAccepted &&
      formData.consents.authorityAccepted;
    if (!allChecked) {
      setExportStatus(
        'Mohon centang keempat pernyataan persetujuan wajib (0.8).'
      );
      return;
    }

    const finalCode =
      formData.proposalCode && formData.proposalCode.startsWith('MP-')
        ? formData.proposalCode
        : generateProposalCode();

    updateActiveProposal(
      {
        proposalCode: finalCode,
        modul0Completed: true,
        modul0CurrentStep: 5,
        workflowStatus: 'in_progress',
        licenseMode: formData.companyLogoDataUrl
          ? 'white_label'
          : formData.licenseMode,
      },
      { commitToStore: true }
    );
    setActiveMenu('wizard_parameters');
    setExportStatus(
      `Modul 0 selesai (${finalCode}). Silakan tinjau sub-sektor & parameter finansial Lapis 0.`
    );
    setTimeout(() => setExportStatus(null), 4000);
  };

  const handleSelectTrackSubsector = (track: ProposalTrack, subCode: string) => {
    updateActiveProposal({
      track,
      propertySubtype:
        track === 'property'
          ? (subCode as ProposalFormData['propertySubtype'])
          : undefined,
      businessSector:
        track === 'non_property'
          ? (subCode as ProposalFormData['businessSector'])
          : undefined,
      proposerCapacity:
        track === 'property'
          ? PROPOSER_CAPACITIES.property[1]
          : PROPOSER_CAPACITIES.non_property[0],
      landAreaSqm:
        track === 'property' ? Math.max(1200, formData.landAreaSqm || 1800) : 0,
      buildingAreaSqm:
        track === 'property'
          ? Math.max(2400, formData.buildingAreaSqm || 5400)
          : formData.buildingAreaSqm,
    });
  };

  const triggerRealExport = async (
    kind: 'docx' | 'pptx' | 'pdf' | 'png' | 'all'
  ) => {
    try {
      setIsExporting(kind);
      if (kind === 'docx' || kind === 'all') {
        await exportInvestmentTeaserDocx(formData, financial, dualAi.narrative);
      }
      if (kind === 'pptx' || kind === 'all') {
        await exportPitchDeckPptx(formData, financial, dualAi.narrative);
      }
      if (kind === 'pdf' || kind === 'all') {
        await exportWatermarkedPdf(formData, financial, dualAi.narrative);
      }
      if (kind === 'png' || kind === 'all') {
        await exportPromoPoster4x5Png(formData, financial);
      }
      updateActiveProposal({ workflowStatus: 'verified_ready' });
      setExportStatus(
        kind === 'all'
          ? `Ke-4 dokumen fisik (${financial.verificationCode}) berhasil di-generate & diunduh.`
          : `Dokumen .${kind.toUpperCase()} (${financial.verificationCode}) berhasil diunduh.`
      );
    } catch (err) {
      setExportStatus(`Gagal men-generate file: ${(err as Error).message}`);
    } finally {
      setIsExporting(null);
    }
  };

  // Top Hero KPI Metrics (Matching Reference Layout with DM Sans display font)
  const heroMetrics = useMemo(() => {
    let totalValueIdr = 0;
    let verifiedValueIdr = 0;
    let verifiedCount = 0;

    proposals.forEach((p) => {
      const f = runFinancialCalculator(p);
      totalValueIdr += f.totalProjectValueIdr;
      if (p.workflowStatus === 'verified_ready') {
        verifiedCount++;
        verifiedValueIdr += f.totalProjectValueIdr;
      }
    });

    return {
      totalCount: proposals.length,
      totalValueText: formatIdrShortM(totalValueIdr),
      verifiedCount,
      verifiedValueText: formatIdrShortM(verifiedValueIdr),
    };
  }, [proposals]);

  const filteredProposals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = proposals.filter((item) => {
      const matchQuery =
        !q ||
        item.projectTitle.toLowerCase().includes(q) ||
        (item.proposalCode || '').toLowerCase().includes(q) ||
        item.applicantCompany.toLowerCase().includes(q);
      if (!matchQuery) return false;
      if (statusFilter === 'ALL') return true;
      return item.workflowStatus === statusFilter;
    });

    if (sortOrder === 'oldest') {
      return [...list].reverse();
    }
    return list;
  }, [proposals, searchQuery, statusFilter, sortOrder]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProposals.length / pageSize)
  );
  const paginatedProposals = filteredProposals.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const renderSectorIcon = (iconName: string) => {
    switch (iconName) {
      case 'Utensils':
        return <Utensils className="w-4 h-4" />;
      case 'Factory':
        return <Factory className="w-4 h-4" />;
      case 'Cpu':
        return <Cpu className="w-4 h-4" />;
      case 'HeartPulse':
        return <HeartPulse className="w-4 h-4" />;
      case 'Sun':
        return <Sun className="w-4 h-4" />;
      default:
        return <Plane className="w-4 h-4" />;
    }
  };

  const renderFormattedParagraph = (text: string, idx: number) => {
    const blocks = text.split(/\n\n+/);
    if (blocks.length === 1) {
      return (
        <p
          key={idx}
          className="text-xs sm:text-[13px] text-[#111315] leading-relaxed"
        >
          {text}
        </p>
      );
    }
    return (
      <div key={idx} className="space-y-1.5">
        <p className="text-xs sm:text-[13px] text-[#111315] leading-relaxed">
          {blocks[0]}
        </p>
        {blocks.slice(1).map((enBlock, bIdx) => (
          <p
            key={bIdx}
            className="text-xs text-[#6B7280] italic leading-relaxed border-l-2 border-neutral-300 pl-2.5"
          >
            {enBlock}
          </p>
        ))}
      </div>
    );
  };

  const getWorkflowBadge = (p: ProposalFormData) => {
    const l0 = runLayer0Validation(p);
    if (!l0.passed || p.workflowStatus === 'action_required') {
      return {
        label: 'Perlu Tindakan',
        dotColor: '#EF4444', // Coral Red
        pillBg: 'bg-red-50 text-red-900 border-red-200',
      };
    }
    if (p.workflowStatus === 'verified_ready') {
      return {
        label: 'Terverifikasi AI',
        dotColor: '#22C55E', // Emerald Lime
        pillBg: 'bg-emerald-50 text-emerald-900 border-emerald-200',
      };
    }
    if (p.workflowStatus === 'draft_modul0' || !p.modul0Completed) {
      return {
        label: `Draft Modul 0 (${p.modul0CurrentStep}/5)`,
        dotColor: '#F97316', // Amber Orange
        pillBg: 'bg-orange-50 text-orange-900 border-orange-200',
      };
    }
    return {
      label: 'Dalam Proses Lapis 0',
      dotColor: '#F97316', // Amber Orange
      pillBg: 'bg-orange-50 text-orange-900 border-orange-200',
    };
  };

  // ========================================================================
  // PROPOSAL TABLE (CRITICAL FIX: Fits 100% within 1280-1440px without right clipping)
  // ========================================================================
  const renderProposalsTable = (titleText: string) => (
    <section className="bento-card p-5 space-y-4">
      {/* Compact Single-Row Table Toolbar */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-[15px] font-semibold text-[#111315] tracking-normal">
            {titleText}
          </h2>
          <span className="px-2.5 py-0.5 rounded-full bg-[#F3F5F4] text-xs font-semibold text-[#111315] tabular-nums">
            {filteredProposals.length}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 w-full sm:w-auto">
          <div className="relative w-full sm:w-auto">
            <Search className="w-3.5 h-3.5 text-[#6B7280] absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari nama proyek atau kode MP-..."
              className="h-8 pl-8 pr-3 w-full sm:w-64 rounded-md border border-black/10 bg-[#F3F5F4]/60 focus:bg-white text-xs text-[#111315] focus:outline-none focus:border-[#111315]"
            />
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2">
            <div className="inline-flex items-center gap-1 w-full sm:w-auto">
              <Filter className="w-3.5 h-3.5 text-[#6B7280] hidden sm:inline shrink-0" />
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Filter status proposal"
                className="h-8 w-full sm:w-auto px-2.5 rounded-md border border-black/10 bg-[#F3F5F4]/60 text-xs font-medium text-[#111315] focus:outline-none focus:border-[#111315] cursor-pointer"
              >
                <option value="ALL">Semua Status</option>
                <option value="draft_modul0">Draft Modul 0</option>
                <option value="in_progress">Dalam Proses</option>
                <option value="verified_ready">Terverifikasi AI</option>
                <option value="action_required">Perlu Tindakan</option>
              </select>
            </div>

            <select
              value={sortOrder}
              onChange={(e) =>
                setSortOrder(e.target.value as 'newest' | 'oldest')
              }
              aria-label="Urutan waktu proposal"
              className="h-8 w-full sm:w-auto px-2.5 rounded-md border border-black/10 bg-[#F3F5F4]/60 text-xs font-medium text-[#111315] focus:outline-none focus:border-[#111315] cursor-pointer"
            >
              <option value="newest">Terbaru</option>
              <option value="oldest">Terlama</option>
            </select>
          </div>
        </div>
      </div>

      {/* Balanced Table that never clips the right Action column on desktop and scrolls smoothly on mobile */}
      {proposals.length === 0 ? (
        <div className="border border-dashed border-black/15 rounded-xl py-10 sm:py-12 px-4 sm:px-6 text-center space-y-3 bg-[#F3F5F4]/40">
          <div className="w-10 h-10 rounded-full bg-white border border-black/10 mx-auto flex items-center justify-center text-[#111315]">
            <FolderKanban className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-[#111315]">
              Belum ada proposal — Mulai dari data proyek Anda.
            </h3>
            <p className="text-xs text-[#6B7280] max-w-md mx-auto">
              Buat proposal investasi baru melalui Modul 0 untuk menghasilkan dokumen Investment Teaser, Term Sheet, Pitch Deck, dan Poster QR.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleStartNewProposal}
              className="h-9 px-4 rounded-md bg-[#1A1918] hover:bg-[#2C2A28] text-[#FAF8F5] font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Buat Proposal Baru</span>
            </button>
          </div>
        </div>
      ) : filteredProposals.length === 0 ? (
        <div className="border border-black/[0.06] rounded-md py-10 px-4 text-center space-y-2 bg-[#F3F5F4]/30">
          <div className="text-xs font-semibold text-[#111315]">
            Tidak ada proposal yang cocok dengan filter pencarian.
          </div>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setStatusFilter('ALL');
            }}
            className="text-xs font-semibold text-[#111315] underline cursor-pointer"
          >
            Reset Filter Pencarian
          </button>
        </div>
      ) : (
        <div className="w-full overflow-x-auto border border-black/[0.06] rounded-md">
          <table className="w-full min-w-[780px] lg:min-w-0 lg:table-fixed text-left border-collapse text-xs tabular-nums">
            <thead>
              <tr className="bg-[#1A1918] text-[#FAF8F5] text-[11px]">
                <th className="py-2.5 px-3 font-semibold w-[26%]">
                  Proyek / Proposal
                </th>
                <th className="py-2.5 px-2.5 font-semibold w-[11%]">
                  Jalur
                </th>
                <th className="py-2.5 px-2.5 font-semibold w-[13%]">
                  Skala
                </th>
                <th className="py-2.5 px-2.5 font-semibold w-[15%]">
                  Tahap
                </th>
                <th className="py-2.5 px-2.5 font-semibold w-[13%]">
                  Verifikasi
                </th>
                <th className="py-2.5 px-2.5 font-semibold w-[11%]">
                  Dokumen
                </th>
                <th className="py-2.5 px-3 font-semibold text-right w-[11%]">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.06]">
              {paginatedProposals.map((item) => {
                const itemL0 = runLayer0Validation(item);
                const itemFin = runFinancialCalculator(item);
                const badge = getWorkflowBadge(item);
                const isSelected = item.id === formData.id;
                const isReadyForDocs =
                  itemL0.passed && item.workflowStatus === 'verified_ready';
                const isActionRequired =
                  !itemL0.passed || item.workflowStatus === 'action_required';

                return (
                  <tr
                    key={item.id}
                    onClick={() => setActiveId(item.id)}
                    className={`transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#EFECE6]'
                        : 'bg-[#FAF8F5] hover:bg-[#EFECE6]/60'
                    }`}
                  >
                    {/* Column 1: Proyek / Proposal */}
                    <td className="py-3 px-3 truncate">
                      <div className="flex items-center gap-1.5 flex-nowrap">
                        <span className="font-mono text-[11px] font-medium text-[#1A1918] whitespace-nowrap shrink-0">
                          {item.proposalCode || 'DRAFT-LOKAL'}
                        </span>
                        {item.licenseMode === 'white_label' && (
                          <span className="px-1.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-800 whitespace-nowrap shrink-0">
                            White-Label
                          </span>
                        )}
                      </div>
                      <div className="font-semibold text-[#1A1918] truncate mt-0.5">
                        {item.projectTitle}
                      </div>
                      <div className="text-[11px] text-[#6E6A63] truncate">
                        {item.applicantCompany} • {item.locationCity}
                      </div>
                    </td>

                    {/* Column 2: Jalur */}
                    <td className="py-3 px-2.5 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#E6E2DA] text-[11px] font-semibold text-[#1A1918]">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{
                            backgroundColor:
                              item.track === 'property' ? '#EF4444' : '#F97316',
                          }}
                        />
                        {item.track === 'property' ? 'Properti' : 'Non-Properti'}
                      </span>
                    </td>

                    {/* Column 3: Skala */}
                    <td className="py-3 px-2.5 truncate">
                      <div className="font-semibold text-[#1A1918]">
                        {formatIdrShortM(itemFin.totalProjectValueIdr)}
                      </div>
                      <div className="text-[11px] text-[#6E6A63] truncate">
                        {itemFin.assignedTierLabel}
                      </div>
                    </td>

                    {/* Column 4: Tahap */}
                    <td className="py-3 px-2.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[11px] font-semibold ${badge.pillBg}`}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: badge.dotColor }}
                        />
                        {badge.label}
                      </span>
                    </td>

                    {/* Column 5: Verifikasi */}
                    <td className="py-3 px-2.5 truncate">
                      {isActionRequired ? (
                        <div className="text-[11px] font-semibold text-red-700 flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-[#EF4444] shrink-0" />
                          <span>Revisi ({itemL0.score})</span>
                        </div>
                      ) : isReadyForDocs ? (
                        <div className="text-[11px] font-semibold text-[#1A1918] flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-[#22C55E] shrink-0" />
                          <span>Lapis 0 (100)</span>
                        </div>
                      ) : (
                        <div className="text-[11px] font-semibold text-amber-800 flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-[#F97316] shrink-0" />
                          <span>Draft (75/100)</span>
                        </div>
                      )}
                      <div className="text-[11px] text-[#6E6A63] mt-0.5">
                        IRR {itemFin.irrPct}%
                      </div>
                    </td>

                    {/* Column 6: Dokumen */}
                    <td className="py-3 px-2.5 whitespace-nowrap">
                      {isReadyForDocs ? (
                        <div className="flex items-center gap-0.5 font-mono text-[9.5px] font-semibold">
                          <span className="px-1 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
                            DOCX
                          </span>
                          <span className="px-1 py-0.5 rounded bg-orange-50 text-orange-800 border border-orange-200">
                            PPT
                          </span>
                          <span className="px-1 py-0.5 rounded bg-red-50 text-red-800 border border-red-200">
                            PDF
                          </span>
                          <span className="px-1 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                            QR
                          </span>
                        </div>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#E6E2DA] text-[10px] font-medium text-[#6E6A63]">
                          Belum siap
                        </span>
                      )}
                    </td>

                    {/* Column 7: Aksi */}
                    <td
                      className="py-3 px-3 whitespace-nowrap text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          title={
                            !item.modul0Completed
                              ? 'Lanjutkan Identitas (Modul 0)'
                              : 'Edit Parameter & Lapis 0'
                          }
                          onClick={() => {
                            setActiveId(item.id);
                            setWorkingDraft(null);
                            if (!item.modul0Completed) {
                              setModul0Step(item.modul0CurrentStep || 1);
                              setActiveMenu('create_modul0');
                            } else {
                              setActiveMenu('wizard_parameters');
                            }
                          }}
                          className="w-7 h-7 rounded-md border border-[#1A1918]/15 bg-white hover:bg-[#EFECE6] text-[#1A1918] inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Hapus proposal"
                          onClick={() => setProposalToDelete(item)}
                          className="w-7 h-7 rounded-md border border-[#1A1918]/15 bg-white text-[#6E6A63] hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveId(item.id);
                            setWorkingDraft(null);
                            if (isActionRequired) {
                              setActiveMenu('wizard_parameters');
                            } else if (isReadyForDocs) {
                              setActiveMenu('wizard_preview');
                            } else if (!item.modul0Completed) {
                              setModul0Step(item.modul0CurrentStep || 1);
                              setActiveMenu('create_modul0');
                            } else {
                              setActiveMenu('wizard_parameters');
                            }
                          }}
                          className="px-2.5 py-1 rounded-md bg-[#1A1918] hover:bg-[#2C2A28] text-[#FAF8F5] font-semibold text-[11px] whitespace-nowrap cursor-pointer shrink-0"
                        >
                          {isActionRequired
                            ? 'Perbaiki'
                            : isReadyForDocs
                            ? 'Preview'
                            : 'Lanjut'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#6B7280]">
        <div className="whitespace-nowrap">
          Menampilkan{' '}
          <strong className="text-[#111315]">
            {filteredProposals.length === 0
              ? 0
              : (currentPage - 1) * pageSize + 1}
            –{Math.min(currentPage * pageSize, filteredProposals.length)}
          </strong>{' '}
          dari{' '}
          <strong className="text-[#111315]">{filteredProposals.length}</strong>{' '}
          proposal
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            disabled={currentPage <= 1}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            className={`h-7 px-2.5 rounded-md border text-xs font-semibold flex items-center gap-1 whitespace-nowrap ${
              currentPage <= 1
                ? 'border-black/5 text-neutral-400 cursor-not-allowed'
                : 'border-black/10 bg-white text-[#111315] hover:bg-[#F3F5F4] cursor-pointer'
            }`}
          >
            <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
            <span>Sebelumnya</span>
          </button>
          <span className="px-2.5 py-1 rounded-md bg-[#F3F5F4] font-mono text-xs font-semibold text-[#111315] whitespace-nowrap">
            {currentPage} / {totalPages}
          </span>
          <button
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            className={`h-7 px-2.5 rounded-md border text-xs font-semibold flex items-center gap-1 whitespace-nowrap ${
              currentPage >= totalPages
                ? 'border-black/5 text-neutral-400 cursor-not-allowed'
                : 'border-black/10 bg-white text-[#111315] hover:bg-[#F3F5F4] cursor-pointer'
            }`}
          >
            <span>Berikutnya</span>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </div>
    </section>
  );

  const navItems: {
    id: WorkspaceMenu;
    label: string;
    icon: React.ReactNode;
    badge?: string | number;
  }[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <LayoutGrid className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'create_modul0',
      label: 'Buat Proposal',
      icon: <Plus className="w-4 h-4 shrink-0" />,
      badge: '+',
    },
    {
      id: 'proposal_list',
      label: 'Daftar Proposal',
      icon: <FolderKanban className="w-4 h-4 shrink-0" />,
      badge: proposals.length,
    },
    {
      id: 'products',
      label: 'Produk',
      icon: <Package className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'purchases',
      label: 'Pembelian',
      icon: <CreditCard className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'profile',
      label: 'Profil Saya',
      icon: <User className="w-4 h-4 shrink-0" />,
    },
  ];

  // Seluruh 3 tahap penyusunan (Modul 0, Parameter & Lapis 0, Live Preview & Ekspor) bernaung di bawah menu "Buat Proposal"
  const isBuilderStage =
    activeMenu === 'create_modul0' ||
    activeMenu === 'wizard_parameters' ||
    activeMenu === 'wizard_preview';

  const sidebarActiveId: WorkspaceMenu = isBuilderStage
    ? 'create_modul0'
    : activeMenu;

  const activeNavIndex = useMemo(
    () =>
      Math.max(0, navItems.findIndex((item) => item.id === sidebarActiveId)),
    [sidebarActiveId, proposals.length]
  );

  useLayoutEffect(() => {
    if (showLanding || showAuthGate) return;
    const activeEl = navItemRefs.current[activeNavIndex];
    if (activeEl) {
      setSliderStyle({
        top: activeEl.offsetTop,
        height: activeEl.offsetHeight || 40,
        ready: true,
      });
    }
  }, [activeNavIndex, railExpanded, showLanding, showAuthGate]);

  // Warna kanvas utama (#F2F5F4) yang 100% menyatu dengan Landing Page, indikator tab aktif & SVG corner
  const CANVAS_HEX = '#F2F5F4';

  // Close Mobile Drawer on Escape key
  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileDrawerOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mobileDrawerOpen]);

  const handleSignOutToLanding = () => {
    setMobileDrawerOpen(false);
    setWorkingDraft(null);
    logout();
    setPendingIntent(null);
    setShowAuthGate(false);
    setShowLanding(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Fungsi navigasi menu sidebar yang membersihkan ephemeral workingDraft jika belum di-commit ke proposals
  const handleSelectWorkspaceMenu = (targetMenu: WorkspaceMenu) => {
    if (targetMenu === 'create_modul0') {
      if (isBuilderStage) {
        setActiveMenu('create_modul0');
      } else {
        handleStartNewProposal();
      }
      return;
    }
    if (
      workingDraft &&
      !proposals.some((p) => p.id === workingDraft.id)
    ) {
      setWorkingDraft(null);
      setActiveId(proposals[0]?.id || '');
    }
    setActiveMenu(targetMenu);
  };

  if (showAuthGate) {
    const intentLabel =
      pendingIntent?.action === 'start_proposal'
        ? pendingIntent.track === 'non_property'
          ? 'MODUL 0 • JALUR B (NON-PROPERTI)'
          : pendingIntent.track === 'property'
          ? 'MODUL 0 • JALUR A (PROPERTI)'
          : 'MODUL 0 • PENYUSUNAN PROPOSAL BARU'
        : pendingIntent?.action === 'open_products'
        ? 'KATALOG PRODUK & SKALA HARGA'
        : 'WORKSPACE • MESIN PROPOSAL VDE CORPORA';

    return (
      <AuthGatePage
        intentLabel={intentLabel}
        onBackToLanding={() => {
          setShowAuthGate(false);
          setPendingIntent(null);
          setShowLanding(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSuccess={(loggedUser) => {
          setUserProfile((prev) => ({
            ...prev,
            fullName: loggedUser.fullName,
            email: loggedUser.email,
            defaultCompanyName: loggedUser.companyName || prev.defaultCompanyName,
            whatsapp: loggedUser.whatsapp || prev.whatsapp,
            roleLabel: loggedUser.roleLabel || prev.roleLabel,
          }));
          setShowAuthGate(false);

          if (pendingIntent?.action === 'start_proposal') {
            handleStartNewProposal(pendingIntent.track, loggedUser);
          } else if (pendingIntent?.action === 'open_products') {
            setShowLanding(false);
            setActiveMenu('products');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            setShowLanding(false);
            setActiveMenu('dashboard');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
          setPendingIntent(null);
        }}
      />
    );
  }

  if (showLanding) {
    return (
      <LandingPage
        onStartProposal={(preselectedTrack) => {
          if (isAuthenticated) {
            handleStartNewProposal(preselectedTrack);
          } else {
            setPendingIntent({
              action: 'start_proposal',
              track: preselectedTrack,
            });
            setShowAuthGate(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }}
        onOpenDashboard={() => {
          if (isAuthenticated) {
            setShowLanding(false);
            setActiveMenu('dashboard');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            setPendingIntent({ action: 'open_dashboard' });
            setShowAuthGate(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }}
        onOpenProducts={() => {
          if (isAuthenticated) {
            setShowLanding(false);
            setActiveMenu('products');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            setPendingIntent({ action: 'open_products' });
            setShowAuthGate(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }}
        proposalCount={proposals.length}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F2F5F4] text-[#1A1918] font-sans text-sm antialiased">
      {/* ================================================================== */}
      {/* MOBILE STICKY TOP BAR (< lg only — ZERO impact on Desktop)         */}
      {/* ================================================================== */}
      <header className="flex lg:hidden sticky top-0 z-30 h-14 bg-[#111315] text-white px-4 items-center justify-between border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            aria-label="Buka Menu Navigasi"
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/15 text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileDrawerOpen(false);
              setShowLanding(true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            title="Kembali ke Halaman Depan"
            className="flex items-center gap-2 text-left min-w-0 cursor-pointer"
          >
            <VdeLogo
              variant="dark-on-cream"
              className="w-8 h-8 rounded-lg shrink-0"
            />
            <div className="min-w-0">
              <div className="font-display font-semibold text-sm text-white leading-tight truncate">
                {APP_CONFIG.appName}
              </div>
              <div className="font-mono text-[9px] text-zinc-400 tracking-wider uppercase truncate">
                {APP_CONFIG.appSubtitle}
              </div>
            </div>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setMobileDrawerOpen(false);
            handleStartNewProposal();
          }}
          className="h-8 px-3 rounded-md bg-[#F2F5F4] text-[#111315] font-semibold text-xs inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" />
          <span>Buat</span>
        </button>
      </header>

      {/* ================================================================== */}
      {/* MOBILE SLIDE-OVER DRAWER (< lg only — ZERO impact on Desktop)      */}
      {/* ================================================================== */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          {/* Backdrop */}
          <div
            onClick={() => setMobileDrawerOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px] transition-opacity"
          />

          {/* Slide-over Obsidian Drawer */}
          <aside className="relative z-10 w-[264px] max-w-[82vw] h-full bg-gradient-to-b from-[#1C1F26] via-[#111315] to-[#0D0F12] text-zinc-200 flex flex-col justify-between py-4 px-3 shadow-2xl overflow-y-auto">
            <div className="flex flex-col gap-3.5">
              {/* Drawer Header */}
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2.5 min-w-0">
                  <VdeLogo
                    variant="dark-on-cream"
                    className="w-9 h-9 rounded-xl shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-white font-display font-semibold text-sm leading-tight truncate">
                      {APP_CONFIG.appName}
                    </div>
                    <div className="text-zinc-400 font-mono text-[10px] tracking-wider uppercase truncate">
                      {APP_CONFIG.appSubtitle}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Tutup Menu"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/15 text-zinc-300 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Drawer Search */}
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                    if (
                      activeMenu !== 'dashboard' &&
                      activeMenu !== 'proposal_list'
                    ) {
                      setActiveMenu('proposal_list');
                    }
                  }}
                  placeholder="Cari proposal..."
                  className="w-full h-8 pl-8 pr-3 rounded-lg bg-white/[0.06] border border-white/[0.08] text-xs text-white placeholder:text-zinc-400 focus:outline-none"
                />
              </div>

              {/* Drawer Menu Items (Clean Rounded Pill Active State) */}
              <nav className="flex flex-col gap-1">
                {navItems.map((item) => {
                  const active = sidebarActiveId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setMobileDrawerOpen(false);
                        handleSelectWorkspaceMenu(item.id);
                      }}
                      className={`h-10 px-3 rounded-xl flex items-center justify-between transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#F2F5F4] text-[#111315] font-semibold'
                          : 'text-zinc-300 hover:bg-white/[0.08] hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={
                            active ? 'text-[#111315]' : 'text-zinc-400'
                          }
                        >
                          {item.icon}
                        </span>
                        <span className="text-xs truncate">{item.label}</span>
                      </div>
                      {item.badge !== undefined && (
                        <span
                          className={`px-1.5 py-0.5 rounded-md font-mono text-[10px] font-semibold tabular-nums shrink-0 ${
                            active
                              ? 'bg-[#111315] text-[#FAF8F5]'
                              : 'bg-white/[0.08] text-zinc-300'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              {/* Drawer Active Proposals */}
              <div className="pt-2 border-t border-white/[0.08] space-y-1.5">
                <div className="px-2 flex items-center justify-between">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    PROPOSAL AKTIF
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileDrawerOpen(false);
                      handleStartNewProposal();
                    }}
                    className="w-5 h-5 rounded-md bg-white/[0.07] text-zinc-300 flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
                {proposals.length === 0 ? (
                  <div className="px-2.5 py-2 rounded-lg bg-white/[0.03] border border-white/[0.06] text-[11px] text-zinc-400 flex items-center justify-between">
                    <span>Belum ada proposal</span>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileDrawerOpen(false);
                        handleStartNewProposal();
                      }}
                      className="text-white font-semibold underline cursor-pointer"
                    >
                      + Buat
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {proposals.slice(0, 3).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setActiveId(p.id);
                          setWorkingDraft(null);
                          setMobileDrawerOpen(false);
                          if (!p.modul0Completed) {
                            setModul0Step(p.modul0CurrentStep || 1);
                            setActiveMenu('create_modul0');
                          } else if (p.workflowStatus === 'verified_ready') {
                            setActiveMenu('wizard_preview');
                          } else {
                            setActiveMenu('wizard_parameters');
                          }
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between gap-2 hover:bg-white/[0.06] text-zinc-300 cursor-pointer"
                      >
                        <span className="text-xs truncate">
                          {p.projectTitle}
                        </span>
                        <span className="font-mono text-[9.5px] text-zinc-400 shrink-0">
                          {p.proposalCode ? p.proposalCode.slice(-4) : 'DRFT'}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Drawer Footer Profile */}
            <div className="pt-3 border-t border-white/[0.08]">
              <div className="p-2 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    setActiveMenu('profile');
                  }}
                  className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-full bg-[#F2F5F4] text-[#111315] font-display font-bold text-xs flex items-center justify-center shrink-0">
                    {userProfile.fullName.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-white truncate">
                      {userProfile.fullName}
                    </div>
                    <div className="text-[10px] text-zinc-400 truncate">
                      {userProfile.email}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  title="Keluar & Kembali ke Halaman Depan"
                  onClick={handleSignOutToLanding}
                  className="w-7 h-7 rounded-lg bg-white/[0.06] hover:bg-rose-500/20 text-zinc-400 hover:text-rose-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* ================================================================== */}
      {/* DESKTOP GLASSY DARK OBSIDIAN SIDEBAR + SLIDING LIQUID TAB (lg:flex)*/}
      {/* 100% Untouched on Desktop >= 1024px                                */}
      {/* ================================================================== */}
      <aside
        className={`hidden lg:flex ${
          railExpanded ? 'w-[248px]' : 'w-[76px]'
        } shrink-0 bg-gradient-to-b from-[#1C1F26] via-[#111315] to-[#0D0F12] text-zinc-200 flex-col justify-between py-4 pl-3 pr-0 sticky top-0 h-screen z-30 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] select-none`}
      >
        {/* Top Section: Header, Quick Search & Navigation Menu */}
        <div className="flex flex-col gap-3.5 min-h-0 flex-1">
          {/* 1. Header Brand + Collapse Button */}
          <div
            className={`flex items-center ${
              railExpanded ? 'justify-between pr-3' : 'justify-center pr-3'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                if (!railExpanded) setRailExpanded(true);
                else {
                  setShowLanding(true);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              title="Kembali ke Halaman Depan — Mesin Proposal BY VDE CORPORA"
              className="flex items-center gap-2.5 text-left cursor-pointer group min-w-0 overflow-hidden"
            >
              <VdeLogo
                variant="dark-on-cream"
                className="w-9 h-9 rounded-xl shadow-sm shrink-0 transition-transform duration-200 group-hover:scale-[1.03]"
              />
              {railExpanded && (
                <div className="min-w-0 overflow-hidden whitespace-nowrap transition-opacity duration-200">
                  <div className="text-white font-display font-semibold text-sm leading-tight truncate">
                    {APP_CONFIG.appName}
                  </div>
                  <div className="text-zinc-400 font-mono text-[10px] tracking-wider uppercase truncate mt-0.5">
                    {APP_CONFIG.appSubtitle}
                  </div>
                </div>
              )}
            </button>

            {railExpanded && (
              <button
                type="button"
                onClick={() => setRailExpanded(false)}
                title="Kecilkan Sidebar"
                aria-label="Kecilkan Sidebar"
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Collapsed state expand button */}
          {!railExpanded && (
            <div className="flex justify-center pr-3 -mt-1">
              <button
                type="button"
                onClick={() => setRailExpanded(true)}
                title="Perluas Sidebar"
                aria-label="Perluas Sidebar"
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* 2. Quick Search Bar (Frosted Glass when Expanded) */}
          {railExpanded ? (
            <div className="pr-3">
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                    if (
                      activeMenu !== 'dashboard' &&
                      activeMenu !== 'proposal_list'
                    ) {
                      setActiveMenu('proposal_list');
                    }
                  }}
                  placeholder="Cari proposal..."
                  className="w-full h-8 pl-8 pr-11 rounded-lg bg-white/[0.06] hover:bg-white/[0.09] focus:bg-white/[0.1] border border-white/[0.08] focus:border-white/20 text-xs text-white placeholder:text-zinc-400 focus:outline-none transition-colors"
                />
                <span className="absolute right-2 px-1.5 py-0.5 rounded bg-white/[0.08] border border-white/[0.08] font-mono text-[10px] text-zinc-400 pointer-events-none">
                  ⌘K
                </span>
              </div>
            </div>
          ) : (
            <div className="flex justify-center pr-3">
              <button
                type="button"
                title="Cari proposal..."
                onClick={() => {
                  setRailExpanded(true);
                  setActiveMenu('proposal_list');
                }}
                className="w-10 h-10 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <Search className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* 3. Main Navigation Menu with Single Sliding Liquid Active Indicator */}
          <nav className="relative flex flex-col gap-1 py-1">
            {/* SINGLE SLIDING LIQUID BACKGROUND + SVG INVERTED CONCAVE CORNERS */}
            <div
              aria-hidden="true"
              style={{
                transform: `translate3d(0, ${sliderStyle.top}px, 0)`,
                height: `${sliderStyle.height}px`,
                backgroundColor: CANVAS_HEX,
              }}
              className={`pointer-events-none absolute left-0 -right-[1px] z-0 rounded-l-2xl rounded-r-none ${
                sliderStyle.ready
                  ? 'transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform'
                  : ''
              }`}
            >
              {/* Top-Right Inverted Concave SVG Corner (16x16px, zero seam) */}
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="absolute right-0 -top-[15.5px] w-4 h-4 block pointer-events-none"
              >
                <path
                  d="M16 0V16H0C8.83656 16 16 8.83656 16 0Z"
                  fill={CANVAS_HEX}
                />
              </svg>

              {/* Bottom-Right Inverted Concave SVG Corner (16x16px, zero seam) */}
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="absolute right-0 -bottom-[15.5px] w-4 h-4 block pointer-events-none"
              >
                <path
                  d="M16 16V0H0C8.83656 0 16 7.16344 16 16Z"
                  fill={CANVAS_HEX}
                />
              </svg>
            </div>

            {navItems.map((item, idx) => {
              const active = sidebarActiveId === item.id;
              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    navItemRefs.current[idx] = el;
                  }}
                  type="button"
                  title={!railExpanded ? item.label : undefined}
                  onClick={() => {
                    handleSelectWorkspaceMenu(item.id);
                  }}
                  className={`group relative z-10 flex items-center cursor-pointer ${
                    railExpanded
                      ? 'h-10 pl-3.5 pr-3.5 justify-between'
                      : 'h-10 pl-0 justify-center'
                  } ${
                    active
                      ? 'text-[#111315] font-semibold'
                      : 'text-zinc-300 hover:text-white hover:bg-white/[0.08] rounded-xl mr-3 transition-all duration-200 ease-out'
                  }`}
                >
                  <div
                    className={`flex items-center min-w-0 overflow-hidden whitespace-nowrap ${
                      railExpanded ? 'gap-3' : 'justify-center pr-3'
                    }`}
                  >
                    <span
                      className={`transition-colors duration-200 ${
                        active
                          ? 'text-[#111315]'
                          : 'text-zinc-400 group-hover:text-white'
                      }`}
                    >
                      {item.icon}
                    </span>
                    {railExpanded && (
                      <span className="text-xs truncate transition-opacity duration-200">
                        {item.label}
                      </span>
                    )}
                  </div>

                  {/* Badge on right (Expanded) */}
                  {railExpanded && item.badge !== undefined && (
                    <span
                      className={`px-1.5 py-0.5 rounded-md font-mono text-[10px] font-semibold tabular-nums shrink-0 transition-colors duration-200 ${
                        active
                          ? 'bg-[#111315] text-[#FAF8F5]'
                          : 'bg-white/[0.08] text-zinc-300 border border-white/[0.08]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}

                  {/* Floating Tooltip when Collapsed */}
                  {!railExpanded && (
                    <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute left-16 px-2.5 py-1 rounded-md bg-[#111315] border border-white/15 text-white text-[11px] font-medium whitespace-nowrap shadow-lg z-50">
                      {item.label}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* 4. PROPOSAL AKTIF Section (When Expanded — Replaces "Projects" in Reference) */}
          {railExpanded && (
            <div className="pr-3 pt-2 border-t border-white/[0.08] space-y-1.5 overflow-hidden whitespace-nowrap">
              <div className="px-2 flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  PROPOSAL AKTIF
                </span>
                <button
                  type="button"
                  onClick={handleStartNewProposal}
                  title="Buat Proposal Baru"
                  className="w-5 h-5 rounded-md bg-white/[0.07] hover:bg-white/[0.15] text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              {proposals.length === 0 ? (
                <div className="px-2.5 py-2 rounded-lg bg-white/[0.03] border border-white/[0.06] text-[11px] text-zinc-400 flex items-center justify-between">
                  <span>Belum ada proposal</span>
                  <button
                    type="button"
                    onClick={handleStartNewProposal}
                    className="text-white font-semibold hover:underline cursor-pointer"
                  >
                    + Buat
                  </button>
                </div>
              ) : (
                <div className="space-y-1">
                  {proposals.slice(0, 3).map((p) => {
                    const pL0 = runLayer0Validation(p);
                    const dotColor =
                      !pL0.passed || p.workflowStatus === 'action_required'
                        ? '#EF4444'
                        : p.workflowStatus === 'verified_ready'
                        ? '#22C55E'
                        : '#F97316';
                    const isSelected = p.id === formData.id;

                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setActiveId(p.id);
                          setWorkingDraft(null);
                          if (!p.modul0Completed) {
                            setModul0Step(p.modul0CurrentStep || 1);
                            setActiveMenu('create_modul0');
                          } else if (p.workflowStatus === 'verified_ready') {
                            setActiveMenu('wizard_preview');
                          } else {
                            setActiveMenu('wizard_parameters');
                          }
                        }}
                        className={`w-full px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-white/[0.1] border border-white/[0.14] text-white'
                            : 'hover:bg-white/[0.06] text-zinc-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: dotColor }}
                          />
                          <span className="text-xs font-medium truncate">
                            {p.projectTitle}
                          </span>
                        </div>
                        <span className="font-mono text-[9.5px] text-zinc-400 shrink-0">
                          {p.proposalCode
                            ? p.proposalCode.slice(-4)
                            : 'DRFT'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* 5. Bottom User Profile Footer */}
        <div className="pr-3 pt-3 border-t border-white/[0.08] overflow-hidden whitespace-nowrap">
          {railExpanded ? (
            <div className="p-2 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setActiveMenu('profile')}
                className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
              >
                <div className="relative shrink-0">
                  <div className="w-8 h-8 rounded-full bg-[#F2F5F4] text-[#111315] font-display font-bold text-xs flex items-center justify-center">
                    {userProfile.fullName.slice(0, 2).toUpperCase()}
                  </div>
                  <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E] border-2 border-[#111315] absolute -bottom-0.5 -right-0.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-white truncate">
                    {userProfile.fullName}
                  </div>
                  <div className="text-[10px] text-zinc-400 truncate">
                    {userProfile.email}
                  </div>
                </div>
              </button>

              <button
                type="button"
                title="Keluar & Kembali ke Halaman Depan (Landing Page)"
                onClick={handleSignOutToLanding}
                className="w-7 h-7 rounded-lg bg-white/[0.06] hover:bg-rose-500/20 text-zinc-400 hover:text-rose-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                title={`${userProfile.fullName} (${userProfile.email})`}
                onClick={() => setActiveMenu('profile')}
                className="relative cursor-pointer"
              >
                <div className="w-9 h-9 rounded-full bg-[#F2F5F4] text-[#111315] font-display font-bold text-xs flex items-center justify-center">
                  {userProfile.fullName.slice(0, 2).toUpperCase()}
                </div>
                <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E] border-2 border-[#111315] absolute -bottom-0.5 -right-0.5" />
              </button>

              <button
                type="button"
                title="Keluar & Kembali ke Halaman Depan (Landing Page)"
                onClick={handleSignOutToLanding}
                className="w-8 h-8 rounded-lg bg-white/[0.06] hover:bg-rose-500/20 text-zinc-400 hover:text-rose-300 flex items-center justify-center transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* ================================================================== */}
      {/* MAIN WORKSPACE CONTENT AREA                                        */}
      {/* ================================================================== */}
      <div className="flex-1 flex flex-col w-full min-w-0 overflow-x-hidden">
        {/* Toast Status Notification */}
        {exportStatus && (
          <div className="bg-[#111315] text-white px-4 sm:px-6 py-2.5 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full bg-[#22C55E] shrink-0" />
              <span className="font-medium truncate">{exportStatus}</span>
            </div>
            <button
              onClick={() => setExportStatus(null)}
              className="text-[11px] font-medium text-neutral-300 hover:text-white underline cursor-pointer shrink-0"
            >
              Tutup
            </button>
          </div>
        )}

        {/* ================================================================ */}
        {/* VIEW 1: EXECUTIVE BENTO DASHBOARD                                */}
        {/* ================================================================ */}
        {activeMenu === 'dashboard' && (
          <main className="flex-1 p-4 sm:px-7 sm:py-6 space-y-5 max-w-[1400px] w-full mx-auto">
            {/* Top Executive Header (Mobile: vertical stacked; Desktop lg: identical horizontal) */}
            <header className="flex flex-col lg:flex-row lg:flex-wrap lg:items-end justify-between gap-4 lg:gap-6 pb-1">
              <div>
                <div className="flex items-center gap-3">
                  <img
                    src="/vde-logo.jpg"
                    alt="Logo Klien VDE Corpora"
                    className="w-10 h-10 rounded-xl object-cover border border-[#1A1918]/15 shadow-sm shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                      <h1 className="font-display text-2xl sm:text-3xl lg:text-[38px] font-bold text-[#1A1918] tracking-[-0.02em] leading-none">
                        Dashboard
                      </h1>
                      <span className="px-2.5 py-1 rounded-full bg-[#FAF8F5] border border-[#1A1918]/10 text-[10px] font-mono font-medium text-[#6E6A63] uppercase whitespace-nowrap">
                        {APP_CONFIG.appName} • {APP_CONFIG.appSubtitle}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDateRangeLabel((prev) =>
                          prev === '1 Sep – 26 Nov 2026'
                            ? 'Semua Periode 2026'
                            : '1 Sep – 26 Nov 2026'
                        )
                      }
                      className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#6E6A63] hover:text-[#1A1918] cursor-pointer"
                    >
                      <span>{dateRangeLabel}</span>
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Right: 2 Giant Hero KPIs + Primary Action Button */}
              <div className="flex flex-col sm:flex-row lg:flex-wrap sm:items-center justify-between lg:justify-end gap-4 sm:gap-7 lg:gap-9 w-full lg:w-auto">
                <div className="grid grid-cols-2 sm:flex items-center gap-4 sm:gap-7 lg:gap-9">
                  {/* Hero KPI 1: Total Proposal */}
                  <div>
                    <div className="flex items-baseline gap-2 sm:gap-2.5">
                      <span className="font-display text-2xl sm:text-3xl lg:text-[36px] font-bold text-[#111315] tracking-[-0.02em] tabular-nums leading-none">
                        {heroMetrics.totalCount}
                      </span>
                      <span className="px-2 sm:px-2.5 py-1 rounded-full bg-white border border-black/[0.06] text-[11px] sm:text-xs font-semibold text-[#111315] tabular-nums whitespace-nowrap">
                        {heroMetrics.totalValueText}
                      </span>
                    </div>
                    <div className="text-xs font-medium text-[#6B7280] mt-1.5">
                      Total Proposal Terdaftar
                    </div>
                  </div>

                  {/* Hero KPI 2: Siap Ekspor / Terverifikasi */}
                  <div>
                    <div className="flex items-baseline gap-2 sm:gap-2.5">
                      <span className="font-display text-2xl sm:text-3xl lg:text-[36px] font-bold text-[#111315] tracking-[-0.02em] tabular-nums leading-none">
                        {heroMetrics.verifiedCount}
                      </span>
                      <span className="px-2 sm:px-2.5 py-1 rounded-full bg-white border border-black/[0.06] text-[11px] sm:text-xs font-semibold text-[#111315] tabular-nums whitespace-nowrap">
                        {heroMetrics.verifiedValueText}
                      </span>
                    </div>
                    <div className="text-xs font-medium text-[#6B7280] mt-1.5">
                      Siap Ekspor / Terverifikasi
                    </div>
                  </div>
                </div>

                {/* Primary Action CTA */}
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleStartNewProposal}
                    className="h-10 w-full sm:w-auto px-4 rounded-md bg-[#111315] hover:bg-[#23272B] text-white font-semibold text-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4 shrink-0" />
                    <span>Buat Proposal Baru</span>
                  </button>
                </div>
              </div>
            </header>

            {/* 2x2 Bento Visualization Grid */}
            <BentoAnalyticsGrid
              proposals={proposals}
              onSelectProposal={(id) => {
                setActiveId(id);
                setActiveMenu('wizard_preview');
              }}
            />

            {/* Below Bento Grid: Daftar Proposal Anda Table */}
            {renderProposalsTable('Daftar Proposal Anda')}
          </main>
        )}

        {/* ================================================================ */}
        {/* VIEW 1B: DEDICATED PROPOSAL LIST VIEW                            */}
        {/* ================================================================ */}
        {activeMenu === 'proposal_list' && (
          <main className="flex-1 px-5 sm:px-7 py-6 space-y-5 max-w-[1400px] w-full mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-mono font-medium uppercase text-[#6B7280]">
                  MANAJEMEN DOKUMEN • {APP_CONFIG.appName.toUpperCase()}
                </div>
                <h1 className="font-display text-2xl font-bold text-[#111315]">
                  Daftar Seluruh Proposal Anda
                </h1>
              </div>
              <button
                type="button"
                onClick={handleStartNewProposal}
                className="h-9 px-4 rounded-md bg-[#111315] hover:bg-[#23272B] text-white font-semibold text-xs inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Buat Proposal Baru</span>
              </button>
            </div>
            {renderProposalsTable('Semua Proposal & Draft')}
          </main>
        )}

        {/* ================================================================ */}
        {/* UNIFIED 3-STAGE PROPOSAL BUILDER SWITCHER ("BUAT PROPOSAL")      */}
        {/* ================================================================ */}
        {isBuilderStage && (
          <div className="px-5 sm:px-7 pt-5 pb-0 max-w-[1400px] w-full mx-auto">
            <div className="bento-card p-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
              {/* 3-Stage Interactive Tabs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 flex-1">
                {[
                  {
                    id: 'create_modul0' as WorkspaceMenu,
                    stepNum: '1',
                    title: '1. Identitas (Modul 0)',
                    sub: formData.modul0Completed
                      ? `Selesai • ${formData.proposalCode || 'Terdaftar'}`
                      : `Langkah ${modul0Step}/5 • Gerbang & Mandat`,
                    icon: <User className="w-3.5 h-3.5 shrink-0" />,
                    dotColor: formData.modul0Completed ? '#22C55E' : '#F97316',
                  },
                  {
                    id: 'wizard_parameters' as WorkspaceMenu,
                    stepNum: '2',
                    title: '2. Parameter & Lapis 0',
                    sub: `Sub-Sektor & Kalkulator (Skor ${layer0.score}/100)`,
                    icon: <ShieldCheck className="w-3.5 h-3.5 shrink-0" />,
                    dotColor: layer0.passed ? '#22C55E' : '#EF4444',
                  },
                  {
                    id: 'wizard_preview' as WorkspaceMenu,
                    stepNum: '3',
                    title: '3. Live Preview & Ekspor',
                    sub: `4 Dokumen & Red-Team (${dualAi.verification.overallScore}/100)`,
                    icon: <FileText className="w-3.5 h-3.5 shrink-0" />,
                    dotColor: dualAi.verification.overallPassed
                      ? '#22C55E'
                      : '#F97316',
                  },
                ].map((stage) => {
                  const isCurrentStage = activeMenu === stage.id;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() => setActiveMenu(stage.id)}
                      className={`px-3.5 py-2.5 rounded-lg text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        isCurrentStage
                          ? 'bg-[#111315] text-white shadow-sm'
                          : 'bg-[#F2F5F4]/80 hover:bg-[#F2F5F4] text-[#111315]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={
                              isCurrentStage
                                ? 'text-[#22C55E]'
                                : 'text-[#6B7280]'
                            }
                          >
                            {stage.icon}
                          </span>
                          <span className="text-xs font-bold truncate">
                            {stage.title}
                          </span>
                        </div>
                        <div
                          className={`text-[10px] font-mono truncate mt-0.5 pl-5.5 ${
                            isCurrentStage ? 'text-zinc-300' : 'text-[#6B7280]'
                          }`}
                        >
                          {stage.sub}
                        </div>
                      </div>
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: stage.dotColor }}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Right Quick Action: Start Fresh Proposal Draft */}
              <div className="flex items-center justify-between lg:justify-end gap-2 pl-1 lg:pl-2 lg:border-l border-black/[0.08] shrink-0">
                <button
                  type="button"
                  onClick={() => handleStartNewProposal()}
                  title="Mulai Draft Proposal Baru dari Langkah 1"
                  className="h-9 px-3 rounded-lg border border-black/15 bg-white hover:bg-[#F2F5F4] text-[#111315] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span>Reset / Draft Baru</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* VIEW 2: MODUL 0 — GERBANG & IDENTITAS (5 STEPS, 0.1 - 0.8)       */}
        {/* ================================================================ */}
        {activeMenu === 'create_modul0' && (
          <main className="flex-1 px-5 sm:px-7 py-4 space-y-4 max-w-5xl w-full mx-auto">
            {/* Compact Modul 0 Header */}
            <div className="bento-card p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono font-medium uppercase text-[#6B7280]">
                    MODUL 0 • GERBANG & IDENTITAS PENGUSUL
                  </span>
                  {formData.proposalCode && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#111315] text-white font-mono text-[11px] font-medium tabular-nums">
                      {formData.proposalCode}
                    </span>
                  )}
                </div>
                <h1 className="font-display text-lg font-bold text-[#111315] mt-0.5">
                  Registrasi Identitas, Jalur, Kapasitas & Persetujuan Mandat
                </h1>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono text-[#111315] flex items-center gap-1.5 bg-[#F3F5F4] px-3 py-1.5 rounded-full">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{
                      backgroundColor: formData.proposalCode
                        ? '#22C55E'
                        : '#F97316',
                    }}
                  />
                  <Clock className="w-3.5 h-3.5 text-[#6B7280]" />
                  {formData.proposalCode
                    ? `Tersimpan ke akun • ${lastSavedTime}`
                    : `Tersimpan di perangkat • ${lastSavedTime}`}
                </span>
                <button
                  onClick={handleQuickFillModul0}
                  className="h-8 px-3 rounded-md bg-[#F3F5F4] hover:bg-neutral-200 text-[#111315] text-xs font-semibold cursor-pointer"
                >
                  Isi Contoh Cepat
                </button>
              </div>
            </div>

            {/* Horizontal 5-Step Progress Stepper (Scrollable on Mobile, 5-Col Grid on Desktop) */}
            <div className="bento-card p-2 flex sm:grid sm:grid-cols-5 gap-1.5 overflow-x-auto">
              {[
                { step: 1, title: '1. Identitas', ref: '0.1 – 0.3' },
                { step: 2, title: '2. Jenis Pengajuan', ref: '0.4' },
                { step: 3, title: '3. Kapasitas & Skala', ref: '0.5 – 0.6' },
                { step: 4, title: '4. Bahasa & Logo', ref: '0.7 + Logo' },
                { step: 5, title: '5. Persetujuan', ref: '0.8' },
              ].map((st) => {
                const isCurrent = modul0Step === st.step;
                const isDone = modul0Step > st.step;
                return (
                  <button
                    key={st.step}
                    onClick={() => handleModul0StepChange(st.step)}
                    className={`p-2.5 rounded-md text-left transition-colors cursor-pointer min-w-[135px] sm:min-w-0 shrink-0 ${
                      isCurrent
                        ? 'bg-[#111315] text-white'
                        : isDone
                        ? 'bg-[#F3F5F4] text-[#111315]'
                        : 'bg-white text-[#6B7280] hover:bg-[#F3F5F4]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold truncate">
                        {st.title}
                      </span>
                      {isDone && (
                        <span className="w-2 h-2 rounded-full bg-[#22C55E] shrink-0" />
                      )}
                    </div>
                    <div
                      className={`text-[10px] font-mono mt-0.5 ${
                        isCurrent ? 'text-[#22C55E]' : 'text-[#6B7280]'
                      }`}
                    >
                      Pertanyaan {st.ref}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Step Form Card */}
            <div className="bento-card p-5 space-y-5">
              {/* STEP 1: IDENTITAS (0.1 - 0.3) */}
              {modul0Step === 1 && (
                <div className="space-y-4">
                  <div className="border-b border-black/[0.06] pb-3">
                    <span className="text-[11px] font-mono font-medium text-[#F97316] uppercase">
                      LANGKAH 1 DARI 5 • PERTANYAAN 0.1 – 0.3
                    </span>
                    <h2 className="text-base font-bold text-[#111315]">
                      Identitas Pengusul & Saluran Pengiriman Dokumen
                    </h2>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-semibold uppercase text-[#6B7280] mb-1.5">
                        0.1 Nama Lengkap / Nama Perusahaan Pengusul{' '}
                        <span className="text-[#EF4444]">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.applicantPic}
                        onChange={(e) =>
                          updateActiveProposal({ applicantPic: e.target.value })
                        }
                        placeholder="Contoh: Budi Santoso / PT Sentral Harmoni Propertindo"
                        className="w-full h-9 px-3 rounded-md border border-black/15 text-xs font-semibold text-[#111315] focus:outline-none focus:border-[#111315]"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold uppercase text-[#6B7280] mb-1.5">
                        0.2 Email Pengiriman Dokumen{' '}
                        <span className="text-[#EF4444]">*</span>
                      </label>
                      <input
                        type="email"
                        value={formData.applicantEmail}
                        onChange={(e) =>
                          updateActiveProposal({
                            applicantEmail: e.target.value,
                          })
                        }
                        placeholder="nama@perusahaan.co.id"
                        className="w-full h-9 px-3 rounded-md border border-black/15 text-xs text-[#111315] focus:outline-none focus:border-[#111315]"
                      />
                      <span className="text-[11px] text-[#6B7280] mt-1 block">
                        Dokumen final (.DOCX, .PPTX, .PDF, .PNG) & ID Verifikasi dikirimkan ke email ini.
                      </span>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#6B7280] mb-1.5">
                        0.3 Nomor WhatsApp Aktif{' '}
                        <span className="text-[#EF4444]">*</span>
                      </label>
                      <input
                        type="tel"
                        value={formData.applicantWhatsapp}
                        onChange={(e) =>
                          updateActiveProposal({
                            applicantWhatsapp: e.target.value,
                          })
                        }
                        placeholder="+62 812 xxxx xxxx atau 0812..."
                        className="w-full h-9 px-3 rounded-md border border-black/15 text-xs font-mono text-[#111315] focus:outline-none focus:border-[#111315]"
                      />
                      <span className="text-[11px] text-[#6B7280] mt-1 block">
                        Format +62... atau 08...
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: JENIS PENGAJUAN (0.4) */}
              {modul0Step === 2 && (
                <div className="space-y-4">
                  <div className="border-b border-black/[0.06] pb-3">
                    <span className="text-[11px] font-mono font-medium text-[#F97316] uppercase">
                      LANGKAH 2 DARI 5 • PERTANYAAN 0.4
                    </span>
                    <h2 className="text-base font-bold text-[#111315]">
                      0.4 Pilih Jenis Pengajuan Proposal (Wajib)
                    </h2>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    {[
                      {
                        track: 'property' as ProposalTrack,
                        code: 'JALUR A',
                        dot: '#EF4444',
                        title: 'Properti',
                        subtitle: 'Lahan, gedung, kawasan',
                        detail:
                          'Mengaktifkan validasi rasio fisik lahan/bangunan (KLB/FAR) serta Kalkulator Finansial Mode Properti (NOI & Cap Rate).',
                      },
                      {
                        track: 'non_property' as ProposalTrack,
                        code: 'JALUR B',
                        dot: '#F97316',
                        title: 'Non-Properti',
                        subtitle:
                          'Usaha, startup, pabrik, jasa, energi, teknologi, dan lainnya',
                        detail:
                          'Mengaktifkan pemilihan 6 Sektor Prioritas serta Kalkulator Finansial Mode Bisnis (Proyeksi Arus Kas 5 Tahun, EBITDA & Valuasi).',
                      },
                    ].map((opt) => {
                      const selected = formData.track === opt.track;
                      return (
                        <button
                          key={opt.track}
                          onClick={() =>
                            handleSelectTrackSubsector(
                              opt.track,
                              opt.track === 'property'
                                ? formData.propertySubtype || 'building'
                                : formData.businessSector || 'fnb'
                            )
                          }
                          className={`p-4 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between ${
                            selected
                              ? 'bg-[#111315] text-white border-[#111315]'
                              : 'bg-white hover:bg-[#F3F5F4]/60 text-[#111315] border-black/10'
                          }`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-medium uppercase px-2.5 py-0.5 rounded-full bg-white/10">
                                <span
                                  className="w-2 h-2 rounded-full"
                                  style={{ backgroundColor: opt.dot }}
                                />
                                {opt.code}
                              </span>
                              {selected && (
                                <span className="text-xs font-mono font-semibold text-[#22C55E]">
                                  ✓ TERPILIH
                                </span>
                              )}
                            </div>
                            <div className="text-base font-bold">
                              {opt.title}
                            </div>
                            <div
                              className={`text-xs font-semibold ${
                                selected ? 'text-[#22C55E]' : 'text-[#111315]'
                              }`}
                            >
                              {opt.subtitle}
                            </div>
                            <p
                              className={`text-xs leading-relaxed pt-1 ${
                                selected ? 'text-neutral-300' : 'text-[#6B7280]'
                              }`}
                            >
                              {opt.detail}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 3: KAPASITAS & SKALA (0.5 - 0.6) */}
              {modul0Step === 3 && (
                <div className="space-y-5">
                  <div className="border-b border-black/[0.06] pb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-mono font-medium text-[#F97316] uppercase">
                        LANGKAH 3 DARI 5 • PERTANYAAN 0.5 – 0.6
                      </span>
                      <h2 className="text-base font-bold text-[#111315]">
                        Kapasitas Pengusul & Skala Nilai Pengajuan
                      </h2>
                    </div>
                    {formData.proposalCode && (
                      <div className="px-3 py-1 rounded-full bg-[#111315] text-white text-xs font-mono font-medium flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
                        <span>{formData.proposalCode}</span>
                      </div>
                    )}
                  </div>

                  {/* 0.5 Kapasitas sebagai pengusul */}
                  <div className="space-y-2">
                    <label className="block text-[11px] font-semibold uppercase text-[#6B7280]">
                      0.5 Kapasitas Sebagai Pengusul (Jalur{' '}
                      {formData.track === 'property'
                        ? 'Properti'
                        : 'Non-Properti'}
                      ) <span className="text-[#EF4444]">*</span>
                    </label>
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      {PROPOSER_CAPACITIES[formData.track].map((cap) => {
                        const selected = formData.proposerCapacity === cap;
                        return (
                          <button
                            key={cap}
                            onClick={() =>
                              updateActiveProposal({ proposerCapacity: cap })
                            }
                            className={`p-3 rounded-md border text-left text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                              selected
                                ? 'bg-[#111315] text-white border-[#111315]'
                                : 'bg-white hover:bg-[#F3F5F4]/60 text-[#111315] border-black/10'
                            }`}
                          >
                            <span>{cap}</span>
                            {selected && (
                              <Check className="w-4 h-4 text-[#22C55E] shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 0.6 Skala pengajuan (2x2 Grid) */}
                  <div className="space-y-2">
                    <label className="block text-[11px] font-semibold uppercase text-[#6B7280]">
                      0.6 Skala Pengajuan Nilai Proyek{' '}
                      <span className="text-[#EF4444]">*</span>
                    </label>
                    <div className="grid sm:grid-cols-2 gap-2.5 tabular-nums">
                      {PRICING_TIERS.map((tier) => {
                        const selected =
                          formData.selectedScaleTier === tier.code ||
                          financial.assignedTier === tier.code;
                        return (
                          <button
                            key={tier.code}
                            onClick={() =>
                              handleSelectScaleTierInModul0(tier.code)
                            }
                            className={`p-3.5 rounded-md border text-left transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[#111315] text-white border-[#111315]'
                                : 'bg-white hover:bg-[#F3F5F4]/60 text-[#111315] border-black/10'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-bold">
                                {tier.shortLabel} · {tier.rangeText}
                              </span>
                              <span
                                className={`font-mono text-xs font-medium px-2.5 py-0.5 rounded-full ${
                                  selected
                                    ? 'bg-white/15 text-[#22C55E]'
                                    : 'bg-[#F3F5F4] text-[#111315]'
                                }`}
                              >
                                Paket {formatIdr(tier.bundlePriceIdr)}
                              </span>
                            </div>
                            <div
                              className={`text-[11px] mt-1 ${
                                selected ? 'text-neutral-300' : 'text-[#6B7280]'
                              }`}
                            >
                              Opsi Add-on White-Label: +{' '}
                              {formatIdr(tier.whiteLabelAddonIdr)}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: BAHASA & LOGO WHITE-LABEL (0.7) */}
              {modul0Step === 4 && (
                <div className="space-y-5">
                  <div className="border-b border-black/[0.06] pb-3">
                    <span className="text-[11px] font-mono font-medium text-[#F97316] uppercase">
                      LANGKAH 4 DARI 5 • PERTANYAAN 0.7 & SUB-PANEL WHITE-LABEL
                    </span>
                    <h2 className="text-base font-bold text-[#111315]">
                      Bahasa Dokumen Proposal & Identitas Perusahaan (Logo White-Label)
                    </h2>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-[11px] font-semibold uppercase text-[#6B7280]">
                      0.7 Bahasa Dokumen Proposal{' '}
                      <span className="text-[#EF4444]">*</span>
                    </label>
                    <div className="grid sm:grid-cols-3 gap-2.5">
                      {(
                        [
                          {
                            code: 'id',
                            title: 'Indonesia',
                            sub: 'Narasi & istilah investasi Bahasa Indonesia baku',
                          },
                          {
                            code: 'en',
                            title: 'Inggris',
                            sub: 'Full English institutional investment memorandum',
                          },
                          {
                            code: 'bilingual',
                            title: 'Bilingual (Indonesia dan Inggris)',
                            sub: 'Format dwibahasa berdampingan untuk investor lokal & global',
                          },
                        ] as const
                      ).map((langOpt) => {
                        const selected = formData.language === langOpt.code;
                        return (
                          <button
                            key={langOpt.code}
                            onClick={() =>
                              updateActiveProposal({ language: langOpt.code })
                            }
                            className={`p-3.5 rounded-md border text-left transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[#111315] text-white border-[#111315]'
                                : 'bg-white hover:bg-[#F3F5F4]/60 text-[#111315] border-black/10'
                            }`}
                          >
                            <div className="text-xs font-bold">
                              {langOpt.title}
                            </div>
                            <div
                              className={`text-[11px] mt-1 ${
                                selected ? 'text-neutral-300' : 'text-[#6B7280]'
                              }`}
                            >
                              {langOpt.sub}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Sub-panel Opsional: Identitas Perusahaan (White-Label + Logo) */}
                  <div className="bg-[#F3F5F4] border border-black/[0.06] rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-mono font-medium uppercase text-[#6B7280]">
                          SUB-PANEL OPSIONAL • IDENTITAS PERUSAHAAN (WHITE-LABEL + LOGO)
                        </span>
                        <h3 className="text-xs font-bold text-[#111315]">
                          Kustomisasi Nama Entitas & Upload Logo Korporat
                        </h3>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-900 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full font-semibold">
                        <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
                        Otomatis tampil saat mode White-Label aktif
                      </span>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4 items-start">
                      <div>
                        <label className="block text-[11px] font-semibold uppercase text-[#6B7280] mb-1">
                          Nama Perusahaan / Entitas Penerbit (Opsional)
                        </label>
                        <input
                          type="text"
                          value={formData.applicantCompany}
                          onChange={(e) =>
                            updateActiveProposal({
                              applicantCompany: e.target.value,
                            })
                          }
                          placeholder="Contoh: PT Sentral Harmoni Propertindo"
                          className="w-full h-9 px-3 rounded-md border border-black/15 bg-white text-xs font-semibold text-[#111315] focus:outline-none focus:border-[#111315]"
                        />
                        <p className="text-[11px] text-[#6B7280] mt-1 leading-normal">
                          Nama & logo ini menggantikan header{' '}
                          <strong>{APP_CONFIG.appName}</strong> ketika lisensi{' '}
                          <strong>White-Label</strong> diaktifkan di halaman Live Preview & Ekspor.
                        </p>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold uppercase text-[#6B7280] mb-1">
                          Upload Logo Perusahaan (PNG / JPG / SVG)
                        </label>
                        <input
                          ref={logoInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/svg+xml"
                          onChange={handleLogoUpload}
                          className="hidden"
                        />
                        {formData.companyLogoDataUrl ? (
                          <div className="flex items-center justify-between gap-3 p-2.5 bg-white border border-black/10 rounded-md">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={formData.companyLogoDataUrl}
                                alt="Logo Perusahaan"
                                className="h-9 w-auto max-w-[90px] object-contain border border-black/10 p-0.5 rounded bg-white"
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-[#111315] truncate">
                                  {formData.companyLogoFileName ||
                                    'logo-perusahaan.png'}
                                </div>
                                <div className="text-[10px] text-emerald-700 font-semibold">
                                  Siap digunakan untuk White-Label
                                </div>
                              </div>
                            </div>
                            <button
                              onClick={() =>
                                updateActiveProposal({
                                  companyLogoDataUrl: undefined,
                                  companyLogoFileName: undefined,
                                })
                              }
                              className="h-7 px-2.5 rounded-md border border-red-200 bg-red-50 hover:bg-red-100 text-red-800 text-[11px] font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Hapus</span>
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => logoInputRef.current?.click()}
                            className="w-full h-16 px-3 rounded-md border border-dashed border-black/25 bg-white hover:bg-neutral-50 text-xs text-[#111315] font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                          >
                            <Upload className="w-4 h-4 text-[#111315]" />
                            <span>
                              Klik untuk memilih file logo (PNG, JPG, SVG)
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 5: RINGKASAN & PERSETUJUAN (0.8) */}
              {modul0Step === 5 && (
                <div className="space-y-4">
                  <div className="border-b border-black/[0.06] pb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-mono font-medium text-[#F97316] uppercase">
                        LANGKAH 5 DARI 5 • RINGKASAN ISIAN 0.1–0.7 & PERSETUJUAN 0.8
                      </span>
                      <h2 className="text-base font-bold text-[#111315]">
                        Verifikasi Ringkasan Modul 0 & Pernyataan Kewenangan
                      </h2>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-[#111315] text-white font-mono text-xs font-medium">
                      {formData.proposalCode || generateProposalCode()}
                    </span>
                  </div>

                  {/* Summary Table */}
                  <div className="overflow-hidden border border-black/[0.08] rounded-md">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#F3F5F4] border-b border-black/[0.06] text-[#111315]">
                          <th className="py-2.5 px-3.5 w-1/3 font-semibold">
                            Parameter Modul 0
                          </th>
                          <th className="py-2.5 px-3.5 font-semibold">
                            Isian Terdaftar
                          </th>
                          <th className="py-2.5 px-3.5 text-right font-semibold">
                            Koreksi
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/[0.06]">
                        <tr>
                          <td className="py-2.5 px-3.5 font-medium text-[#6B7280]">
                            0.1–0.3 Identitas & Kontak Pengusul
                          </td>
                          <td className="py-2.5 px-3.5 text-[#111315]">
                            <strong>{formData.applicantPic}</strong> •{' '}
                            {formData.applicantEmail} •{' '}
                            <span className="font-mono">
                              {formData.applicantWhatsapp}
                            </span>
                          </td>
                          <td className="py-2.5 px-3.5 text-right">
                            <button
                              onClick={() => setModul0Step(1)}
                              className="text-[#111315] font-semibold underline cursor-pointer"
                            >
                              Ubah
                            </button>
                          </td>
                        </tr>
                        <tr className="bg-[#F3F5F4]/40">
                          <td className="py-2.5 px-3.5 font-medium text-[#6B7280]">
                            0.4 Jenis Pengajuan Proposal
                          </td>
                          <td className="py-2.5 px-3.5 font-semibold text-[#111315]">
                            {formData.track === 'property'
                              ? 'Jalur A — Properti (Lahan, gedung, kawasan)'
                              : 'Jalur B — Non-Properti (Usaha, startup, industri, energi, teknologi)'}
                          </td>
                          <td className="py-2.5 px-3.5 text-right">
                            <button
                              onClick={() => setModul0Step(2)}
                              className="text-[#111315] font-semibold underline cursor-pointer"
                            >
                              Ubah
                            </button>
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-3.5 font-medium text-[#6B7280]">
                            0.5–0.6 Kapasitas & Skala Pengajuan
                          </td>
                          <td className="py-2.5 px-3.5 text-[#111315]">
                            Kapasitas:{' '}
                            <strong>{formData.proposerCapacity}</strong> •
                            Skala:{' '}
                            <strong className="text-[#F97316]">
                              {financial.assignedTierLabel}
                            </strong>
                          </td>
                          <td className="py-2.5 px-3.5 text-right">
                            <button
                              onClick={() => setModul0Step(3)}
                              className="text-[#111315] font-semibold underline cursor-pointer"
                            >
                              Ubah
                            </button>
                          </td>
                        </tr>
                        <tr className="bg-[#F3F5F4]/40">
                          <td className="py-2.5 px-3.5 font-medium text-[#6B7280]">
                            0.7 Bahasa & White-Label Perusahaan
                          </td>
                          <td className="py-2.5 px-3.5 text-[#111315] flex items-center gap-2">
                            <span>
                              Bahasa:{' '}
                              <strong>
                                {formatLanguageLabel(formData.language)}
                              </strong>{' '}
                              • Entitas:{' '}
                              <strong>{formData.applicantCompany || '-'}</strong>
                            </span>
                            {formData.companyLogoDataUrl && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-800 whitespace-nowrap">
                                + Logo Terunggah
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3.5 text-right">
                            <button
                              onClick={() => setModul0Step(4)}
                              className="text-[#111315] font-semibold underline cursor-pointer"
                            >
                              Ubah
                            </button>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* 0.8 4 Mandatory Checkboxes */}
                  <div className="bg-[#F3F5F4] border border-black/[0.06] rounded-xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono font-medium uppercase text-[#111315]">
                        0.8 PERNYATAAN & PERSETUJUAN WAJIB (CENTANG KEEMPAT KOTAK)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateActiveProposal({
                            consents: {
                              termsAccepted: true,
                              privacyAccepted: true,
                              dataTruthfulnessAccepted: true,
                              authorityAccepted: true,
                            },
                          })
                        }
                        className="text-[11px] font-semibold text-[#111315] underline cursor-pointer"
                      >
                        Centang Semua
                      </button>
                    </div>

                    {[
                      {
                        key: 'termsAccepted' as const,
                        title:
                          '1. Saya menyetujui Syarat & Ketentuan Mesin Proposal.',
                        sub: null,
                      },
                      {
                        key: 'privacyAccepted' as const,
                        title:
                          '2. Saya menyetujui Kebijakan Privasi dan pemrosesan data yang saya berikan.',
                        sub: null,
                      },
                      {
                        key: 'dataTruthfulnessAccepted' as const,
                        title:
                          '3. Saya menyatakan bahwa data yang saya berikan adalah benar.',
                        sub: 'Angka dan klaim proyek akan diaudit oleh sistem verifikasi kami sebagai dasar penyusunan proyeksi.',
                      },
                      {
                        key: 'authorityAccepted' as const,
                        title:
                          '4. Saya menyatakan berwenang menawarkan aset atau usaha yang diajukan.',
                        sub: 'Pengusul bertindak sebagai pemilik sah, direksi berwenang, atau pemegang mandat resmi atas aset/usaha terkait.',
                      },
                    ].map((item) => (
                      <label
                        key={item.key}
                        className="flex items-start gap-2.5 p-2.5 rounded-md bg-white border border-black/[0.08] cursor-pointer hover:border-[#111315]"
                      >
                        <input
                          type="checkbox"
                          checked={formData.consents[item.key]}
                          onChange={(e) =>
                            updateActiveProposal({
                              consents: {
                                ...formData.consents,
                                [item.key]: e.target.checked,
                              },
                            })
                          }
                          className="mt-0.5 w-4 h-4 accent-[#111315] cursor-pointer"
                        />
                        <div className="text-xs">
                          <div className="font-semibold text-[#111315]">
                            {item.title}
                          </div>
                          {item.sub && (
                            <div className="text-[11px] text-[#6B7280] mt-0.5">
                              {item.sub}
                            </div>
                          )}
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Modul 0 Footer Actions */}
              <div className="pt-3 border-t border-black/[0.06] flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    updateActiveProposal(
                      { modul0CurrentStep: modul0Step },
                      { commitToStore: true }
                    );
                    setExportStatus(
                      `Draft Modul 0 berhasil disimpan (${
                        formData.proposalCode || 'Perangkat Lokal'
                      }).`
                    );
                    setTimeout(() => setExportStatus(null), 3000);
                  }}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md border border-black/15 bg-white hover:bg-[#F3F5F4] text-[#111315] text-xs font-semibold cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan Draft</span>
                </button>

                <div className="flex items-center gap-2">
                  {modul0Step > 1 && (
                    <button
                      type="button"
                      onClick={() => handleModul0StepChange(modul0Step - 1)}
                      className="inline-flex items-center gap-1 h-9 px-3.5 rounded-md border border-black/15 bg-white hover:bg-[#F3F5F4] text-[#111315] text-xs font-semibold cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Kembali</span>
                    </button>
                  )}

                  {modul0Step < 5 ? (
                    <button
                      type="button"
                      onClick={() => handleModul0StepChange(modul0Step + 1)}
                      className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-[#111315] hover:bg-[#23272B] text-white text-xs font-semibold cursor-pointer"
                    >
                      <span>Lanjutkan</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={
                        !(
                          formData.consents.termsAccepted &&
                          formData.consents.privacyAccepted &&
                          formData.consents.dataTruthfulnessAccepted &&
                          formData.consents.authorityAccepted
                        )
                      }
                      onClick={handleFinishModul0}
                      className={`inline-flex items-center gap-1.5 h-9 px-4 rounded-md text-xs font-semibold transition-colors ${
                        formData.consents.termsAccepted &&
                        formData.consents.privacyAccepted &&
                        formData.consents.dataTruthfulnessAccepted &&
                        formData.consents.authorityAccepted
                          ? 'bg-[#111315] hover:bg-[#23272B] text-white cursor-pointer'
                          : 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
                      }`}
                    >
                      <Check className="w-4 h-4 text-[#22C55E]" />
                      <span>
                        Selesaikan Modul 0 & Lanjut ke Parameter Proyek →
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </main>
        )}

        {/* ================================================================ */}
        {/* VIEW 3: PARAMETER FINANSIAL & VALIDASI LAPIS 0                   */}
        {/* ================================================================ */}
        {activeMenu === 'wizard_parameters' && (
          <main className="flex-1 px-5 sm:px-7 py-4 space-y-4 max-w-[1400px] w-full mx-auto">
            {/* Compact Header & Preset Action Toolbar */}
            <div className="bento-card p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-mono font-medium uppercase text-[#6B7280]">
                    MODUL TEKNIS • SUB-SEKTOR, PARAMETER KUANTITATIF & VALIDASI LAPIS 0
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#111315] text-white font-mono text-[11px] font-medium">
                    {financial.verificationCode}
                  </span>
                  {!proposals.some((p) => p.id === formData.id) && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-300 text-amber-900 font-mono text-[10px] font-semibold uppercase">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#F97316]" />
                      MODE SIMULASI / TEST CASE
                    </span>
                  )}
                </div>
                <h1 className="font-display text-lg font-bold text-[#111315] mt-0.5">
                  Konfigurasi Sub-Sektor & Parameter Kalkulator (
                  {formData.track === 'property'
                    ? 'Jalur A: Properti'
                    : 'Jalur B: Non-Properti'}
                  )
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={formData.id}
                  onChange={(e) => handleLoadDummyPreset(e.target.value)}
                  aria-label="Muat skenario test case"
                  className="h-9 bg-[#F3F5F4] text-[#111315] text-xs font-medium px-3 rounded-md border border-black/10 focus:outline-none focus:border-[#111315] cursor-pointer"
                >
                  {DUMMY_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.presetName}
                    </option>
                  ))}
                </select>

                <button
                  onClick={() => handleLoadDummyPreset()}
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md bg-[#F3F5F4] hover:bg-neutral-200 text-[#111315] font-semibold text-xs transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Isi Dummy Acak</span>
                </button>

                <button
                  disabled={!layer0.passed}
                  onClick={() => setActiveMenu('wizard_preview')}
                  className={`inline-flex items-center gap-1.5 h-9 px-4 rounded-md font-semibold text-xs transition-colors ${
                    layer0.passed
                      ? 'bg-[#111315] hover:bg-[#23272B] text-white cursor-pointer'
                      : 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
                  }`}
                >
                  <span>Live Preview & Ekspor</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Compact Sub-Sector Selector Strip */}
            <div className="bento-card p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-semibold uppercase text-[#111315]">
                    Sub-Sektor Aktif:
                  </span>
                  <div className="inline-flex rounded-md border border-black/10 p-0.5 bg-[#F3F5F4]">
                    <button
                      onClick={() =>
                        handleSelectTrackSubsector(
                          'property',
                          formData.propertySubtype || 'building'
                        )
                      }
                      className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                        formData.track === 'property'
                          ? 'bg-[#111315] text-white'
                          : 'text-[#6B7280]'
                      }`}
                    >
                      Jalur A: Properti
                    </button>
                    <button
                      onClick={() =>
                        handleSelectTrackSubsector(
                          'non_property',
                          formData.businessSector || 'fnb'
                        )
                      }
                      className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                        formData.track === 'non_property'
                          ? 'bg-[#111315] text-white'
                          : 'text-[#6B7280]'
                      }`}
                    >
                      Jalur B: 6 Sektor Non-Properti
                    </button>
                  </div>
                </div>
                <button
                  onClick={() => setActiveMenu('create_modul0')}
                  className="text-xs font-semibold text-[#111315] hover:underline cursor-pointer"
                >
                  ← Edit Identitas Modul 0
                </button>
              </div>

              {formData.track === 'property' ? (
                <div className="grid sm:grid-cols-3 gap-2.5">
                  {PROPERTY_SUBTYPES.map((sub) => {
                    const selected = formData.propertySubtype === sub.code;
                    return (
                      <button
                        key={sub.code}
                        onClick={() =>
                          handleSelectTrackSubsector('property', sub.code)
                        }
                        className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#111315] text-white border-[#111315]'
                            : 'bg-[#F3F5F4]/60 hover:bg-[#F3F5F4] text-[#111315] border-black/[0.06]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span>{sub.labelId}</span>
                          <span
                            className={`font-mono text-[10px] px-2 py-0.5 rounded-full ${
                              selected
                                ? 'bg-white/15 text-[#22C55E]'
                                : 'bg-white text-[#111315]'
                            }`}
                          >
                            Cap ~{sub.benchmarkCapRatePct}%
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {NON_PROPERTY_SECTORS.map((sec) => {
                    const selected = formData.businessSector === sec.code;
                    return (
                      <button
                        key={sec.code}
                        onClick={() =>
                          handleSelectTrackSubsector('non_property', sec.code)
                        }
                        className={`p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#111315] text-white border-[#111315]'
                            : 'bg-[#F3F5F4]/60 hover:bg-[#F3F5F4] text-[#111315] border-black/[0.06]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-semibold">
                          {renderSectorIcon(sec.iconName)}
                          <span className="truncate">
                            {sec.labelId.split(' ')[0].replace(/[,;]+$/, '')}
                          </span>
                        </div>
                        <div
                          className={`text-[10px] font-mono mt-1 ${
                            selected ? 'text-[#22C55E]' : 'text-[#6B7280]'
                          }`}
                        >
                          EBITDA ~{sec.benchmarkMarginPct}%
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid lg:grid-cols-12 gap-4 items-start">
              {/* Left 8 Cols: Parameter Form */}
              <div className="lg:col-span-8 bento-card p-5 space-y-4">
                <div>
                  <div className="flex items-center justify-between border-b border-black/[0.06] pb-2.5 mb-3">
                    <h2 className="font-bold text-[#111315] text-xs uppercase">
                      A. Identitas Proyek & Entitas Pemohon
                    </h2>
                    <span className="text-[11px] font-mono text-[#6B7280]">
                      Kapasitas:{' '}
                      <strong className="text-[#111315]">
                        {formData.proposerCapacity}
                      </strong>
                    </span>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold uppercase text-[#6B7280] mb-1">
                        Judul Proyek Proposal
                      </label>
                      <input
                        type="text"
                        value={formData.projectTitle}
                        onChange={(e) =>
                          updateActiveProposal({ projectTitle: e.target.value })
                        }
                        className="w-full h-9 px-3 rounded-md border border-black/15 text-xs font-semibold text-[#111315] focus:outline-none focus:border-[#111315]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#6B7280] mb-1">
                        Bahasa Output Dokumen
                      </label>
                      <select
                        value={formData.language}
                        onChange={(e) =>
                          updateActiveProposal({
                            language: e.target.value as DocumentLanguage,
                          })
                        }
                        className="w-full h-9 px-3 rounded-md border border-black/15 text-xs font-semibold text-[#111315] bg-white focus:outline-none focus:border-[#111315] cursor-pointer"
                      >
                        <option value="id">Indonesia (ID)</option>
                        <option value="en">Inggris (EN)</option>
                        <option value="bilingual">Bilingual (ID + EN)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#6B7280] mb-1">
                        Perusahaan Pengaju
                      </label>
                      <input
                        type="text"
                        value={formData.applicantCompany}
                        onChange={(e) =>
                          updateActiveProposal({
                            applicantCompany: e.target.value,
                          })
                        }
                        className="w-full h-9 px-3 rounded-md border border-black/15 text-xs text-[#111315] focus:outline-none focus:border-[#111315]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#6B7280] mb-1">
                        Penanggung Jawab (PIC)
                      </label>
                      <input
                        type="text"
                        value={formData.applicantPic}
                        onChange={(e) =>
                          updateActiveProposal({ applicantPic: e.target.value })
                        }
                        className="w-full h-9 px-3 rounded-md border border-black/15 text-xs text-[#111315] focus:outline-none focus:border-[#111315]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#6B7280] mb-1">
                        Kota / Yurisdiksi Lokasi
                      </label>
                      <input
                        type="text"
                        value={formData.locationCity}
                        onChange={(e) =>
                          updateActiveProposal({ locationCity: e.target.value })
                        }
                        className="w-full h-9 px-3 rounded-md border border-black/15 text-xs text-[#111315] focus:outline-none focus:border-[#111315]"
                      />
                    </div>
                  </div>
                </div>

                {/* Section B: Financial Parameters */}
                <div className="pt-2">
                  <div className="flex items-center justify-between border-b border-black/[0.06] pb-2.5 mb-3">
                    <h2 className="font-bold text-[#111315] text-xs uppercase">
                      B. Parameter Kuantitatif & Struktur Modal (Kalkulator 2 Mode)
                    </h2>
                    <span className="text-[11px] font-mono font-semibold text-[#111315] tabular-nums">
                      Total Proyek:{' '}
                      {formatIdrCompact(financial.totalProjectValueIdr)} (
                      {financial.assignedTierLabel})
                    </span>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-3 tabular-nums">
                    {formData.track === 'property' ? (
                      <>
                        <div>
                          <label className="block text-[11px] font-semibold uppercase text-[#6B7280] mb-1">
                            Luas Lahan (m²)
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={formatThousandDots(formData.landAreaSqm)}
                            onChange={(e) =>
                              updateActiveProposal({
                                landAreaSqm: parseThousandDots(e.target.value),
                              })
                            }
                            className="w-full h-9 px-3 rounded-md border border-black/15 text-xs font-mono text-[#111315] focus:outline-none focus:border-[#111315]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold uppercase text-[#6B7280] mb-1">
                            Luas Bangunan GFA (m²)
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={formatThousandDots(formData.buildingAreaSqm)}
                            onChange={(e) =>
                              updateActiveProposal({
                                buildingAreaSqm: parseThousandDots(
                                  e.target.value
                                ),
                              })
                            }
                            className="w-full h-9 px-3 rounded-md border border-black/15 text-xs font-mono text-[#111315] focus:outline-none focus:border-[#111315]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold uppercase text-[#6B7280] mb-1">
                            Durasi Proyeksi (Tahun)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={15}
                            value={formData.projectDurationYears}
                            onChange={(e) =>
                              updateActiveProposal({
                                projectDurationYears: Number(e.target.value),
                              })
                            }
                            className="w-full h-9 px-3 rounded-md border border-black/15 text-xs font-mono text-[#111315] focus:outline-none focus:border-[#111315]"
                          />
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <label className="block text-[11px] font-semibold uppercase text-[#6B7280] mb-1">
                            Durasi Proyeksi (Tahun)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={15}
                            value={formData.projectDurationYears}
                            onChange={(e) =>
                              updateActiveProposal({
                                projectDurationYears: Number(e.target.value),
                              })
                            }
                            className="w-full h-9 px-3 rounded-md border border-black/15 text-xs font-mono text-[#111315] focus:outline-none focus:border-[#111315]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold uppercase text-[#6B7280] mb-1">
                            Pertumbuhan Tahunan (%/Thn)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={formData.annualGrowthRatePct}
                            onChange={(e) =>
                              updateActiveProposal({
                                annualGrowthRatePct: Number(e.target.value),
                              })
                            }
                            className="w-full h-9 px-3 rounded-md border border-black/15 text-xs font-mono text-[#111315] focus:outline-none focus:border-[#111315]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold uppercase text-[#6B7280] mb-1">
                            Benchmark Sektor Aktif
                          </label>
                          <div className="w-full h-9 px-3 rounded-md border border-black/10 bg-[#F3F5F4] text-xs font-mono font-semibold text-[#111315] flex items-center justify-between">
                            <span>{financial.benchmarkLabel}</span>
                            <span className="text-[10px] text-emerald-700">
                              WACC {financial.discountRatePct}%
                            </span>
                          </div>
                        </div>
                      </>
                    )}

                    <div>
                      <div className="flex items-baseline justify-between mb-1">
                        <label className="text-[11px] font-semibold uppercase text-[#6B7280]">
                          Belanja Modal / CAPEX
                        </label>
                        <span className="text-[10px] font-mono font-semibold text-[#111315]">
                          {formatIdrCompact(formData.totalCapexIdr)}
                        </span>
                      </div>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formatThousandDots(formData.totalCapexIdr)}
                        onChange={(e) =>
                          updateActiveProposal({
                            totalCapexIdr: parseThousandDots(e.target.value),
                          })
                        }
                        className="w-full h-9 px-3 rounded-md border border-black/15 text-xs font-mono text-[#111315] focus:outline-none focus:border-[#111315]"
                      />
                    </div>

                    <div>
                      <div className="flex items-baseline justify-between mb-1">
                        <label className="text-[11px] font-semibold uppercase text-[#6B7280]">
                          Modal Kerja Awal
                        </label>
                        <span className="text-[10px] font-mono font-medium text-[#6B7280]">
                          {formatIdrCompact(formData.workingCapitalOpexIdr)}
                        </span>
                      </div>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formatThousandDots(
                          formData.workingCapitalOpexIdr
                        )}
                        onChange={(e) =>
                          updateActiveProposal({
                            workingCapitalOpexIdr: parseThousandDots(
                              e.target.value
                            ),
                          })
                        }
                        className="w-full h-9 px-3 rounded-md border border-black/15 text-xs font-mono text-[#111315] focus:outline-none focus:border-[#111315]"
                      />
                    </div>

                    <div>
                      <div className="flex items-baseline justify-between mb-1">
                        <label className="text-[11px] font-semibold uppercase text-[#6B7280]">
                          Dana Investor Dicari
                        </label>
                        <span className="text-[10px] font-mono font-semibold text-[#F97316]">
                          {formatIdrCompact(formData.fundingAskIdr)}
                        </span>
                      </div>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formatThousandDots(formData.fundingAskIdr)}
                        onChange={(e) =>
                          updateActiveProposal({
                            fundingAskIdr: parseThousandDots(e.target.value),
                          })
                        }
                        className="w-full h-9 px-3 rounded-md border border-black/15 text-xs font-mono text-[#111315] focus:outline-none focus:border-[#111315]"
                      />
                    </div>

                    <div>
                      <div className="flex items-baseline justify-between mb-1">
                        <label className="text-[11px] font-semibold uppercase text-[#6B7280]">
                          Pendapatan Tahun 1
                        </label>
                        <span className="text-[10px] font-mono font-semibold text-emerald-700">
                          {formatIdrCompact(formData.projectedAnnualRevenueIdr)}
                        </span>
                      </div>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formatThousandDots(
                          formData.projectedAnnualRevenueIdr
                        )}
                        onChange={(e) =>
                          updateActiveProposal({
                            projectedAnnualRevenueIdr: parseThousandDots(
                              e.target.value
                            ),
                          })
                        }
                        className="w-full h-9 px-3 rounded-md border border-black/15 text-xs font-mono text-[#111315] focus:outline-none focus:border-[#111315]"
                      />
                    </div>

                    <div>
                      <div className="flex items-baseline justify-between mb-1">
                        <label className="text-[11px] font-semibold uppercase text-[#6B7280]">
                          Beban OPEX Tahunan
                        </label>
                        <span className="text-[10px] font-mono text-[#6B7280]">
                          {formatIdrCompact(formData.annualOperatingCostIdr)}
                        </span>
                      </div>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formatThousandDots(
                          formData.annualOperatingCostIdr
                        )}
                        onChange={(e) =>
                          updateActiveProposal({
                            annualOperatingCostIdr: parseThousandDots(
                              e.target.value
                            ),
                          })
                        }
                        className="w-full h-9 px-3 rounded-md border border-black/15 text-xs font-mono text-[#111315] focus:outline-none focus:border-[#111315]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#6B7280] mb-1">
                        Ekuitas Ditawarkan (%)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={95}
                        value={formData.equityOfferedPct}
                        onChange={(e) =>
                          updateActiveProposal({
                            equityOfferedPct: Number(e.target.value),
                          })
                        }
                        className="w-full h-9 px-3 rounded-md border border-black/15 text-xs font-mono text-[#111315] focus:outline-none focus:border-[#111315]"
                      />
                    </div>
                  </div>
                </div>

                {/* Section C: Qualitative Inputs */}
                <div className="pt-2">
                  <div className="border-b border-black/[0.06] pb-2.5 mb-3">
                    <h2 className="font-bold text-[#111315] text-xs uppercase">
                      C. Ringkasan Tesis Investasi, Alokasi Dana & Agunan
                    </h2>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold uppercase text-[#6B7280] mb-1">
                        Proposisi Nilai Utama (Unique Value Proposition)
                      </label>
                      <textarea
                        rows={2}
                        value={formData.uniqueValueProposition}
                        onChange={(e) =>
                          updateActiveProposal({
                            uniqueValueProposition: e.target.value,
                          })
                        }
                        className="w-full p-2.5 rounded-md border border-black/15 text-xs text-[#111315] leading-relaxed focus:outline-none focus:border-[#111315]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#6B7280] mb-1">
                        Alokasi Penggunaan Dana (Use of Funds)
                      </label>
                      <textarea
                        rows={2}
                        value={formData.useOfFundsSummary}
                        onChange={(e) =>
                          updateActiveProposal({
                            useOfFundsSummary: e.target.value,
                          })
                        }
                        className="w-full p-2.5 rounded-md border border-black/15 text-xs text-[#111315] leading-relaxed focus:outline-none focus:border-[#111315]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#6B7280] mb-1">
                        Aset Jaminan & Mitigasi Risiko
                      </label>
                      <textarea
                        rows={2}
                        value={formData.collateralOrAssetNote}
                        onChange={(e) =>
                          updateActiveProposal({
                            collateralOrAssetNote: e.target.value,
                          })
                        }
                        className="w-full p-2.5 rounded-md border border-black/15 text-xs text-[#111315] leading-relaxed focus:outline-none focus:border-[#111315]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Right 4 Cols: Bento Layer 0 Audit & Deterministic Financial Telemetry */}
              <div className="lg:col-span-4 space-y-4">
                <div className="bento-card p-5 space-y-3">
                  <div className="flex items-center justify-between border-b border-black/[0.06] pb-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{
                          backgroundColor: layer0.passed
                            ? '#22C55E'
                            : '#EF4444',
                        }}
                      />
                      <h3 className="font-bold text-xs uppercase text-[#111315]">
                        Validasi Lapis 0 (Layer 0)
                      </h3>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#111315] text-white text-[11px] font-mono font-semibold tabular-nums">
                      {layer0.score}/100
                    </span>
                  </div>

                  {layer0.issues.length > 0 && (
                    <div className="space-y-1.5">
                      {layer0.issues.map((iss, idx) => (
                        <div
                          key={idx}
                          className="text-xs bg-red-50 p-2.5 rounded-md border border-red-200 text-red-900 font-medium"
                        >
                          {iss.message}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-2">
                    {layer0.passedRules.map((rule, idx) => (
                      <div
                        key={idx}
                        className="text-xs text-[#111315] flex items-start gap-2"
                      >
                        <span className="w-2 h-2 rounded-full bg-[#22C55E] shrink-0 mt-1.5" />
                        <span>{rule}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bento-card p-5 space-y-3.5 tabular-nums">
                  <div className="flex items-center justify-between border-b border-black/[0.06] pb-3">
                    <div>
                      <div className="text-[10px] font-mono font-medium uppercase text-[#6B7280]">
                        KALKULATOR DETERMINISTIK
                      </div>
                      <h3 className="text-xs font-bold text-[#111315]">
                        Mode:{' '}
                        {formData.track === 'property'
                          ? 'Properti (Jalur A)'
                          : 'Bisnis (Jalur B)'}
                      </h3>
                    </div>
                    <span className="text-[11px] font-mono font-medium bg-[#111315] px-2.5 py-0.5 rounded-full text-white">
                      {financial.verificationCode}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="bg-[#F3F5F4] p-3 rounded-xl">
                      <div className="text-[10px] font-semibold uppercase text-[#6B7280]">
                        {formData.track === 'property'
                          ? 'NOI Properti Thn 1'
                          : 'EBITDA Bisnis Thn 1'}
                      </div>
                      <div className="font-display text-base font-bold text-[#111315] mt-0.5">
                        {formatIdrShortM(financial.year1NoiOrEbitdaIdr)}
                      </div>
                      <div
                        className={`text-[11px] font-semibold ${
                          financial.year1NoiOrEbitdaIdr > 0
                            ? 'text-emerald-700'
                            : 'text-rose-700'
                        }`}
                      >
                        Margin {financial.ebitdaMarginPct}%
                      </div>
                    </div>
                    <div className="bg-[#F3F5F4] p-3 rounded-xl">
                      <div className="text-[10px] font-semibold uppercase text-[#6B7280]">
                        IRR & ROI ({formData.projectDurationYears} Thn)
                      </div>
                      <div className="font-display text-base font-bold text-[#111315] mt-0.5">
                        IRR {financial.irrLabel}
                      </div>
                      <div className="text-[11px] text-[#6B7280]">
                        Total ROI {financial.roiPct}%
                      </div>
                    </div>
                    <div className="bg-[#F3F5F4] p-3 rounded-xl">
                      <div className="text-[10px] font-semibold uppercase text-[#6B7280]">
                        Net Present Value
                      </div>
                      <div
                        className={`font-display text-base font-bold mt-0.5 ${
                          financial.npvIdr >= 0
                            ? 'text-[#111315]'
                            : 'text-rose-700'
                        }`}
                      >
                        {formatIdrShortM(financial.npvIdr)}
                      </div>
                      <div className="text-[11px] text-[#6B7280]">
                        Payback: {financial.paybackLabelId}
                      </div>
                    </div>
                    <div className="bg-[#F3F5F4] p-3 rounded-xl">
                      <div className="text-[10px] font-semibold uppercase text-[#6B7280]">
                        {formData.track === 'property'
                          ? 'Property Cap Rate'
                          : 'EBITDA Margin vs Benchmark'}
                      </div>
                      <div className="font-display text-base font-bold text-[#F97316] mt-0.5">
                        {formData.track === 'property'
                          ? `${financial.capRatePct}% p.a.`
                          : `${financial.ebitdaMarginPct}% vs ~${financial.benchmarkRatePct}%`}
                      </div>
                      <div className="text-[11px] text-[#6B7280] line-clamp-1">
                        {formData.track === 'property'
                          ? financial.benchmarkLabel
                          : `Valuasi ${formatIdrShortM(
                              financial.impliedValuationIdr
                            )}`}
                      </div>
                    </div>
                  </div>

                  <button
                    disabled={!layer0.passed}
                    onClick={() => setActiveMenu('wizard_preview')}
                    className={`w-full h-10 px-4 rounded-md font-semibold text-xs flex items-center justify-center gap-2 transition-colors ${
                      layer0.passed
                        ? 'bg-[#111315] hover:bg-[#23272B] text-white cursor-pointer'
                        : 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
                    }`}
                  >
                    <span>Proses Dual-AI & Buka Live Preview</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </main>
        )}

        {/* ================================================================ */}
        {/* VIEW 4: LIVE PREVIEW & EKSPOR 4 FILE FISIK                       */}
        {/* ================================================================ */}
        {activeMenu === 'wizard_preview' && (
          <main className="flex-1 px-5 sm:px-7 py-4 space-y-4 max-w-[1400px] w-full mx-auto">
            {/* Unified Compact Header & Export Action Toolbar */}
            <div className="bento-card p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] pb-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-medium ${
                        dualAi.verification.overallPassed
                          ? 'bg-[#111315] text-white'
                          : 'bg-amber-100 border border-amber-300 text-amber-950'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{
                          backgroundColor: dualAi.verification.overallPassed
                            ? '#22C55E'
                            : '#F97316',
                        }}
                      />
                      RED-TEAM AUDIT ({dualAi.verification.overallScore}/100)
                    </span>
                    {!proposals.some((p) => p.id === formData.id) && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-300 text-amber-900 font-mono text-[10px] font-semibold uppercase">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#F97316]" />
                        MODE SIMULASI / TEST CASE
                      </span>
                    )}
                    <span className="text-neutral-300">|</span>
                    <span className="text-[#111315] font-semibold tabular-nums">
                      Kode: {financial.verificationCode}
                    </span>
                    <span className="text-neutral-300 hidden sm:inline">|</span>
                    <span className="text-[#6B7280] hidden sm:inline tabular-nums">
                      {financial.integrityHash}
                    </span>
                  </div>
                  <h1 className="font-display text-base sm:text-lg font-bold text-[#111315] truncate mt-1">
                    {formData.projectTitle}
                  </h1>
                </div>

                {/* Segmented Language & License Toggles */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center bg-[#F3F5F4] p-0.5 rounded-md border border-black/[0.06]">
                    <Globe className="w-3.5 h-3.5 text-[#111315] ml-2 mr-1" />
                    {(
                      [
                        { code: 'id', label: 'ID' },
                        { code: 'en', label: 'EN' },
                        { code: 'bilingual', label: 'Bilingual' },
                      ] as const
                    ).map((l) => (
                      <button
                        key={l.code}
                        onClick={() => updateActiveProposal({ language: l.code })}
                        className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                          formData.language === l.code
                            ? 'bg-[#111315] text-white'
                            : 'text-[#6B7280] hover:text-[#111315]'
                        }`}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>

                  <div className="inline-flex items-center bg-[#F3F5F4] p-0.5 rounded-md border border-black/[0.06]">
                    <button
                      onClick={() =>
                        updateActiveProposal({ licenseMode: 'watermark' })
                      }
                      className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                        formData.licenseMode === 'watermark'
                          ? 'bg-[#111315] text-white'
                          : 'text-[#6B7280] hover:text-[#111315]'
                      }`}
                    >
                      <span className="w-2 h-2 rounded-full bg-[#F97316]" />
                      <span>Watermark</span>
                    </button>
                    <button
                      onClick={() =>
                        updateActiveProposal({ licenseMode: 'white_label' })
                      }
                      className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                        formData.licenseMode === 'white_label'
                          ? 'bg-[#111315] text-white'
                          : 'text-[#6B7280] hover:text-[#111315]'
                      }`}
                    >
                      <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
                      <span>White-Label</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Second Row: Functional Color-Coded Real File Export Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-[#6B7280]">
                  <span className="text-[11px] font-mono font-medium uppercase text-[#111315]">
                    EKSPOR FISIK:
                  </span>
                  <span className="hidden md:inline">
                    Bahasa{' '}
                    <strong className="text-[#111315]">
                      {formatLanguageLabel(formData.language)}
                    </strong>{' '}
                    • Lisensi{' '}
                    <strong
                      className={
                        formData.licenseMode === 'watermark'
                          ? 'text-[#F97316]'
                          : 'text-emerald-700'
                      }
                    >
                      {formatLicenseLabel(formData.licenseMode)}
                    </strong>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => triggerRealExport('docx')}
                    disabled={isExporting !== null}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-white hover:bg-blue-50/70 text-[#111315] border border-black/15 hover:border-blue-400 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-blue-600" />
                    <span>Teaser (.docx)</span>
                  </button>

                  <button
                    onClick={() => triggerRealExport('pptx')}
                    disabled={isExporting !== null}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-white hover:bg-orange-50/70 text-[#111315] border border-black/15 hover:border-orange-400 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Presentation className="w-3.5 h-3.5 text-[#F97316]" />
                    <span>Pitch Deck (.pptx)</span>
                  </button>

                  <button
                    onClick={() => triggerRealExport('pdf')}
                    disabled={isExporting !== null}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-white hover:bg-red-50/70 text-[#111315] border border-black/15 hover:border-red-400 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#EF4444]" />
                    <span>Proposal (.pdf)</span>
                  </button>

                  <button
                    onClick={() => triggerRealExport('png')}
                    disabled={isExporting !== null}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-white hover:bg-emerald-50/70 text-[#111315] border border-black/15 hover:border-emerald-400 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-[#22C55E]" />
                    <span>Poster 4:5 (.png)</span>
                  </button>

                  <button
                    onClick={() => triggerRealExport('all')}
                    disabled={isExporting !== null}
                    className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-md bg-[#111315] hover:bg-[#23272B] text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>
                      {isExporting === 'all'
                        ? 'Men-generate...'
                        : 'Unduh Semua (4 File)'}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Main Preview Workspace Grid */}
            <div className="grid lg:grid-cols-12 gap-4 items-start">
              {/* Left 8 Cols: Document Preview Container */}
              <div className="lg:col-span-8 bento-card overflow-hidden">
                {/* Single-Row Horizontal Underline Tabs */}
                <div className="flex items-center border-b border-black/[0.06] bg-[#F3F5F4]/60 px-4 overflow-x-auto whitespace-nowrap">
                  {[
                    { id: 'teaser', label: '01. Investment Teaser (DOCX/PDF)' },
                    { id: 'termsheet', label: '02. Draft Term Sheet' },
                    { id: 'pitchdeck', label: '03. Standard Pitch Deck (PPTX)' },
                    { id: 'poster', label: '04. Digital Poster 4:5 + QR' },
                  ].map((t) => {
                    const active = activeTab === t.id;
                    return (
                      <button
                        key={t.id}
                        onClick={() => setActiveTab(t.id as PreviewTab)}
                        className={`px-3.5 py-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer shrink-0 ${
                          active
                            ? 'border-[#111315] text-[#111315] bg-white'
                            : 'border-transparent text-[#6B7280] hover:text-[#111315]'
                        }`}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>

                {/* Document Canvas Surface */}
                <div
                  className={`relative p-5 sm:p-6 min-h-[520px] overflow-hidden ${
                    formData.licenseMode === 'watermark'
                      ? 'watermark-diagonal'
                      : ''
                  }`}
                >
                  {/* High-Contrast License Status Alert Banner */}
                  {formData.licenseMode === 'watermark' ? (
                    <div className="relative z-10 mb-5 px-3.5 py-2.5 rounded-md bg-orange-50 border border-orange-300 border-l-4 border-l-[#F97316] text-orange-950 text-xs flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-[#F97316] text-white font-mono text-[10px] font-semibold uppercase shrink-0">
                          WATERMARK AKTIF
                        </span>
                        <span className="font-medium">
                          Header & tanda air diagonal{' '}
                          <strong>
                            {APP_CONFIG.appName} ({APP_CONFIG.companyName})
                          </strong>{' '}
                          tercetak pada seluruh dokumen.
                        </span>
                      </div>
                      <button
                        onClick={() =>
                          updateActiveProposal({ licenseMode: 'white_label' })
                        }
                        className="text-xs font-semibold text-orange-900 hover:text-orange-950 underline cursor-pointer shrink-0"
                      >
                        Beralih ke White-Label →
                      </button>
                    </div>
                  ) : (
                    <div className="relative z-10 mb-5 px-3.5 py-2.5 rounded-md bg-emerald-50 border border-emerald-300 border-l-4 border-l-[#22C55E] text-emerald-950 text-xs flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-700 text-white font-mono text-[10px] font-semibold uppercase shrink-0">
                          WHITE-LABEL AKTIF
                        </span>
                        <span className="font-medium">
                          Tanda air platform dihapus — menggunakan identitas eksklusif{' '}
                          <strong>{formData.applicantCompany}</strong>
                          {formData.companyLogoDataUrl
                            ? ' + Logo Perusahaan.'
                            : '.'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          onClick={() => {
                            setModul0Step(4);
                            setActiveMenu('create_modul0');
                          }}
                          className="text-xs font-semibold text-[#111315] underline cursor-pointer"
                        >
                          {formData.companyLogoDataUrl
                            ? 'Ganti Logo'
                            : '+ Upload Logo'}
                        </button>
                        <button
                          onClick={() =>
                            updateActiveProposal({ licenseMode: 'watermark' })
                          }
                          className="text-xs font-semibold text-emerald-900 hover:text-emerald-950 underline cursor-pointer"
                        >
                          Kembali ke Watermark
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Visible Diagonal Text Watermark Stamp Overlay on Paper Preview */}
                  {formData.licenseMode === 'watermark' &&
                    (activeTab === 'teaser' || activeTab === 'termsheet') && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none select-none absolute inset-0 flex flex-col items-center justify-around py-16 overflow-hidden z-0"
                      >
                        <span className="-rotate-[24deg] text-xl sm:text-2xl font-mono font-bold tracking-[0.15em] text-orange-900/[0.11] whitespace-nowrap border-y border-orange-900/[0.11] py-1 px-6">
                          MESIN PROPOSAL • BY VDE CORPORA • WATERMARK
                        </span>
                        <span className="-rotate-[24deg] text-xl sm:text-2xl font-mono font-bold tracking-[0.15em] text-orange-900/[0.11] whitespace-nowrap border-y border-orange-900/[0.11] py-1 px-6">
                          {financial.verificationCode} • VERIFIED DOCUMENT
                        </span>
                      </div>
                    )}

                  {/* TAB 1: INVESTMENT TEASER PREVIEW */}
                  {activeTab === 'teaser' && (
                    <div className="relative z-10 space-y-5">
                      <div className="border-b-2 border-[#1A1918] pb-3.5 flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          {formData.licenseMode === 'white_label' &&
                          formData.companyLogoDataUrl ? (
                            <img
                              src={formData.companyLogoDataUrl}
                              alt="Logo White-Label"
                              className="h-12 w-auto max-w-[110px] object-contain border border-[#1A1918]/15 p-1 rounded bg-white shrink-0"
                            />
                          ) : (
                            <img
                              src="/vde-logo.jpg"
                              alt="Logo Resmi VDE Corpora"
                              className="w-11 h-11 rounded-lg object-cover border border-[#1A1918]/15 shrink-0"
                            />
                          )}
                          <div>
                            <div className="text-[11px] font-mono font-medium uppercase text-[#F97316]">
                              {formData.licenseMode === 'watermark'
                                ? `${APP_CONFIG.appName.toUpperCase()} (${APP_CONFIG.companyName.toUpperCase()}) • VERIFIED INVESTMENT TEASER`
                                : `${formData.applicantCompany.toUpperCase()} • EXECUTIVE INVESTMENT MEMORANDUM`}
                            </div>
                            <h2 className="font-display text-lg sm:text-xl font-bold text-[#111315] mt-0.5">
                              {formData.projectTitle}
                            </h2>
                            <p className="text-xs text-[#6B7280] mt-1">
                              Pemohon:{' '}
                              <strong className="text-[#111315]">
                                {formData.applicantCompany}
                              </strong>{' '}
                              (PIC: {formData.applicantPic} •{' '}
                              {formData.proposerCapacity}) • Lokasi:{' '}
                              <strong className="text-[#111315]">
                                {formData.locationCity}
                              </strong>
                            </p>
                          </div>
                        </div>
                        <div className="text-right font-mono text-xs bg-[#F3F5F4] px-3 py-1.5 rounded-md tabular-nums">
                          <div className="font-semibold text-[#111315]">
                            {financial.verificationCode}
                          </div>
                          <div className="text-[10px] text-[#6B7280]">
                            {financial.integrityHash}
                          </div>
                        </div>
                      </div>

                      {/* Section 1 */}
                      <div className="space-y-2.5">
                        <h3 className="text-xs font-bold text-[#111315] uppercase border-l-2 border-[#F97316] pl-2">
                          {dualAi.narrative.executiveSummary.title}
                        </h3>
                        <div className="space-y-2.5">
                          {dualAi.narrative.executiveSummary.paragraphs.map(
                            (p, idx) => renderFormattedParagraph(p, idx)
                          )}
                        </div>
                        <ul className="list-disc list-inside text-xs text-[#111315] font-medium space-y-1 pt-1 bg-[#F3F5F4]/80 p-3 rounded-md">
                          {dualAi.narrative.executiveSummary.bulletPoints.map(
                            (b, idx) => (
                              <li key={idx}>{b}</li>
                            )
                          )}
                        </ul>
                      </div>

                      {/* Section 2 */}
                      <div className="space-y-2.5">
                        <h3 className="text-xs font-bold text-[#111315] uppercase border-l-2 border-[#F97316] pl-2">
                          {dualAi.narrative.marketAndSectorOpportunity.title}
                        </h3>
                        <div className="space-y-2.5">
                          {dualAi.narrative.marketAndSectorOpportunity.paragraphs.map(
                            (p, idx) => renderFormattedParagraph(p, idx)
                          )}
                        </div>
                      </div>

                      {/* Section 3: 5-Year Cashflow Table */}
                      <div className="space-y-2.5">
                        <h3 className="text-xs font-bold text-[#111315] uppercase border-l-2 border-[#F97316] pl-2">
                          {
                            dualAi.narrative.financialAndInvestmentStructure
                              .title
                          }
                        </h3>
                        <div className="overflow-x-auto rounded-md border border-black/[0.08]">
                          <table className="w-full text-left border-collapse text-xs tabular-nums">
                            <thead>
                              <tr className="bg-[#111315] text-white">
                                <th className="py-2.5 px-3 font-semibold">
                                  Tahun
                                </th>
                                <th className="py-2.5 px-3 font-semibold">
                                  Pendapatan
                                </th>
                                <th className="py-2.5 px-3 font-semibold">
                                  Beban OPEX
                                </th>
                                <th className="py-2.5 px-3 font-semibold">
                                  NOI / EBITDA
                                </th>
                                <th className="py-2.5 px-3 font-semibold">
                                  Arus Kas Bersih
                                </th>
                                <th className="py-2.5 px-3 font-semibold">
                                  Kumulatif
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-black/[0.06]">
                              {financial.cashflowTable.map((row, idx) => (
                                <tr
                                  key={row.year}
                                  className={
                                    idx % 2 === 0
                                      ? 'bg-white'
                                      : 'bg-[#F3F5F4]/60'
                                  }
                                >
                                  <td className="py-2.5 px-3 font-semibold text-[#111315]">
                                    Tahun {row.year}
                                  </td>
                                  <td className="py-2.5 px-3 font-mono text-[#111315]">
                                    {formatIdrCompact(row.revenueIdr)}
                                  </td>
                                  <td className="py-2.5 px-3 font-mono text-[#6B7280]">
                                    {formatIdrCompact(row.opexIdr)}
                                  </td>
                                  <td className="py-2.5 px-3 font-mono font-semibold text-[#111315]">
                                    {formatIdrCompact(row.noiOrEbitdaIdr)}
                                  </td>
                                  <td className="py-2.5 px-3 font-mono text-emerald-700 font-semibold">
                                    {formatIdrCompact(row.netCashflowIdr)}
                                  </td>
                                  <td
                                    className={`py-2.5 px-3 font-mono font-semibold ${
                                      row.cumulativeCashflowIdr >= 0
                                        ? 'text-emerald-700'
                                        : 'text-red-700'
                                    }`}
                                  >
                                    {formatIdrCompact(
                                      row.cumulativeCashflowIdr
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: DRAFT TERM SHEET PREVIEW */}
                  {activeTab === 'termsheet' && (
                    <div className="relative z-10 space-y-4">
                      <div className="border-b-2 border-[#111315] pb-2.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          {formData.licenseMode === 'white_label' &&
                            formData.companyLogoDataUrl && (
                              <img
                                src={formData.companyLogoDataUrl}
                                alt="Logo White-Label"
                                className="h-10 w-auto max-w-[96px] object-contain border border-black/10 p-1 rounded bg-white"
                              />
                            )}
                          <div>
                            <span className="text-[11px] font-mono font-medium text-[#F97316] uppercase">
                              DOKUMEN KLAUSUL INVESTASI TERVERIFIKASI
                            </span>
                            <h2 className="font-display text-base sm:text-lg font-bold text-[#111315]">
                              Draft Term Sheet — {formData.projectTitle}
                            </h2>
                          </div>
                        </div>
                      </div>

                      <div className="overflow-hidden rounded-md border border-black/[0.08]">
                        <table className="w-full text-left border-collapse text-xs tabular-nums">
                          <thead>
                            <tr className="bg-[#111315] text-white">
                              <th className="py-2.5 px-3.5 w-1/3 font-semibold">
                                Parameter / Klausul Investasi
                              </th>
                              <th className="py-2.5 px-3.5 font-semibold">
                                Ketentuan Terverifikasi
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-black/[0.06]">
                            {dualAi.narrative.termSheetClauses.map(
                              (clause, idx) => (
                                <tr
                                  key={idx}
                                  className={
                                    idx % 2 === 0
                                      ? 'bg-white'
                                      : 'bg-[#F3F5F4]/60'
                                  }
                                >
                                  <td className="py-2.5 px-3.5 font-semibold text-[#111315]">
                                    {clause.label}
                                  </td>
                                  <td className="py-2.5 px-3.5 text-[#111315] whitespace-pre-line">
                                    {clause.value}
                                  </td>
                                </tr>
                              )
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: STANDARD PITCH DECK SLIDE PREVIEW (SLIDES 01 - 05) */}
                  {activeTab === 'pitchdeck' && (
                    <div className="relative z-10 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-mono font-medium uppercase text-[#F97316]">
                            16:9 EXECUTIVE PRESENTATION DECK (5 SLIDE)
                          </span>
                          <h2 className="text-sm font-bold text-[#111315]">
                            Pratinjau Standard Pitch Deck (.PPTX)
                          </h2>
                        </div>
                        <div className="flex items-center gap-1">
                          {[0, 1, 2, 3, 4].map((idx) => (
                            <button
                              key={idx}
                              onClick={() => setActiveSlideIdx(idx)}
                              className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold cursor-pointer tabular-nums ${
                                activeSlideIdx === idx
                                  ? 'bg-[#111315] text-white'
                                  : 'bg-[#F3F5F4] text-[#6B7280] hover:text-[#111315]'
                              }`}
                            >
                              0{idx + 1}
                            </button>
                          ))}
                        </div>
                      </div>

                      {activeSlideIdx < 4 ? (
                        (() => {
                          const currentSlide =
                            dualAi.narrative.pitchDeckSlides[activeSlideIdx] ||
                            dualAi.narrative.pitchDeckSlides[0];
                          return (
                            <div className="aspect-video rounded-xl bg-[#111315] text-white p-5 sm:p-6 flex flex-col justify-between relative overflow-hidden">
                              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#22C55E] via-[#F97316] to-[#EF4444]" />

                              {formData.licenseMode === 'watermark' && (
                                <div
                                  aria-hidden="true"
                                  className="pointer-events-none select-none absolute inset-0 flex items-center justify-center"
                                >
                                  <span className="-rotate-[20deg] text-lg sm:text-xl font-mono font-bold tracking-widest text-white/10 border-y border-white/10 py-1 px-4">
                                    MESIN PROPOSAL • VDE CORPORA WATERMARK
                                  </span>
                                </div>
                              )}

                              <div className="flex items-start justify-between gap-3 relative z-10">
                                <div className="space-y-1">
                                  <div className="text-[10px] font-mono font-medium uppercase tracking-wider text-[#22C55E]">
                                    {formData.licenseMode === 'watermark'
                                      ? `${APP_CONFIG.appName.toUpperCase()} • WATERMARK EDITION • SLIDE 0${currentSlide.slideNumber} / 05`
                                      : `${formData.applicantCompany.toUpperCase()} • WHITE-LABEL DECK • SLIDE 0${currentSlide.slideNumber} / 05`}
                                  </div>
                                  <h3 className="font-display text-lg sm:text-xl font-bold text-white">
                                    {currentSlide.title}
                                  </h3>
                                  <p className="text-xs text-neutral-300">
                                    {currentSlide.subtitle}
                                  </p>
                                </div>
                                {formData.licenseMode === 'white_label' &&
                                  formData.companyLogoDataUrl && (
                                    <img
                                      src={formData.companyLogoDataUrl}
                                      alt="Logo White-Label"
                                      className="h-9 w-auto max-w-[90px] object-contain bg-white p-1 rounded"
                                    />
                                  )}
                              </div>

                              <div className="grid grid-cols-3 gap-2.5 my-3 tabular-nums relative z-10">
                                {currentSlide.keyMetrics.map((m, idx) => (
                                  <div
                                    key={idx}
                                    className="bg-white/[0.06] border border-white/10 rounded-xl p-3"
                                  >
                                    <div className="text-[10px] uppercase font-semibold text-neutral-400">
                                      {m.label}
                                    </div>
                                    <div className="font-display text-sm sm:text-base font-bold text-[#22C55E] mt-0.5">
                                      {m.value}
                                    </div>
                                  </div>
                                ))}
                              </div>

                              <ul className="space-y-1 text-xs text-neutral-200 list-disc list-inside relative z-10">
                                {currentSlide.bullets.map((b, idx) => (
                                  <li key={idx} className="line-clamp-2">
                                    {b}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          );
                        })()
                      ) : (
                        /* Slide 05 Preview: 5-Year Financial Cashflow Table Slide */
                        <div className="aspect-video rounded-xl bg-[#F3F5F4] text-[#111315] p-5 sm:p-6 flex flex-col justify-between border border-black/10 relative overflow-hidden">
                          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#22C55E] via-[#F97316] to-[#EF4444]" />
                          <div className="space-y-1">
                            <div className="text-[10px] font-mono font-medium uppercase tracking-wider text-[#F97316]">
                              {formData.licenseMode === 'watermark'
                                ? `${APP_CONFIG.appName.toUpperCase()} • WATERMARK EDITION • SLIDE 05 / 05`
                                : `${formData.applicantCompany.toUpperCase()} • WHITE-LABEL DECK • SLIDE 05 / 05`}
                            </div>
                            <h3 className="font-display text-base sm:text-lg font-bold text-[#111315]">
                              Tabel Proyeksi Arus Kas 5 Tahun (Terverifikasi AI)
                            </h3>
                          </div>

                          <div className="overflow-x-auto border border-black/10 rounded-md my-2">
                            <table className="w-full text-left border-collapse text-[11px] tabular-nums">
                              <thead>
                                <tr className="bg-[#111315] text-white">
                                  <th className="py-1.5 px-2">Tahun</th>
                                  <th className="py-1.5 px-2">Pendapatan</th>
                                  <th className="py-1.5 px-2">Beban OPEX</th>
                                  <th className="py-1.5 px-2">NOI / EBITDA</th>
                                  <th className="py-1.5 px-2">
                                    Arus Kas Bersih
                                  </th>
                                  <th className="py-1.5 px-2">Kumulatif</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-black/[0.06] bg-white">
                                {financial.cashflowTable.map((row) => (
                                  <tr key={row.year}>
                                    <td className="py-1.5 px-2 font-semibold">
                                      Tahun {row.year}
                                    </td>
                                    <td className="py-1.5 px-2 font-mono">
                                      {formatIdrCompact(row.revenueIdr)}
                                    </td>
                                    <td className="py-1.5 px-2 font-mono">
                                      {formatIdrCompact(row.opexIdr)}
                                    </td>
                                    <td className="py-1.5 px-2 font-mono font-semibold text-[#111315]">
                                      {formatIdrCompact(row.noiOrEbitdaIdr)}
                                    </td>
                                    <td className="py-1.5 px-2 font-mono font-semibold text-emerald-700">
                                      {formatIdrCompact(row.netCashflowIdr)}
                                    </td>
                                    <td className="py-1.5 px-2 font-mono">
                                      {formatIdrCompact(
                                        row.cumulativeCashflowIdr
                                      )}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>

                          <div className="text-[10px] font-mono text-[#6B7280] flex justify-between">
                            <span>Slide 05 / 05</span>
                            <span>Hash: {financial.integrityHash}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 4: POSTER 4:5 WITH DYNAMIC QR CODE PREVIEW */}
                  {activeTab === 'poster' && (
                    <div className="relative z-10 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-mono font-medium uppercase text-[#F97316]">
                            HTML5 CANVAS ENGINE • RASIO 4:5 (1080×1350 PX)
                          </span>
                          <h2 className="text-sm font-bold text-[#111315]">
                            Poster Promosi Digital dengan QR Code Verifikasi Dinamis
                          </h2>
                        </div>
                        <button
                          onClick={() => triggerRealExport('png')}
                          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-[#111315] hover:bg-[#23272B] text-white text-xs font-semibold cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Unduh Poster (.PNG)</span>
                        </button>
                      </div>

                      <div className="flex justify-center bg-[#F3F5F4] p-4 rounded-xl border border-black/[0.06]">
                        {posterPreviewUrl ? (
                          <img
                            src={posterPreviewUrl}
                            alt="Poster Promosi 4:5 dengan QR Code"
                            className="max-h-[520px] w-auto rounded-md border border-black/15"
                          />
                        ) : (
                          <div className="text-[#6B7280] text-xs py-20">
                            Me-render kanvas poster 4:5...
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right 4 Cols: Dual-AI Red-Team Audit Checklist & Commercial Summary */}
              <div className="lg:col-span-4 space-y-4">
                <div className="bento-card p-5 space-y-3">
                  <div className="flex items-center justify-between border-b border-black/[0.06] pb-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{
                          backgroundColor: dualAi.verification.overallPassed
                            ? '#22C55E'
                            : '#F97316',
                        }}
                      />
                      <div>
                        <div className="text-[10px] font-mono font-medium uppercase text-[#6B7280]">
                          AUDIT SILANG DUAL-AI ENGINE
                        </div>
                        <h3 className="text-xs font-bold text-[#111315]">
                          Laporan AI Verifier / Red-Team
                        </h3>
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full bg-[#111315] font-mono font-semibold text-xs tabular-nums ${
                        dualAi.verification.overallPassed
                          ? 'text-[#22C55E]'
                          : 'text-[#F97316]'
                      }`}
                    >
                      {dualAi.verification.overallScore}/100
                    </span>
                  </div>

                  <p className="text-xs text-[#6B7280] leading-relaxed">
                    {dualAi.verification.summaryNote}
                  </p>

                  <div className="divide-y divide-black/[0.06] border border-black/[0.06] rounded-md">
                    {dualAi.verification.checks.map((chk) => (
                      <div
                        key={chk.id}
                        className="p-2.5 bg-white text-xs space-y-0.5 tabular-nums"
                      >
                        <div className="flex items-center justify-between font-semibold text-[#111315]">
                          <span className="flex items-center gap-2">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{
                                backgroundColor: chk.passed
                                  ? '#22C55E'
                                  : '#F97316',
                              }}
                            />
                            <span>{chk.label}</span>
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold ${
                              chk.passed
                                ? 'bg-[#F3F5F4] text-[#111315]'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {chk.passed ? 'MATCH' : 'REVIEW'}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#6B7280] font-mono pl-4">
                          {chk.verifiedValue}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* QR & License Package Summary Card */}
                <div className="bento-card p-5 space-y-3.5 tabular-nums">
                  <div className="flex items-center gap-2 border-b border-black/[0.06] pb-2.5">
                    <QrCode className="w-4 h-4 text-[#111315]" />
                    <h3 className="font-bold text-xs uppercase text-[#111315]">
                      Ringkasan Skala Harga & Lisensi
                    </h3>
                  </div>

                  <div className="divide-y divide-black/[0.06] border border-black/[0.06] rounded-md bg-[#F3F5F4]/60 text-xs">
                    <div className="px-3 py-2 flex justify-between">
                      <span className="text-[#6B7280]">Skala Proyek</span>
                      <span className="font-semibold text-[#111315]">
                        {financial.assignedTierLabel}
                      </span>
                    </div>
                    <div className="px-3 py-2 flex justify-between">
                      <span className="text-[#6B7280]">Paket Bundling MVP</span>
                      <span className="font-mono font-semibold text-[#111315]">
                        {formatIdr(financial.bundlePriceIdr)}
                      </span>
                    </div>
                    <div className="px-3 py-2 flex justify-between">
                      <span className="text-[#6B7280]">
                        Lisensi ({formatLicenseLabel(formData.licenseMode)})
                      </span>
                      <span
                        className={`font-mono font-semibold ${
                          formData.licenseMode === 'white_label'
                            ? 'text-[#F97316]'
                            : 'text-emerald-700'
                        }`}
                      >
                        {formData.licenseMode === 'white_label'
                          ? `+ ${formatIdr(financial.whiteLabelAddonIdr)}`
                          : 'Rp 0 (Termasuk)'}
                      </span>
                    </div>
                    <div className="px-3 py-2.5 bg-[#111315] text-white flex justify-between text-xs font-bold rounded-b-md">
                      <span>Total Estimasi</span>
                      <span className="font-mono text-sm text-[#22C55E]">
                        {formatIdr(
                          financial.bundlePriceIdr +
                            (formData.licenseMode === 'white_label'
                              ? financial.whiteLabelAddonIdr
                              : 0)
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setActiveMenu('create_modul0')}
                      className="h-8 px-2.5 rounded-md border border-black/15 bg-white hover:bg-[#F3F5F4] text-[#111315] font-semibold text-xs flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>Modul 0</span>
                    </button>
                    <button
                      onClick={() => setActiveMenu('wizard_parameters')}
                      className="h-8 px-2.5 rounded-md border border-black/15 bg-white hover:bg-[#F3F5F4] text-[#111315] font-semibold text-xs flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Parameter Lapis 0</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </main>
        )}

        {/* ================================================================ */}
        {/* VIEW 5: PRODUK (KATALOG 4 PRODUK, NILAI, LISENSI & TARIF)        */}
        {/* ================================================================ */}
        {activeMenu === 'products' && (
          <main className="flex-1 px-5 sm:px-7 py-6 space-y-5 max-w-[1400px] w-full mx-auto">
            {/* 1. COMPACT SPLIT HEADER (No Giant Photo Hero) */}
            <section className="bento-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2 max-w-3xl">
                  <div className="flex items-center gap-2 text-[11px] font-mono font-medium uppercase text-[#6E6A63]">
                    <button
                      type="button"
                      onClick={() => setActiveMenu('dashboard')}
                      className="hover:text-[#1A1918] underline cursor-pointer"
                    >
                      Dashboard
                    </button>
                    <span>/</span>
                    <span className="text-[#1A1918] font-semibold">Produk</span>
                  </div>

                  <h1 className="font-display text-2xl sm:text-[28px] font-bold text-[#1A1918] tracking-[-0.02em] leading-snug">
                    Produk Proposal Investasi
                  </h1>

                  <p className="text-xs sm:text-[13px] text-[#6E6A63] leading-relaxed">
                    Empat keluaran profesional. Satu landasan data. Pilih dokumen dan visual yang tepat untuk percakapan investasi Anda.
                  </p>

                  {/* 3 Pill Highlights */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {[
                      'Properti & Non-Properti',
                      'Dokumen editable',
                      'Standar & White-Label',
                    ].map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-[#EFECE6] border border-[#1A1918]/10 text-xs font-semibold text-[#1A1918]"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Right Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveMenu('wizard_preview')}
                    className="h-9 px-3.5 rounded-md border border-[#1A1918]/15 bg-white hover:bg-[#EFECE6] text-[#1A1918] text-xs font-semibold cursor-pointer"
                  >
                    Buka Live Preview
                  </button>
                  <button
                    type="button"
                    onClick={handleStartNewProposal}
                    className="h-9 px-4 rounded-md bg-[#1A1918] hover:bg-[#2C2A28] text-[#FAF8F5] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Mulai Buat Proposal</span>
                  </button>
                </div>
              </div>
            </section>

            {/* 2. KATALOG 4 PRODUK UTAMA (PLACED FIRST — 2x2 EDITORIAL GRID) */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
                <div>
                  <span className="text-[11px] font-mono font-semibold uppercase text-[#F97316]">
                    KATALOG KELUARAN UTAMA
                  </span>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-[#1A1918]">
                    Empat produk. Empat peran strategis.
                  </h2>
                </div>
                <p className="text-xs text-[#6E6A63]">
                  Pilih satuan sesuai kebutuhan atau satukan dalam Paket Bundling setelah meninjau hasil.
                </p>
              </div>

              <div className="grid lg:grid-cols-2 gap-4">
                {[
                  {
                    num: '01',
                    eyeline: 'EXECUTIVE PROSPECTUS',
                    title: 'Investment Teaser',
                    tagline:
                      'Membuka percakapan investasi dengan ringkasan yang berbobot.',
                    description:
                      'Publikasi berhalaman A4 yang menghubungkan peluang, kekuatan proyek, dan logika finansial dalam memo investasi yang utuh.',
                    bullets: [
                      'Ringkasan eksekutif dan investment highlights',
                      'Profil proyek, paket, tim, legalitas, dan risiko',
                      'Ringkasan proyeksi 5 tahun serta KPI utama',
                      'Struktur transaksi dan lembar asumsi',
                      'Rincian isi sesuai jalur',
                    ],
                    formatBadge: 'DOCX',
                    formatColor: 'bg-blue-50 text-blue-800 border-blue-200',
                    note: 'Proyeksi mengikuti kelengkapan data dan skenario proyek.',
                    accentBar: 'border-l-[#1B365D]',
                  },
                  {
                    num: '02',
                    eyeline: 'INVESTOR PRESENTATION',
                    title: 'Pitch Deck 10 Slide',
                    tagline:
                      'Mengubah analisis menjadi cerita yang meyakinkan saat presentasi.',
                    description:
                      'Sepuluh slide editable: dari peluang utama menuju kebutuhan dana dan ajakan kerja sama, dengan visual yang menguatkan narasi.',
                    bullets: [
                      'Korporat Standar atau PPT Full Creative',
                      '10 tema warna sesuai pilihan Live Preview',
                      'Cover proyek, infografik, dan kartu KPI',
                      'Grafik PowerPoint serta narasi analitis',
                    ],
                    formatBadge: 'PPTX',
                    formatColor:
                      'bg-orange-50 text-orange-800 border-orange-200',
                    note: 'Susunan slide mengikuti jalur Properti atau Non-Properti.',
                    accentBar: 'border-l-[#F97316]',
                  },
                  {
                    num: '03',
                    eyeline: 'COMMERCIAL TERMS',
                    title: 'Indicative Term Sheet',
                    tagline:
                      'Memberi kerangka yang jelas untuk negosiasi dengan calon mitra.',
                    description:
                      'Draf ketentuan komersial formal dengan kop legal, ringkasan transaksi, pasal-pasal utama, dan blok tanda tangan.',
                    bullets: [
                      'Para pihak, objek kerja sama, dan kebutuhan dana',
                      'Skema imbal hasil atau ekuitas, tenor, dan pembagian hasil',
                      'Hak, kewajiban, risiko, serta klausul bersyarat',
                      'Asumsi dan ruang persetujuan para pihak',
                    ],
                    formatBadge: 'DOCX',
                    formatColor: 'bg-blue-50 text-blue-800 border-blue-200',
                    note: 'Bersifat indikatif; bukan pengganti nasihat hukum atau perjanjian final.',
                    accentBar: 'border-l-[#9F1239]',
                  },
                  {
                    num: '04',
                    eyeline: 'DIGITAL & PHYSICAL CAMPAIGN',
                    title: 'Materi Promosi Campaign',
                    tagline:
                      'Membawa pesan proyek dari meja investor ke materi kampanye.',
                    description:
                      'Poster, Roll Banner, dan Spanduk dengan headline, subheadline, 3–4 keunggulan, dan CTA QR menuju proyek Anda.',
                    bullets: [
                      'Poster 4:5, Roll Banner, dan Spanduk horizontal',
                      'Headline, subheadline, 3–4 keunggulan, dan CTA QR',
                      'PNG siap dibagikan dan desain PPTX editable',
                      'Opsi cetak fisik dengan alamat pengiriman',
                    ],
                    formatBadge: 'PNG · PPTX',
                    formatColor:
                      'bg-emerald-50 text-emerald-800 border-emerald-200',
                    note: 'Estimasi produksi cetak 3–5 hari kerja: ongkir dan finishing mengikuti pesanan.',
                    accentBar: 'border-l-[#047857]',
                  },
                ].map((prod) => (
                  <div
                    key={prod.num}
                    className={`bento-card p-5 border-l-4 ${prod.accentBar} flex flex-col justify-between space-y-4`}
                  >
                    <div className="space-y-3">
                      {/* Card Top Strip */}
                      <div className="flex items-center justify-between gap-2 border-b border-[#1A1918]/[0.08] pb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-sm bg-[#1A1918] text-[#FAF8F5] font-mono text-[11px] font-semibold">
                            {prod.num}
                          </span>
                          <span className="font-mono text-[11px] font-semibold uppercase text-[#6E6A63]">
                            {prod.eyeline}
                          </span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-sm border font-mono text-[11px] font-semibold ${prod.formatColor}`}
                        >
                          {prod.formatBadge}
                        </span>
                      </div>

                      {/* Title & Tagline */}
                      <div>
                        <h3 className="font-display text-lg font-bold text-[#1A1918]">
                          {prod.title}
                        </h3>
                        <p className="text-xs font-semibold text-[#9F1239] mt-0.5">
                          {prod.tagline}
                        </p>
                      </div>

                      {/* Description */}
                      <p className="text-xs text-[#6E6A63] leading-relaxed">
                        {prod.description}
                      </p>

                      {/* Bullet Points */}
                      <div className="bg-[#EFECE6]/60 border border-[#1A1918]/[0.06] rounded-md p-3">
                        <ul className="space-y-1.5 text-xs text-[#1A1918]">
                          {prod.bullets.map((b, bIdx) => (
                            <li
                              key={bIdx}
                              className="flex items-start gap-2 leading-snug"
                            >
                              <Check className="w-3.5 h-3.5 text-[#047857] shrink-0 mt-0.5" />
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Footer Note */}
                    <div className="pt-2.5 border-t border-[#1A1918]/[0.08] flex items-center justify-between gap-2 text-[11px] text-[#6E6A63]">
                      <span>{prod.note}</span>
                      <button
                        type="button"
                        onClick={() => setActiveMenu('wizard_preview')}
                        className="font-semibold text-[#1A1918] hover:underline shrink-0 cursor-pointer"
                      >
                        Lihat Contoh →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 3. KEUNGGULAN NILAI KELUARAN (4-COLUMN COMPACT EDITORIAL GRID) */}
            <section className="bento-card p-5 space-y-4">
              <div className="border-b border-[#1A1918]/[0.08] pb-3">
                <span className="text-[11px] font-mono font-semibold uppercase text-[#9F1239]">
                  NILAI DI BALIK SETIAP KELUARAN
                </span>
                <h2 className="font-display text-lg font-bold text-[#1A1918] mt-0.5">
                  Mengapa Dokumen dari Mesin Proposal Layak Dibawa ke Investor
                </h2>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {[
                  {
                    num: '01',
                    title: 'Kalkulasi Finansial Terkalibrasi',
                    desc: 'Angka berpijak pada data proyek, skenario yang sesuai, dan asumsi yang dapat ditelusuri—bukan proyeksi generik.',
                  },
                  {
                    num: '02',
                    title: 'Narasi Konsultan & Audit Red-Team Berlapis',
                    desc: 'Analisis menjelaskan argumen investasi. Pemeriksa independen melacak konsistensi angka, klaim, dan bukti sumber.',
                  },
                  {
                    num: '03',
                    title: 'Desain Visual & Tema Eksekutif',
                    desc: 'Publikasi A4, slide bercerita, kartu KPI, dan grafik finansial menyajikan informasi dengan hierarki yang jelas.',
                  },
                  {
                    num: '04',
                    title: 'White-Label Tanpa Jejak Platform',
                    desc: 'Tampilkan nama atau logo perusahaan Anda tanpa kredit platform, untuk kebutuhan agensi dan konsultan.',
                  },
                ].map((val) => (
                  <div
                    key={val.num}
                    className="p-3.5 rounded-md bg-[#EFECE6]/55 border border-[#1A1918]/[0.08] space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-sm bg-[#1A1918] text-[#FAF8F5]">
                        {val.num}
                      </span>
                      <ShieldCheck className="w-4 h-4 text-[#1B365D]" />
                    </div>
                    <h3 className="text-xs font-bold text-[#1A1918] leading-snug">
                      {val.title}
                    </h3>
                    <p className="text-xs text-[#6E6A63] leading-relaxed">
                      {val.desc}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* 4. PERBANDINGAN LISENSI STANDAR VS WHITE-LABEL (COMPACT TABLE) */}
            <section className="bento-card p-5 space-y-3.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <span className="text-[11px] font-mono font-semibold uppercase text-[#9F1239]">
                    IDENTITAS YANG ANDA PILIH
                  </span>
                  <h2 className="font-display text-lg font-bold text-[#1A1918] mt-0.5">
                    Lisensi Standar atau White-Label?
                  </h2>
                </div>
                <p className="text-xs text-[#6E6A63]">
                  Isi analisis tetap sama. Yang berbeda adalah identitas pada dokumen dan materi visual Anda.
                </p>
              </div>

              <div className="overflow-x-auto border border-[#1A1918]/[0.08] rounded-md">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="bg-[#1A1918] text-[#FAF8F5] text-xs">
                      <th className="py-3 px-4 font-semibold w-1/3">Fitur</th>
                      <th className="py-3 px-4 font-semibold w-1/3">
                        Lisensi Standar
                      </th>
                      <th className="py-3 px-4 font-semibold w-1/3">
                        White-Label (Agensi)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1A1918]/[0.06]">
                    {[
                      {
                        feature: 'Analisis & keluaran produk',
                        standard: 'Sesuai produk yang dipilih',
                        whitelabel: 'Sesuai produk yang dipilih',
                      },
                      {
                        feature: 'Identitas dokumen',
                        standard: 'Identitas standar platform',
                        whitelabel: 'Nama atau logo perusahaan Anda',
                      },
                      {
                        feature: 'Kredit platform',
                        standard: 'Generated by Mesin Proposal — VDE Corpora',
                        whitelabel: 'Tanpa kredit platform',
                      },
                      {
                        feature: 'Logo perusahaan',
                        standard: 'Tidak disertakan',
                        whitelabel: 'PNG/JPG atau pilihan nama saja',
                      },
                      {
                        feature: 'Kebutuhan strategis',
                        standard: 'Presentasi proyek sendiri',
                        whitelabel: 'Agensi, konsultan, dan klien',
                      },
                      {
                        feature: 'Pilihan produk & tema',
                        standard: 'Sesuai paket dan pilihan preview',
                        whitelabel: 'Sesuai paket dan pilihan preview',
                      },
                    ].map((row, idx) => (
                      <tr
                        key={row.feature}
                        className={
                          idx % 2 === 0 ? 'bg-[#FAF8F5]' : 'bg-[#EFECE6]/50'
                        }
                      >
                        <td className="py-3 px-4 font-semibold text-[#1A1918]">
                          {row.feature}
                        </td>
                        <td className="py-3 px-4 text-[#6E6A63]">
                          {row.standard}
                        </td>
                        <td className="py-3 px-4 font-semibold text-[#047857]">
                          {row.whitelabel}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* 5. MATRIKS TARIF PER SKALA PROYEK (PENDUKUNG REFERENSI HARGA) */}
            <section className="bento-card p-5 space-y-3.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <span className="text-[11px] font-mono font-semibold uppercase text-[#6E6A63]">
                    STRUKTUR TARIF BERDASARKAN SKALA PROYEK
                  </span>
                  <h2 className="font-display text-base font-bold text-[#1A1918] mt-0.5">
                    Referensi Tarif Satuan, Paket Bundling & Opsi White-Label
                  </h2>
                </div>
                <span className="text-xs text-[#6E6A63]">
                  Klasifikasi otomatis mengikuti nilai pengajuan proyek
                </span>
              </div>

              <div className="overflow-x-auto border border-[#1A1918]/[0.08] rounded-md">
                <table className="w-full text-left border-collapse text-[13px] tabular-nums">
                  <thead>
                    <tr className="bg-[#1A1918] text-[#FAF8F5] text-xs">
                      <th className="py-3 px-3.5 font-semibold whitespace-nowrap">
                        Skala Pengajuan
                      </th>
                      <th className="py-3 px-3 font-semibold whitespace-nowrap">
                        Ambang Nilai Proyek
                      </th>
                      <th className="py-3 px-3 font-semibold whitespace-nowrap">
                        Investment Teaser
                      </th>
                      <th className="py-3 px-3 font-semibold whitespace-nowrap">
                        Indicative Term Sheet
                      </th>
                      <th className="py-3 px-3 font-semibold whitespace-nowrap">
                        Pitch Deck 10 Slide
                      </th>
                      <th className="py-3 px-3 font-semibold whitespace-nowrap">
                        Materi Promosi QR
                      </th>
                      <th className="py-3 px-3 font-semibold whitespace-nowrap">
                        Paket Bundling (4 Produk)
                      </th>
                      <th className="py-3 px-3.5 font-semibold whitespace-nowrap">
                        Add-on White-Label
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1A1918]/[0.06]">
                    {PRICING_TIERS.map((tier, idx) => {
                      const isCurrent =
                        proposals.length > 0 &&
                        financial.assignedTier === tier.code;
                      return (
                        <tr
                          key={tier.code}
                          className={
                            isCurrent
                              ? 'bg-[#EFECE6] font-semibold'
                              : idx % 2 === 0
                              ? 'bg-[#FAF8F5]'
                              : 'bg-[#EFECE6]/40'
                          }
                        >
                          <td className="py-3 px-3.5 font-semibold text-[#1A1918] whitespace-nowrap">
                            {tier.label}
                            {isCurrent && (
                              <span className="ml-2 px-2 py-0.5 rounded-full bg-[#1A1918] text-[#22C55E] font-mono text-[10px]">
                                AKTIF
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 font-mono text-[#6E6A63] whitespace-nowrap">
                            {tier.rangeText}
                          </td>
                          <td className="py-3 px-3 font-mono whitespace-nowrap">
                            {formatIdr(tier.teaserPriceIdr)}
                          </td>
                          <td className="py-3 px-3 font-mono whitespace-nowrap">
                            {formatIdr(tier.termSheetPriceIdr)}
                          </td>
                          <td className="py-3 px-3 font-mono whitespace-nowrap">
                            {formatIdr(tier.pitchDeckPriceIdr)}
                          </td>
                          <td className="py-3 px-3 font-mono whitespace-nowrap">
                            {formatIdr(tier.digitalDesignPriceIdr)}
                          </td>
                          <td className="py-3 px-3 font-mono font-semibold text-[#1A1918] whitespace-nowrap">
                            {formatIdr(tier.bundlePriceIdr)}
                          </td>
                          <td className="py-3 px-3.5 font-mono font-semibold text-[#9F1239] whitespace-nowrap">
                            + {formatIdr(tier.whiteLabelAddonIdr)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* 6. BANNER PENUTUP CTA (COMPACT HORIZONTAL STRIP) */}
            <section className="bento-card p-5 border-l-4 border-l-[#1A1918] flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <span className="text-[11px] font-mono font-semibold uppercase text-[#9F1239]">
                  LANGKAH BERIKUTNYA
                </span>
                <h2 className="font-display text-lg font-bold text-[#1A1918]">
                  Siap Menyusun Proposal Investasi Anda?
                </h2>
                <p className="text-xs text-[#6E6A63] leading-relaxed">
                  Lihat Live Preview secara gratis sebelum memilih paket unduhan. Produk, lisensi, dan opsi cetak dipilih setelah Anda meninjau hasil.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveMenu('create_modul0')}
                  className="h-9 px-3.5 rounded-md border border-[#1A1918]/15 bg-white hover:bg-[#EFECE6] text-[#1A1918] text-xs font-semibold cursor-pointer"
                >
                  Pelajari alur penyusunan
                </button>
                <button
                  type="button"
                  onClick={handleStartNewProposal}
                  className="h-9 px-4 rounded-md bg-[#1A1918] hover:bg-[#2C2A28] text-[#FAF8F5] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Mulai Buat Proposal Sekarang</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </section>
          </main>
        )}

        {/* ================================================================ */}
        {/* VIEW 6: PEMBELIAN & RIWAYAT TRANSAKSI                            */}
        {/* ================================================================ */}
        {activeMenu === 'purchases' && (
          <main className="flex-1 px-5 sm:px-7 py-6 space-y-4 max-w-[1400px] w-full mx-auto">
            <div className="bento-card p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-mono font-medium uppercase text-[#6B7280]">
                  MODUL TRANSAKSI & LISENSI (SIAP INTEGRASI MIDTRANS SNAP / CORE API)
                </div>
                <h1 className="font-display text-xl font-bold text-[#111315]">
                  Riwayat Pembelian & Status Lisensi Dokumen
                </h1>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#111315] text-[#22C55E] text-xs font-mono font-semibold">
                SANDBOX PAYMENT SIMULATOR READY
              </span>
            </div>

            <div className="bento-card p-5">
              {proposals.length === 0 ? (
                <div className="border border-dashed border-black/15 rounded-xl py-10 sm:py-12 px-4 sm:px-6 text-center space-y-3 bg-[#F3F5F4]/40">
                  <div className="w-10 h-10 rounded-full bg-white border border-black/10 mx-auto flex items-center justify-center text-[#111315]">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-[#111315]">
                      Belum ada riwayat transaksi pembelian proposal
                    </h3>
                    <p className="text-xs text-[#6B7280] max-w-md mx-auto leading-relaxed">
                      Riwayat invoice, status lisensi (Standar atau White-Label), serta tautan unduhan permanen akan otomatis tercatat di sini setelah Anda memilih paket unduhan pada halaman Live Preview.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleSelectWorkspaceMenu('wizard_preview')}
                      className="h-9 px-4 rounded-md bg-[#111315] hover:bg-[#23272B] text-white font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span>Buka Live Preview &amp; Ekspor</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectWorkspaceMenu('products')}
                      className="h-9 px-4 rounded-md border border-black/15 bg-white hover:bg-[#F3F5F4] text-[#111315] font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Package className="w-3.5 h-3.5 shrink-0" />
                      <span>Lihat Katalog Produk</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto border border-black/[0.06] rounded-md">
                  <table className="w-full text-left border-collapse text-[13px] tabular-nums">
                    <thead>
                      <tr className="bg-[#111315] text-white text-xs">
                        <th className="py-3 px-3.5 font-semibold whitespace-nowrap">
                          No. Invoice
                        </th>
                        <th className="py-3 px-3 font-semibold whitespace-nowrap">
                          Kode Proposal
                        </th>
                        <th className="py-3 px-3 font-semibold whitespace-nowrap">
                          Skala & Paket
                        </th>
                        <th className="py-3 px-3 font-semibold whitespace-nowrap">
                          Lisensi
                        </th>
                        <th className="py-3 px-3 font-semibold whitespace-nowrap">
                          Metode
                        </th>
                        <th className="py-3 px-3 font-semibold whitespace-nowrap">
                          Total
                        </th>
                        <th className="py-3 px-3 font-semibold whitespace-nowrap">
                          Status
                        </th>
                        <th className="py-3 px-3.5 font-semibold text-right whitespace-nowrap">
                          Aksi
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.06]">
                      {proposals.slice(0, 4).map((p, idx) => {
                        const pFin = runFinancialCalculator(p);
                        const total =
                          pFin.bundlePriceIdr +
                          (p.licenseMode === 'white_label'
                            ? pFin.whiteLabelAddonIdr
                            : 0);
                        return (
                          <tr
                            key={p.id}
                            className={
                              idx % 2 === 0 ? 'bg-white' : 'bg-[#F3F5F4]/40'
                            }
                          >
                            <td className="py-3.5 px-3.5 font-mono font-semibold text-[#111315] whitespace-nowrap">
                              INV-VDE-202611-{1042 + idx}
                            </td>
                            <td className="py-3.5 px-3 font-mono text-[#111315] font-medium whitespace-nowrap">
                              {p.proposalCode || pFin.verificationCode}
                            </td>
                            <td className="py-3.5 px-3 whitespace-nowrap">
                              Bundling 4 Output • {pFin.assignedTierLabel}
                            </td>
                            <td className="py-3.5 px-3 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F3F5F4] font-semibold text-xs whitespace-nowrap">
                                <span
                                  className="w-2 h-2 rounded-full"
                                  style={{
                                    backgroundColor:
                                      p.licenseMode === 'white_label'
                                        ? '#22C55E'
                                        : '#F97316',
                                  }}
                                />
                                {formatLicenseLabel(p.licenseMode)}
                              </span>
                            </td>
                            <td className="py-3.5 px-3 font-mono text-xs text-[#6B7280] whitespace-nowrap">
                              {idx % 2 === 0
                                ? 'QRIS / Virtual Account'
                                : 'Sandbox Instant'}
                            </td>
                            <td className="py-3.5 px-3 font-mono font-semibold text-[#111315] whitespace-nowrap">
                              {formatIdr(total)}
                            </td>
                            <td className="py-3.5 px-3 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 font-mono text-[10px] font-semibold">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
                                PAID (SIMULASI)
                              </span>
                            </td>
                            <td className="py-3.5 px-3.5 text-right whitespace-nowrap">
                              <button
                                onClick={() => {
                                  setActiveId(p.id);
                                  setActiveMenu('wizard_preview');
                                }}
                                className="h-7 px-3 rounded-md bg-[#111315] text-white font-semibold text-xs cursor-pointer"
                              >
                                Unduh File
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </main>
        )}

        {/* ================================================================ */}
        {/* VIEW 7: PROFIL SAYA & PENGATURAN IDENTITAS DEFAULT               */}
        {/* ================================================================ */}
        {activeMenu === 'profile' && (
          <main className="flex-1 px-5 sm:px-7 py-6 space-y-4 max-w-4xl w-full mx-auto">
            <div className="bento-card p-4">
              <div className="text-[11px] font-mono font-medium uppercase text-[#6B7280]">
                PENGATURAN AKUN & PREFERENSI DEFAULT MODUL 0
              </div>
              <h1 className="font-display text-xl font-bold text-[#111315]">
                Profil Saya & Identitas Perusahaan Default
              </h1>
            </div>

            <div className="bento-card p-5 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#6B7280] mb-1">
                    Nama Lengkap Pengusul Default (0.1)
                  </label>
                  <input
                    type="text"
                    value={userProfile.fullName}
                    onChange={(e) =>
                      setUserProfile({
                        ...userProfile,
                        fullName: e.target.value,
                      })
                    }
                    className="w-full h-9 px-3 rounded-md border border-black/15 text-xs font-semibold text-[#111315]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#6B7280] mb-1">
                    Perusahaan Default (White-Label)
                  </label>
                  <input
                    type="text"
                    value={userProfile.defaultCompanyName}
                    onChange={(e) =>
                      setUserProfile({
                        ...userProfile,
                        defaultCompanyName: e.target.value,
                      })
                    }
                    className="w-full h-9 px-3 rounded-md border border-black/15 text-xs font-semibold text-[#111315]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#6B7280] mb-1">
                    Email Pengiriman Default (0.2)
                  </label>
                  <input
                    type="email"
                    value={userProfile.email}
                    onChange={(e) =>
                      setUserProfile({ ...userProfile, email: e.target.value })
                    }
                    className="w-full h-9 px-3 rounded-md border border-black/15 text-xs text-[#111315]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#6B7280] mb-1">
                    Nomor WhatsApp Default (0.3)
                  </label>
                  <input
                    type="tel"
                    value={userProfile.whatsapp}
                    onChange={(e) =>
                      setUserProfile({
                        ...userProfile,
                        whatsapp: e.target.value,
                      })
                    }
                    className="w-full h-9 px-3 rounded-md border border-black/15 text-xs font-mono text-[#111315]"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-black/[0.06] flex justify-end">
                <button
                  onClick={() => {
                    setExportStatus(
                      'Profil default berhasil diperbarui di penyimpanan lokal.'
                    );
                    setTimeout(() => setExportStatus(null), 3000);
                  }}
                  className="h-9 px-4 rounded-md bg-[#111315] hover:bg-[#23272B] text-white text-xs font-semibold cursor-pointer"
                >
                  Simpan Pengaturan Profil
                </button>
              </div>
            </div>
          </main>
        )}

        {/* ================================================================ */}
        {/* DELETE PROPOSAL CONFIRMATION MODAL DIALOG                        */}
        {/* ================================================================ */}
        {proposalToDelete && (
          <div
            onClick={() => setProposalToDelete(null)}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-modal-title"
              className="bg-white border border-black/10 rounded-xl max-w-md w-full p-5 shadow-xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3
                      id="delete-modal-title"
                      className="font-display text-base font-bold text-[#111315]"
                    >
                      Hapus Proposal?
                    </h3>
                    <span className="text-[11px] font-mono text-[#6B7280]">
                      {proposalToDelete.proposalCode || 'DRAFT-LOKAL'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setProposalToDelete(null)}
                  aria-label="Tutup dialog"
                  className="w-7 h-7 rounded-full hover:bg-[#F3F5F4] text-[#6B7280] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-[#6B7280] leading-relaxed">
                Apakah Anda yakin ingin menghapus proposal{' '}
                <strong className="text-[#111315]">
                  {proposalToDelete.projectTitle}
                </strong>{' '}
                (
                <span className="font-mono text-[#111315]">
                  {proposalToDelete.proposalCode || 'DRAFT-LOKAL'}
                </span>
                )? Data yang sudah dihapus tidak dapat dikembalikan.
              </p>

              <div className="pt-2 border-t border-black/[0.06] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setProposalToDelete(null)}
                  className="h-9 px-4 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-[#111315] font-semibold text-xs cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteProposal}
                  className="h-9 px-4 rounded-md bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Ya, Hapus Proposal</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
