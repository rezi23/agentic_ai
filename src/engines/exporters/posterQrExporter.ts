import { saveAs } from 'file-saver';
import QRCode from 'qrcode';
import { APP_CONFIG } from '../../config/app.config';
import { NON_PROPERTY_SECTORS, PROPERTY_SUBTYPES } from '../../config/sectors.config';
import {
  FinancialCalculationResult,
  ProposalFormData,
} from '../../types/proposal.types';
import { formatIdrCompact } from '../financialEngine';

/**
 * Renders a 1080x1350 (4:5 Ratio) Promotional Investment Poster onto an HTML5 Canvas
 * complete with a dynamic QR Code and returns a Data URL or triggers a local PNG download.
 */
export async function renderPoster4x5DataUrl(
  form: ProposalFormData,
  fin: FinancialCalculationResult
): Promise<string> {
  const width = 1080;
  const height = 1350; // 4:5 Ratio
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const isWatermarked = form.licenseMode === 'watermark';
  const categoryLabel =
    form.track === 'property'
      ? PROPERTY_SUBTYPES.find((p) => p.code === form.propertySubtype)?.labelId || 'Properti Komersial'
      : NON_PROPERTY_SECTORS.find((s) => s.code === form.businessSector)?.labelId || 'Sektor Non-Properti';

  // 1. Deep Navy Executive Background Gradient
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#091120');
  bgGrad.addColorStop(0.55, '#111E38');
  bgGrad.addColorStop(1, '#1E1630');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Decorative geometric accent rings
  ctx.strokeStyle = 'rgba(190, 52, 85, 0.22)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(width - 110, 160, 260, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(229, 184, 75, 0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(120, height - 180, 310, 0, Math.PI * 2);
  ctx.stroke();

  // Top Crimson Accent Bar
  ctx.fillStyle = '#BE3455';
  ctx.fillRect(0, 0, width, 20);

  // 2. Top Pill Badge (Track & Verification ID)
  ctx.fillStyle = 'rgba(190, 52, 85, 0.22)';
  roundRect(ctx, 64, 62, 540, 54, 27);
  ctx.fill();
  ctx.strokeStyle = '#BE3455';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 22px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(
    `${form.track === 'property' ? 'JALUR A • PROPERTI' : 'JALUR B • NON-PROPERTI'}  |  ${fin.verificationCode}`,
    92,
    97
  );

  // Category Subtitle
  ctx.fillStyle = '#E5B84B';
  ctx.font = 'bold 24px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(categoryLabel.toUpperCase(), 64, 165);

  // 3. Project Title (Multi-line wrapped)
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 46px "Plus Jakarta Sans", Arial, sans-serif';
  const nextY = wrapCanvasText(ctx, form.projectTitle, 64, 225, width - 128, 58, 3);

  // Location & Company
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 25px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(`${form.applicantCompany}  •  ${form.locationCity}`, 64, nextY + 22);

  // 4. Four Key Investment Highlight Cards (2x2 Grid)
  const metrics = [
    {
      label: form.language === 'en' ? 'TARGET INVESTMENT ASK' : 'KEBUTUHAN INVESTASI',
      value: formatIdrCompact(form.fundingAskIdr),
      sub: `Untuk ${form.equityOfferedPct}% Ekuitas / Bagi Hasil`,
      accent: '#E5B84B',
    },
    {
      label: form.language === 'en' ? 'PROJECTED IRR & ROI' : 'PROYEKSI IRR & ROI 5 THN',
      value: `IRR ${fin.irrPct}% p.a.`,
      sub: `Total ROI ${fin.roiPct}% • Payback ${fin.paybackYears} Thn`,
      accent: '#34D399',
    },
    {
      label: form.language === 'en' ? 'YEAR-1 NOI / EBITDA' : 'NOI / EBITDA TAHUN 1',
      value: formatIdrCompact(fin.year1NoiOrEbitdaIdr),
      sub: `Margin Operasional ${fin.ebitdaMarginPct}%`,
      accent: '#60A5FA',
    },
    {
      label: form.language === 'en' ? 'TOTAL PROJECT VALUE' : 'TOTAL NILAI PROYEK',
      value: formatIdrCompact(fin.totalProjectValueIdr),
      sub: fin.assignedTierLabel,
      accent: '#F472B6',
    },
  ];

  const cardW = 456;
  const cardH = 195;
  metrics.forEach((m, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 64 + col * (cardW + 40);
    const y = 440 + row * (cardH + 30);

    ctx.fillStyle = 'rgba(22, 39, 70, 0.88)';
    roundRect(ctx, x, y, cardW, cardH, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Left accent strip
    ctx.fillStyle = m.accent;
    roundRect(ctx, x, y, 12, cardH, 6);
    ctx.fill();

    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 19px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(m.label, x + 32, y + 46);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 38px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(m.value, x + 32, y + 105);

    ctx.fillStyle = m.accent;
    ctx.font = '600 20px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(m.sub, x + 32, y + 152);
  });

  // 5. Value Proposition Highlight Box
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  roundRect(ctx, 64, 905, width - 128, 150, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(229, 184, 75, 0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#E5B84B';
  ctx.font = 'bold 20px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(
    form.language === 'en' ? 'EXECUTIVE HIGHLIGHT & ASSET BACKING:' : 'SOROTAN UTAMA & JAMINAN ASET:',
    92,
    944
  );

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '500 22px "Plus Jakarta Sans", Arial, sans-serif';
  wrapCanvasText(ctx, form.uniqueValueProposition, 92, 982, width - 184, 32, 2);

  // 6. Bottom Verification Footer Card with Dynamic QR Code
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, 64, 1085, width - 128, 205, 24);
  ctx.fill();

  const verifyUrl = `${APP_CONFIG.verifyBaseUrl}${fin.verificationCode}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 170,
    margin: 1,
    color: { dark: '#0F1C33', light: '#FFFFFF' },
  });

  const qrImg = await loadImage(qrDataUrl);
  ctx.drawImage(qrImg, width - 268, 1103, 170, 170);

  ctx.fillStyle = '#BE3455';
  ctx.font = '800 21px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('DOKUMEN TERVERIFIKASI DUAL-AI ENGINE', 98, 1134);

  ctx.fillStyle = '#0F1C33';
  ctx.font = 'bold 28px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(`Scan QR Code • ID: ${fin.verificationCode}`, 98, 1176);

  ctx.fillStyle = '#475569';
  ctx.font = '500 20px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(`PIC: ${form.applicantPic}  |  Hash: ${fin.integrityHash}`, 98, 1216);

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 19px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(
    isWatermarked
      ? `Generated by ${APP_CONFIG.appName} (${APP_CONFIG.companyName})`
      : `Exclusive White-Label Release • ${form.applicantCompany}`,
    98,
    1255
  );

  // 7. Diagonal Watermark Overlay if Watermark mode is active
  if (isWatermarked) {
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate((-28 * Math.PI) / 180);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.font = '800 50px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PROPOSALENGINE DEMO • SANDBOX WATERMARK', 0, 0);
    ctx.restore();
  }

  return canvas.toDataURL('image/png');
}

export async function exportPromoPoster4x5Png(
  form: ProposalFormData,
  fin: FinancialCalculationResult
): Promise<void> {
  const dataUrl = await renderPoster4x5DataUrl(form, fin);
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  saveAs(blob, `Digital_Poster_4x5_${fin.verificationCode}.png`);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const words = text.split(' ');
  let line = '';
  let currentY = y;
  let lineCount = 0;

  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && n > 0) {
      lineCount++;
      if (lineCount >= maxLines) {
        ctx.fillText(line.trim() + '...', x, currentY);
        return currentY + lineHeight;
      }
      ctx.fillText(line.trim(), x, currentY);
      line = words[n] + ' ';
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line.trim(), x, currentY);
  return currentY + lineHeight;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
