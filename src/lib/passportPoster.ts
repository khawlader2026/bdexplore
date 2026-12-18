import type { District, DivisionMeta } from '../data/types';
import { toBengaliDigits } from '../data/districts';
import {
  BANGLADESH_POLYGON,
  ISLANDS,
  RIVER_PATHS,
} from '../components/map3d/bangladeshGeo';

export interface DivisionProgressItem {
  div: DivisionMeta;
  total: number;
  done: number;
  pct: number;
}

export type PassportNameFont = 'galada' | 'tiro' | 'noto';

export const PASSPORT_NAME_FONTS: Array<{
  id: PassportNameFont;
  labelBn: string;
  cssFamily: string;
  canvasSizeScale: number;
}> = [
  {
    id: 'galada',
    labelBn: 'ক্যালিগ্রাফি',
    cssFamily: '"Galada", "Noto Serif Bengali", cursive',
    canvasSizeScale: 1.12,
  },
  {
    id: 'tiro',
    labelBn: 'সাহিত্যিক',
    cssFamily: '"Tiro Bangla", "Noto Serif Bengali", serif',
    canvasSizeScale: 1.0,
  },
  {
    id: 'noto',
    labelBn: 'রাজকীয় সেরিফ',
    cssFamily: '"Noto Serif Bengali", Georgia, serif',
    canvasSizeScale: 0.96,
  },
];

export function getPassportFontMeta(id?: PassportNameFont) {
  return PASSPORT_NAME_FONTS.find((f) => f.id === id) ?? PASSPORT_NAME_FONTS[0];
}

export interface PassportPosterData {
  districts: District[];
  visitedIds: Set<string>;
  visitedCount: number;
  completionPct: number;
  rankTitleBn: string;
  rankSubtitleBn: string;
  divisionProgress: DivisionProgressItem[];
  holderName?: string;
  holderFont?: PassportNameFont;
  holderPhotoUrl?: string;
}

const BENGALI_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

function getBengaliDateString(): string {
  const now = new Date();
  const d = toBengaliDigits(now.getDate());
  const m = BENGALI_MONTHS[now.getMonth()];
  const y = toBengaliDigits(now.getFullYear());
  return `${d} ${m} ${y}`;
}

function getTierCode(visitedCount: number): { label: string; stars: number } {
  if (visitedCount >= 64) return { label: 'সর্বোচ্চ সম্মাননা · ৬৪ জেলা', stars: 5 };
  if (visitedCount >= 32) return { label: 'স্বর্ণ অভিযাত্রী সনদ', stars: 4 };
  if (visitedCount >= 16) return { label: 'রৌপ্য অভিযাত্রী সনদ', stars: 3 };
  if (visitedCount >= 5) return { label: 'পথিক সনদ', stars: 2 };
  return { label: 'প্রাথমিক ভ্রমণ পাসপোর্ট', stars: 1 };
}

function makeGoldGradient(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, '#9B7027');
  g.addColorStop(0.24, '#E8C56E');
  g.addColorStop(0.48, '#FFF0B8');
  g.addColorStop(0.72, '#D4A03D');
  g.addColorStop(1, '#8D611D');
  return g;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawNoiseTexture(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  seedCount = 5200,
) {
  ctx.save();
  // Deterministic PRNG for consistent crisp artwork
  let s = 48271;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < seedCount; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const bright = rand() > 0.5;
    ctx.fillStyle = bright
      ? `rgba(253, 230, 138, ${0.015 + rand() * 0.025})`
      : `rgba(0, 0, 0, ${0.08 + rand() * 0.08})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }
  ctx.restore();
}

function drawTopographicContours(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cx: number,
  cy: number,
  maxR: number,
) {
  ctx.save();
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.055)';
  ctx.lineWidth = 1.2;

  // Delicate latitude-longitude atlas grid
  const step = Math.round(Math.min(width, height) / 9);
  for (let x = step; x < width; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = step; y < height; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Organic concentric elevation ripples
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.05)';
  ctx.lineWidth = 1.2;
  for (let i = 1; i <= 7; i++) {
    const r = (maxR * i) / 7;
    ctx.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.08; a += 0.08) {
      const wobble =
        1 +
        0.045 * Math.sin(a * 3 + i * 0.9) +
        0.025 * Math.cos(a * 5 - i * 0.5);
      const px = cx + Math.cos(a) * r * wobble;
      const py = cy + Math.sin(a) * r * wobble * 0.88;
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fill?: string | CanvasGradient,
  stroke?: string | CanvasGradient,
  lineWidth = 1.5,
) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - ry);
  ctx.lineTo(cx + rx, cy);
  ctx.lineTo(cx, cy + ry);
  ctx.lineTo(cx - rx, cy);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawCornerAlpana(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dirX: number,
  dirY: number,
  size: number,
  goldGrad: CanvasGradient,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dirX, dirY);

  // Outer bracket arm
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, size);
  ctx.lineTo(0, size * 0.28);
  ctx.quadraticCurveTo(size * 0.28, size * 0.28, size * 0.28, 0);
  ctx.lineTo(size, 0);
  ctx.stroke();

  // Inner lotus petal fan
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.55)';
  ctx.beginPath();
  ctx.moveTo(size * 0.14, size * 0.62);
  ctx.quadraticCurveTo(size * 0.25, size * 0.25, size * 0.62, size * 0.14);
  ctx.stroke();

  // Tiny alpana lotus dot & diamond
  drawDiamond(ctx, size * 0.14, size * 0.14, size * 0.08, size * 0.08, goldGrad);
  ctx.fillStyle = '#FDE68A';
  ctx.beginPath();
  ctx.arc(size * 0.34, size * 0.34, size * 0.032, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawHeritageFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  outerPad: number,
  innerPad: number,
  cornerSize: number,
) {
  const gold = makeGoldGradient(ctx, 0, 0, w, h);

  ctx.save();
  // Subtle outer gold hairline
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2.6;
  ctx.strokeRect(outerPad, outerPad, w - outerPad * 2, h - outerPad * 2);

  // Inner jade-gold accent hairline
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.32)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(innerPad, innerPad, w - innerPad * 2, h - innerPad * 2);

  // Faint emerald micro-frame
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.18)';
  ctx.lineWidth = 1;
  ctx.strokeRect(
    innerPad + 8,
    innerPad + 8,
    w - (innerPad + 8) * 2,
    h - (innerPad + 8) * 2,
  );

  // 4 Alpana corners
  drawCornerAlpana(ctx, outerPad, outerPad, 1, 1, cornerSize, gold);
  drawCornerAlpana(ctx, w - outerPad, outerPad, -1, 1, cornerSize, gold);
  drawCornerAlpana(ctx, outerPad, h - outerPad, 1, -1, cornerSize, gold);
  drawCornerAlpana(ctx, w - outerPad, h - outerPad, -1, -1, cornerSize, gold);

  // Centered Jamdani diamond crests on top and bottom frames
  const drawCrest = (cx: number, cy: number) => {
    ctx.fillStyle = '#061B15';
    ctx.fillRect(cx - 42, cy - 10, 84, 20);
    drawDiamond(ctx, cx, cy, 14, 7.5, gold);
    drawDiamond(ctx, cx - 22, cy, 5, 3, 'rgba(253,230,138,0.85)');
    drawDiamond(ctx, cx + 22, cy, 5, 3, 'rgba(253,230,138,0.85)');
    ctx.fillStyle = '#04120E';
    ctx.beginPath();
    ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  };
  drawCrest(w / 2, outerPad);
  drawCrest(w / 2, h - outerPad);

  ctx.restore();
}

function drawCompassRose(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
) {
  ctx.save();
  ctx.translate(cx, cy);
  const gold = makeGoldGradient(ctx, -r, -r, r, r);

  // Rings
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(52, 211, 153, 0.25)';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.stroke();

  // 8 ticks
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const inner = i % 4 === 0 ? r * 0.78 : r * 0.88;
    ctx.strokeStyle =
      i % 4 === 0 ? 'rgba(253,230,138,0.65)' : 'rgba(253,230,138,0.28)';
    ctx.lineWidth = i % 4 === 0 ? 1.5 : 1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.stroke();
  }

  // Secondary diagonals
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2 + Math.PI / 4);
    ctx.fillStyle = 'rgba(212, 160, 61, 0.45)';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.56);
    ctx.lineTo(r * 0.11, 0);
    ctx.lineTo(0, r * 0.14);
    ctx.lineTo(-r * 0.11, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Primary cardinal star
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.fillStyle = i === 0 ? gold : 'rgba(253, 230, 138, 0.75)';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.92);
    ctx.lineTo(r * 0.15, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(11, 46, 35, 0.95)';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.92);
    ctx.lineTo(-r * 0.15, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.7)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.restore();
  }

  // Center jewel
  ctx.fillStyle = '#F42A41';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FDE68A';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // North label
  ctx.fillStyle = '#FDE68A';
  ctx.font = `700 ${Math.round(r * 0.34)}px "Noto Serif Bengali", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText('উ', 0, -r - 6);

  ctx.restore();
}

function drawRoyalSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  stars: number,
) {
  ctx.save();
  ctx.translate(cx, cy);
  const gold = makeGoldGradient(ctx, -r, -r, r, r);

  // Soft golden aura behind seal
  const aura = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.45);
  aura.addColorStop(0, 'rgba(251, 191, 36, 0.24)');
  aura.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
  ctx.fill();

  // Scalloped heritage rim
  const scallops = 24;
  ctx.beginPath();
  for (let i = 0; i < scallops * 2; i++) {
    const a = (i * Math.PI) / scallops;
    const rad = i % 2 === 0 ? r * 1.06 : r * 0.96;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#072219';
  ctx.fill();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Inner concentric gold rings
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
  ctx.stroke();

  // Crimson Bengal sun emblem center
  const sunGrad = ctx.createRadialGradient(
    -r * 0.14,
    -r * 0.14,
    r * 0.05,
    0,
    0,
    r * 0.44,
  );
  sunGrad.addColorStop(0, '#FF4F64');
  sunGrad.addColorStop(0.55, '#E11D38');
  sunGrad.addColorStop(1, '#8F0F24');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Stylized wave horizon inside emblem
  ctx.strokeStyle = 'rgba(255, 240, 184, 0.85)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 2; row++) {
    const yy = r * (0.06 + row * 0.13);
    ctx.beginPath();
    ctx.moveTo(-r * 0.25, yy);
    ctx.quadraticCurveTo(-r * 0.1, yy - r * 0.07, 0, yy);
    ctx.quadraticCurveTo(r * 0.1, yy + r * 0.07, r * 0.25, yy);
    ctx.stroke();
  }

  // Stars arc along top of seal
  for (let i = 0; i < stars; i++) {
    const span = (stars - 1) * 0.28;
    const angle = -Math.PI / 2 - span / 2 + i * 0.28;
    const sx = Math.cos(angle) * r * 0.65;
    const sy = Math.sin(angle) * r * 0.65;
    drawDiamond(ctx, sx, sy, r * 0.055, r * 0.055, '#FDE68A');
  }

  // Bottom engraved numeral
  ctx.fillStyle = '#FDE68A';
  ctx.font = `700 ${Math.round(r * 0.24)}px "Noto Serif Bengali", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('৬৪', 0, r * 0.64);

  ctx.restore();
}

function drawDivisionGlyph(
  ctx: CanvasRenderingContext2D,
  id: string,
  cx: number,
  cy: number,
  s: number,
  color: string,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  switch (id) {
    case 'dhaka': // Mughal dome arch
      ctx.moveTo(-s * 0.65, s * 0.65);
      ctx.lineTo(-s * 0.65, s * 0.1);
      ctx.quadraticCurveTo(-s * 0.65, -s * 0.4, 0, -s * 0.72);
      ctx.quadraticCurveTo(s * 0.65, -s * 0.4, s * 0.65, s * 0.1);
      ctx.lineTo(s * 0.65, s * 0.65);
      ctx.closePath();
      break;
    case 'chattogram': // Mountain peaks
      ctx.moveTo(-s * 0.8, s * 0.5);
      ctx.lineTo(-s * 0.25, -s * 0.5);
      ctx.lineTo(s * 0.15, s * 0.1);
      ctx.lineTo(s * 0.42, -s * 0.3);
      ctx.lineTo(s * 0.8, s * 0.5);
      break;
    case 'rajshahi': // Terracotta stupa
      ctx.moveTo(-s * 0.75, s * 0.55);
      ctx.lineTo(s * 0.75, s * 0.55);
      ctx.moveTo(-s * 0.52, s * 0.2);
      ctx.lineTo(s * 0.52, s * 0.2);
      ctx.moveTo(-s * 0.3, -s * 0.15);
      ctx.lineTo(s * 0.3, -s * 0.15);
      ctx.moveTo(-s * 0.18, -s * 0.15);
      ctx.lineTo(0, -s * 0.65);
      ctx.lineTo(s * 0.18, -s * 0.15);
      break;
    case 'khulna': // Mangrove tree canopy
      ctx.moveTo(0, s * 0.65);
      ctx.lineTo(0, -s * 0.1);
      ctx.moveTo(-s * 0.5, s * 0.65);
      ctx.lineTo(s * 0.5, s * 0.65);
      ctx.moveTo(0, -s * 0.1);
      ctx.quadraticCurveTo(-s * 0.75, -s * 0.15, -s * 0.55, -s * 0.5);
      ctx.quadraticCurveTo(-s * 0.2, -s * 0.75, 0, -s * 0.65);
      ctx.quadraticCurveTo(s * 0.2, -s * 0.75, s * 0.55, -s * 0.5);
      ctx.quadraticCurveTo(s * 0.75, -s * 0.15, 0, -s * 0.1);
      break;
    case 'barishal': // Boat
      ctx.moveTo(-s * 0.75, s * 0.15);
      ctx.quadraticCurveTo(0, s * 0.75, s * 0.75, s * 0.15);
      ctx.closePath();
      ctx.moveTo(-s * 0.38, s * 0.15);
      ctx.quadraticCurveTo(0, -s * 0.5, s * 0.38, s * 0.15);
      break;
    case 'sylhet': // Tea leaves
      ctx.moveTo(0, s * 0.68);
      ctx.lineTo(0, -s * 0.25);
      ctx.moveTo(0, s * 0.1);
      ctx.quadraticCurveTo(-s * 0.65, s * 0.05, -s * 0.55, -s * 0.45);
      ctx.quadraticCurveTo(-s * 0.1, -s * 0.45, 0, s * 0.1);
      ctx.moveTo(0, -s * 0.05);
      ctx.quadraticCurveTo(s * 0.65, -s * 0.1, s * 0.55, -s * 0.6);
      ctx.quadraticCurveTo(s * 0.1, -s * 0.6, 0, -s * 0.05);
      break;
    case 'rangpur': // Rising sun behind hills
      ctx.arc(0, -s * 0.25, s * 0.26, 0, Math.PI * 2);
      ctx.moveTo(-s * 0.75, s * 0.6);
      ctx.lineTo(-s * 0.22, s * 0.02);
      ctx.lineTo(s * 0.12, s * 0.32);
      ctx.lineTo(s * 0.42, -s * 0.05);
      ctx.lineTo(s * 0.75, s * 0.6);
      break;
    default: // Mymensingh flowing waves
      for (const oy of [-s * 0.38, 0, s * 0.38]) {
        ctx.moveTo(-s * 0.7, oy);
        ctx.quadraticCurveTo(-s * 0.35, oy - s * 0.2, 0, oy);
        ctx.quadraticCurveTo(s * 0.35, oy + s * 0.2, s * 0.7, oy);
      }
      break;
  }
  ctx.stroke();
  ctx.restore();
}

function drawBangladeshMap(
  ctx: CanvasRenderingContext2D,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  districts: District[],
  visitedIds: Set<string>,
) {
  // Bounds of Bangladesh mainland & St. Martin's
  const minLat = 20.48;
  const maxLat = 26.82;
  const minLng = 87.92;
  const maxLng = 92.82;

  const latSpan = maxLat - minLat;
  const lngSpan = maxLng - minLng;
  // Aspect correction (~cos 23.7°)
  const lngFactor = 0.92;
  const rawW = lngSpan * lngFactor;
  const rawH = latSpan;
  const scale = Math.min(boxW / rawW, boxH / rawH);
  const drawW = rawW * scale;
  const drawH = rawH * scale;
  const ox = boxX + (boxW - drawW) / 2;
  const oy = boxY + (boxH - drawH) / 2;

  const proj = (lat: number, lng: number) => ({
    x: ox + (lng - minLng) * lngFactor * scale,
    y: oy + (maxLat - lat) * scale,
  });

  ctx.save();

  // Glowing emerald atmospheric aura behind Bangladesh
  const cx = ox + drawW * 0.48;
  const cy = oy + drawH * 0.48;
  const halo = ctx.createRadialGradient(cx, cy, drawW * 0.08, cx, cy, drawH * 0.62);
  halo.addColorStop(0, 'rgba(16, 185, 129, 0.24)');
  halo.addColorStop(0.55, 'rgba(16, 185, 129, 0.07)');
  halo.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, drawH * 0.62, 0, Math.PI * 2);
  ctx.fill();

  // Build mainland path
  const tracePolygon = () => {
    ctx.beginPath();
    BANGLADESH_POLYGON.forEach(([lat, lng], idx) => {
      const p = proj(lat, lng);
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
  };

  // Soft lifted drop shadow under silhouette
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  tracePolygon();
  ctx.fillStyle = '#07241B';
  ctx.fill();
  ctx.restore();

  // Gradient jade land fill
  const landGrad = ctx.createLinearGradient(ox, oy, ox + drawW, oy + drawH);
  landGrad.addColorStop(0, 'rgba(15, 72, 54, 0.92)');
  landGrad.addColorStop(0.45, 'rgba(9, 48, 36, 0.95)');
  landGrad.addColorStop(1, 'rgba(6, 33, 25, 0.96)');
  tracePolygon();
  ctx.fillStyle = landGrad;
  ctx.fill();

  // Clip rivers inside mainland silhouette
  ctx.save();
  tracePolygon();
  ctx.clip();

  // Subtle internal latitude grid lines
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.08)';
  ctx.lineWidth = 1;
  for (let lat = 21; lat <= 26; lat++) {
    const a = proj(lat, minLng);
    const b = proj(lat, maxLng);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  for (let lng = 89; lng <= 92; lng++) {
    const a = proj(minLat, lng);
    const b = proj(maxLat, lng);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  // Luminous jade-cyan rivers
  RIVER_PATHS.forEach((river) => {
    ctx.strokeStyle = 'rgba(56, 189, 178, 0.38)';
    ctx.lineWidth = Math.max(1.8, river.width * 20 * (scale / 72));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    river.pts.forEach(([lat, lng], idx) => {
      const p = proj(lat, lng);
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
  });

  ctx.restore();

  // Crisp brushed-gold coastline stroke
  const borderGold = makeGoldGradient(ctx, ox, oy, ox + drawW, oy + drawH);
  tracePolygon();
  ctx.strokeStyle = borderGold;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Offshore islands (Bhola, Hatiya, Sandwip, St. Martin's)
  ISLANDS.forEach(([lat, lng, rx, rz]) => {
    const p = proj(lat, lng);
    ctx.beginPath();
    ctx.ellipse(
      p.x,
      p.y,
      Math.max(2.5, rx * 0.25 * scale * 0.8),
      Math.max(3.5, rz * 0.22 * scale * 0.8),
      -0.15,
      0,
      Math.PI * 2,
    );
    ctx.fillStyle = 'rgba(13, 62, 47, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  });

  // Collect visited district coordinates for subtle constellation path
  const visitedPoints: Array<{ x: number; y: number; name: string }> = [];
  const unvisitedPoints: Array<{ x: number; y: number }> = [];

  districts.forEach((d) => {
    const p = proj(d.lat, d.lng);
    if (visitedIds.has(d.id)) {
      visitedPoints.push({ x: p.x, y: p.y, name: d.nameBn });
    } else {
      unvisitedPoints.push(p);
    }
  });

  // Draw delicate expedition constellation connecting nearest visited districts
  if (visitedPoints.length >= 2) {
    const sorted = [...visitedPoints].sort((a, b) => a.y - b.y);
    ctx.save();
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.32)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    sorted.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();
    ctx.restore();
  }

  // Unvisited districts as subtle emerald-slate pinpoints
  unvisitedPoints.forEach((p) => {
    ctx.fillStyle = 'rgba(167, 243, 208, 0.22)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.7, 0, Math.PI * 2);
    ctx.fill();
  });

  // Visited districts as glowing gold beacons
  visitedPoints.forEach((p) => {
    const glow = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, 13);
    glow.addColorStop(0, 'rgba(253, 224, 71, 0.72)');
    glow.addColorStop(0.5, 'rgba(16, 185, 129, 0.32)');
    glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFF4C7';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  });

  // Subtle legend beneath map
  const legY = oy + drawH + 14;
  ctx.font = '500 14px "Hind Siliguri", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  ctx.fillStyle = '#FFF4C7';
  ctx.beginPath();
  ctx.arc(ox + drawW * 0.14, legY, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(253, 230, 138, 0.85)';
  ctx.fillText(`ভ্রমণকৃত (${toBengaliDigits(visitedPoints.length)})`, ox + drawW * 0.14 + 12, legY + 1);

  ctx.fillStyle = 'rgba(167, 243, 208, 0.35)';
  ctx.beginPath();
  ctx.arc(ox + drawW * 0.54, legY, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(156, 179, 170, 0.75)';
  ctx.fillText(
    `অবশিষ্ট (${toBengaliDigits(unvisitedPoints.length)})`,
    ox + drawW * 0.54 + 12,
    legY + 1,
  );

  // Subtle Compass Rose in lower-left Bay of Bengal corner
  drawCompassRose(ctx, ox + drawW * 0.15, oy + drawH * 0.84, Math.max(24, scale * 0.42));

  // Fine coordinate markers
  ctx.fillStyle = 'rgba(253, 230, 138, 0.36)';
  ctx.font = '500 11px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('26.6°N', ox + drawW * 0.18, oy + 4);
  ctx.fillText('20.7°N', ox + drawW * 0.82, oy + drawH - 2);

  ctx.restore();
}

function drawProgressGauge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  visitedCount: number,
  pct: number,
) {
  ctx.save();

  // Outer recessed dark well
  ctx.fillStyle = 'rgba(4, 15, 11, 0.72)';
  ctx.beginPath();
  ctx.arc(cx, cy, r + 14, 0, Math.PI * 2);
  ctx.fill();

  // Background track
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = Math.max(8, r * 0.16);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  // Gold-to-emerald arc
  const start = -Math.PI / 2;
  const sweep = (Math.max(2, pct) / 100) * Math.PI * 2;
  const arcGrad = ctx.createLinearGradient(cx - r, cy + r, cx + r, cy - r);
  arcGrad.addColorStop(0, '#10B981');
  arcGrad.addColorStop(0.5, '#34D399');
  arcGrad.addColorStop(1, '#FCD34D');
  ctx.strokeStyle = arcGrad;
  ctx.lineWidth = Math.max(8, r * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, r, start, start + sweep);
  ctx.stroke();

  // Inner thin gold ring
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.25)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, r - r * 0.22, 0, Math.PI * 2);
  ctx.stroke();

  // Center numbers
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFF4C7';
  ctx.font = `700 ${Math.round(r * 0.56)}px "Noto Serif Bengali", serif`;
  ctx.fillText(toBengaliDigits(visitedCount), cx, cy - r * 0.12);

  ctx.fillStyle = 'rgba(110, 231, 183, 0.9)';
  ctx.font = `600 ${Math.round(r * 0.26)}px "Hind Siliguri", sans-serif`;
  ctx.fillText('৬৪ জেলার মধ্যে', cx, cy + r * 0.24);

  ctx.fillStyle = '#FCD34D';
  ctx.font = `700 ${Math.round(r * 0.23)}px "Hind Siliguri", sans-serif`;
  ctx.fillText(`${toBengaliDigits(pct)}% সম্পন্ন`, cx, cy + r * 0.48);

  ctx.restore();
}

async function ensureFontsReady(holderFont?: PassportNameFont, holderName?: string) {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      const fontMeta = getPassportFontMeta(holderFont);
      const loaders: Promise<unknown>[] = [document.fonts.ready];
      if (holderName?.trim() && typeof document.fonts.load === 'function') {
        loaders.push(
          document.fonts.load(`400 54px ${fontMeta.cssFamily}`, holderName.trim()),
        );
      }
      await Promise.race([
        Promise.all(loaders),
        new Promise((resolve) => setTimeout(resolve, 1200)),
      ]);
    } catch {
      // Fall back gracefully if font API unavailable
    }
  }
}

async function loadPosterImage(url?: string): Promise<HTMLImageElement | null> {
  const cleanUrl = url?.trim();
  if (!cleanUrl || typeof Image === 'undefined') return null;

  return new Promise((resolve) => {
    const img = new Image();
    let settled = false;
    const finish = (val: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(val);
    };
    const timer = window.setTimeout(() => finish(null), 3500);

    if (!cleanUrl.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => finish(img);
    img.onerror = () => finish(null);
    img.src = cleanUrl;
  });
}

function drawPortraitMedallion(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  img: HTMLImageElement | null,
  fallbackName: string,
) {
  ctx.save();
  const gold = makeGoldGradient(ctx, cx - r, cy - r, cx + r, cy + r);

  // Soft luminous amber aura behind portrait
  const aura = ctx.createRadialGradient(cx, cy, r * 0.65, cx, cy, r * 1.48);
  aura.addColorStop(0, 'rgba(251, 191, 36, 0.28)');
  aura.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.48, 0, Math.PI * 2);
  ctx.fill();

  // Outer brushed-gold border ring
  ctx.beginPath();
  ctx.arc(cx, cy, r + 4.5, 0, Math.PI * 2);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Inner dark recessed bezel
  ctx.beginPath();
  ctx.arc(cx, cy, r + 1.5, 0, Math.PI * 2);
  ctx.fillStyle = '#051510';
  ctx.fill();

  // Clipped circular image or monogram initial
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
  ctx.clip();

  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    // Cover-crop center square
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - side) / 2;
    const sy = (img.naturalHeight - side) / 2;
    ctx.drawImage(img, sx, sy, side, side, cx - r, cy - r, r * 2, r * 2);
  } else {
    const bgGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    bgGrad.addColorStop(0, '#0E3B2E');
    bgGrad.addColorStop(1, '#061B15');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    const ch = Array.from(fallbackName.trim())[0] || 'ভ';
    ctx.fillStyle = gold;
    ctx.font = `700 ${Math.round(r * 0.92)}px "Noto Serif Bengali", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch, cx, cy + 2);
  }
  ctx.restore();

  // Crisp inner hairline ring
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.52)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.restore();
}

export async function renderLandscapePassportCanvas(
  data: PassportPosterData,
): Promise<HTMLCanvasElement> {
  const cleanName = data.holderName?.trim() ?? '';
  const fontMeta = getPassportFontMeta(data.holderFont);
  const [, portraitImg] = await Promise.all([
    ensureFontsReady(data.holderFont, cleanName),
    loadPosterImage(data.holderPhotoUrl),
  ]);

  const W = 1600;
  const H = 900;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const tier = getTierCode(data.visitedCount);
  const issueDate = getBengaliDateString();

  // 1. Deep Obsidian-Emerald Velvet Background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#030B08');
  bg.addColorStop(0.45, '#07241B');
  bg.addColorStop(0.75, '#0A2C21');
  bg.addColorStop(1, '#030A07');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient warm gold spotlight on top-left & emerald behind map
  const goldGlow = ctx.createRadialGradient(260, 180, 30, 260, 180, 620);
  goldGlow.addColorStop(0, 'rgba(217, 160, 61, 0.16)');
  goldGlow.addColorStop(1, 'rgba(217, 160, 61, 0)');
  ctx.fillStyle = goldGlow;
  ctx.fillRect(0, 0, W, H);

  drawTopographicContours(ctx, W, H, 1210, 445, 560);
  drawNoiseTexture(ctx, W, H, 5600);
  drawHeritageFrame(ctx, W, H, 30, 46, 52);

  // 2. Left Content Column (Header, Title, Subtitle, Optional Traveler Portrait/Name, Gauge, 8 Divisions)
  const leftX = 96;
  const hasName = cleanName.length > 0;
  const hasPhoto = portraitImg !== null;
  const hasIdentity = hasName || hasPhoto;

  // Top quiet editorial kicker
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FCD34D';
  ctx.font = '600 18px "Hind Siliguri", sans-serif';
  ctx.fillText('বাংলাদেশ ৬৪ জেলা  ·  ভ্রমণ ও ঐতিহ্য পাসপোর্ট', leftX, hasIdentity ? 98 : 112);

  // Decorative hairline under kicker
  const ruleY = hasIdentity ? 120 : 134;
  const ruleGrad = ctx.createLinearGradient(leftX, 0, leftX + 420, 0);
  ruleGrad.addColorStop(0, 'rgba(253, 230, 138, 0.72)');
  ruleGrad.addColorStop(1, 'rgba(253, 230, 138, 0)');
  ctx.strokeStyle = ruleGrad;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(leftX, ruleY);
  ctx.lineTo(leftX + 420, ruleY);
  ctx.stroke();

  // Tier sub-label
  ctx.fillStyle = 'rgba(110, 231, 183, 0.92)';
  ctx.font = '600 20px "Hind Siliguri", sans-serif';
  ctx.fillText(tier.label, leftX, hasIdentity ? 149 : 166);

  // Hero Rank Title in Metallic Brushed Gold
  const titleY = hasIdentity ? 204 : 232;
  const titleGrad = makeGoldGradient(ctx, leftX, titleY - 38, leftX + 680, titleY + 38);
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = titleGrad;
  ctx.font = hasIdentity
    ? '700 58px "Noto Serif Bengali", serif'
    : '700 66px "Noto Serif Bengali", serif';
  ctx.fillText(data.rankTitleBn, leftX, titleY, 820);
  ctx.restore();

  // Subtitle
  ctx.fillStyle = '#CFE2DA';
  ctx.font = '500 21px "Hind Siliguri", sans-serif';
  ctx.fillText(data.rankSubtitleBn, leftX, hasIdentity ? 254 : 294, 820);

  // Optional Traveler Portrait Medallion & Name in Selected Calligraphic Bengali Font
  if (hasIdentity) {
    let textX = leftX;
    if (hasPhoto) {
      drawPortraitMedallion(ctx, leftX + 40, 326, 38, portraitImg, cleanName);
      textX = leftX + 98;
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(253, 230, 138, 0.72)';
    ctx.font = '500 15px "Hind Siliguri", sans-serif';
    ctx.fillText('পাসপোর্টধারীর নাম', textX, hasPhoto ? 299 : 294);

    const displayName = cleanName || 'সম্মানিত অভিযাত্রী';
    const nameSize = Math.round(46 * fontMeta.canvasSizeScale);
    const nameGrad = makeGoldGradient(ctx, textX, 310, textX + 520, 368);
    ctx.save();
    ctx.shadowColor = 'rgba(217, 160, 61, 0.28)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = nameGrad;
    ctx.font = `${fontMeta.id === 'noto' ? '700' : '400'} ${nameSize}px ${fontMeta.cssFamily}`;
    ctx.fillText(displayName, textX, hasPhoto ? 338 : 336, hasPhoto ? 720 : 820);
    ctx.restore();

    const sigLine = ctx.createLinearGradient(textX, 0, textX + 360, 0);
    sigLine.addColorStop(0, 'rgba(253, 230, 138, 0.55)');
    sigLine.addColorStop(1, 'rgba(253, 230, 138, 0)');
    ctx.strokeStyle = sigLine;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(textX, 368);
    ctx.lineTo(textX + 360, 368);
    ctx.stroke();
  }

  // Circular Progress Gauge + Royal Seal Row
  const gaugeY = hasIdentity ? 452 : 412;
  const gaugeR = hasIdentity ? 58 : 74;
  drawProgressGauge(ctx, leftX + 86, gaugeY, gaugeR, data.visitedCount, data.completionPct);

  // Compact vertical metadata next to gauge
  const metaX = hasIdentity ? leftX + 186 : leftX + 206;
  ctx.fillStyle = 'rgba(253, 230, 138, 0.78)';
  ctx.font = '600 16px "Hind Siliguri", sans-serif';
  ctx.fillText('পাসপোর্ট অগ্রগতি সারসংক্ষেপ', metaX, gaugeY - 40);

  ctx.fillStyle = '#ECF5F1';
  ctx.font = '700 30px "Noto Serif Bengali", serif';
  ctx.fillText(
    `${toBengaliDigits(data.visitedCount)}টি জেলা ভ্রমণ সম্পন্ন`,
    metaX,
    gaugeY - 2,
  );

  // Sleek linear bar
  const barW = 460;
  drawRoundedRect(ctx, metaX, gaugeY + 26, barW, 10, 5);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.fill();
  const fillGrad = ctx.createLinearGradient(metaX, 0, metaX + barW, 0);
  fillGrad.addColorStop(0, '#10B981');
  fillGrad.addColorStop(1, '#FCD34D');
  drawRoundedRect(ctx, metaX, gaugeY + 26, Math.max(16, (barW * data.completionPct) / 100), 10, 5);
  ctx.fillStyle = fillGrad;
  ctx.fill();

  ctx.fillStyle = '#9CB3AA';
  ctx.font = '500 16px "Hind Siliguri", sans-serif';
  ctx.fillText(
    `সর্বশেষ আপডেট: ${issueDate}   ·   বিভাগীয় অর্জন: ৮টি বিভাগ`,
    metaX,
    gaugeY + 58,
  );

  // 3. 8 Division Mastery Tiles (4×2 Grid)
  const gridX = leftX;
  const gridY = hasIdentity ? 542 : 528;
  const cardW = 198;
  const cardH = hasIdentity ? 84 : 88;
  const gapX = 16;
  const gapY = hasIdentity ? 14 : 16;

  data.divisionProgress.forEach((dp, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const bx = gridX + col * (cardW + gapX);
    const by = gridY + row * (cardH + gapY);

    drawRoundedRect(ctx, bx, by, cardW, cardH, 12);
    const tileGrad = ctx.createLinearGradient(bx, by, bx, by + cardH);
    tileGrad.addColorStop(0, dp.done > 0 ? 'rgba(13, 46, 36, 0.9)' : 'rgba(6, 22, 17, 0.72)');
    tileGrad.addColorStop(1, 'rgba(4, 14, 11, 0.85)');
    ctx.fillStyle = tileGrad;
    ctx.fill();

    ctx.strokeStyle =
      dp.done > 0 ? 'rgba(253, 211, 77, 0.42)' : 'rgba(110, 231, 183, 0.16)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Mini division icon ring
    ctx.fillStyle =
      dp.done > 0 ? 'rgba(251, 191, 36, 0.12)' : 'rgba(255, 255, 255, 0.04)';
    ctx.beginPath();
    ctx.arc(bx + 26, by + 31, 15, 0, Math.PI * 2);
    ctx.fill();
    drawDivisionGlyph(
      ctx,
      dp.div.id,
      bx + 26,
      by + 31,
      9,
      dp.done > 0 ? '#FCD34D' : '#86A399',
    );

    // Division name
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ECF5F1';
    ctx.font = '600 18px "Hind Siliguri", sans-serif';
    ctx.fillText(dp.div.nameBn, bx + 50, by + 27);

    // Count
    ctx.fillStyle = dp.done > 0 ? '#FCD34D' : '#6EE7B7';
    ctx.font = '700 16px "IBM Plex Mono", "Hind Siliguri", monospace';
    ctx.fillText(
      `${toBengaliDigits(dp.done)}/${toBengaliDigits(dp.total)}`,
      bx + 50,
      by + 48,
    );

    // Progress bar inside tile
    drawRoundedRect(ctx, bx + 16, by + 68, cardW - 32, 6, 3);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.fill();
    if (dp.pct > 0) {
      drawRoundedRect(
        ctx,
        bx + 16,
        by + 68,
        Math.max(8, ((cardW - 32) * dp.pct) / 100),
        6,
        3,
      );
      ctx.fillStyle = dp.pct === 100 ? '#FCD34D' : '#10B981';
      ctx.fill();
    }
  });

  // Visited districts ticker strip at bottom left
  const visitedNames = data.districts
    .filter((d) => data.visitedIds.has(d.id))
    .map((d) => d.nameBn);
  const shown = visitedNames.slice(0, 12).join('  ·  ');
  const suffix =
    visitedNames.length > 12
      ? `  এবং আরও ${toBengaliDigits(visitedNames.length - 12)}টি জেলা`
      : '';

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(207, 226, 218, 0.78)';
  ctx.font = '500 16px "Hind Siliguri", sans-serif';
  ctx.fillText(
    visitedNames.length > 0
      ? `ভ্রমণকৃত জেলা: ${shown}${suffix}`
      : 'ভ্রমণকৃত জেলা: মানচিত্র থেকে আপনার ভ্রমণকৃত জেলাগুলো নির্বাচন করে স্ট্যাম্প সংগ্রহ করুন',
    leftX,
    760,
    830,
  );

  // Subtle vertical gold divider separating left column and cartographic right panel
  const divGrad = ctx.createLinearGradient(0, 100, 0, 800);
  divGrad.addColorStop(0, 'rgba(253, 230, 138, 0)');
  divGrad.addColorStop(0.25, 'rgba(253, 230, 138, 0.28)');
  divGrad.addColorStop(0.75, 'rgba(253, 230, 138, 0.28)');
  divGrad.addColorStop(1, 'rgba(253, 230, 138, 0)');
  ctx.strokeStyle = divGrad;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(966, 98);
  ctx.lineTo(966, 802);
  ctx.stroke();

  // 4. Right Column: Real Bangladesh Cartographic Constellation Map + Royal Seal
  drawBangladeshMap(
    ctx,
    992,
    108,
    512,
    622,
    data.districts,
    data.visitedIds,
  );

  // Royal wax-gold seal overlapping bottom-right of map area
  drawRoyalSeal(ctx, 1438, 178, 60, tier.stars);

  // Archival bottom signature bar
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(leftX, 796);
  ctx.lineTo(W - 96, 796);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(253, 230, 138, 0.78)';
  ctx.font = '600 15px "Hind Siliguri", sans-serif';
  ctx.fillText(
    'বাংলাদেশ ৬৪  —  ৩ডি ভ্রমণ, ঐতিহ্য ও রিসোর্ট গাইড',
    leftX,
    824,
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(156, 179, 170, 0.65)';
  ctx.font = '500 14px "IBM Plex Mono", monospace';
  ctx.fillText('23.6850° N  ·  90.3563° E  ·  BANGLADESH', W - 96, 824);

  return canvas;
}

export async function renderStoryPassportCanvas(
  data: PassportPosterData,
): Promise<HTMLCanvasElement> {
  const cleanName = data.holderName?.trim() ?? '';
  const fontMeta = getPassportFontMeta(data.holderFont);
  const [, portraitImg] = await Promise.all([
    ensureFontsReady(data.holderFont, cleanName),
    loadPosterImage(data.holderPhotoUrl),
  ]);

  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const tier = getTierCode(data.visitedCount);
  const issueDate = getBengaliDateString();

  // Deep obsidian-emerald background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#030907');
  bg.addColorStop(0.35, '#07261C');
  bg.addColorStop(0.7, '#062018');
  bg.addColorStop(1, '#020705');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Overhead warm gold spotlight
  const spot = ctx.createRadialGradient(W / 2, 340, 40, W / 2, 340, 620);
  spot.addColorStop(0, 'rgba(217, 160, 61, 0.16)');
  spot.addColorStop(1, 'rgba(217, 160, 61, 0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, W, 980);

  drawTopographicContours(ctx, W, H, W / 2, 860, 640);
  drawNoiseTexture(ctx, W, H, 6500);
  drawHeritageFrame(ctx, W, H, 38, 58, 66);

  // Top Header
  const hasName = cleanName.length > 0;
  const hasPhoto = portraitImg !== null;
  const hasIdentity = hasName || hasPhoto;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FCD34D';
  ctx.font = '600 24px "Hind Siliguri", sans-serif';
  ctx.fillText(
    'বাংলাদেশ ৬৪ জেলা  ·  ভ্রমণ পাসপোর্ট',
    W / 2,
    hasPhoto ? 114 : hasName ? 124 : 138,
  );

  ctx.fillStyle = 'rgba(110, 231, 183, 0.9)';
  ctx.font = '600 24px "Hind Siliguri", sans-serif';
  ctx.fillText(tier.label, W / 2, hasPhoto ? 152 : hasName ? 166 : 182);

  // Metallic Gold Rank Title
  const sTitleY = hasPhoto ? 218 : hasName ? 240 : 268;
  const goldTitle = makeGoldGradient(ctx, 180, sTitleY - 46, 900, sTitleY + 46);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = goldTitle;
  ctx.font = hasIdentity
    ? '700 64px "Noto Serif Bengali", serif'
    : '700 72px "Noto Serif Bengali", serif';
  ctx.fillText(data.rankTitleBn, W / 2, sTitleY, 860);
  ctx.restore();

  // Subtle Jamdani divider line
  const sDivY = hasPhoto ? 268 : hasName ? 294 : 324;
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(220, sDivY);
  ctx.lineTo(W / 2 - 26, sDivY);
  ctx.moveTo(W / 2 + 26, sDivY);
  ctx.lineTo(W - 220, sDivY);
  ctx.stroke();
  drawDiamond(ctx, W / 2, sDivY, 12, 7, makeGoldGradient(ctx, 520, sDivY - 8, 560, sDivY + 8));

  // Optional Traveler Portrait Medallion & Name in Selected Calligraphic Bengali Font
  if (hasPhoto) {
    drawPortraitMedallion(ctx, W / 2, 336, 46, portraitImg, cleanName);
  }
  if (hasName) {
    const sNameY = hasPhoto ? 416 : 356;
    const sNameSize = Math.round((hasPhoto ? 54 : 58) * fontMeta.canvasSizeScale);
    const sNameGrad = makeGoldGradient(ctx, 220, sNameY - 30, 860, sNameY + 30);
    ctx.save();
    ctx.shadowColor = 'rgba(217, 160, 61, 0.3)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = sNameGrad;
    ctx.font = `${fontMeta.id === 'noto' ? '700' : '400'} ${sNameSize}px ${fontMeta.cssFamily}`;
    ctx.fillText(cleanName, W / 2, sNameY, 860);
    ctx.restore();
  }

  // Centerpiece: Real Bangladesh Cartographic Constellation Map
  const mapY = hasPhoto && hasName ? 462 : hasPhoto ? 412 : hasName ? 404 : 360;
  const mapH = hasPhoto && hasName ? 528 : hasPhoto ? 578 : hasName ? 586 : 630;
  drawBangladeshMap(
    ctx,
    185,
    mapY,
    710,
    mapH,
    data.districts,
    data.visitedIds,
  );

  // Royal Wax Seal perched beside the map
  drawRoyalSeal(ctx, 848, mapY + 66, 66, tier.stars);

  // Big Score Readout + Progress Bar
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFF4C7';
  ctx.font = '700 94px "Noto Serif Bengali", serif';
  ctx.fillText(`${toBengaliDigits(data.visitedCount)} / ৬৪`, W / 2, 1086);

  ctx.fillStyle = '#34D399';
  ctx.font = '600 32px "Hind Siliguri", sans-serif';
  ctx.fillText(
    `${toBengaliDigits(data.completionPct)}% বাংলাদেশ ভ্রমণ সম্পন্ন`,
    W / 2,
    1154,
  );

  const barW = 760;
  const barX = (W - barW) / 2;
  drawRoundedRect(ctx, barX, 1196, barW, 16, 8);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.fill();
  const barGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  barGrad.addColorStop(0, '#10B981');
  barGrad.addColorStop(0.55, '#34D399');
  barGrad.addColorStop(1, '#FCD34D');
  drawRoundedRect(ctx, barX, 1196, Math.max(22, (barW * data.completionPct) / 100), 16, 8);
  ctx.fillStyle = barGrad;
  ctx.fill();

  // 2×4 Division Mastery Grid
  const cardW = 420;
  const cardH = 112;
  const gapX = 24;
  const gapY = 20;
  const gx = (W - (cardW * 2 + gapX)) / 2;
  const gy = 1252;

  data.divisionProgress.forEach((dp, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const bx = gx + col * (cardW + gapX);
    const by = gy + row * (cardH + gapY);

    drawRoundedRect(ctx, bx, by, cardW, cardH, 16);
    ctx.fillStyle =
      dp.done > 0 ? 'rgba(11, 42, 32, 0.88)' : 'rgba(5, 19, 14, 0.72)';
    ctx.fill();
    ctx.strokeStyle =
      dp.done > 0 ? 'rgba(253, 211, 77, 0.44)' : 'rgba(110, 231, 183, 0.18)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Icon well
    ctx.fillStyle =
      dp.done > 0 ? 'rgba(251, 191, 36, 0.14)' : 'rgba(255, 255, 255, 0.04)';
    ctx.beginPath();
    ctx.arc(bx + 44, by + 56, 24, 0, Math.PI * 2);
    ctx.fill();
    drawDivisionGlyph(
      ctx,
      dp.div.id,
      bx + 44,
      by + 56,
      13,
      dp.done > 0 ? '#FCD34D' : '#86A399',
    );

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ECF5F1';
    ctx.font = '600 28px "Hind Siliguri", sans-serif';
    ctx.fillText(dp.div.nameBn, bx + 84, by + 43);

    ctx.fillStyle = dp.done > 0 ? '#FCD34D' : '#6EE7B7';
    ctx.font = '700 24px "IBM Plex Mono", "Hind Siliguri", monospace';
    ctx.fillText(
      `${toBengaliDigits(dp.done)} / ${toBengaliDigits(dp.total)}`,
      bx + 84,
      by + 78,
    );

    // Slim bar on right
    drawRoundedRect(ctx, bx + 220, by + 72, 168, 10, 5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fill();
    if (dp.pct > 0) {
      drawRoundedRect(
        ctx,
        bx + 220,
        by + 72,
        Math.max(10, (168 * dp.pct) / 100),
        10,
        5,
      );
      ctx.fillStyle = dp.pct === 100 ? '#FCD34D' : '#10B981';
      ctx.fill();
    }
  });

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9CB3AA';
  ctx.font = '500 22px "Hind Siliguri", sans-serif';
  ctx.fillText(`সনদ ইস্যুর তারিখ: ${issueDate}`, W / 2, 1802);

  ctx.fillStyle = 'rgba(253, 230, 138, 0.85)';
  ctx.font = '600 23px "Hind Siliguri", sans-serif';
  ctx.fillText('বাংলাদেশ ৬৪ — ৩ডি ভ্রমণ ও ঐতিহ্য মানচিত্র', W / 2, 1840);

  return canvas;
}

export async function downloadPassportPoster(
  format: 'landscape' | 'story',
  data: PassportPosterData,
): Promise<void> {
  const canvas =
    format === 'story'
      ? await renderStoryPassportCanvas(data)
      : await renderLandscapePassportCanvas(data);

  const link = document.createElement('a');
  link.download =
    format === 'story'
      ? 'bangladesh-64-story-passport.png'
      : 'bangladesh-64-travel-passport.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}
