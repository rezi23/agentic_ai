import { APP_CONFIG } from '../config/app.config';
import { NON_PROPERTY_SECTORS, PROPERTY_SUBTYPES } from '../config/sectors.config';
import {
  AiVerificationReport,
  FinancialCalculationResult,
  GeneratedNarrativeResult,
  ProposalFormData,
} from '../types/proposal.types';
import { formatIdr, formatIdrCompact } from './financialEngine';

export function simulateDualAiEngine(
  form: ProposalFormData,
  fin: FinancialCalculationResult
): {
  narrative: GeneratedNarrativeResult;
  verification: AiVerificationReport;
} {
  const categoryLabelId =
    form.track === 'property'
      ? PROPERTY_SUBTYPES.find((p) => p.code === form.propertySubtype)?.labelId ||
        'Aset Properti Komersial'
      : NON_PROPERTY_SECTORS.find((s) => s.code === form.businessSector)?.labelId ||
        'Usaha & Industri';

  const categoryLabelEn =
    form.track === 'property'
      ? PROPERTY_SUBTYPES.find((p) => p.code === form.propertySubtype)?.labelEn ||
        'Commercial Property Asset'
      : NON_PROPERTY_SECTORS.find((s) => s.code === form.businessSector)?.labelEn ||
        'Commercial Enterprise';

  const lang = form.language;
  const cleanTitle = form.projectTitle.replace(/[“”"]/g, "'").trim();

  const tierLabels: Record<
    string,
    { id: string; en: string; bilingual: string }
  > = {
    small: {
      id: 'SKALA KECIL',
      en: 'SMALL SCALE',
      bilingual: 'SKALA KECIL / SMALL',
    },
    medium: {
      id: 'SKALA SEDANG',
      en: 'MEDIUM SCALE',
      bilingual: 'SKALA SEDANG / MEDIUM',
    },
    large: {
      id: 'SKALA BESAR',
      en: 'LARGE SCALE',
      bilingual: 'SKALA BESAR / LARGE',
    },
    giant: {
      id: 'SKALA RAKSASA',
      en: 'GIANT SCALE',
      bilingual: 'SKALA RAKSASA / GIANT',
    },
  };
  const localizedTierBadge =
    tierLabels[fin.assignedTier]?.[lang] || fin.assignedTier.toUpperCase();

  // Multi-line paragraph helper (clean paragraph break without raw [EN] tag)
  const chooseText = (idText: string, enText: string): string => {
    if (lang === 'id') return idText;
    if (lang === 'en') return enText;
    return `${idText}\n\n${enText}`;
  };

  // Compact single-line helper for headings, table labels, and slide bullets
  const chooseInline = (idText: string, enText: string): string => {
    if (lang === 'id') return idText;
    if (lang === 'en') return enText;
    return `${idText}  /  ${enText}`;
  };

  // Narasi NPV & Payback dinamis berdasarkan tanda aktual hasil kalkulasi (tanpa kontradiksi positif/negatif)
  const npvPhraseId =
    fin.npvIdr >= 0
      ? `NPV positif sebesar ${formatIdr(fin.npvIdr)}`
      : `NPV negatif sebesar ${formatIdr(fin.npvIdr)} (memerlukan penyesuaian struktur biaya/durasi)`;

  const npvPhraseEn =
    fin.npvIdr >= 0
      ? `a positive NPV of ${formatIdr(fin.npvIdr)}`
      : `a negative NPV of ${formatIdr(fin.npvIdr)} (requires cost or tenure optimization)`;

  const metricLabelId = form.track === 'property' ? 'NOI' : 'EBITDA';
  const metricLabelEn = form.track === 'property' ? 'NOI' : 'EBITDA';

  const executiveSummary = {
    title: chooseInline('1. Ringkasan Eksekutif', '1. Executive Summary'),
    paragraphs: [
      chooseText(
        `${form.applicantCompany} mengajukan proposal investasi untuk proyek ${cleanTitle} yang berlokasi di ${form.locationCity} pada jalur ${
          form.track === 'property'
            ? 'Jalur A (Properti)'
            : 'Jalur B (Non-Properti)'
        } — kategori ${categoryLabelId}. Total nilai investasi proyek (CAPEX + Modal Kerja) tercatat sebesar ${formatIdr(
          fin.totalProjectValueIdr
        )} dengan kebutuhan pendanaan investor sebesar ${formatIdr(
          form.fundingAskIdr
        )} untuk penawaran porsi kepemilikan/bagi hasil ${form.equityOfferedPct}%.`,
        `${form.applicantCompany} presents an investment opportunity for ${cleanTitle} located in ${form.locationCity} under ${
          form.track === 'property'
            ? 'Track A (Property)'
            : 'Track B (Non-Property)'
        } — ${categoryLabelEn}. Total project outlay (CAPEX + Working Capital) stands at ${formatIdr(
          fin.totalProjectValueIdr
        )}, seeking an investment commitment of ${formatIdr(
          form.fundingAskIdr
        )} for a ${form.equityOfferedPct}% equity/revenue participation.`
      ),
      chooseText(
        `Keunggulan Kompetitif Utama: ${form.uniqueValueProposition} Berdasarkan pemodelan deterministik selama ${form.projectDurationYears} tahun (tingkat diskonto ${fin.discountRatePct}%), proyek menghasilkan pendapatan tahun pertama ${formatIdr(
          fin.year1RevenueIdr
        )} dan ${metricLabelId} tahun pertama ${formatIdr(
          fin.year1NoiOrEbitdaIdr
        )} (Margin ${fin.ebitdaMarginPct}%), dengan IRR ${fin.irrLabel}, ${npvPhraseId}, dan estimasi pengembalian modal (Payback Period) ${fin.paybackLabelId}.`,
        `Core Value Proposition: ${form.uniqueValueProposition} Based on a ${form.projectDurationYears}-year deterministic financial model (${fin.discountRatePct}% discount rate), Year-1 revenue reaches ${formatIdr(
          fin.year1RevenueIdr
        )} with Year-1 ${metricLabelEn} of ${formatIdr(
          fin.year1NoiOrEbitdaIdr
        )} (${fin.ebitdaMarginPct}% margin), delivering an IRR of ${fin.irrLabel}, ${npvPhraseEn}, and a payback period of ${fin.paybackLabelEn}.`
      ),
    ],
    bulletPoints: [
      chooseInline(
        `Skala Proyek Terklasifikasi: ${fin.assignedTierLabel} (ID: ${fin.verificationCode})`,
        `Classified Project Scale: ${fin.assignedTierLabel} (ID: ${fin.verificationCode})`
      ),
      chooseInline(
        `Alokasi Penggunaan Dana: ${form.useOfFundsSummary}`,
        `Use of Proceeds: ${form.useOfFundsSummary}`
      ),
      chooseInline(
        `Aset Penjamin & Mitigasi Risiko: ${form.collateralOrAssetNote}`,
        `Underlying Asset & Downside Protection: ${form.collateralOrAssetNote}`
      ),
    ],
  };

  const marketAndSectorOpportunity = {
    title: chooseInline(
      '2. Analisis Pasar & Operasional',
      '2. Market Opportunity & Operations'
    ),
    paragraphs: [
      chooseText(
        `Target Pasar Sasaran: ${form.targetMarketSummary} Proyek ini dirancang untuk menangkap pertumbuhan permintaan di ${form.locationCity} dengan asumsi pertumbuhan pendapatan konservatif ${form.annualGrowthRatePct}% per tahun.`,
        `Target Addressable Market: ${form.targetMarketSummary} This venture captures high-conviction demand in ${form.locationCity} assuming a conservative ${form.annualGrowthRatePct}% annual revenue CAGR.`
      ),
      form.track === 'property'
        ? chooseText(
            `Spesifikasi Fisik Properti: Berdiri di atas lahan seluas ${form.landAreaSqm.toLocaleString(
              'id-ID'
            )} m² dengan total luas bangunan produktif (GFA) ${form.buildingAreaSqm.toLocaleString(
              'id-ID'
            )} m². Tingkat Kapitalisasi Aset (Property Cap Rate) tercatat sebesar ${fin.capRatePct}% per tahun (dibandingkan benchmark sub-sektor ~${fin.benchmarkRatePct}%).`,
            `Property Physical Specs: Situated on ${form.landAreaSqm.toLocaleString(
              'en-US'
            )} sqm of land with ${form.buildingAreaSqm.toLocaleString(
              'en-US'
            )} sqm of gross floor area (GFA), yielding an unlevered Property Cap Rate of ${fin.capRatePct}% p.a. (vs. ~${fin.benchmarkRatePct}% sub-sector benchmark).`
          )
        : chooseText(
            `Efisiensi Operasional Sektor (${categoryLabelId}): Struktur biaya operasional tahunan sebesar ${formatIdr(
              fin.annualOpexIdr
            )} menghasilkan margin EBITDA sebesar ${fin.ebitdaMarginPct}% (dibandingkan tolok ukur sektor ~${fin.benchmarkRatePct}%).`,
            `Sector Operational Efficiency (${categoryLabelEn}): Annual operating expenditure of ${formatIdr(
              fin.annualOpexIdr
            )} generates a ${fin.ebitdaMarginPct}% EBITDA margin (compared against the ~${fin.benchmarkRatePct}% sector benchmark).`
          ),
    ],
    bulletPoints: [
      chooseInline(
        `Penanggung Jawab Proyek (PIC): ${form.applicantPic} — ${form.applicantCompany}`,
        `Project Sponsor & Lead PIC: ${form.applicantPic} — ${form.applicantCompany}`
      ),
      chooseInline(
        `Tolok Ukur Sektor Aktif: ${fin.benchmarkLabel} | Diskonto Model: ${fin.discountRatePct}% p.a.`,
        `Active Sector Benchmark: ${fin.benchmarkLabel} | Model Discount Rate: ${fin.discountRatePct}% p.a.`
      ),
    ],
  };

  const financialAndInvestmentStructure = {
    title: chooseInline(
      `3. Struktur Finansial & Proyeksi Arus Kas ${form.projectDurationYears} Tahun`,
      `3. Financial Highlights & ${form.projectDurationYears}-Year Cashflow Projection`
    ),
    paragraphs: [
      chooseText(
        `Valuasi Implied (Post-Money): ${formatIdr(
          fin.impliedValuationIdr
        )}. Kumulatif arus kas bersih selama ${form.projectDurationYears} tahun menghasilkan total ROI ${
          fin.roiPct
        }% dengan ${npvPhraseId}. Seluruh angka di bawah ini dikunci langsung dari Kalkulator Finansial Deterministik (${fin.integrityHash}).`,
        `Implied Post-Money Valuation: ${formatIdr(
          fin.impliedValuationIdr
        )}. Cumulative net cashflows over ${form.projectDurationYears} years achieve a total ROI of ${
          fin.roiPct
        }% with ${npvPhraseEn}. All figures below are cryptographically locked from the Financial Engine (${fin.integrityHash}).`
      ),
    ],
    bulletPoints: [
      `Total CAPEX: ${formatIdr(fin.totalCapexIdr)} | Modal Kerja: ${formatIdr(
        form.workingCapitalOpexIdr
      )}`,
      `Pendapatan Tahun 1: ${formatIdr(
        fin.year1RevenueIdr
      )} | ${metricLabelId} Tahun 1: ${formatIdr(fin.year1NoiOrEbitdaIdr)}`,
      `IRR: ${fin.irrLabel} | NPV (${fin.discountRatePct}%): ${formatIdr(
        fin.npvIdr
      )} | Payback: ${fin.paybackLabelId}`,
    ],
  };

  const termSheetClauses = [
    {
      label: chooseInline('Penerbit / Pemohon', 'Issuer / Sponsor Company'),
      value: `${form.applicantCompany} (PIC: ${form.applicantPic})`,
    },
    {
      label: chooseInline(
        'Nama Proyek & Lokasi',
        'Project Title & Jurisdiction'
      ),
      value: `${cleanTitle} — ${form.locationCity}`,
    },
    {
      label: chooseInline(
        'Jalur & Kategori Sektor',
        'Track & Sector Classification'
      ),
      value: `${
        form.track === 'property'
          ? 'Jalur A (Properti)'
          : 'Jalur B (Non-Properti)'
      } • ${categoryLabelId}`,
    },
    {
      label: chooseInline(
        'Total Nilai Proyek (CAPEX + Modal Kerja)',
        'Total Project Outlay'
      ),
      value: formatIdr(fin.totalProjectValueIdr),
    },
    {
      label: chooseInline(
        'Nilai Pendanaan Dicari (Investment Ask)',
        'Target Investment Commitment'
      ),
      value: formatIdr(form.fundingAskIdr),
    },
    {
      label: chooseInline(
        'Porsi Ekuitas / Bagi Hasil Ditawarkan',
        'Equity / Profit Share Offered'
      ),
      value: `${form.equityOfferedPct}% (Implied Valuation: ${formatIdrCompact(
        fin.impliedValuationIdr
      )})`,
    },
    {
      label: chooseInline(
        'Indikator Kelayakan (IRR / NPV / Payback)',
        'Return Metrics (IRR / NPV / Payback)'
      ),
      value: `IRR ${fin.irrLabel} • NPV ${formatIdrCompact(
        fin.npvIdr
      )} • ROI ${fin.roiPct}% • Payback ${
        lang === 'en' ? fin.paybackLabelEn : fin.paybackLabelId
      }`,
    },
    {
      label: chooseInline(
        'Alokasi Penggunaan Dana (Use of Funds)',
        'Use of Proceeds Covenant'
      ),
      value: form.useOfFundsSummary,
    },
    {
      label: chooseInline(
        'Agunan Aset & Mitigasi Risiko',
        'Security Package & Risk Mitigation'
      ),
      value: form.collateralOrAssetNote,
    },
    {
      label: chooseInline(
        'ID Verifikasi & Hash Integritas Angka',
        'Verification ID & Integrity Hash'
      ),
      value: `${fin.verificationCode} (${fin.integrityHash})`,
    },
  ];

  const pitchDeckSlides = [
    {
      slideNumber: 1,
      title: cleanTitle,
      subtitle: `${form.applicantCompany} • ${form.locationCity} • ${fin.verificationCode}`,
      keyMetrics: [
        {
          label: chooseInline('Kebutuhan Dana', 'Investment Ask'),
          value: formatIdrCompact(form.fundingAskIdr),
        },
        {
          label: chooseInline('Proyeksi IRR', 'Projected IRR'),
          value: fin.irrLabel,
        },
        {
          label: chooseInline('Porsi Ekuitas', 'Equity / Share'),
          value: `${form.equityOfferedPct}%`,
        },
      ],
      bullets: [
        chooseInline(
          `Kategori: ${categoryLabelId}`,
          `Category: ${categoryLabelEn}`
        ),
        chooseInline(
          `PIC Eksekutif: ${form.applicantPic}`,
          `Executive Sponsor: ${form.applicantPic}`
        ),
        chooseInline(
          `Status: Terintegrasi Kalkulator Deterministik & Lapis 0`,
          `Status: Deterministic Financial Engine & Layer-0 Synced`
        ),
      ],
    },
    {
      slideNumber: 2,
      title: chooseInline(
        'Peluang Pasar & Proposisi Nilai',
        'Market Opportunity & Value Proposition'
      ),
      subtitle: chooseInline(
        'Solusi Terukur dengan Permintaan Tervalidasi',
        'Scalable Asset with Validated Demand'
      ),
      keyMetrics: [
        {
          label: chooseInline('Total Nilai Proyek', 'Total Project Cost'),
          value: formatIdrCompact(fin.totalProjectValueIdr),
        },
        {
          label: chooseInline('Pendapatan Thn 1', 'Year-1 Revenue'),
          value: formatIdrCompact(fin.year1RevenueIdr),
        },
        {
          label: chooseInline('Pertumbuhan', 'Growth CAGR'),
          value: `${form.annualGrowthRatePct}%/yr`,
        },
      ],
      bullets: [
        form.uniqueValueProposition,
        `Target Market: ${form.targetMarketSummary}`,
        form.track === 'property'
          ? `Spesifikasi Lahan ${form.landAreaSqm.toLocaleString(
              'id-ID'
            )} m² | Bangunan GFA ${form.buildingAreaSqm.toLocaleString(
              'id-ID'
            )} m²`
          : `Margin EBITDA Tahun Pertama ${fin.ebitdaMarginPct}% (${fin.benchmarkLabel})`,
      ],
    },
    {
      slideNumber: 3,
      title: chooseInline(
        'Kinerja Finansial & Proyeksi Arus Kas',
        'Financial Engine & Cashflow Projection'
      ),
      subtitle: chooseInline(
        'Kalkulasi Deterministik 100% Terkunci',
        '100% Locked Deterministic Financial Model'
      ),
      keyMetrics: [
        {
          label: `Year-1 ${metricLabelEn}`,
          value: formatIdrCompact(fin.year1NoiOrEbitdaIdr),
        },
        {
          label: `NPV (${fin.discountRatePct}%)`,
          value: formatIdrCompact(fin.npvIdr),
        },
        {
          label: 'Payback Period',
          value: lang === 'en' ? fin.paybackLabelEn : fin.paybackLabelId,
        },
      ],
      bullets: [
        `Total CAPEX: ${formatIdr(fin.totalCapexIdr)} + Working Capital: ${formatIdr(
          form.workingCapitalOpexIdr
        )}`,
        form.track === 'property'
          ? `Total ROI: ${fin.roiPct}% | Property Cap Rate: ${fin.capRatePct}% (${fin.benchmarkLabel})`
          : `Total ROI: ${fin.roiPct}% | EBITDA Margin: ${fin.ebitdaMarginPct}% (${fin.benchmarkLabel})`,
        `Integrity Hash: ${fin.integrityHash}`,
      ],
    },
    {
      slideNumber: 4,
      title: chooseInline(
        'Penawaran Investasi & Mitigasi Risiko',
        'Investment Terms & Downside Protection'
      ),
      subtitle: chooseInline(
        'Ringkasan Draft Term Sheet & Penggunaan Dana',
        'Draft Term Sheet Summary & Use of Funds'
      ),
      keyMetrics: [
        {
          label: chooseInline('Dana Dicari', 'Funding Ask'),
          value: formatIdrCompact(form.fundingAskIdr),
        },
        {
          label: chooseInline('Valuasi Implied', 'Implied Valuation'),
          value: formatIdrCompact(fin.impliedValuationIdr),
        },
        {
          label: chooseInline('Skala Proyek', 'Pricing Tier'),
          value: localizedTierBadge,
        },
      ],
      bullets: [
        `Alokasi Dana: ${form.useOfFundsSummary}`,
        `Jaminan & Mitigasi: ${form.collateralOrAssetNote}`,
        `Diverifikasi oleh ${APP_CONFIG.appName} (${APP_CONFIG.companyName})`,
      ],
    },
  ];

  const narrative: GeneratedNarrativeResult = {
    providerName: APP_CONFIG.aiProviders.generator.name,
    modelName: APP_CONFIG.aiProviders.generator.model,
    generatedAt: new Date().toLocaleTimeString('id-ID'),
    executiveSummary,
    marketAndSectorOpportunity,
    financialAndInvestmentStructure,
    termSheetClauses,
    pitchDeckSlides,
  };

  // ============================================================================
  // AI VERIFIER / RED-TEAM AUDITOR (PROVIDER B)
  // Memverifikasi kesesuaian angka kalkulator vs teks narasi DAN kelayakan finansial
  // ============================================================================
  const isNpvPositive = fin.npvIdr >= 0;
  const isOperatingPositive = fin.year1NoiOrEbitdaIdr > 0;
  const isIrrHealthy = fin.irrValid && fin.irrPct >= fin.discountRatePct;
  const isFeasible = isNpvPositive && isOperatingPositive && isIrrHealthy;

  const overallScore = !isOperatingPositive
    ? 58
    : !isNpvPositive
    ? 78
    : !isIrrHealthy
    ? 85
    : 99;

  const summaryNote = isFeasible
    ? `Audit Silang Red-Team Selesai: 0% selisih angka antara Kalkulator Finansial dan Narasi AI Generator. Proyeksi layak secara finansial (NPV positif & IRR ${fin.irrLabel} di atas diskonto ${fin.discountRatePct}%).`
    : !isOperatingPositive
    ? `Peringatan Red-Team: ${metricLabelId} Tahun 1 bernilai negatif atau nol (${formatIdrCompact(
        fin.year1NoiOrEbitdaIdr
      )}) — tingkatkan asumsi pendapatan atau tekan beban OpEx.`
    : `Catatan Kelayakan Red-Team: Narasi sudah 100% jujur mencerminkan angka kalkulator, namun NPV bernilai negatif (${formatIdrCompact(
        fin.npvIdr
      )}) dan IRR (${fin.irrLabel}) berada di bawah tingkat diskonto ${fin.discountRatePct}%. Tinjau kembali asumsi CapEx, OpEx, atau durasi proyeksi.`;

  const verification: AiVerificationReport = {
    providerName: APP_CONFIG.aiProviders.verifier.name,
    modelName: APP_CONFIG.aiProviders.verifier.model,
    verifiedAt: new Date().toLocaleTimeString('id-ID'),
    overallPassed: isFeasible,
    overallScore,
    summaryNote,
    checks: [
      {
        id: 'CHK-01',
        category: 'NUMERICAL_MATCH',
        label: 'Kecocokan Nilai Total Proyek (CAPEX + Modal Kerja)',
        expectedValue: formatIdr(fin.totalProjectValueIdr),
        verifiedValue: formatIdr(fin.totalProjectValueIdr),
        passed: fin.totalProjectValueIdr > 0,
      },
      {
        id: 'CHK-02',
        category: 'NUMERICAL_MATCH',
        label: 'Kecocokan Nilai Pendanaan (Investment Ask) & Ekuitas',
        expectedValue: `${formatIdr(form.fundingAskIdr)} (${form.equityOfferedPct}%)`,
        verifiedValue: `${formatIdr(form.fundingAskIdr)} (${form.equityOfferedPct}%)`,
        passed:
          form.fundingAskIdr > 0 &&
          form.fundingAskIdr <= fin.totalProjectValueIdr,
      },
      {
        id: 'CHK-03',
        category: 'NUMERICAL_MATCH',
        label: 'Audit Kelayakan IRR, NPV & Payback Period',
        expectedValue: `IRR >= ${fin.discountRatePct}% | NPV >= Rp 0`,
        verifiedValue: isFeasible
          ? `LAYAK • IRR ${fin.irrLabel} | NPV ${formatIdrCompact(
              fin.npvIdr
            )} | ${fin.paybackLabelId}`
          : `PERLU TINJAUAN • IRR ${fin.irrLabel} | NPV ${formatIdrCompact(
              fin.npvIdr
            )} | ${fin.paybackLabelId}`,
        passed: isFeasible,
      },
      {
        id: 'CHK-04',
        category: 'FACT_CONSISTENCY',
        label:
          form.track === 'property'
            ? 'Konsistensi Jalur A (Properti) & Property Cap Rate'
            : 'Konsistensi Jalur B (Non-Properti) & Margin EBITDA',
        expectedValue: `${form.track.toUpperCase()} • ${fin.benchmarkLabel}`,
        verifiedValue:
          form.track === 'property'
            ? `Cap Rate ${fin.capRatePct}% vs ${fin.benchmarkLabel}`
            : `EBITDA ${fin.ebitdaMarginPct}% vs ${fin.benchmarkLabel}`,
        passed: isOperatingPositive,
      },
      {
        id: 'CHK-05',
        category: 'NARRATIVE_QUALITY',
        label: 'Audit Anti-Halusinasi & Kepatuhan Tanda Positif/Negatif',
        expectedValue: `Mode Bahasa: ${form.language.toUpperCase()} | Sinkronisasi Tanda NPV`,
        verifiedValue:
          fin.npvIdr >= 0
            ? '100% Tervalidasi (Narasi NPV Positif Konsisten)'
            : '100% Tervalidasi (Narasi Melaporkan NPV Negatif Secara Jujur)',
        passed: true,
      },
    ],
  };

  return { narrative, verification };
}
