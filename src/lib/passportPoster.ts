import QRCode from 'qrcode';
import type { District, DivisionMeta } from '../data/types';
import { toBengaliDigits } from '../data/districts';
import { getBanglaCalendarDate } from './banglaDate';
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
export type PassportPosterTheme = 'emerald' | 'terracotta' | 'midnight';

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

export interface PosterThemePalette {
  id: PassportPosterTheme;
  labelBn: string;
  swatchHex: string;
  bgStops: [string, string, string, string];
  spotRgb: string;
  gridStroke: string;
  contourStroke: string;
  metalStops: [string, string, string, string, string];
  frameInner: string;
  frameMicro: string;
  crestCutout: string;
  kickerText: string;
  tierText: string;
  bodyText: string;
  mutedText: string;
  accentBarStart: string;
  accentBarEnd: string;
  landStops: [string, string, string];
  riverStroke: string;
  mapHaloRgb: string;
  beaconCore: string;
  beaconStroke: string;
  beaconGlowRgb: string;
  sealFill: string;
  sealSunStops: [string, string, string];
  tileActiveBg: string;
  tileIdleBg: string;
  tileActiveBorder: string;
  tileIdleBorder: string;
  qrDark: string;
  qrLight: string;
}

export const POSTER_THEMES: Record<PassportPosterTheme, PosterThemePalette> = {
  emerald: {
    id: 'emerald',
    labelBn: 'পান্না ও স্বর্ণ',
    swatchHex: '#10B981',
    bgStops: ['#030B08', '#07241B', '#0A2C21', '#030A07'],
    spotRgb: '217, 160, 61',
    gridStroke: 'rgba(52, 211, 153, 0.055)',
    contourStroke: 'rgba(251, 191, 36, 0.05)',
    metalStops: ['#9B7027', '#E8C56E', '#FFF0B8', '#D4A03D', '#8D611D'],
    frameInner: 'rgba(253, 230, 138, 0.32)',
    frameMicro: 'rgba(52, 211, 153, 0.18)',
    crestCutout: '#061B15',
    kickerText: '#FCD34D',
    tierText: 'rgba(110, 231, 183, 0.92)',
    bodyText: '#ECF5F1',
    mutedText: '#9CB3AA',
    accentBarStart: '#10B981',
    accentBarEnd: '#FCD34D',
    landStops: ['rgba(15, 72, 54, 0.92)', 'rgba(9, 48, 36, 0.95)', 'rgba(6, 33, 25, 0.96)'],
    riverStroke: 'rgba(56, 189, 178, 0.42)',
    mapHaloRgb: '16, 185, 129',
    beaconCore: '#FFF4C7',
    beaconStroke: '#B45309',
    beaconGlowRgb: '253, 224, 71',
    sealFill: '#072219',
    sealSunStops: ['#FF4F64', '#E11D38', '#8F0F24'],
    tileActiveBg: 'rgba(13, 46, 36, 0.9)',
    tileIdleBg: 'rgba(6, 22, 17, 0.72)',
    tileActiveBorder: 'rgba(253, 211, 77, 0.42)',
    tileIdleBorder: 'rgba(110, 231, 183, 0.16)',
    qrDark: '#061E16',
    qrLight: '#F6E7B8',
  },
  terracotta: {
    id: 'terracotta',
    labelBn: 'টেরাকোটা ও মসলিন',
    swatchHex: '#D97706',
    bgStops: ['#1A0B07', '#35160E', '#2A120C', '#140805'],
    spotRgb: '245, 158, 11',
    gridStroke: 'rgba(245, 158, 11, 0.06)',
    contourStroke: 'rgba(251, 207, 151, 0.06)',
    metalStops: ['#A45D2C', '#E8B181', '#FDEBD2', '#C97C44', '#7C3E18'],
    frameInner: 'rgba(253, 224, 178, 0.34)',
    frameMicro: 'rgba(234, 88, 12, 0.2)',
    crestCutout: '#240E09',
    kickerText: '#FCD5A8',
    tierText: 'rgba(251, 191, 124, 0.92)',
    bodyText: '#FAF0E6',
    mutedText: '#C8AEA0',
    accentBarStart: '#EA580C',
    accentBarEnd: '#FDE68A',
    landStops: ['rgba(122, 48, 27, 0.92)', 'rgba(84, 32, 19, 0.95)', 'rgba(56, 21, 12, 0.96)'],
    riverStroke: 'rgba(253, 224, 178, 0.36)',
    mapHaloRgb: '217, 119, 6',
    beaconCore: '#FFF7ED',
    beaconStroke: '#9A3412',
    beaconGlowRgb: '251, 191, 36',
    sealFill: '#2C110B',
    sealSunStops: ['#F97316', '#C2410C', '#7C2D12'],
    tileActiveBg: 'rgba(66, 25, 16, 0.9)',
    tileIdleBg: 'rgba(34, 13, 9, 0.72)',
    tileActiveBorder: 'rgba(251, 191, 124, 0.45)',
    tileIdleBorder: 'rgba(251, 191, 124, 0.16)',
    qrDark: '#260E09',
    qrLight: '#F9E8D2',
  },
  midnight: {
    id: 'midnight',
    labelBn: 'মিডনাইট ও রূপা',
    swatchHex: '#38BDF8',
    bgStops: ['#040916', '#0A1A36', '#0E2344', '#030712'],
    spotRgb: '56, 189, 248',
    gridStroke: 'rgba(125, 211, 252, 0.055)',
    contourStroke: 'rgba(226, 232, 240, 0.05)',
    metalStops: ['#64748B', '#CBD5E1', '#F8FAFC', '#94A3B8', '#475569'],
    frameInner: 'rgba(186, 230, 253, 0.3)',
    frameMicro: 'rgba(56, 189, 248, 0.2)',
    crestCutout: '#071329',
    kickerText: '#BAE6FD',
    tierText: 'rgba(125, 211, 252, 0.92)',
    bodyText: '#F1F5F9',
    mutedText: '#94A3B8',
    accentBarStart: '#0EA5E9',
    accentBarEnd: '#E2E8F0',
    landStops: ['rgba(20, 56, 98, 0.92)', 'rgba(13, 39, 71, 0.95)', 'rgba(8, 25, 48, 0.96)'],
    riverStroke: 'rgba(125, 211, 252, 0.46)',
    mapHaloRgb: '56, 189, 248',
    beaconCore: '#F8FAFC',
    beaconStroke: '#0284C7',
    beaconGlowRgb: '125, 211, 252',
    sealFill: '#081833',
    sealSunStops: ['#38BDF8', '#0284C7', '#075985'],
    tileActiveBg: 'rgba(15, 39, 74, 0.9)',
    tileIdleBg: 'rgba(7, 19, 38, 0.72)',
    tileActiveBorder: 'rgba(186, 230, 253, 0.4)',
    tileIdleBorder: 'rgba(125, 211, 252, 0.16)',
    qrDark: '#061329',
    qrLight: '#E2EEF8',
  },
};

export const POSTER_THEME_LIST: PosterThemePalette[] = [
  POSTER_THEMES.emerald,
  POSTER_THEMES.terracotta,
  POSTER_THEMES.midnight,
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
  theme?: PassportPosterTheme;
  shareUrl?: string;
}

const BENGALI_MONTHS = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
];

function getBengaliDateString(): string {
  const now = new Date();
  return `${toBengaliDigits(now.getDate())} ${BENGALI_MONTHS[now.getMonth()]} ${toBengaliDigits(now.getFullYear())}`;
}

function getTierCode(visitedCount: number): { label: string; stars: number } {
  if (visitedCount >= 64) return { label: 'সর্বোচ্চ সম্মাননা · ৬৪ জেলা', stars: 5 };
  if (visitedCount >= 32) return { label: 'স্বর্ণ অভিযাত্রী সনদ', stars: 4 };
  if (visitedCount >= 16) return { label: 'রৌপ্য অভিযাত্রী সনদ', stars: 3 };
  if (visitedCount >= 5) return { label: 'পথিক সনদ', stars: 2 };
  return { label: 'প্রাথমিক ভ্রমণ পাসপোর্ট', stars: 1 };
}

function makeMetalGradient(
  ctx: CanvasRenderingContext2D,
  palette: PosterThemePalette,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, palette.metalStops[0]);
  g.addColorStop(0.24, palette.metalStops[1]);
  g.addColorStop(0.48, palette.metalStops[2]);
  g.addColorStop(0.72, palette.metalStops[3]);
  g.addColorStop(1, palette.metalStops[4]);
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

function drawNoiseTexture(ctx: CanvasRenderingContext2D, width: number, height: number, count = 4800) {
  ctx.save();
  let s = 48271;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < count; i++) {
    const x = rand() * width;
    const y = rand() * height;
    ctx.fillStyle = rand() > 0.5
      ? `rgba(255, 245, 215, ${0.015 + rand() * 0.022})`
      : `rgba(0, 0, 0, ${0.08 + rand() * 0.08})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }
  ctx.restore();
}

function drawTopographicContours(
  ctx: CanvasRenderingContext2D,
  palette: PosterThemePalette,
  width: number,
  height: number,
  cx: number,
  cy: number,
  maxR: number,
) {
  ctx.save();
  ctx.strokeStyle = palette.gridStroke;
  ctx.lineWidth = 1.2;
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

  ctx.strokeStyle = palette.contourStroke;
  for (let i = 1; i <= 7; i++) {
    const r = (maxR * i) / 7;
    ctx.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.08; a += 0.08) {
      const wobble = 1 + 0.045 * Math.sin(a * 3 + i * 0.9) + 0.025 * Math.cos(a * 5 - i * 0.5);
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
}

function drawCornerAlpana(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dirX: number,
  dirY: number,
  size: number,
  metal: CanvasGradient,
  accent: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dirX, dirY);
  ctx.strokeStyle = metal;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, size);
  ctx.lineTo(0, size * 0.28);
  ctx.quadraticCurveTo(size * 0.28, size * 0.28, size * 0.28, 0);
  ctx.lineTo(size, 0);
  ctx.stroke();

  ctx.lineWidth = 1.3;
  ctx.strokeStyle = accent;
  ctx.beginPath();
  ctx.moveTo(size * 0.14, size * 0.62);
  ctx.quadraticCurveTo(size * 0.25, size * 0.25, size * 0.62, size * 0.14);
  ctx.stroke();

  drawDiamond(ctx, size * 0.14, size * 0.14, size * 0.08, size * 0.08, metal);
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(size * 0.34, size * 0.34, size * 0.032, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHeritageFrame(
  ctx: CanvasRenderingContext2D,
  palette: PosterThemePalette,
  w: number,
  h: number,
  outerPad: number,
  innerPad: number,
  cornerSize: number,
) {
  const metal = makeMetalGradient(ctx, palette, 0, 0, w, h);
  ctx.save();
  ctx.strokeStyle = metal;
  ctx.lineWidth = 2.6;
  ctx.strokeRect(outerPad, outerPad, w - outerPad * 2, h - outerPad * 2);

  ctx.strokeStyle = palette.frameInner;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(innerPad, innerPad, w - innerPad * 2, h - innerPad * 2);

  ctx.strokeStyle = palette.frameMicro;
  ctx.lineWidth = 1;
  ctx.strokeRect(innerPad + 8, innerPad + 8, w - (innerPad + 8) * 2, h - (innerPad + 8) * 2);

  drawCornerAlpana(ctx, outerPad, outerPad, 1, 1, cornerSize, metal, palette.kickerText);
  drawCornerAlpana(ctx, w - outerPad, outerPad, -1, 1, cornerSize, metal, palette.kickerText);
  drawCornerAlpana(ctx, outerPad, h - outerPad, 1, -1, cornerSize, metal, palette.kickerText);
  drawCornerAlpana(ctx, w - outerPad, h - outerPad, -1, -1, cornerSize, metal, palette.kickerText);

  const drawCrest = (cx: number, cy: number) => {
    ctx.fillStyle = palette.crestCutout;
    ctx.fillRect(cx - 42, cy - 10, 84, 20);
    drawDiamond(ctx, cx, cy, 14, 7.5, metal);
    drawDiamond(ctx, cx - 22, cy, 5, 3, palette.kickerText);
    drawDiamond(ctx, cx + 22, cy, 5, 3, palette.kickerText);
    ctx.fillStyle = palette.crestCutout;
    ctx.beginPath();
    ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  };
  drawCrest(w / 2, outerPad);
  drawCrest(w / 2, h - outerPad);
  ctx.restore();
}

function drawCompassRose(ctx: CanvasRenderingContext2D, palette: PosterThemePalette, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  const metal = makeMetalGradient(ctx, palette, -r, -r, r, r);

  ctx.strokeStyle = palette.frameInner;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = palette.frameMicro;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.fillStyle = i === 0 ? metal : palette.kickerText;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.92);
    ctx.lineTo(r * 0.15, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = palette.crestCutout;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.92);
    ctx.lineTo(-r * 0.15, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = palette.frameInner;
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = palette.sealSunStops[1];
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = palette.kickerText;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = palette.kickerText;
  ctx.font = `700 ${Math.round(r * 0.34)}px "Noto Serif Bengali", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText('উ', 0, -r - 6);
  ctx.restore();
}

function drawRoyalSeal(ctx: CanvasRenderingContext2D, palette: PosterThemePalette, cx: number, cy: number, r: number, stars: number) {
  ctx.save();
  ctx.translate(cx, cy);
  const metal = makeMetalGradient(ctx, palette, -r, -r, r, r);

  const aura = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.45);
  aura.addColorStop(0, `rgba(${palette.spotRgb}, 0.26)`);
  aura.addColorStop(1, `rgba(${palette.spotRgb}, 0)`);
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
  ctx.fill();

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
  ctx.fillStyle = palette.sealFill;
  ctx.fill();
  ctx.strokeStyle = metal;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  ctx.strokeStyle = palette.frameInner;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
  ctx.stroke();

  const sunGrad = ctx.createRadialGradient(-r * 0.14, -r * 0.14, r * 0.05, 0, 0, r * 0.44);
  sunGrad.addColorStop(0, palette.sealSunStops[0]);
  sunGrad.addColorStop(0.55, palette.sealSunStops[1]);
  sunGrad.addColorStop(1, palette.sealSunStops[2]);
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = metal;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 245, 220, 0.82)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 2; row++) {
    const yy = r * (0.06 + row * 0.13);
    ctx.beginPath();
    ctx.moveTo(-r * 0.25, yy);
    ctx.quadraticCurveTo(-r * 0.1, yy - r * 0.07, 0, yy);
    ctx.quadraticCurveTo(r * 0.1, yy + r * 0.07, r * 0.25, yy);
    ctx.stroke();
  }

  for (let i = 0; i < stars; i++) {
    const span = (stars - 1) * 0.28;
    const angle = -Math.PI / 2 - span / 2 + i * 0.28;
    drawDiamond(ctx, Math.cos(angle) * r * 0.65, Math.sin(angle) * r * 0.65, r * 0.055, r * 0.055, palette.kickerText);
  }

  ctx.fillStyle = palette.kickerText;
  ctx.font = `700 ${Math.round(r * 0.24)}px "Noto Serif Bengali", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('৬৪', 0, r * 0.64);
  ctx.restore();
}

function drawDivisionGlyph(ctx: CanvasRenderingContext2D, id: string, cx: number, cy: number, s: number, color: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  switch (id) {
    case 'dhaka':
      ctx.moveTo(-s * 0.65, s * 0.65); ctx.lineTo(-s * 0.65, s * 0.1);
      ctx.quadraticCurveTo(-s * 0.65, -s * 0.4, 0, -s * 0.72);
      ctx.quadraticCurveTo(s * 0.65, -s * 0.4, s * 0.65, s * 0.1);
      ctx.lineTo(s * 0.65, s * 0.65); ctx.closePath();
      break;
    case 'chattogram':
      ctx.moveTo(-s * 0.8, s * 0.5); ctx.lineTo(-s * 0.25, -s * 0.5);
      ctx.lineTo(s * 0.15, s * 0.1); ctx.lineTo(s * 0.42, -s * 0.3); ctx.lineTo(s * 0.8, s * 0.5);
      break;
    case 'rajshahi':
      ctx.moveTo(-s * 0.75, s * 0.55); ctx.lineTo(s * 0.75, s * 0.55);
      ctx.moveTo(-s * 0.52, s * 0.2); ctx.lineTo(s * 0.52, s * 0.2);
      ctx.moveTo(-s * 0.3, -s * 0.15); ctx.lineTo(s * 0.3, -s * 0.15);
      ctx.moveTo(-s * 0.18, -s * 0.15); ctx.lineTo(0, -s * 0.65); ctx.lineTo(s * 0.18, -s * 0.15);
      break;
    case 'khulna':
      ctx.moveTo(0, s * 0.65); ctx.lineTo(0, -s * 0.1);
      ctx.moveTo(-s * 0.5, s * 0.65); ctx.lineTo(s * 0.5, s * 0.65);
      ctx.moveTo(0, -s * 0.1); ctx.quadraticCurveTo(-s * 0.75, -s * 0.15, -s * 0.55, -s * 0.5);
      ctx.quadraticCurveTo(-s * 0.2, -s * 0.75, 0, -s * 0.65);
      ctx.quadraticCurveTo(s * 0.2, -s * 0.75, s * 0.55, -s * 0.5);
      ctx.quadraticCurveTo(s * 0.75, -s * 0.15, 0, -s * 0.1);
      break;
    case 'barishal':
      ctx.moveTo(-s * 0.75, s * 0.15); ctx.quadraticCurveTo(0, s * 0.75, s * 0.75, s * 0.15); ctx.closePath();
      ctx.moveTo(-s * 0.38, s * 0.15); ctx.quadraticCurveTo(0, -s * 0.5, s * 0.38, s * 0.15);
      break;
    case 'sylhet':
      ctx.moveTo(0, s * 0.68); ctx.lineTo(0, -s * 0.25);
      ctx.moveTo(0, s * 0.1); ctx.quadraticCurveTo(-s * 0.65, s * 0.05, -s * 0.55, -s * 0.45);
      ctx.quadraticCurveTo(-s * 0.1, -s * 0.45, 0, s * 0.1);
      ctx.moveTo(0, -s * 0.05); ctx.quadraticCurveTo(s * 0.65, -s * 0.1, s * 0.55, -s * 0.6);
      ctx.quadraticCurveTo(s * 0.1, -s * 0.6, 0, -s * 0.05);
      break;
    case 'rangpur':
      ctx.arc(0, -s * 0.25, s * 0.26, 0, Math.PI * 2);
      ctx.moveTo(-s * 0.75, s * 0.6); ctx.lineTo(-s * 0.22, s * 0.02);
      ctx.lineTo(s * 0.12, s * 0.32); ctx.lineTo(s * 0.42, -s * 0.05); ctx.lineTo(s * 0.75, s * 0.6);
      break;
    default:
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
  palette: PosterThemePalette,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  districts: District[],
  visitedIds: Set<string>,
) {
  const minLat = 20.48, maxLat = 26.82, minLng = 87.92, maxLng = 92.82;
  const lngFactor = 0.92;
  const rawW = (maxLng - minLng) * lngFactor;
  const rawH = maxLat - minLat;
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
  const cx = ox + drawW * 0.48;
  const cy = oy + drawH * 0.48;
  const halo = ctx.createRadialGradient(cx, cy, drawW * 0.08, cx, cy, drawH * 0.62);
  halo.addColorStop(0, `rgba(${palette.mapHaloRgb}, 0.26)`);
  halo.addColorStop(0.55, `rgba(${palette.mapHaloRgb}, 0.08)`);
  halo.addColorStop(1, `rgba(${palette.mapHaloRgb}, 0)`);
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, drawH * 0.62, 0, Math.PI * 2);
  ctx.fill();

  const tracePolygon = () => {
    ctx.beginPath();
    BANGLADESH_POLYGON.forEach(([lat, lng], idx) => {
      const p = proj(lat, lng);
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
  };

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  tracePolygon();
  ctx.fillStyle = palette.crestCutout;
  ctx.fill();
  ctx.restore();

  const landGrad = ctx.createLinearGradient(ox, oy, ox + drawW, oy + drawH);
  landGrad.addColorStop(0, palette.landStops[0]);
  landGrad.addColorStop(0.45, palette.landStops[1]);
  landGrad.addColorStop(1, palette.landStops[2]);
  tracePolygon();
  ctx.fillStyle = landGrad;
  ctx.fill();

  ctx.save();
  tracePolygon();
  ctx.clip();
  RIVER_PATHS.forEach((river) => {
    ctx.strokeStyle = palette.riverStroke;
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

  const borderMetal = makeMetalGradient(ctx, palette, ox, oy, ox + drawW, oy + drawH);
  tracePolygon();
  ctx.strokeStyle = borderMetal;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.stroke();

  ISLANDS.forEach(([lat, lng, rx, rz]) => {
    const p = proj(lat, lng);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, Math.max(2.5, rx * 0.25 * scale * 0.8), Math.max(3.5, rz * 0.22 * scale * 0.8), -0.15, 0, Math.PI * 2);
    ctx.fillStyle = palette.landStops[1];
    ctx.fill();
    ctx.strokeStyle = palette.frameInner;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  });

  const visitedPoints: Array<{ x: number; y: number }> = [];
  const unvisitedPoints: Array<{ x: number; y: number }> = [];
  districts.forEach((d) => {
    const p = proj(d.lat, d.lng);
    if (visitedIds.has(d.id)) visitedPoints.push(p);
    else unvisitedPoints.push(p);
  });

  if (visitedPoints.length >= 2) {
    const sorted = [...visitedPoints].sort((a, b) => a.y - b.y);
    ctx.save();
    ctx.strokeStyle = palette.frameInner;
    ctx.lineWidth = 1.25;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    sorted.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();
    ctx.restore();
  }

  unvisitedPoints.forEach((p) => {
    ctx.fillStyle = 'rgba(220, 235, 228, 0.22)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.7, 0, Math.PI * 2);
    ctx.fill();
  });

  visitedPoints.forEach((p) => {
    const glow = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, 13);
    glow.addColorStop(0, `rgba(${palette.beaconGlowRgb}, 0.72)`);
    glow.addColorStop(0.5, `rgba(${palette.mapHaloRgb}, 0.32)`);
    glow.addColorStop(1, `rgba(${palette.mapHaloRgb}, 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.beaconCore;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.beaconStroke;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  });

  const legY = oy + drawH + 14;
  ctx.font = '500 14px "Hind Siliguri", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  ctx.fillStyle = palette.beaconCore;
  ctx.beginPath();
  ctx.arc(ox + drawW * 0.14, legY, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.kickerText;
  ctx.fillText(`ভ্রমণকৃত (${toBengaliDigits(visitedPoints.length)})`, ox + drawW * 0.14 + 12, legY + 1);

  ctx.fillStyle = 'rgba(220, 235, 228, 0.35)';
  ctx.beginPath();
  ctx.arc(ox + drawW * 0.54, legY, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.mutedText;
  ctx.fillText(`অবশিষ্ট (${toBengaliDigits(unvisitedPoints.length)})`, ox + drawW * 0.54 + 12, legY + 1);

  drawCompassRose(ctx, palette, ox + drawW * 0.15, oy + drawH * 0.84, Math.max(24, scale * 0.42));
  ctx.restore();
}

function drawProgressGauge(
  ctx: CanvasRenderingContext2D,
  palette: PosterThemePalette,
  cx: number,
  cy: number,
  r: number,
  visitedCount: number,
  pct: number,
) {
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.arc(cx, cy, r + 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = Math.max(8, r * 0.16);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  const start = -Math.PI / 2;
  const sweep = (Math.max(2, pct) / 100) * Math.PI * 2;
  const arcGrad = ctx.createLinearGradient(cx - r, cy + r, cx + r, cy - r);
  arcGrad.addColorStop(0, palette.accentBarStart);
  arcGrad.addColorStop(1, palette.accentBarEnd);
  ctx.strokeStyle = arcGrad;
  ctx.lineWidth = Math.max(8, r * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, r, start, start + sweep);
  ctx.stroke();

  ctx.strokeStyle = palette.frameInner;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, r - r * 0.22, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = palette.beaconCore;
  ctx.font = `700 ${Math.round(r * 0.56)}px "Noto Serif Bengali", serif`;
  ctx.fillText(toBengaliDigits(visitedCount), cx, cy - r * 0.12);

  ctx.fillStyle = palette.tierText;
  ctx.font = `600 ${Math.round(r * 0.25)}px "Hind Siliguri", sans-serif`;
  ctx.fillText('৬৪ জেলার মধ্যে', cx, cy + r * 0.24);

  ctx.fillStyle = palette.kickerText;
  ctx.font = `700 ${Math.round(r * 0.23)}px "Hind Siliguri", sans-serif`;
  ctx.fillText(`${toBengaliDigits(pct)}% সম্পন্ন`, cx, cy + r * 0.48);
  ctx.restore();
}

async function generateQrCanvas(url: string, palette: PosterThemePalette, size: number): Promise<HTMLCanvasElement | null> {
  try {
    const c = document.createElement('canvas');
    await QRCode.toCanvas(c, url || 'https://bangladesh64.app', {
      width: size,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: palette.qrDark, light: palette.qrLight },
    });
    return c;
  } catch {
    return null;
  }
}

async function ensureFontsReady(holderFont?: PassportNameFont, holderName?: string) {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      const fontMeta = getPassportFontMeta(holderFont);
      const loaders: Promise<unknown>[] = [document.fonts.ready];
      if (holderName?.trim() && typeof document.fonts.load === 'function') {
        loaders.push(document.fonts.load(`400 54px ${fontMeta.cssFamily}`, holderName.trim()));
      }
      await Promise.race([Promise.all(loaders), new Promise((resolve) => setTimeout(resolve, 1200))]);
    } catch {
      // ignore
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
    if (!cleanUrl.startsWith('data:')) img.crossOrigin = 'anonymous';
    img.onload = () => finish(img);
    img.onerror = () => finish(null);
    img.src = cleanUrl;
  });
}

function drawPortraitMedallion(
  ctx: CanvasRenderingContext2D,
  palette: PosterThemePalette,
  cx: number,
  cy: number,
  r: number,
  img: HTMLImageElement | null,
  fallbackName: string,
) {
  ctx.save();
  const metal = makeMetalGradient(ctx, palette, cx - r, cy - r, cx + r, cy + r);
  const aura = ctx.createRadialGradient(cx, cy, r * 0.65, cx, cy, r * 1.48);
  aura.addColorStop(0, `rgba(${palette.spotRgb}, 0.28)`);
  aura.addColorStop(1, `rgba(${palette.spotRgb}, 0)`);
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.48, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, r + 4.5, 0, Math.PI * 2);
  ctx.strokeStyle = metal;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, r + 1.5, 0, Math.PI * 2);
  ctx.fillStyle = palette.crestCutout;
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
  ctx.clip();
  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - side) / 2;
    const sy = (img.naturalHeight - side) / 2;
    ctx.drawImage(img, sx, sy, side, side, cx - r, cy - r, r * 2, r * 2);
  } else {
    ctx.fillStyle = palette.landStops[1];
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    const ch = Array.from(fallbackName.trim())[0] || 'ভ';
    ctx.fillStyle = metal;
    ctx.font = `700 ${Math.round(r * 0.92)}px "Noto Serif Bengali", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch, cx, cy + 2);
  }
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
  ctx.strokeStyle = palette.frameInner;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

export async function renderLandscapePassportCanvas(data: PassportPosterData): Promise<HTMLCanvasElement> {
  const palette = POSTER_THEMES[data.theme ?? 'emerald'];
  const cleanName = data.holderName?.trim() ?? '';
  const fontMeta = getPassportFontMeta(data.holderFont);
  const shareUrl = data.shareUrl || (typeof window !== 'undefined' ? window.location.href : 'https://bangladesh64.app');

  const [, portraitImg, qrCanvas] = await Promise.all([
    ensureFontsReady(data.holderFont, cleanName),
    loadPosterImage(data.holderPhotoUrl),
    generateQrCanvas(shareUrl, palette, 92),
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
  const banglaDate = getBanglaCalendarDate();

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, palette.bgStops[0]);
  bg.addColorStop(0.45, palette.bgStops[1]);
  bg.addColorStop(0.75, palette.bgStops[2]);
  bg.addColorStop(1, palette.bgStops[3]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(260, 180, 30, 260, 180, 620);
  glow.addColorStop(0, `rgba(${palette.spotRgb}, 0.16)`);
  glow.addColorStop(1, `rgba(${palette.spotRgb}, 0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  drawTopographicContours(ctx, palette, W, H, 1210, 445, 560);
  drawNoiseTexture(ctx, W, H, 5000);
  drawHeritageFrame(ctx, palette, W, H, 30, 46, 52);

  const leftX = 96;
  const hasName = cleanName.length > 0;
  const hasPhoto = portraitImg !== null;
  const hasIdentity = hasName || hasPhoto;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = palette.kickerText;
  ctx.font = '600 18px "Hind Siliguri", sans-serif';
  ctx.fillText('বাংলাদেশ ৬৪ জেলা  ·  ভ্রমণ ও ঐতিহ্য পাসপোর্ট', leftX, hasIdentity ? 98 : 112);

  const ruleY = hasIdentity ? 120 : 134;
  const ruleGrad = ctx.createLinearGradient(leftX, 0, leftX + 460, 0);
  ruleGrad.addColorStop(0, palette.frameInner);
  ruleGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.strokeStyle = ruleGrad;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(leftX, ruleY);
  ctx.lineTo(leftX + 460, ruleY);
  ctx.stroke();

  ctx.fillStyle = palette.tierText;
  ctx.font = '600 19px "Hind Siliguri", sans-serif';
  ctx.fillText(`${tier.label}  ·  ${banglaDate}`, leftX, hasIdentity ? 149 : 166, 820);

  const titleY = hasIdentity ? 204 : 232;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = makeMetalGradient(ctx, palette, leftX, titleY - 38, leftX + 680, titleY + 38);
  ctx.font = hasIdentity ? '700 58px "Noto Serif Bengali", serif' : '700 66px "Noto Serif Bengali", serif';
  ctx.fillText(data.rankTitleBn, leftX, titleY, 820);
  ctx.restore();

  ctx.fillStyle = palette.bodyText;
  ctx.font = '500 21px "Hind Siliguri", sans-serif';
  ctx.fillText(data.rankSubtitleBn, leftX, hasIdentity ? 254 : 294, 820);

  if (hasIdentity) {
    let textX = leftX;
    if (hasPhoto) {
      drawPortraitMedallion(ctx, palette, leftX + 40, 326, 38, portraitImg, cleanName);
      textX = leftX + 98;
    }
    ctx.fillStyle = palette.kickerText;
    ctx.font = '500 15px "Hind Siliguri", sans-serif';
    ctx.fillText('পাসপোর্টধারীর নাম', textX, hasPhoto ? 299 : 294);

    const displayName = cleanName || 'সম্মানিত অভিযাত্রী';
    const nameSize = Math.round(46 * fontMeta.canvasSizeScale);
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = makeMetalGradient(ctx, palette, textX, 310, textX + 520, 368);
    ctx.font = `${fontMeta.id === 'noto' ? '700' : '400'} ${nameSize}px ${fontMeta.cssFamily}`;
    ctx.fillText(displayName, textX, hasPhoto ? 338 : 336, hasPhoto ? 720 : 820);
    ctx.restore();

    const sigLine = ctx.createLinearGradient(textX, 0, textX + 360, 0);
    sigLine.addColorStop(0, palette.frameInner);
    sigLine.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.strokeStyle = sigLine;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(textX, 368);
    ctx.lineTo(textX + 360, 368);
    ctx.stroke();
  }

  const gaugeY = hasIdentity ? 452 : 412;
  drawProgressGauge(ctx, palette, leftX + 86, gaugeY, hasIdentity ? 58 : 74, data.visitedCount, data.completionPct);

  const metaX = hasIdentity ? leftX + 186 : leftX + 206;
  ctx.fillStyle = palette.kickerText;
  ctx.font = '600 16px "Hind Siliguri", sans-serif';
  ctx.fillText('পাসপোর্ট অগ্রগতি সারসংক্ষেপ', metaX, gaugeY - 40);

  ctx.fillStyle = palette.bodyText;
  ctx.font = '700 30px "Noto Serif Bengali", serif';
  ctx.fillText(`${toBengaliDigits(data.visitedCount)}টি জেলা ভ্রমণ সম্পন্ন`, metaX, gaugeY - 2);

  const barW = 460;
  drawRoundedRect(ctx, metaX, gaugeY + 26, barW, 10, 5);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.fill();
  const fillGrad = ctx.createLinearGradient(metaX, 0, metaX + barW, 0);
  fillGrad.addColorStop(0, palette.accentBarStart);
  fillGrad.addColorStop(1, palette.accentBarEnd);
  drawRoundedRect(ctx, metaX, gaugeY + 26, Math.max(16, (barW * data.completionPct) / 100), 10, 5);
  ctx.fillStyle = fillGrad;
  ctx.fill();

  ctx.fillStyle = palette.mutedText;
  ctx.font = '500 15px "Hind Siliguri", sans-serif';
  ctx.fillText(`তারিখ: ${issueDate}  ·  ${banglaDate}`, metaX, gaugeY + 58, 560);

  const gridX = leftX;
  const gridY = hasIdentity ? 542 : 528;
  const cardW = 198;
  const cardH = hasIdentity ? 84 : 88;
  const gapX = 16;
  const gapY = hasIdentity ? 14 : 16;

  data.divisionProgress.forEach((dp, idx) => {
    const bx = gridX + (idx % 4) * (cardW + gapX);
    const by = gridY + Math.floor(idx / 4) * (cardH + gapY);

    drawRoundedRect(ctx, bx, by, cardW, cardH, 12);
    ctx.fillStyle = dp.done > 0 ? palette.tileActiveBg : palette.tileIdleBg;
    ctx.fill();
    ctx.strokeStyle = dp.done > 0 ? palette.tileActiveBorder : palette.tileIdleBorder;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = dp.done > 0 ? `rgba(${palette.spotRgb}, 0.16)` : 'rgba(255, 255, 255, 0.04)';
    ctx.beginPath();
    ctx.arc(bx + 26, by + 31, 15, 0, Math.PI * 2);
    ctx.fill();
    drawDivisionGlyph(ctx, dp.div.id, bx + 26, by + 31, 9, dp.done > 0 ? palette.kickerText : palette.mutedText);

    ctx.textAlign = 'left';
    ctx.fillStyle = palette.bodyText;
    ctx.font = '600 18px "Hind Siliguri", sans-serif';
    ctx.fillText(dp.div.nameBn, bx + 50, by + 27);

    ctx.fillStyle = dp.done > 0 ? palette.kickerText : palette.tierText;
    ctx.font = '700 16px "IBM Plex Mono", "Hind Siliguri", monospace';
    ctx.fillText(`${toBengaliDigits(dp.done)}/${toBengaliDigits(dp.total)}`, bx + 50, by + 48);

    drawRoundedRect(ctx, bx + 16, by + 68, cardW - 32, 6, 3);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.fill();
    if (dp.pct > 0) {
      drawRoundedRect(ctx, bx + 16, by + 68, Math.max(8, ((cardW - 32) * dp.pct) / 100), 6, 3);
      ctx.fillStyle = dp.pct === 100 ? palette.accentBarEnd : palette.accentBarStart;
      ctx.fill();
    }
  });

  const visitedNames = data.districts.filter((d) => data.visitedIds.has(d.id)).map((d) => d.nameBn);
  const shown = visitedNames.slice(0, 12).join('  ·  ');
  const suffix = visitedNames.length > 12 ? `  এবং আরও ${toBengaliDigits(visitedNames.length - 12)}টি জেলা` : '';
  ctx.textAlign = 'left';
  ctx.fillStyle = palette.mutedText;
  ctx.font = '500 16px "Hind Siliguri", sans-serif';
  ctx.fillText(
    visitedNames.length > 0
      ? `ভ্রমণকৃত জেলা: ${shown}${suffix}`
      : 'ভ্রমণকৃত জেলা: মানচিত্র থেকে আপনার ভ্রমণকৃত জেলাগুলো নির্বাচন করে স্ট্যাম্প সংগ্রহ করুন',
    leftX,
    760,
    830,
  );

  // Divider between left panel and map panel
  ctx.strokeStyle = palette.frameInner;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(966, 98);
  ctx.lineTo(966, 770);
  ctx.stroke();

  drawBangladeshMap(ctx, palette, 992, 102, 512, 598, data.districts, data.visitedIds);
  drawRoyalSeal(ctx, palette, 1438, 174, 58, tier.stars);

  // Bottom bar with QR Code Medallion
  ctx.strokeStyle = palette.frameMicro;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(leftX, 796);
  ctx.lineTo(qrCanvas ? W - 210 : W - 96, 796);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = palette.kickerText;
  ctx.font = '600 15px "Hind Siliguri", sans-serif';
  ctx.fillText('বাংলাদেশ ৬৪  —  ৩ডি ভ্রমণ, ঐতিহ্য ও রিসোর্ট গাইড', leftX, 824);

  if (qrCanvas) {
    const qx = W - 180;
    const qy = 736;
    drawRoundedRect(ctx, qx - 6, qy - 6, 104, 104, 10);
    ctx.fillStyle = palette.qrLight;
    ctx.fill();
    ctx.strokeStyle = makeMetalGradient(ctx, palette, qx - 6, qy - 6, qx + 98, qy + 98);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.drawImage(qrCanvas, qx, qy, 92, 92);

    ctx.textAlign = 'right';
    ctx.fillStyle = palette.mutedText;
    ctx.font = '500 13px "Hind Siliguri", sans-serif';
    ctx.fillText('স্ক্যান করে মানচিত্র দেখুন', qx - 16, 824);
  }

  return canvas;
}

export async function renderStoryPassportCanvas(data: PassportPosterData): Promise<HTMLCanvasElement> {
  const palette = POSTER_THEMES[data.theme ?? 'emerald'];
  const cleanName = data.holderName?.trim() ?? '';
  const fontMeta = getPassportFontMeta(data.holderFont);
  const shareUrl = data.shareUrl || (typeof window !== 'undefined' ? window.location.href : 'https://bangladesh64.app');

  const [, portraitImg, qrCanvas] = await Promise.all([
    ensureFontsReady(data.holderFont, cleanName),
    loadPosterImage(data.holderPhotoUrl),
    generateQrCanvas(shareUrl, palette, 96),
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
  const banglaDate = getBanglaCalendarDate();

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, palette.bgStops[0]);
  bg.addColorStop(0.35, palette.bgStops[1]);
  bg.addColorStop(0.7, palette.bgStops[2]);
  bg.addColorStop(1, palette.bgStops[3]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const spot = ctx.createRadialGradient(W / 2, 340, 40, W / 2, 340, 620);
  spot.addColorStop(0, `rgba(${palette.spotRgb}, 0.16)`);
  spot.addColorStop(1, `rgba(${palette.spotRgb}, 0)`);
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, W, 980);

  drawTopographicContours(ctx, palette, W, H, W / 2, 860, 640);
  drawNoiseTexture(ctx, W, H, 5600);
  drawHeritageFrame(ctx, palette, W, H, 38, 58, 66);

  const hasName = cleanName.length > 0;
  const hasPhoto = portraitImg !== null;
  const hasIdentity = hasName || hasPhoto;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = palette.kickerText;
  ctx.font = '600 24px "Hind Siliguri", sans-serif';
  ctx.fillText('বাংলাদেশ ৬৪ জেলা  ·  ভ্রমণ পাসপোর্ট', W / 2, hasPhoto ? 114 : hasName ? 124 : 138);

  ctx.fillStyle = palette.tierText;
  ctx.font = '600 22px "Hind Siliguri", sans-serif';
  ctx.fillText(`${tier.label}  ·  ${banglaDate}`, W / 2, hasPhoto ? 152 : hasName ? 166 : 182);

  const sTitleY = hasPhoto ? 218 : hasName ? 240 : 268;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = makeMetalGradient(ctx, palette, 180, sTitleY - 46, 900, sTitleY + 46);
  ctx.font = hasIdentity ? '700 64px "Noto Serif Bengali", serif' : '700 72px "Noto Serif Bengali", serif';
  ctx.fillText(data.rankTitleBn, W / 2, sTitleY, 860);
  ctx.restore();

  const sDivY = hasPhoto ? 268 : hasName ? 294 : 324;
  ctx.strokeStyle = palette.frameInner;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(220, sDivY); ctx.lineTo(W / 2 - 26, sDivY);
  ctx.moveTo(W / 2 + 26, sDivY); ctx.lineTo(W - 220, sDivY);
  ctx.stroke();
  drawDiamond(ctx, W / 2, sDivY, 12, 7, makeMetalGradient(ctx, palette, 520, sDivY - 8, 560, sDivY + 8));

  if (hasPhoto) drawPortraitMedallion(ctx, palette, W / 2, 336, 46, portraitImg, cleanName);
  if (hasName) {
    const sNameY = hasPhoto ? 416 : 356;
    const sNameSize = Math.round((hasPhoto ? 54 : 58) * fontMeta.canvasSizeScale);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = makeMetalGradient(ctx, palette, 220, sNameY - 30, 860, sNameY + 30);
    ctx.font = `${fontMeta.id === 'noto' ? '700' : '400'} ${sNameSize}px ${fontMeta.cssFamily}`;
    ctx.fillText(cleanName, W / 2, sNameY, 860);
    ctx.restore();
  }

  const mapY = hasPhoto && hasName ? 462 : hasPhoto ? 412 : hasName ? 404 : 360;
  const mapH = hasPhoto && hasName ? 516 : hasPhoto ? 566 : hasName ? 574 : 618;
  drawBangladeshMap(ctx, palette, 185, mapY, 710, mapH, data.districts, data.visitedIds);
  drawRoyalSeal(ctx, palette, 848, mapY + 66, 66, tier.stars);

  ctx.textAlign = 'center';
  ctx.fillStyle = palette.beaconCore;
  ctx.font = '700 88px "Noto Serif Bengali", serif';
  ctx.fillText(`${toBengaliDigits(data.visitedCount)} / ৬৪`, W / 2, 1072);

  ctx.fillStyle = palette.tierText;
  ctx.font = '600 30px "Hind Siliguri", sans-serif';
  ctx.fillText(`${toBengaliDigits(data.completionPct)}% বাংলাদেশ ভ্রমণ সম্পন্ন`, W / 2, 1136);

  const barW = 760;
  const barX = (W - barW) / 2;
  drawRoundedRect(ctx, barX, 1178, barW, 16, 8);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.fill();
  const barGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  barGrad.addColorStop(0, palette.accentBarStart);
  barGrad.addColorStop(1, palette.accentBarEnd);
  drawRoundedRect(ctx, barX, 1178, Math.max(22, (barW * data.completionPct) / 100), 16, 8);
  ctx.fillStyle = barGrad;
  ctx.fill();

  const cardW = 420;
  const cardH = 104;
  const gapX = 24;
  const gapY = 18;
  const gx = (W - (cardW * 2 + gapX)) / 2;
  const gy = 1230;

  data.divisionProgress.forEach((dp, idx) => {
    const bx = gx + (idx % 2) * (cardW + gapX);
    const by = gy + Math.floor(idx / 2) * (cardH + gapY);

    drawRoundedRect(ctx, bx, by, cardW, cardH, 16);
    ctx.fillStyle = dp.done > 0 ? palette.tileActiveBg : palette.tileIdleBg;
    ctx.fill();
    ctx.strokeStyle = dp.done > 0 ? palette.tileActiveBorder : palette.tileIdleBorder;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = dp.done > 0 ? `rgba(${palette.spotRgb}, 0.16)` : 'rgba(255, 255, 255, 0.04)';
    ctx.beginPath();
    ctx.arc(bx + 44, by + 52, 22, 0, Math.PI * 2);
    ctx.fill();
    drawDivisionGlyph(ctx, dp.div.id, bx + 44, by + 52, 12, dp.done > 0 ? palette.kickerText : palette.mutedText);

    ctx.textAlign = 'left';
    ctx.fillStyle = palette.bodyText;
    ctx.font = '600 26px "Hind Siliguri", sans-serif';
    ctx.fillText(dp.div.nameBn, bx + 82, by + 40);

    ctx.fillStyle = dp.done > 0 ? palette.kickerText : palette.tierText;
    ctx.font = '700 22px "IBM Plex Mono", "Hind Siliguri", monospace';
    ctx.fillText(`${toBengaliDigits(dp.done)} / ${toBengaliDigits(dp.total)}`, bx + 82, by + 72);

    drawRoundedRect(ctx, bx + 220, by + 66, 168, 9, 5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fill();
    if (dp.pct > 0) {
      drawRoundedRect(ctx, bx + 220, by + 66, Math.max(10, (168 * dp.pct) / 100), 9, 5);
      ctx.fillStyle = dp.pct === 100 ? palette.accentBarEnd : palette.accentBarStart;
      ctx.fill();
    }
  });

  // Footer with Bangla date & QR code
  const footerY = 1768;
  ctx.textAlign = qrCanvas ? 'left' : 'center';
  const fx = qrCanvas ? 116 : W / 2;
  ctx.fillStyle = palette.mutedText;
  ctx.font = '500 22px "Hind Siliguri", sans-serif';
  ctx.fillText(`${issueDate}  ·  ${banglaDate}`, fx, footerY - 12);

  ctx.fillStyle = palette.kickerText;
  ctx.font = '600 24px "Hind Siliguri", sans-serif';
  ctx.fillText('বাংলাদেশ ৬৪ — ৩ডি ভ্রমণ ও ঐতিহ্য মানচিত্র', fx, footerY + 26);

  if (qrCanvas) {
    const qx = W - 216;
    const qy = 1712;
    drawRoundedRect(ctx, qx - 6, qy - 6, 108, 108, 12);
    ctx.fillStyle = palette.qrLight;
    ctx.fill();
    ctx.strokeStyle = makeMetalGradient(ctx, palette, qx - 6, qy - 6, qx + 102, qy + 102);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.drawImage(qrCanvas, qx, qy, 96, 96);
  }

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
  const suffix = data.theme && data.theme !== 'emerald' ? `-${data.theme}` : '';
  link.download =
    format === 'story'
      ? `bangladesh-64-story-passport${suffix}.png`
      : `bangladesh-64-travel-passport${suffix}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
