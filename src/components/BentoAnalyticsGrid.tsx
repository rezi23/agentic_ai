import React, { useMemo, useState } from 'react';
import { Building2, Layers, MapPin } from 'lucide-react';
import { ProposalFormData } from '../types/proposal.types';
import {
  runFinancialCalculator,
  runLayer0Validation,
} from '../engines/financialEngine';

interface BentoAnalyticsGridProps {
  proposals: ProposalFormData[];
  onSelectProposal?: (id: string) => void;
}

export function formatIdrShortM(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return 'Rp 0';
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

export const BentoAnalyticsGrid: React.FC<BentoAnalyticsGridProps> = ({
  proposals,
  onSelectProposal,
}) => {
  const [selectedLocIndex, setSelectedLocIndex] = useState<number>(0);
  const [selectedDateIdx, setSelectedDateIdx] = useState<number | null>(null);

  // 100% Dynamic Calculation from Actual Proposals List
  const computed = useMemo(
    () =>
      proposals.map((p) => ({
        proposal: p,
        fin: runFinancialCalculator(p),
        l0: runLayer0Validation(p),
      })),
    [proposals]
  );

  const totalCount = computed.length;

  // ==========================================================================
  // 1. CARD 1 (TOP-LEFT): NILAI PROYEK PER SEKTOR (100% DYNAMIC)
  // ==========================================================================
  const propTotalIdr = computed
    .filter((c) => c.proposal.track === 'property')
    .reduce((acc, c) => acc + c.fin.totalProjectValueIdr, 0);

  const energyTotalIdr = computed
    .filter((c) => c.proposal.businessSector === 'renewable_energy')
    .reduce((acc, c) => acc + c.fin.totalProjectValueIdr, 0);

  const logisticsTotalIdr = computed
    .filter((c) => c.proposal.businessSector === 'logistics_aviation')
    .reduce((acc, c) => acc + c.fin.totalProjectValueIdr, 0);

  const fnbOtherTotalIdr = computed
    .filter(
      (c) =>
        c.proposal.track === 'non_property' &&
        c.proposal.businessSector !== 'renewable_energy' &&
        c.proposal.businessSector !== 'logistics_aviation'
    )
    .reduce((acc, c) => acc + c.fin.totalProjectValueIdr, 0);

  const grandTotalIdr =
    propTotalIdr + energyTotalIdr + logisticsTotalIdr + fnbOtherTotalIdr;

  const sectorBreakdown = [
    {
      code: 'PROP',
      label: 'Properti',
      count: computed.filter((c) => c.proposal.track === 'property').length,
      amountIdr: propTotalIdr,
      dotColor: '#EF4444', // Coral Red
    },
    {
      code: 'ENRG',
      label: 'Energi Surya',
      count: computed.filter(
        (c) => c.proposal.businessSector === 'renewable_energy'
      ).length,
      amountIdr: energyTotalIdr,
      dotColor: '#F97316', // Amber Orange
    },
    {
      code: 'LOGS',
      label: 'Logistik & Aviasi',
      count: computed.filter(
        (c) => c.proposal.businessSector === 'logistics_aviation'
      ).length,
      amountIdr: logisticsTotalIdr,
      dotColor: '#22C55E', // Emerald Lime
    },
    {
      code: 'FNB',
      label: 'F&B & Lainnya',
      count: computed.filter(
        (c) =>
          c.proposal.track === 'non_property' &&
          c.proposal.businessSector !== 'renewable_energy' &&
          c.proposal.businessSector !== 'logistics_aviation'
      ).length,
      amountIdr: fnbOtherTotalIdr,
      dotColor: '#9CA3AF', // Muted Grey
    },
  ];

  // ==========================================================================
  // 2. CARD 2 (TOP-RIGHT): DISTRIBUSI WILAYAH & SKALA PROYEK (100% DYNAMIC)
  // Grouped directly from proposals[].locationCity so numbers match table 100%
  // ==========================================================================
  const locationGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        city: string;
        count: number;
        totalIdr: number;
        firstProposalId: string;
        tracks: Set<string>;
      }
    >();

    computed.forEach((c) => {
      const cityKey = c.proposal.locationCity.trim() || 'Lokasi Belum Diisi';
      const existing = map.get(cityKey);
      if (existing) {
        existing.count += 1;
        existing.totalIdr += c.fin.totalProjectValueIdr;
        existing.tracks.add(
          c.proposal.track === 'property' ? 'Properti' : 'Non-Properti'
        );
      } else {
        map.set(cityKey, {
          city: cityKey,
          count: 1,
          totalIdr: c.fin.totalProjectValueIdr,
          firstProposalId: c.proposal.id,
          tracks: new Set([
            c.proposal.track === 'property' ? 'Properti' : 'Non-Properti',
          ]),
        });
      }
    });

    return Array.from(map.values()).sort((a, b) => b.totalIdr - a.totalIdr);
  }, [computed]);

  const safeLocIdx =
    locationGroups.length > 0
      ? Math.min(selectedLocIndex, locationGroups.length - 1)
      : 0;
  const highlightedLoc = locationGroups[safeLocIdx] || null;

  // ==========================================================================
  // 3. CARD 3 (BOTTOM-LEFT): PIPELINE VERIFIKASI PROPOSAL (100% LOGICAL & SYNCED)
  // Step 1: Modul 0 Masuk (all proposals)
  // Step 2: Lolos Lapis 0 (proposals where l0.passed && workflowStatus !== 'action_required' && workflowStatus !== 'draft_modul0')
  // Step 3: Siap Ekspor / Terverifikasi AI (proposals where workflowStatus === 'verified_ready' && l0.passed)
  // ==========================================================================
  const modul0Count = totalCount;
  const modul0Pct = totalCount > 0 ? 100 : 0;

  const l0ReadyCount = computed.filter(
    (c) =>
      c.l0.passed &&
      c.proposal.modul0Completed &&
      c.proposal.workflowStatus !== 'action_required' &&
      c.proposal.workflowStatus !== 'draft_modul0'
  ).length;
  const l0ReadyPct =
    totalCount > 0 ? Math.round((l0ReadyCount / totalCount) * 100) : 0;

  const verifiedCount = computed.filter(
    (c) => c.l0.passed && c.proposal.workflowStatus === 'verified_ready'
  ).length;
  const verifiedPct =
    totalCount > 0 ? Math.round((verifiedCount / totalCount) * 100) : 0;

  // ==========================================================================
  // 4. CARD 4 (BOTTOM-RIGHT): KOMPOSISI JALUR & TREN AKTUAL (100% SYNCED)
  // Groups actual proposals by creation date (e.g., "24 Nov", "25 Nov", "26 Nov")
  // ==========================================================================
  const propertyProposals = computed.filter(
    (c) => c.proposal.track === 'property'
  );
  const nonPropertyProposals = computed.filter(
    (c) => c.proposal.track === 'non_property'
  );
  const whiteLabelProposals = computed.filter(
    (c) => c.proposal.licenseMode === 'white_label'
  );

  const datePoints = useMemo(() => {
    if (computed.length === 0) {
      return [
        {
          dateLabel: 'Kosong',
          x: 180,
          propCum: 0,
          bizCum: 0,
          wlCum: 0,
          totalCum: 0,
          totalValueIdr: 0,
        },
      ];
    }

    // Extract short date prefix (e.g. "24 Nov 2026") from createdAt
    const buckets = new Map<
      string,
      { prop: number; biz: number; wl: number; valIdr: number }
    >();

    // Process from oldest to newest
    [...computed].reverse().forEach((c) => {
      const datePart = (c.proposal.createdAt.split('•')[0] || 'Hari Ini')
        .trim()
        .replace(' 2026', '');
      const cur = buckets.get(datePart) || {
        prop: 0,
        biz: 0,
        wl: 0,
        valIdr: 0,
      };
      if (c.proposal.track === 'property') cur.prop += 1;
      else cur.biz += 1;
      if (c.proposal.licenseMode === 'white_label') cur.wl += 1;
      cur.valIdr += c.fin.totalProjectValueIdr;
      buckets.set(datePart, cur);
    });

    const entries = Array.from(buckets.entries());
    // Ensure at least 3 points for a smooth curve display
    let propAcc = 0;
    let bizAcc = 0;
    let wlAcc = 0;
    let valAcc = 0;

    const rawPoints = entries.map(([label, d]) => {
      propAcc += d.prop;
      bizAcc += d.biz;
      wlAcc += d.wl;
      valAcc += d.valIdr;
      return {
        dateLabel: label,
        propCum: propAcc,
        bizCum: bizAcc,
        wlCum: wlAcc,
        totalCum: propAcc + bizAcc,
        totalValueIdr: valAcc,
      };
    });

    if (rawPoints.length === 1) {
      rawPoints.unshift({
        dateLabel: 'Awal',
        propCum: 0,
        bizCum: 0,
        wlCum: 0,
        totalCum: 0,
        totalValueIdr: 0,
      });
    }

    const count = rawPoints.length;
    return rawPoints.map((pt, idx) => {
      // Spread points between x=52 and x=285 so right pills remain completely clear
      const x =
        count === 1 ? 170 : Math.round(52 + (idx / (count - 1)) * 233);
      return { ...pt, x };
    });
  }, [computed]);

  const maxYAxis = Math.max(5, totalCount + 1);
  const valueToY = (countVal: number): number => {
    const ratio = Math.min(1, Math.max(0, countVal / maxYAxis));
    // y=168 is 0, y=34 is maxYAxis
    return Math.round(168 - ratio * 134);
  };

  const activeDateIdx =
    selectedDateIdx !== null && selectedDateIdx < datePoints.length
      ? selectedDateIdx
      : Math.max(0, datePoints.length - 1);
  const activeDatePt = datePoints[activeDateIdx] || datePoints[0];

  const buildSmoothSvgPath = (
    pts: { x: number; y: number }[]
  ): string => {
    if (pts.length === 0) return '';
    if (pts.length === 1) return `M 36 ${pts[0].y} L 325 ${pts[0].y}`;
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const curr = pts[i];
      const next = pts[i + 1];
      const midX = (curr.x + next.x) / 2;
      d += ` C ${midX} ${curr.y}, ${midX} ${next.y}, ${next.x} ${next.y}`;
    }
    return d;
  };

  const propPath = buildSmoothSvgPath(
    datePoints.map((p) => ({ x: p.x, y: valueToY(p.propCum) }))
  );
  const bizPath = buildSmoothSvgPath(
    datePoints.map((p) => ({ x: p.x, y: valueToY(p.bizCum) }))
  );
  const wlPath = buildSmoothSvgPath(
    datePoints.map((p) => ({ x: p.x, y: valueToY(p.wlCum) }))
  );

  const activeNodeY = valueToY(
    Math.max(activeDatePt.propCum, activeDatePt.bizCum)
  );

  return (
    <div className="grid lg:grid-cols-2 gap-4">
      {/* ================================================================== */}
      {/* CARD 1 (TOP-LEFT): NILAI PROYEK PER SEKTOR (RADIAL ARC GAUGE)      */}
      {/* ================================================================== */}
      <div className="bento-card p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-semibold text-[#1A1918] tracking-normal">
            Nilai Proyek per Sektor
          </h3>
          <span className="px-2.5 py-1 rounded-full bg-[#E6E2DA] text-[11px] font-medium text-[#6E6A63] tabular-nums">
            {totalCount} Proposal Aktif
          </span>
        </div>

        <div className="grid sm:grid-cols-12 gap-5 items-center my-2">
          {/* Left: Enlarged 240-Degree Radial Arc */}
          <div className="sm:col-span-5 flex items-center justify-center">
            <div className="relative w-44 h-44 flex items-center justify-center">
              <svg
                viewBox="0 0 220 200"
                className="w-full h-full overflow-visible"
                aria-label="Grafik Radial Total Nilai Proyek"
              >
                <defs>
                  <linearGradient
                    id="vdeRadialGrad"
                    x1="0%"
                    y1="100%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor="#22C55E" />
                    <stop offset="48%" stopColor="#F97316" />
                    <stop offset="100%" stopColor="#EF4444" />
                  </linearGradient>
                  <filter
                    id="arcGlow"
                    x="-20%"
                    y="-20%"
                    width="140%"
                    height="140%"
                  >
                    <feDropShadow
                      dx="0"
                      dy="3"
                      stdDeviation="4"
                      floodColor="#F97316"
                      floodOpacity="0.2"
                    />
                  </filter>
                </defs>

                {/* Background track arc */}
                <path
                  d="M 34 152 A 88 88 0 1 1 186 152"
                  fill="none"
                  stroke="#E6E2DA"
                  strokeWidth="7"
                  strokeLinecap="round"
                />

                {/* Active Spectrum Gradient Arc (only colored when grandTotalIdr > 0) */}
                {grandTotalIdr > 0 && (
                  <path
                    d="M 34 152 A 88 88 0 1 1 186 152"
                    fill="none"
                    stroke="url(#vdeRadialGrad)"
                    strokeWidth="5.5"
                    strokeLinecap="round"
                    filter="url(#arcGlow)"
                  />
                )}
              </svg>

              {/* Centered Value */}
              <div className="absolute inset-0 flex flex-col items-center justify-center px-7 pt-3 text-center">
                <div className="font-display text-xl font-bold text-[#1A1918] whitespace-nowrap tabular-nums">
                  {formatIdrShortM(grandTotalIdr)}
                </div>
                <div className="text-[11px] font-medium text-[#6E6A63] mt-1">
                  Total Nilai Proyek
                </div>
              </div>
            </div>
          </div>

          {/* Right: Dotted Leader List (100% Synced with Table) */}
          <div className="sm:col-span-7 space-y-3.5 tabular-nums">
            {sectorBreakdown.map((item) => (
              <div
                key={item.code}
                className="flex items-center justify-between text-[13px]"
              >
                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.dotColor }}
                  />
                  <span className="font-medium text-[#6E6A63]">
                    {item.label}{' '}
                    <span className="text-[11px] text-[#8F897F]">
                      ({item.count})
                    </span>
                  </span>
                </div>
                <span className="dotted-leader" />
                <span className="font-semibold text-[#1A1918] shrink-0">
                  {formatIdrShortM(item.amountIdr)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ================================================================== */}
      {/* CARD 2 (TOP-RIGHT): DISTRIBUSI WILAYAH & SKALA PROYEK              */}
      {/* ================================================================== */}
      <div className="bento-card p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-[15px] font-semibold text-[#1A1918] tracking-normal">
              Distribusi Wilayah & Lokasi Proyek
            </h3>
            <p className="text-xs text-[#6E6A63] mt-0.5">
              Akumulasi nilai investasi berdasarkan yurisdiksi lokasi proposal aktif
            </p>
          </div>
          {highlightedLoc && (
            <div className="bg-[#1A1918] text-[#FAF8F5] px-3.5 py-2 rounded-xl text-right shrink-0">
              <div className="font-display text-sm font-bold text-[#22C55E] tabular-nums">
                {formatIdrShortM(highlightedLoc.totalIdr)}
              </div>
              <div className="text-[10px] text-[#D8D3C9] max-w-[150px] truncate">
                {highlightedLoc.city} ({highlightedLoc.count} Proyek)
              </div>
            </div>
          )}
        </div>

        {locationGroups.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-8 text-center text-xs text-[#6E6A63]">
            <span>Belum ada data wilayah proyek.</span>
          </div>
        ) : (
          <div className="space-y-2.5 my-3">
            {locationGroups.slice(0, 4).map((loc, idx) => {
              const sharePct =
                grandTotalIdr > 0
                  ? Math.round((loc.totalIdr / grandTotalIdr) * 100)
                  : 0;
              const isSelected = idx === safeLocIdx;
              const barColor =
                loc.totalIdr > 50_000_000_000
                  ? '#EF4444'
                  : loc.totalIdr >= 10_000_000_000
                  ? '#F97316'
                  : '#22C55E';

              return (
                <div
                  key={loc.city}
                  onClick={() => {
                    setSelectedLocIndex(idx);
                    if (onSelectProposal) onSelectProposal(loc.firstProposalId);
                  }}
                  className={`p-2.5 rounded-lg border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#EFECE6] border-[#1A1918]/20'
                      : 'bg-[#FAF8F5] hover:bg-[#EFECE6]/70 border-[#1A1918]/[0.07]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <MapPin
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: barColor }}
                      />
                      <span className="font-semibold text-[#1A1918] truncate">
                        {loc.city}
                      </span>
                      <span className="px-2 py-0.2 rounded-full bg-[#FAF8F5] border border-[#1A1918]/10 text-[10px] font-medium text-[#6E6A63] shrink-0">
                        {loc.count} Proyek
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums">
                      <span className="font-bold text-[#1A1918]">
                        {formatIdrShortM(loc.totalIdr)}
                      </span>
                      <span className="text-[11px] font-mono text-[#6E6A63] w-9 text-right">
                        {sharePct}%
                      </span>
                    </div>
                  </div>

                  {/* Proportional Progress Bar */}
                  <div className="w-full h-1.5 bg-[#E6E2DA] rounded-full overflow-hidden mt-2">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(6, sharePct)}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Bottom Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1A1918]/[0.08] text-[11px] font-medium text-[#6E6A63] tabular-nums">
          <span>Klik baris wilayah untuk menyorot proyek</span>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#EF4444]" />
              &gt; Rp 50 M
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#F97316]" />
              Rp 10–50 M
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
              &lt; Rp 10 M
            </span>
          </div>
        </div>
      </div>

      {/* ================================================================== */}
      {/* CARD 3 (BOTTOM-LEFT): PIPELINE VERIFIKASI (100% LOGICAL & SYNCED)  */}
      {/* ================================================================== */}
      <div className="bento-card p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-semibold text-[#1A1918] tracking-normal">
            Pipeline Verifikasi Proposal
          </h3>
          <span className="px-2.5 py-1 rounded-full bg-[#E6E2DA] text-[11px] font-medium text-[#6E6A63] tabular-nums">
            Konversi Aktual
          </span>
        </div>

        {/* 3 Top Headline Metrics */}
        <div className="grid grid-cols-3 gap-4 my-2 tabular-nums">
          <div>
            <div className="font-display text-xl font-bold text-[#1A1918]">
              {modul0Count} Proposal
            </div>
            <div className="text-xs text-[#6E6A63] mt-0.5">
              1. Modul 0 Masuk ({modul0Pct}%)
            </div>
          </div>
          <div>
            <div className="font-display text-xl font-bold text-[#1A1918]">
              {l0ReadyCount} Lolos ({l0ReadyPct}%)
            </div>
            <div className="text-xs text-[#6E6A63] mt-0.5">
              2. Validasi Lapis 0
            </div>
          </div>
          <div>
            <div className="font-display text-xl font-bold text-[#1A1918]">
              {verifiedCount} Selesai ({verifiedPct}%)
            </div>
            <div className="text-xs text-[#6E6A63] mt-0.5">
              3. Terverifikasi AI
            </div>
          </div>
        </div>

        {/* Horizontal Multi-Layer Gradient Stream / Funnel Visualization */}
        <div className="relative pt-2 pb-1">
          <svg
            viewBox="0 0 460 135"
            className="w-full h-32 overflow-visible"
            aria-label="Funnel Verifikasi Proposal"
          >
            <defs>
              <linearGradient
                id="streamGrad"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%"
              >
                <stop offset="0%" stopColor="#22C55E" />
                <stop offset="46%" stopColor="#F97316" />
                <stop offset="100%" stopColor="#EF4444" />
              </linearGradient>
            </defs>

            {/* Outer Halo Stream Layer */}
            <path
              d="M 0 54 C 55 54, 75 34, 125 34 C 185 34, 200 50, 245 50 C 295 50, 325 14, 385 14 L 460 14 L 460 121 L 385 121 C 325 121, 295 85, 245 85 C 200 85, 185 101, 125 101 C 75 101, 55 81, 0 81 Z"
              fill="url(#streamGrad)"
              opacity={totalCount > 0 ? '0.16' : '0.05'}
            />

            {/* Middle Stream Layer */}
            <path
              d="M 0 59 C 55 59, 75 43, 125 43 C 185 43, 200 55, 245 55 C 295 55, 325 28, 385 28 L 460 28 L 460 107 L 385 107 C 325 107, 295 80, 245 80 C 200 80, 185 92, 125 92 C 75 92, 55 76, 0 76 Z"
              fill="url(#streamGrad)"
              opacity={totalCount > 0 ? '0.35' : '0.08'}
            />

            {/* Inner Core Stream Layer */}
            <path
              d="M 0 64 C 55 64, 75 53, 125 53 C 185 53, 200 60, 245 60 C 295 60, 325 44, 385 44 L 460 44 L 460 91 L 385 91 C 325 91, 295 75, 245 75 C 200 75, 185 82, 125 82 C 75 82, 55 71, 0 71 Z"
              fill="url(#streamGrad)"
              opacity={totalCount > 0 ? '1' : '0.15'}
            />

            {/* 3 Vertical Dashed Marker Lines with Dynamic Percentages */}
            {[
              {
                x: 68,
                topText: `${modul0Pct}%`,
                botText: `${modul0Count} Modul 0`,
                active: false,
              },
              {
                x: 230,
                topText: `${l0ReadyPct}%`,
                botText: `${l0ReadyCount} Lapis 0`,
                active: true,
              },
              {
                x: 392,
                topText: `${verifiedPct}%`,
                botText: `${verifiedCount} Siap Ekspor`,
                active: false,
              },
            ].map((mk, i) => (
              <g key={i}>
                <line
                  x1={mk.x}
                  y1="20"
                  x2={mk.x}
                  y2="114"
                  stroke="#1A1918"
                  strokeWidth="1.2"
                  strokeDasharray="2.5 2.5"
                />
                {/* Top Percentage Pill */}
                <rect
                  x={mk.x - 26}
                  y="0"
                  width="52"
                  height="20"
                  rx="10"
                  fill={mk.active ? '#1A1918' : '#E6E2DA'}
                />
                <text
                  x={mk.x}
                  y="13.5"
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill={mk.active ? '#FAF8F5' : '#1A1918'}
                >
                  {mk.topText}
                </text>

                {/* Bottom Count Pill */}
                <rect
                  x={mk.x - 40}
                  y="115"
                  width="80"
                  height="20"
                  rx="10"
                  fill="#E6E2DA"
                />
                <text
                  x={mk.x}
                  y="128.5"
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="600"
                  fill="#1A1918"
                >
                  {mk.botText}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>

      {/* ================================================================== */}
      {/* CARD 4 (BOTTOM-RIGHT): KOMPOSISI & TREN PENGAJUAN AKTUAL           */}
      {/* ================================================================== */}
      <div className="bento-card p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-[15px] font-semibold text-[#1A1918] tracking-normal">
              Komposisi Jalur & Tren Pengajuan Aktual
            </h3>
            <p className="text-xs text-[#6E6A63] mt-0.5">
              Akumulasi jumlah proposal berdasarkan tanggal pembuatan & jalur
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs tabular-nums">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E6E2DA] font-semibold text-[#1A1918]">
              <Building2 className="w-3.5 h-3.5 text-[#EF4444]" />
              {propertyProposals.length} Properti
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E6E2DA] font-semibold text-[#1A1918]">
              <Layers className="w-3.5 h-3.5 text-[#F97316]" />
              {nonPropertyProposals.length} Bisnis
            </span>
          </div>
        </div>

        {/* Dedicated Flex Split: Left SVG Spline Area (flex-1) + Right 3 Pill Column (w-32 shrink-0) */}
        <div className="flex items-center gap-3 pt-2">
          <div className="flex-1 min-w-0">
            <svg
              viewBox="0 0 340 185"
              className="w-full h-44 overflow-visible"
              aria-label="Grafik Tren Pengajuan Proposal Aktual"
            >
              <defs>
                <linearGradient
                  id="splineActiveGrad"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="0%"
                >
                  <stop offset="0%" stopColor="#84CC16" />
                  <stop offset="55%" stopColor="#F97316" />
                  <stop offset="100%" stopColor="#EF4444" />
                </linearGradient>
              </defs>

              {/* Realistic Y-Axis Grid Lines (0 to maxYAxis) */}
              {[1, 0.75, 0.5, 0.25, 0].map((ratio, idx) => {
                const y = Math.round(168 - ratio * 134);
                const valLabel = Math.round(ratio * maxYAxis);
                return (
                  <g key={idx}>
                    <text
                      x="4"
                      y={y + 3}
                      fontSize="9.5"
                      fontWeight="600"
                      fill="#6E6A63"
                    >
                      {valLabel}
                    </text>
                    <line
                      x1="28"
                      y1={y}
                      x2="328"
                      y2={y}
                      stroke="#E6E2DA"
                      strokeWidth="1"
                    />
                  </g>
                );
              })}

              {/* X-Axis Date Labels */}
              {datePoints.map((pt, idx) => (
                <text
                  key={idx}
                  x={pt.x}
                  y="183"
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="600"
                  fill="#6E6A63"
                >
                  {pt.dateLabel}
                </text>
              ))}

              {/* Series 3 (Bottom Grey): White-Label Cumulative */}
              <path
                d={wlPath}
                fill="none"
                stroke="#A8A298"
                strokeWidth="1.8"
                strokeDasharray="3 2"
              />

              {/* Series 2 (Middle Grey): Non-Properti Cumulative */}
              <path
                d={bizPath}
                fill="none"
                stroke="#6E6A63"
                strokeWidth="2"
              />

              {/* Series 1 (Top Spectrum Gradient): Properti Cumulative */}
              <path
                d={propPath}
                fill="none"
                stroke="url(#splineActiveGrad)"
                strokeWidth="2.5"
              />

              {/* Vertical Crosshair Dashed Line at Active Date Point */}
              <line
                x1={activeDatePt.x}
                y1="22"
                x2={activeDatePt.x}
                y2="168"
                stroke="#1A1918"
                strokeWidth="1.2"
                strokeDasharray="3 3"
              />

              {/* Highlighted Nodes on Curves */}
              <circle
                cx={activeDatePt.x}
                cy={valueToY(activeDatePt.propCum)}
                r="4.5"
                fill="#FAF8F5"
                stroke="#EF4444"
                strokeWidth="2.5"
              />
              <circle
                cx={activeDatePt.x}
                cy={valueToY(activeDatePt.bizCum)}
                r="4.5"
                fill="#FAF8F5"
                stroke="#6E6A63"
                strokeWidth="2.2"
              />

              {/* Carbon Obsidian Floating Metric Badge showing ACTUAL Count & Value */}
              <g
                transform={`translate(${Math.min(
                  210,
                  Math.max(30, activeDatePt.x - 56)
                )}, ${Math.max(14, activeNodeY - 34)})`}
              >
                <rect
                  x="0"
                  y="0"
                  width="116"
                  height="24"
                  rx="12"
                  fill="#1A1918"
                />
                <text
                  x="58"
                  y="15.5"
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="700"
                  fill="#FAF8F5"
                >
                  {activeDatePt.totalCum} Proyek{' '}
                  <tspan fill="#22C55E">
                    ({formatIdrShortM(activeDatePt.totalValueIdr)})
                  </tspan>
                </text>
              </g>

              {/* Interactive Hover Hit Columns */}
              {datePoints.map((pt, idx) => (
                <rect
                  key={pt.dateLabel + idx}
                  x={pt.x - 28}
                  y="18"
                  width="56"
                  height="152"
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setSelectedDateIdx(idx)}
                  onClick={() => setSelectedDateIdx(idx)}
                />
              ))}
            </svg>
          </div>

          {/* Dedicated Right Column for the 3 Direct Series Pill Labels with ACTUAL counts */}
          <div className="w-32 shrink-0 flex flex-col justify-between h-36 py-1 tabular-nums">
            <div
              className="px-3 py-1.5 rounded-full text-white text-[11px] font-semibold flex items-center justify-between whitespace-nowrap shadow-sm"
              style={{
                background:
                  'linear-gradient(90deg, #F97316 0%, #EF4444 100%)',
              }}
            >
              <span>Properti</span>
              <span className="font-mono font-bold">
                {propertyProposals.length}
              </span>
            </div>

            <div className="px-3 py-1.5 rounded-full bg-[#1A1918] text-[#FAF8F5] text-[11px] font-semibold flex items-center justify-between whitespace-nowrap">
              <span>Non-Properti</span>
              <span className="font-mono font-bold">
                {nonPropertyProposals.length}
              </span>
            </div>

            <div className="px-3 py-1.5 rounded-full bg-[#8C857B] text-white text-[11px] font-semibold flex items-center justify-between whitespace-nowrap">
              <span>White-Label</span>
              <span className="font-mono font-bold">
                {whiteLabelProposals.length}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
