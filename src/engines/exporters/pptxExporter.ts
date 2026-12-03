import PptxGenJS from 'pptxgenjs';
import { APP_CONFIG } from '../../config/app.config';
import {
  FinancialCalculationResult,
  GeneratedNarrativeResult,
  ProposalFormData,
} from '../../types/proposal.types';
import { formatIdrCompact } from '../financialEngine';

export async function exportPitchDeckPptx(
  form: ProposalFormData,
  fin: FinancialCalculationResult,
  narrative: GeneratedNarrativeResult
): Promise<void> {
  // Follow pptx skill rules: fresh instance per export, set layout first, hex colors without '#'
  const pres = new PptxGenJS();
  pres.layout = 'LAYOUT_16x9'; // 10" x 5.625"
  pres.author = form.applicantPic;
  pres.company = form.applicantCompany.replace(/&/g, 'and');
  pres.title = `Pitch Deck - ${form.projectTitle}`;

  const isWatermarked = form.licenseMode === 'watermark';

  narrative.pitchDeckSlides.forEach((s, idx) => {
    const slide = pres.addSlide();
    const isCover = idx === 0;

    // Background
    slide.background = { color: isCover ? '0F1C33' : 'F8FAFC' };

    // Top accent bar
    slide.addShape(pres.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 10,
      h: 0.14,
      fill: { color: 'BE3455' },
      line: { color: 'BE3455' },
    });

    // Header badge
    slide.addText(
      isWatermarked
        ? `${APP_CONFIG.appName.toUpperCase()} • WATERMARK EDITION • ${fin.verificationCode}`
        : `${form.applicantCompany.toUpperCase()} • EXECUTIVE PITCH DECK • ${fin.verificationCode}`,
      {
        x: 0.6,
        y: 0.35,
        w: 8.8,
        h: 0.3,
        fontSize: 10,
        bold: true,
        color: isCover ? 'E5B84B' : 'BE3455',
        fontFace: 'Arial',
        isTextBox: true,
        margin: 0,
      }
    );

    // Slide Title
    slide.addText(s.title, {
      x: 0.6,
      y: isCover ? 1.05 : 0.72,
      w: 8.8,
      h: isCover ? 1.1 : 0.65,
      fontSize: isCover ? 26 : 21,
      bold: true,
      color: isCover ? 'FFFFFF' : '0F1C33',
      fontFace: 'Arial',
      isTextBox: true,
      margin: 0,
    });

    // Subtitle
    slide.addText(s.subtitle, {
      x: 0.6,
      y: isCover ? 2.2 : 1.38,
      w: 8.8,
      h: 0.4,
      fontSize: 13,
      color: isCover ? 'CBD5E1' : '475569',
      fontFace: 'Arial',
      isTextBox: true,
      margin: 0,
    });

    // 3 Metric Callout Cards
    s.keyMetrics.forEach((metric, mIdx) => {
      const cardX = 0.6 + mIdx * 3.0;
      const cardY = isCover ? 2.85 : 1.95;

      slide.addShape(pres.ShapeType.roundRect, {
        x: cardX,
        y: cardY,
        w: 2.8,
        h: 1.05,
        rectRadius: 0.08,
        fill: { color: isCover ? '162746' : 'FFFFFF' },
        line: { color: isCover ? '334155' : 'E2E8F0', pt: 1 },
      });

      slide.addText(metric.label.toUpperCase(), {
        x: cardX + 0.18,
        y: cardY + 0.16,
        w: 2.44,
        h: 0.25,
        fontSize: 9,
        bold: true,
        color: isCover ? '94A3B8' : '64748B',
        fontFace: 'Arial',
        isTextBox: true,
        margin: 0,
      });

      slide.addText(metric.value, {
        x: cardX + 0.18,
        y: cardY + 0.44,
        w: 2.44,
        h: 0.45,
        fontSize: 16,
        bold: true,
        color: isCover ? 'E5B84B' : 'BE3455',
        fontFace: 'Arial',
        isTextBox: true,
        margin: 0,
      });
    });

    // Bullets Box (compact spacing on cover slide so bilingual bullets never hit the footer)
    const bulletItems = s.bullets.map((b, bIdx) => ({
      text: b,
      options: {
        bullet: true,
        breakLine: bIdx < s.bullets.length - 1,
        paraSpaceAfter: isCover ? 5 : 8,
      },
    }));

    slide.addText(bulletItems, {
      x: 0.6,
      y: isCover ? 3.98 : 3.2,
      w: 8.8,
      h: isCover ? 1.1 : 1.85,
      fontSize: isCover ? 10.5 : 11.5,
      color: isCover ? 'F1F5F9' : '1E293B',
      fontFace: 'Arial',
      valign: 'top',
      isTextBox: true,
    });

    // Diagonal Watermark Stamp if Watermark License
    if (isWatermarked) {
      slide.addText('PROPOSALENGINE DEMO • SANDBOX WATERMARK', {
        x: 1.5,
        y: 2.3,
        w: 7.0,
        h: 0.8,
        fontSize: 20,
        bold: true,
        color: isCover ? '263859' : 'E2E8F0',
        align: 'center',
        rotate: 340,
        isTextBox: true,
      });
    }

    // Footer bar
    slide.addText(
      `Slide ${s.slideNumber} / ${narrative.pitchDeckSlides.length + 1}   |   Hash: ${fin.integrityHash}`,
      {
        x: 0.6,
        y: 5.22,
        w: 8.8,
        h: 0.25,
        fontSize: 9,
        color: isCover ? '94A3B8' : '64748B',
        fontFace: 'Arial',
        isTextBox: true,
        margin: 0,
      }
    );
  });

  // Slide 5: 5-Year Cashflow Table Slide
  const totalSlides = narrative.pitchDeckSlides.length + 1;
  const tableSlide = pres.addSlide();
  tableSlide.background = { color: 'F8FAFC' };
  tableSlide.addShape(pres.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 10,
    h: 0.14,
    fill: { color: 'BE3455' },
    line: { color: 'BE3455' },
  });

  // Consistent Header Badge on Slide 5
  tableSlide.addText(
    isWatermarked
      ? `${APP_CONFIG.appName.toUpperCase()} • WATERMARK EDITION • ${fin.verificationCode}`
      : `${form.applicantCompany.toUpperCase()} • EXECUTIVE PITCH DECK • ${fin.verificationCode}`,
    {
      x: 0.6,
      y: 0.35,
      w: 8.8,
      h: 0.3,
      fontSize: 10,
      bold: true,
      color: 'BE3455',
      fontFace: 'Arial',
      isTextBox: true,
      margin: 0,
    }
  );

  tableSlide.addText(
    form.language === 'en'
      ? '5-Year Financial Projection Table (Verified)'
      : form.language === 'bilingual'
      ? 'Tabel Proyeksi Arus Kas 5 Tahun  /  5-Year Financial Projection Table'
      : 'Tabel Proyeksi Arus Kas 5 Tahun (Terverifikasi AI)',
    {
      x: 0.6,
      y: 0.68,
      w: 8.8,
      h: 0.45,
      fontSize: 19,
      bold: true,
      color: '0F1C33',
      fontFace: 'Arial',
      isTextBox: true,
      margin: 0,
    }
  );

  const tableRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Tahun / Year', options: { bold: true, fill: { color: '0F1C33' }, color: 'FFFFFF' } },
      { text: 'Pendapatan', options: { bold: true, fill: { color: '0F1C33' }, color: 'FFFFFF' } },
      { text: 'Beban OPEX', options: { bold: true, fill: { color: '0F1C33' }, color: 'FFFFFF' } },
      { text: 'NOI / EBITDA', options: { bold: true, fill: { color: '0F1C33' }, color: 'FFFFFF' } },
      { text: 'Arus Kas Bersih', options: { bold: true, fill: { color: '0F1C33' }, color: 'FFFFFF' } },
      { text: 'Kumulatif', options: { bold: true, fill: { color: '0F1C33' }, color: 'FFFFFF' } },
    ],
    ...fin.cashflowTable.map((row) => [
      { text: `Tahun ${row.year}`, options: { bold: true } },
      { text: formatIdrCompact(row.revenueIdr) },
      { text: formatIdrCompact(row.opexIdr) },
      { text: formatIdrCompact(row.noiOrEbitdaIdr), options: { bold: true, color: '0F1C33' } },
      { text: formatIdrCompact(row.netCashflowIdr) },
      { text: formatIdrCompact(row.cumulativeCashflowIdr) },
    ]),
  ];

  tableSlide.addTable(tableRows, {
    x: 0.6,
    y: 1.25,
    w: 8.8,
    rowH: 0.5,
    fontSize: 10.5,
    fontFace: 'Arial',
    border: { type: 'solid', color: 'CBD5E1', pt: 0.75 },
    fill: { color: 'FFFFFF' },
  });

  // Consistent Diagonal Watermark on Slide 5
  if (isWatermarked) {
    tableSlide.addText('PROPOSALENGINE DEMO • SANDBOX WATERMARK', {
      x: 1.5,
      y: 2.3,
      w: 7.0,
      h: 0.8,
      fontSize: 20,
      bold: true,
      color: 'E2E8F0',
      align: 'center',
      rotate: 340,
      isTextBox: true,
    });
  }

  // Consistent Page Number Footer on Slide 5
  tableSlide.addText(
    `Slide ${totalSlides} / ${totalSlides}   |   Hash: ${fin.integrityHash}`,
    {
      x: 0.6,
      y: 5.22,
      w: 8.8,
      h: 0.25,
      fontSize: 9,
      color: '64748B',
      fontFace: 'Arial',
      isTextBox: true,
      margin: 0,
    }
  );

  await pres.writeFile({ fileName: `Standard_Pitch_Deck_${fin.verificationCode}.pptx` });
}
