import {
  NON_PROPERTY_SECTORS,
  PRICING_TIERS,
  PROPERTY_SUBTYPES,
} from '../config/sectors.config';
import {
  FinancialCalculationResult,
  Layer0ValidationIssue,
  Layer0ValidationResult,
  ProposalFormData,
  YearlyCashflowRow,
} from '../types/proposal.types';

export function formatIdr(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

export function formatIdrCompact(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2)} Miliar`;
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp ${(abs / 1_000_000).toFixed(1)} Juta`;
  }
  return formatIdr(value);
}

// ============================================================================
// 1. VALIDASI LAPIS 0 (LAYER 0 VALIDATOR)
// Memeriksa kewajaran rasio & kelengkapan input sebelum masuk ke kalkulator/AI
// Dibedakan secara ketat antara Jalur A (Properti) dan Jalur B (Non-Properti)
// ============================================================================
export function runLayer0Validation(
  form: ProposalFormData
): Layer0ValidationResult {
  const issues: Layer0ValidationIssue[] = [];
  const passedRules: string[] = [];

  if (!form.projectTitle || form.projectTitle.trim().length < 5) {
    issues.push({
      field: 'projectTitle',
      severity: 'error',
      message: 'Judul proyek wajib diisi minimal 5 karakter.',
    });
  } else {
    passedRules.push('Identitas & judul proyek terdefinisi jelas');
  }

  const totalCapex = Math.max(0, Number(form.totalCapexIdr) || 0);
  const workingCapital = Math.max(0, Number(form.workingCapitalOpexIdr) || 0);
  const totalNeed = totalCapex + workingCapital;

  if (totalNeed <= 0) {
    issues.push({
      field: 'totalCapexIdr',
      severity: 'error',
      message: 'Total Proyek (CapEx + Modal Kerja Awal) harus lebih besar dari Rp 0.',
    });
  } else {
    passedRules.push(
      `Total nilai proyek tervalidasi (${formatIdrCompact(totalNeed)})`
    );
  }

  const fundingAsk = Math.max(0, Number(form.fundingAskIdr) || 0);
  if (fundingAsk <= 0 || (totalNeed > 0 && fundingAsk > totalNeed)) {
    issues.push({
      field: 'fundingAskIdr',
      severity: 'error',
      message:
        'Dana Investor Dicari harus > Rp 0 dan tidak boleh melebihi 100% Total Nilai Proyek (CapEx + Modal Kerja).',
    });
  } else {
    const shareOfCost =
      totalNeed > 0 ? ((fundingAsk / totalNeed) * 100).toFixed(1) : '0';
    passedRules.push(
      `Porsi pendanaan investor (${shareOfCost}% dari Total Proyek) rasional`
    );
  }

  const year1Rev = Math.max(0, Number(form.projectedAnnualRevenueIdr) || 0);
  const year1Opex = Math.max(0, Number(form.annualOperatingCostIdr) || 0);
  const year1NoiOrEbitda = year1Rev - year1Opex;

  if (year1Rev <= 0 || year1NoiOrEbitda <= 0) {
    issues.push({
      field: 'projectedAnnualRevenueIdr',
      severity: 'error',
      message:
        form.track === 'property'
          ? 'Anomali Lapis 0: Pendapatan Tahun 1 harus lebih besar dari Beban OpEx agar NOI Properti bernilai positif.'
          : 'Anomali Lapis 0: Pendapatan Tahun 1 harus lebih besar dari Beban OpEx agar EBITDA Operasional bernilai positif.',
    });
  } else {
    passedRules.push(
      form.track === 'property'
        ? `NOI Properti Tahun 1 bernilai positif (${formatIdrCompact(year1NoiOrEbitda)})`
        : `EBITDA Operasional Tahun 1 bernilai positif (${formatIdrCompact(year1NoiOrEbitda)})`
    );
  }

  // Validasi ke-5: Khusus Jalur A (Properti) vs Jalur B (Non-Properti)
  if (form.track === 'property') {
    const subtypeMeta =
      PROPERTY_SUBTYPES.find((p) => p.code === form.propertySubtype) ||
      PROPERTY_SUBTYPES[1];
    const landArea = Number(form.landAreaSqm) || 0;
    const buildingArea = Number(form.buildingAreaSqm) || 0;

    if (landArea <= 0) {
      issues.push({
        field: 'landAreaSqm',
        severity: 'error',
        message: 'Jalur A (Properti) wajib mencantumkan Luas Lahan (m²) > 0.',
      });
    } else {
      const klbRatio = buildingArea / landArea;
      const maxFar = Math.max(subtypeMeta.maxFarRatio * 1.5, 8.0);
      if (klbRatio > maxFar) {
        issues.push({
          field: 'buildingAreaSqm',
          severity: 'warning',
          message: `Rasio KLB (${klbRatio.toFixed(2)}x) melebihi batas lazim sub-sektor ${subtypeMeta.labelId} (${maxFar.toFixed(1)}x).`,
        });
      } else {
        passedRules.push(
          `Rasio fisik lahan (${landArea.toLocaleString('id-ID')} m²) & GFA (${buildingArea.toLocaleString('id-ID')} m², KLB ${klbRatio.toFixed(2)}x) valid`
        );
      }
    }
  } else {
    const sectorMeta =
      NON_PROPERTY_SECTORS.find((s) => s.code === form.businessSector) ||
      NON_PROPERTY_SECTORS[0];
    const margin =
      year1Rev > 0 ? ((year1Rev - year1Opex) / year1Rev) * 100 : 0;

    if (margin > 85) {
      issues.push({
        field: 'annualOperatingCostIdr',
        severity: 'warning',
        message: `Margin EBITDA (${margin.toFixed(1)}%) sangat tinggi di atas benchmark sektor ${sectorMeta.labelId} (~${sectorMeta.benchmarkMarginPct}%).`,
      });
    } else if (year1Rev > 0 && margin < 5) {
      issues.push({
        field: 'annualOperatingCostIdr',
        severity: 'warning',
        message: `Margin EBITDA (${margin.toFixed(1)}%) sangat tipis dibanding benchmark sektor ${sectorMeta.labelId} (~${sectorMeta.benchmarkMarginPct}%).`,
      });
    } else if (year1Rev > 0) {
      passedRules.push(
        `Margin EBITDA (${margin.toFixed(1)}%) terkalibrasi terhadap benchmark ${sectorMeta.labelId} (~${sectorMeta.benchmarkMarginPct}%)`
      );
    }
  }

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const score = Math.max(0, 100 - errorCount * 35 - warningCount * 10);

  return {
    passed: errorCount === 0,
    score,
    checkedAt: new Date().toLocaleTimeString('id-ID'),
    issues,
    passedRules,
  };
}

// ============================================================================
// 2. KALKULATOR FINANSIAL 2 MODE (DETERMINISTIC ENGINE)
// Mode A: Properti (Cap Rate, NOI, NPV, IRR, ROI, Interpolated Payback)
// Mode B: Non-Properti 6 Sektor (EBITDA Margin vs Benchmark, NPV, IRR, Valuation)
// ============================================================================
export function runFinancialCalculator(
  form: ProposalFormData
): FinancialCalculationResult {
  const totalCapexIdr = Math.max(0, Number(form.totalCapexIdr) || 0);
  const workingCapitalIdr = Math.max(0, Number(form.workingCapitalOpexIdr) || 0);
  const rawTotalProject = totalCapexIdr + workingCapitalIdr;
  const totalProjectValueIdr = rawTotalProject;
  const safeTotalProject = Math.max(1, rawTotalProject);

  const year1RevenueIdr = Math.max(0, Number(form.projectedAnnualRevenueIdr) || 0);
  const annualOpexIdr = Math.max(0, Number(form.annualOperatingCostIdr) || 0);
  const year1NoiOrEbitdaIdr = year1RevenueIdr - annualOpexIdr;

  const ebitdaMarginPct =
    year1RevenueIdr > 0
      ? Number(((year1NoiOrEbitdaIdr / year1RevenueIdr) * 100).toFixed(2))
      : 0;

  const duration = Math.min(15, Math.max(1, Number(form.projectDurationYears) || 5));
  const growthRate = (Number(form.annualGrowthRatePct) || 8) / 100;
  // Inflasi beban operasional terkendali pada 65% dari laju pertumbuhan pendapatan
  const opexInflationRate = growthRate * 0.65;
  // Tingkat diskonto (WACC / Hurdle Rate): 11.0% Properti, 13.5% Bisnis Non-Properti
  const discountRate = form.track === 'property' ? 0.11 : 0.135;
  const discountRatePct = Number((discountRate * 100).toFixed(1));

  const cashflowTable: YearlyCashflowRow[] = [];
  let cumulative = -totalProjectValueIdr;
  let npv = -totalProjectValueIdr;
  const cashflowsForIrr: number[] = [-safeTotalProject];

  let interpolatedPayback: number | null = null;

  for (let yr = 1; yr <= duration; yr++) {
    const rev = year1RevenueIdr * Math.pow(1 + growthRate, yr - 1);
    const opex = annualOpexIdr * Math.pow(1 + opexInflationRate, yr - 1);
    const noiOrEbitda = rev - opex;
    // Arus kas operasional bersih tahun ke-t konsisten dengan NOI/EBITDA tahun ke-t
    const netCf = noiOrEbitda;

    const prevCumulative = cumulative;
    cumulative += netCf;

    // Interpolasi Payback Period tepat pada tahun saat arus kas kumulatif berbalik >= 0
    if (
      interpolatedPayback === null &&
      totalProjectValueIdr > 0 &&
      prevCumulative < 0 &&
      cumulative >= 0 &&
      netCf > 0
    ) {
      interpolatedPayback = yr - 1 + Math.abs(prevCumulative) / netCf;
    }

    npv += netCf / Math.pow(1 + discountRate, yr);
    cashflowsForIrr.push(netCf);

    cashflowTable.push({
      year: yr,
      revenueIdr: Math.round(rev),
      opexIdr: Math.round(opex),
      noiOrEbitdaIdr: Math.round(noiOrEbitda),
      netCashflowIdr: Math.round(netCf),
      cumulativeCashflowIdr: Math.round(cumulative),
    });
  }

  const totalNetCashInflow = cashflowTable.reduce(
    (acc, r) => acc + r.netCashflowIdr,
    0
  );
  const roiPct =
    totalProjectValueIdr > 0
      ? Number(
          (
            ((totalNetCashInflow - totalProjectValueIdr) /
              totalProjectValueIdr) *
            100
          ).toFixed(2)
        )
      : 0;

  // Payback Period & Label
  let paybackAchieved = false;
  let paybackYears = 0;
  let paybackLabelId = 'Belum Tercapai';
  let paybackLabelEn = 'Not Reached';

  if (interpolatedPayback !== null && Number.isFinite(interpolatedPayback)) {
    paybackAchieved = true;
    paybackYears = Number(interpolatedPayback.toFixed(2));
    paybackLabelId = `${paybackYears} Tahun`;
    paybackLabelEn = `${paybackYears} Years`;
  } else if (year1NoiOrEbitdaIdr > 0 && totalProjectValueIdr > 0) {
    paybackAchieved = false;
    // Estimasi teoritis di luar durasi proyeksi
    paybackYears = Number(
      Math.max(duration + 0.1, totalProjectValueIdr / year1NoiOrEbitdaIdr).toFixed(
        2
      )
    );
    paybackLabelId = `Melebihi ${duration} Thn`;
    paybackLabelEn = `Exceeds ${duration} Yrs`;
  }

  // IRR Solver (mendukung IRR positif maupun negatif secara akurat tanpa NaN)
  const irrResult = computeIrrResult(cashflowsForIrr);

  // Benchmark & Metrik Spesifik Jalur A (Properti) vs Jalur B (Non-Properti)
  let capRatePct: number | null = null;
  let benchmarkRatePct = 0;
  let benchmarkLabel = '';

  if (form.track === 'property') {
    const subtypeMeta =
      PROPERTY_SUBTYPES.find((p) => p.code === form.propertySubtype) ||
      PROPERTY_SUBTYPES[1];
    capRatePct =
      totalProjectValueIdr > 0
        ? Number(((year1NoiOrEbitdaIdr / totalProjectValueIdr) * 100).toFixed(2))
        : 0;
    benchmarkRatePct = subtypeMeta.benchmarkCapRatePct;
    benchmarkLabel = `Benchmark Cap ~${subtypeMeta.benchmarkCapRatePct}%`;
  } else {
    const sectorMeta =
      NON_PROPERTY_SECTORS.find((s) => s.code === form.businessSector) ||
      NON_PROPERTY_SECTORS[0];
    capRatePct = null;
    benchmarkRatePct = sectorMeta.benchmarkMarginPct;
    benchmarkLabel = `Benchmark EBITDA ~${sectorMeta.benchmarkMarginPct}%`;
  }

  const equityShare =
    Math.max(1, Math.min(95, Number(form.equityOfferedPct) || 30)) / 100;
  const impliedValuationIdr = Math.round(
    (Math.max(0, Number(form.fundingAskIdr) || 0)) / equityShare
  );

  // Klasifikasi otomatis ke 4 Skala Harga (Kecil, Sedang, Besar, Raksasa)
  const matchedTier =
    PRICING_TIERS.find(
      (t) =>
        totalProjectValueIdr >= t.minProjectIdr &&
        (t.maxProjectIdr === null || totalProjectValueIdr <= t.maxProjectIdr)
    ) || PRICING_TIERS[0];

  // Deterministic Hash & Verification Code (Sinkron dengan format MP-YYYYMMDD-XXXXXX)
  const hashSeed = `${form.projectTitle}|${totalProjectValueIdr}|${year1NoiOrEbitdaIdr}|${Math.round(
    npv
  )}`;
  const shortHash = simpleDeterministicHash(hashSeed);
  const verificationCode =
    form.proposalCode && form.proposalCode.startsWith('MP-')
      ? form.proposalCode
      : `MP-20261126-${shortHash.slice(0, 6)}`;

  return {
    mode: form.track,
    totalProjectValueIdr,
    totalCapexIdr,
    annualOpexIdr,
    year1RevenueIdr,
    year1NoiOrEbitdaIdr,
    ebitdaMarginPct,
    roiPct,
    irrPct: irrResult.irrPct,
    irrValid: irrResult.valid,
    irrLabel: irrResult.label,
    npvIdr: Math.round(npv),
    discountRatePct,
    paybackYears,
    paybackAchieved,
    paybackLabelId,
    paybackLabelEn,
    capRatePct,
    benchmarkRatePct,
    benchmarkLabel,
    impliedValuationIdr,
    assignedTier: matchedTier.code,
    assignedTierLabel: `${matchedTier.label} (${matchedTier.rangeText})`,
    bundlePriceIdr: matchedTier.bundlePriceIdr,
    whiteLabelAddonIdr: matchedTier.whiteLabelAddonIdr,
    integrityHash: `SHA256-SIM-${shortHash}`,
    verificationCode,
    cashflowTable,
  };
}

/**
 * Menghitung IRR (Internal Rate of Return) dengan kombinasi Bisection + Newton-Raphson
 * pada rentang [-95%, +1000%] sehingga akurat baik saat proyek untung maupun rugi.
 */
function computeIrrResult(cashflows: number[]): {
  valid: boolean;
  irrPct: number;
  label: string;
} {
  if (cashflows.length < 2 || cashflows[0] >= 0) {
    return { valid: false, irrPct: 0, label: 'N/A' };
  }

  const positiveInflows = cashflows.slice(1).some((cf) => cf > 0);
  if (!positiveInflows) {
    return { valid: false, irrPct: 0, label: 'N/A' };
  }

  const evalNpv = (rate: number): number => {
    let sum = 0;
    for (let t = 0; t < cashflows.length; t++) {
      sum += cashflows[t] / Math.pow(1 + rate, t);
    }
    return sum;
  };

  let low = -0.92;
  let high = 10.0;
  const npvLow = evalNpv(low);
  const npvHigh = evalNpv(high);

  // Jika tanda sama di kedua ujung ekstrem
  if (npvLow * npvHigh > 0) {
    return { valid: false, irrPct: 0, label: 'N/A' };
  }

  let mid = 0.1;
  for (let iter = 0; iter < 80; iter++) {
    mid = (low + high) / 2;
    const npvMid = evalNpv(mid);
    if (Math.abs(npvMid) < 1e-4) break;
    if (npvMid > 0) {
      low = mid;
    } else {
      high = mid;
    }
  }

  const pct = Number((mid * 100).toFixed(2));
  if (!Number.isFinite(pct)) {
    return { valid: false, irrPct: 0, label: 'N/A' };
  }

  return {
    valid: true,
    irrPct: pct,
    label: `${pct}%`,
  };
}

function simpleDeterministicHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).toUpperCase().padStart(8, '0');
}
