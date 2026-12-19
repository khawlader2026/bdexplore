import type { District } from '../data/types';
import { getBanglaCalendarDate } from './banglaDate';

export interface PostcardInput {
  district: District;
  note: string;
  date: string;
  photoDataUrl?: string;
  holderName?: string;
}

function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), 5000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  if (words.length === 0 || !words[0]) return [];
  const lines: string[] = [];
  let line = '';

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length >= maxLines - 1) break;
    } else {
      line = test;
    }
  }
  if (line) {
    if (lines.length === maxLines - 1 && words.join(' ').length > lines.join(' ').length + line.length) {
      lines.push(`${line}...`);
    } else {
      lines.push(line);
    }
  }
  return lines.slice(0, maxLines);
}

export async function renderVintagePostcardCanvas(input: PostcardInput): Promise<HTMLCanvasElement> {
  const W = 1280;
  const H = 800;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }
  }

  // Aged cream cotton-paper postcard background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#F7EFE0');
  bg.addColorStop(0.5, '#F2E5CF');
  bg.addColorStop(1, '#E6D3B3');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Outer brass-terracotta hairline borders
  ctx.strokeStyle = '#7A4F2B';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, W - 48, H - 48);
  ctx.strokeStyle = 'rgba(122, 79, 43, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  // Left half: Photo window
  const photoX = 64;
  const photoY = 74;
  const photoW = 610;
  const photoH = 540;

  ctx.save();
  ctx.fillStyle = '#0D261E';
  ctx.fillRect(photoX, photoY, photoW, photoH);

  const imgSrc = input.photoDataUrl || input.district.heroImage;
  const loaded = imgSrc ? await loadImageSafe(imgSrc) : null;

  if (loaded) {
    const scale = Math.max(photoW / loaded.naturalWidth, photoH / loaded.naturalHeight);
    const sw = photoW / scale;
    const sh = photoH / scale;
    const sx = (loaded.naturalWidth - sw) / 2;
    const sy = (loaded.naturalHeight - sh) / 2;
    ctx.drawImage(loaded, sx, sy, sw, sh, photoX, photoY, photoW, photoH);
  } else {
    const grad = ctx.createLinearGradient(photoX, photoY, photoX + photoW, photoY + photoH);
    grad.addColorStop(0, '#0E3328');
    grad.addColorStop(1, '#1E5B47');
    ctx.fillStyle = grad;
    ctx.fillRect(photoX, photoY, photoW, photoH);
    ctx.fillStyle = '#E8C56E';
    ctx.font = '700 44px "Noto Serif Bengali", serif';
    ctx.textAlign = 'center';
    ctx.fillText(input.district.nameBn, photoX + photoW / 2, photoY + photoH / 2);
  }

  ctx.strokeStyle = '#7A4F2B';
  ctx.lineWidth = 4;
  ctx.strokeRect(photoX, photoY, photoW, photoH);
  ctx.restore();

  // Caption under photo
  ctx.fillStyle = '#2B2118';
  ctx.textAlign = 'left';
  ctx.font = '700 32px "Noto Serif Bengali", serif';
  ctx.fillText(`${input.district.nameBn} — ${input.district.divisionBn} বিভাগ`, photoX, photoY + photoH + 54);

  ctx.fillStyle = '#6D543D';
  ctx.font = '500 19px "Hind Siliguri", sans-serif';
  ctx.fillText(input.district.taglineBn.slice(0, 58), photoX, photoY + photoH + 92);

  // Vertical divider rule
  ctx.strokeStyle = 'rgba(122, 79, 43, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(720, 74);
  ctx.lineTo(720, H - 74);
  ctx.stroke();

  // Right side: Vintage Postage Stamp box
  const stampX = W - 210;
  const stampY = 74;
  ctx.save();
  ctx.fillStyle = '#0B2D23';
  ctx.fillRect(stampX, stampY, 140, 168);
  ctx.strokeStyle = '#D4A03D';
  ctx.lineWidth = 2;
  ctx.strokeRect(stampX + 8, stampY + 8, 124, 152);
  ctx.fillStyle = '#F5DC93';
  ctx.textAlign = 'center';
  ctx.font = '700 15px "Noto Serif Bengali", serif';
  ctx.fillText('বাংলাদেশ ৬৪', stampX + 70, stampY + 46);
  ctx.font = '700 32px "Noto Serif Bengali", serif';
  ctx.fillText('৳১০', stampX + 70, stampY + 100);
  ctx.font = '500 13px "Hind Siliguri", sans-serif';
  ctx.fillText('ভ্রমণ ডাকটিকিট', stampX + 70, stampY + 138);
  ctx.restore();

  // Circular Ink Postmark Seal overlapping stamp edge
  ctx.save();
  ctx.translate(stampX - 28, stampY + 130);
  ctx.rotate(-0.22);
  ctx.strokeStyle = 'rgba(125, 32, 32, 0.65)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(125, 32, 32, 0.78)';
  ctx.textAlign = 'center';
  ctx.font = '700 14px "Noto Serif Bengali", serif';
  ctx.fillText(input.district.nameBn, 0, -6);
  ctx.font = '500 12px "Hind Siliguri", sans-serif';
  ctx.fillText(input.date || getBanglaCalendarDate(), 0, 14, 78);
  ctx.restore();

  // Postcard heading & date
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7D2020';
  ctx.font = '700 22px "Noto Serif Bengali", serif';
  ctx.fillText('ভ্রমণ পোস্টকার্ড · স্মৃতির পাতা', 762, 118);

  ctx.fillStyle = '#6D543D';
  ctx.font = '500 17px "Hind Siliguri", sans-serif';
  ctx.fillText(`তারিখ: ${input.date || getBanglaCalendarDate()}`, 762, 152);

  // Ruled note lines + diary memory text
  const noteX = 762;
  const noteW = 452;
  const noteStartY = 290;
  ctx.strokeStyle = 'rgba(122, 79, 43, 0.25)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 6; i++) {
    const y = noteStartY + i * 50 + 12;
    ctx.beginPath();
    ctx.moveTo(noteX, y);
    ctx.lineTo(noteX + noteW, y);
    ctx.stroke();
  }

  const bodyText =
    input.note.trim() ||
    `${input.district.nameBn}-এর প্রকৃতি, ইতিহাস ও স্থানীয় খাবার সত্যিই মনে রাখার মতো। এখানে কাটানো প্রতিটি মুহূর্ত আমার ভ্রমণ পাসপোর্টের অমলিন স্মৃতি।`;
  ctx.fillStyle = '#2B2118';
  ctx.font = '500 22px "Hind Siliguri", sans-serif';
  const lines = wrapText(ctx, bodyText, noteW - 10, 6);
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, noteX + 4, noteStartY + idx * 50);
  });

  // Signature block
  ctx.fillStyle = '#7A4F2B';
  ctx.font = '500 16px "Hind Siliguri", sans-serif';
  ctx.fillText('ভ্রমণকারী:', noteX, 646);

  ctx.fillStyle = '#0D2D22';
  ctx.font = '400 38px "Galada", "Noto Serif Bengali", cursive';
  ctx.fillText((input.holderName || 'বাংলাদেশ অভিযাত্রী').slice(0, 30), noteX, 696, noteW);

  ctx.fillStyle = '#6D543D';
  ctx.font = '500 14px "Hind Siliguri", sans-serif';
  ctx.fillText('বাংলাদেশ ৬৪ — ডিজিটাল ভ্রমণ অ্যাটলাস', noteX, 738);

  return canvas;
}

export async function downloadVintagePostcard(input: PostcardInput): Promise<void> {
  const canvas = await renderVintagePostcardCanvas(input);
  const link = document.createElement('a');
  link.download = `bd64-postcard-${input.district.id}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
