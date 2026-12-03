import { jsPDF, GState } from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
import { APP_CONFIG } from '../../config/app.config';
import {
  FinancialCalculationResult,
  GeneratedNarrativeResult,
  ProposalFormData,
} from '../../types/proposal.types';
import { formatIdr, formatIdrCompact } from '../financialEngine';

export async function exportWatermarkedPdf(
  form: ProposalFormData,
  fin: FinancialCalculationResult,
  narrative: GeneratedNarrativeResult
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const isWatermarked = form.licenseMode === 'watermark';
  const verifyUrl = `${APP_CONFIG.verifyBaseUrl}${fin.verificationCode}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 180,
    margin: 1,
    color: { dark: '#0F1C33', light: '#FFFFFF' },
  });

  // Top Header Banner
  doc.setFillColor(15, 28, 51); // Navy #0F1C33
  doc.rect(0, 0, 210, 34, 'F');

  doc.setFillColor(190, 52, 85); // Crimson Accent #BE3455
  doc.rect(0, 34, 210, 2.5, 'F');

  doc.setTextColor(229, 184, 75);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(
    isWatermarked
      ? `${APP_CONFIG.appName.toUpperCase()} • SANDBOX WATERMARK EDITION`
      : `${form.applicantCompany.toUpperCase()} • WHITE-LABEL INVESTMENT DOCUMENT`,
    14,
    11
  );

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  const cleanTitle = form.projectTitle.replace(/[“”"]/g, "'").trim();
  const titleLines = doc.splitTextToSize(cleanTitle, 145) as string[];
  doc.text(titleLines.slice(0, 2), 14, 18.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `${form.applicantCompany} (PIC: ${form.applicantPic})  •  ${form.locationCity}  •  ID: ${fin.verificationCode}`,
    14,
    30
  );

  // Add QR code on top right
  doc.addImage(qrDataUrl, 'PNG', 176, 5, 22, 22);

  let cursorY = 44;

  // Dynamic multi-line Section Heading measurement so 2-line headings never collide with paragraphs
  doc.setTextColor(190, 52, 85);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  const section1HeadingLines = doc.splitTextToSize(
    narrative.executiveSummary.title,
    182
  ) as string[];
  doc.text(section1HeadingLines, 14, cursorY);
  cursorY += section1HeadingLines.length * 5.2 + 2.5;

  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.1);

  narrative.executiveSummary.paragraphs.forEach((p) => {
    const blocks = p.split(/\n\n+/);
    blocks.forEach((block, bIdx) => {
      const lines = doc.splitTextToSize(block.trim(), 182) as string[];
      if (bIdx > 0) {
        doc.setFont('helvetica', 'italic');
        doc.setTextColor(71, 85, 105);
      } else {
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
      }
      doc.text(lines, 14, cursorY);
      cursorY += lines.length * 4.3 + 2.2;
    });
    cursorY += 1;
  });

  // Key Financial Table via autoTable
  autoTable(doc, {
    startY: cursorY + 1,
    head: [['Tahun', 'Pendapatan', 'Beban OPEX', 'NOI / EBITDA', 'Arus Kas Bersih', 'Kumulatif']],
    body: fin.cashflowTable.map((r) => [
      `Tahun ${r.year}`,
      formatIdrCompact(r.revenueIdr),
      formatIdrCompact(r.opexIdr),
      formatIdrCompact(r.noiOrEbitdaIdr),
      formatIdrCompact(r.netCashflowIdr),
      formatIdrCompact(r.cumulativeCashflowIdr),
    ]),
    styles: { fontSize: 8.2, cellPadding: 2.2 },
    headStyles: { fillColor: [190, 52, 85], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 14, right: 14 },
  });

  let afterTable1Y =
    (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  if (afterTable1Y > 245) {
    doc.addPage();
    afterTable1Y = 20;
  }

  doc.setTextColor(15, 28, 51);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  const termSheetHeadingText =
    form.language === 'en'
      ? '4. Verified Draft Term Sheet Summary'
      : form.language === 'bilingual'
      ? '4. Ringkasan Draft Term Sheet Terverifikasi  /  Verified Draft Term Sheet Summary'
      : '4. Ringkasan Draft Term Sheet Terverifikasi';
  const termHeadingLines = doc.splitTextToSize(termSheetHeadingText, 182) as string[];
  doc.text(termHeadingLines, 14, afterTable1Y);
  const table2StartY = afterTable1Y + termHeadingLines.length * 5.2 + 2;

  autoTable(doc, {
    startY: table2StartY,
    head: [['Klausul Investasi / Parameter', 'Rincian Terverifikasi / Verified Details']],
    body: narrative.termSheetClauses.map((c) => [c.label, c.value]),
    styles: { fontSize: 8.1, cellPadding: 2.1 },
    headStyles: { fillColor: [15, 28, 51], textColor: 255, fontStyle: 'bold' },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 64 },
      1: { cellWidth: 118 },
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 14, right: 14 },
  });

  // Diagonal Watermark Overlay & Page Footer on all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    if (isWatermarked) {
      doc.saveGraphicsState();
      doc.setGState(new GState({ opacity: 0.14 }));
      doc.setTextColor(190, 52, 85);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      // Centered within A4 width (210mm) at 32 deg so right end never clips
      doc.text('PROPOSALENGINE DEMO • SANDBOX WATERMARK', 105, 160, {
        angle: 32,
        align: 'center',
      });
      doc.restoreGraphicsState();
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Halaman ${i}/${totalPages}  |  Integrity Hash: ${fin.integrityHash}  |  Dual-AI Verified  |  Nilai Proyek: ${formatIdr(fin.totalProjectValueIdr)}`,
      14,
      289
    );
  }

  doc.save(`Proposal_Investment_Document_${fin.verificationCode}.pdf`);
}
