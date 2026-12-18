import * as THREE from 'three';
import {
  WORLD_MIN_X,
  WORLD_MAX_X,
  WORLD_MIN_Z,
  WORLD_MAX_Z,
  fbm2D,
  getRiverProximity,
  getTerrainHeightWorld,
  noise2D,
  worldToLatLng,
} from './bangladeshGeo';

export interface TerrainPbrTextures {
  albedoMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : n | 0;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Generates aligned 1024x1024 Satellite Biome Albedo, Tangent-Space Normal Map,
 * and Roughness Map mapped in world X/Z space across Bangladesh.
 */
export function createTerrainPbrTextures(maxAnisotropy: number): TerrainPbrTextures {
  const size = 1024;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const albedoCtx = albedoCanvas.getContext('2d')!;
  const albedoImg = albedoCtx.createImageData(size, size);

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const normalCtx = normalCanvas.getContext('2d')!;
  const normalImg = normalCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(size, size);

  const heights = new Float32Array(size * size);
  const worldSpanX = WORLD_MAX_X - WORLD_MIN_X;
  const worldSpanZ = WORLD_MAX_Z - WORLD_MIN_Z;

  for (let py = 0; py < size; py++) {
    const z = WORLD_MIN_Z + (py / (size - 1)) * worldSpanZ;
    for (let px = 0; px < size; px++) {
      const x = WORLD_MIN_X + (px / (size - 1)) * worldSpanX;
      const baseH = getTerrainHeightWorld(x, z, 1);
      // Micro-relief: rice-paddy terraces, river levee ripples, canopy bumps
      const paddy =
        (Math.sin(x * 18) * Math.cos(z * 18) * 0.5 + 0.5) * 0.013 +
        noise2D(x * 11.2, z * 11.2) * 0.028;
      heights[py * size + px] = baseH + paddy;
    }
  }

  for (let py = 0; py < size; py++) {
    const z = WORLD_MIN_Z + (py / (size - 1)) * worldSpanZ;
    const pyUp = py > 0 ? py - 1 : 0;
    const pyDn = py < size - 1 ? py + 1 : size - 1;

    for (let px = 0; px < size; px++) {
      const x = WORLD_MIN_X + (px / (size - 1)) * worldSpanX;
      const idx = py * size + px;
      const off = idx * 4;

      const h = heights[idx];
      const { lat, lng } = worldToLatLng(x, z);
      const nFine = fbm2D(x * 3.8 + 1.3, z * 3.8 - 2.1, 3);
      const nField = noise2D(x * 13.5, z * 13.5);
      const patchMask = noise2D(x * 24 + 5.2, z * 24 - 3.7);

      // Rich Bengal satellite paddy-patchwork & fertile alluvial palette
      let r = lerp(36, 86, nField * 0.7 + patchMask * 0.3);
      let g = lerp(108, 162, nFine * 0.75 + patchMask * 0.25);
      let b = lerp(52, 74, nField);
      let rough = lerp(0.7, 0.86, patchMask);

      // 1. Barind & Madhupur reddish-laterite & sal forest tracts
      if (lat > 24.05 && lat < 25.35 && lng > 88.25 && lng < 90.42 && h > 0.61) {
        const clayT = smoothstep(0.61, 0.78, h);
        r = lerp(r, 128, clayT * 0.56);
        g = lerp(g, 114, clayT * 0.38);
        b = lerp(b, 62, clayT * 0.38);
      }

      // 2. Sundarbans dense tidal mangrove dark emerald + winding creeks
      const isSundarbans = lat < 22.38 && lng > 88.9 && lng < 90.08;
      if (isSundarbans) {
        const creek = Math.abs(Math.sin(x * 8.5 + nFine * 5.2) * Math.cos(z * 8.5 - nFine * 4.4));
        const mangroveT = smoothstep(22.4, 21.75, lat);
        r = lerp(r, creek < 0.16 ? 22 : 18, mangroveT * 0.84);
        g = lerp(g, creek < 0.16 ? 88 : 96, mangroveT * 0.84);
        b = lerp(b, creek < 0.16 ? 98 : 54, mangroveT * 0.84);
        rough = creek < 0.16 ? 0.18 : 0.84;
      }

      // 3. Sylhet & Kishoreganj Haor glistening monsoon basin
      const isHaor = lat > 24.15 && lat < 25.12 && lng > 90.75 && lng < 91.68 && h < 0.57;
      if (isHaor) {
        const pool = smoothstep(0.57, 0.47, h);
        r = lerp(r, 28, pool * 0.72);
        g = lerp(g, 118, pool * 0.62);
        b = lerp(b, 134, pool * 0.78);
        rough = lerp(rough, 0.16, pool);
      }

      // 4. Mountain & Tea-Hill elevation coloring (Sylhet & Chattogram Hill Tracts)
      if (h > 0.72) {
        const forestT = smoothstep(0.72, 1.12, h);
        r = lerp(r, 24, forestT);
        g = lerp(g, 114, forestT);
        b = lerp(b, 58, forestT);
        rough = lerp(rough, 0.86, forestT);
      }
      if (h > 1.12) {
        const ridgeT = smoothstep(1.12, 1.66, h);
        r = lerp(r, 132, ridgeT * 0.74);
        g = lerp(g, 140, ridgeT * 0.62);
        b = lerp(b, 94, ridgeT * 0.65);
        rough = lerp(rough, 0.9, ridgeT);
      }
      if (h > 1.66) {
        const peakT = smoothstep(1.66, 2.25, h);
        r = lerp(r, 184, peakT);
        g = lerp(g, 174, peakT);
        b = lerp(b, 152, peakT);
      }

      // 5. Golden sandy beaches (Kuakata, Cox's Bazar, Teknaf)
      const isSouthernCoast =
        (lat < 22.02 && lng > 89.78 && lng < 90.62) ||
        (lat < 21.88 && lng > 91.82 && lng < 92.42);
      if (isSouthernCoast && h < 0.62) {
        const sandT = smoothstep(0.62, 0.5, h);
        r = lerp(r, 222, sandT * 0.78);
        g = lerp(g, 198, sandT * 0.78);
        b = lerp(b, 142, sandT * 0.78);
        rough = lerp(rough, 0.6, sandT);
      }

      // 6. Alluvial sandbars ('Char') & silty banks near major rivers
      const riverRatio = getRiverProximity(x, z);
      if (riverRatio < 1.38) {
        const siltT = smoothstep(1.38, 0.74, riverRatio);
        r = lerp(r, 168, siltT * 0.54);
        g = lerp(g, 158, siltT * 0.48);
        b = lerp(b, 114, siltT * 0.48);
        rough = lerp(rough, 0.42, siltT);
      }

      // Subtle cartographic contour shading on uplands & peaks
      const contour = Math.abs(((h * 6.0) % 1) - 0.5);
      if (contour < 0.032 && h > 0.63) {
        r *= 0.87;
        g *= 0.91;
        b *= 0.87;
      }

      // Ambient occlusion hint in river valleys
      if (h < 0.52 && riverRatio < 1.2) {
        r *= 0.92;
        g *= 0.94;
        b *= 0.95;
      }

      albedoImg.data[off] = clampByte(r);
      albedoImg.data[off + 1] = clampByte(g);
      albedoImg.data[off + 2] = clampByte(b);
      albedoImg.data[off + 3] = 255;

      const roughByte = clampByte(rough * 255);
      roughImg.data[off] = roughByte;
      roughImg.data[off + 1] = roughByte;
      roughImg.data[off + 2] = roughByte;
      roughImg.data[off + 3] = 255;

      // Tangent-space normal from height gradients
      const pxL = px > 0 ? px - 1 : 0;
      const pxR = px < size - 1 ? px + 1 : size - 1;
      const dhdx = (heights[py * size + pxR] - heights[py * size + pxL]) * 22.0;
      const dhdz = (heights[pyDn * size + px] - heights[pyUp * size + px]) * 22.0;

      const nx = -dhdx;
      const ny = 1.0;
      const nz = -dhdz;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);

      normalImg.data[off] = clampByte((nx * invLen * 0.5 + 0.5) * 255);
      normalImg.data[off + 1] = clampByte((nz * invLen * -0.5 + 0.5) * 255);
      normalImg.data[off + 2] = clampByte((ny * invLen * 0.5 + 0.5) * 255);
      normalImg.data[off + 3] = 255;
    }
  }

  albedoCtx.putImageData(albedoImg, 0, 0);
  normalCtx.putImageData(normalImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.anisotropy = maxAnisotropy;

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = maxAnisotropy;

  return { albedoMap, normalMap, roughnessMap };
}

/**
 * Generates sedimentary geological cliff strata texture for Bangladesh's extruded relief plinth.
 */
export function createGeologicalStrataTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const strata = Math.sin((y / h) * Math.PI * 16) * 0.5 + 0.5;
    for (let x = 0; x < w; x++) {
      const grain = noise2D(x * 0.14, y * 0.28);
      const off = (y * w + x) * 4;
      const r = lerp(42, 74, strata * 0.65 + grain * 0.35);
      const g = lerp(52, 82, strata * 0.65 + grain * 0.35);
      const b = lerp(45, 68, strata * 0.55 + grain * 0.45);
      img.data[off] = clampByte(r);
      img.data[off + 1] = clampByte(g);
      img.data[off + 2] = clampByte(b);
      img.data[off + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Creates a crisp nautical Compass Rose decal texture for the Bay of Bengal corner.
 */
export function createCompassRoseTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Subtle concentric rings
  ctx.strokeStyle = 'rgba(110, 231, 183, 0.36)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 182, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 148, 0, Math.PI * 2);
  ctx.stroke();

  // Tick marks
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const inner = i % 3 === 0 ? 166 : 174;
    ctx.strokeStyle = i % 9 === 0 ? 'rgba(251, 191, 36, 0.7)' : 'rgba(167, 243, 208, 0.3)';
    ctx.lineWidth = i % 9 === 0 ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * 182, cy + Math.sin(a) * 182);
    ctx.stroke();
  }

  // 4-point main star
  const drawPoint = (angle: number, len: number, width: number, fillA: string, fillB: string) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = fillA;
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.lineTo(width, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = fillB;
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.lineTo(-width, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  for (let i = 0; i < 4; i++) {
    drawPoint(
      (i * Math.PI) / 2,
      138,
      24,
      i === 0 ? 'rgba(244, 63, 94, 0.88)' : 'rgba(167, 243, 208, 0.72)',
      i === 0 ? 'rgba(190, 18, 60, 0.88)' : 'rgba(52, 211, 153, 0.55)',
    );
  }
  for (let i = 0; i < 4; i++) {
    drawPoint(
      Math.PI / 4 + (i * Math.PI) / 2,
      86,
      14,
      'rgba(251, 191, 36, 0.52)',
      'rgba(217, 119, 6, 0.42)',
    );
  }

  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('উ', cx, cy - 210);
  ctx.fillStyle = 'rgba(167, 243, 208, 0.8)';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('পূ', cx + 210, cy);
  ctx.fillText('দ', cx, cy + 212);
  ctx.fillText('প', cx - 210, cy);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Creates a Bay of Bengal Bathymetry & Delta Silt Albedo texture (512x512).
 */
export function createOceanBathymetryTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);

  for (let py = 0; py < size; py++) {
    const wy = ((py / size) - 0.5) * 110;
    for (let px = 0; px < size; px++) {
      const wx = ((px / size) - 0.5) * 110;
      const off = (py * size + px) * 4;

      const dx = wx * 0.14;
      const dz = wy - 6.5;
      const deltaDist = Math.sqrt(dx * dx + dz * dz);
      const n = fbm2D(wx * 0.12 + 3.1, wy * 0.12 - 1.4, 3);

      const shelfT = Math.exp(-deltaDist * 0.105) * (0.7 + n * 0.5);
      const siltPlume =
        wy > 4 && wy < 14 && Math.abs(wx) < 10
          ? Math.exp(-Math.pow((wy - 7.8) * 0.25, 2)) * Math.exp(-Math.pow(wx * 0.16, 2)) * n
          : 0;

      let r = lerp(7, 24, shelfT) + siltPlume * 52;
      let g = lerp(38, 128, shelfT) + siltPlume * 42;
      let b = lerp(64, 146, shelfT) + siltPlume * 14;

      const edgeDist = Math.sqrt(wx * wx + wy * wy) / 62;
      const vignette = Math.max(0.32, 1 - edgeDist * 0.58);
      r *= vignette;
      g *= vignette;
      b *= vignette;

      img.data[off] = clampByte(r);
      img.data[off + 1] = clampByte(g);
      img.data[off + 2] = clampByte(b);
      img.data[off + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Creates a seamless tileable tangent-space water wave normal map (linear color space).
 */
export function createWaterNormalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);

  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = (y / size) * Math.PI * 2;
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const w1 = Math.sin(u * 3 + v * 2) * 0.4;
      const w2 = Math.cos(u * 5 - v * 4) * 0.25;
      const w3 = Math.sin(u * 9 + v * 7) * 0.15;
      const w4 = Math.cos(u * 13 - v * 11) * 0.08;
      heights[y * size + x] = w1 + w2 + w3 + w4;
    }
  }

  for (let y = 0; y < size; y++) {
    const yUp = (y - 1 + size) % size;
    const yDn = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xL = (x - 1 + size) % size;
      const xR = (x + 1) % size;
      const off = (y * size + x) * 4;

      const dhdx = (heights[y * size + xR] - heights[y * size + xL]) * 2.0;
      const dhdy = (heights[yDn * size + x] - heights[yUp * size + x]) * 2.0;

      const nx = -dhdx;
      const ny = -dhdy;
      const nz = 1.0;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);

      img.data[off] = clampByte((nx * invLen * 0.5 + 0.5) * 255);
      img.data[off + 1] = clampByte((ny * invLen * 0.5 + 0.5) * 255);
      img.data[off + 2] = clampByte((nz * invLen * 0.5 + 0.5) * 255);
      img.data[off + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates a soft procedural radial cloud sprite texture.
 */
export function createSoftCloudTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    6,
    size / 2,
    size / 2,
    size / 2,
  );
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
  grad.addColorStop(0.45, 'rgba(241, 245, 249, 0.45)');
  grad.addColorStop(1, 'rgba(241, 245, 249, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a soft radial glow texture for ground beacon light pools & night city lights.
 */
export function createRadialGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 244, 214, 0.95)');
  grad.addColorStop(0.3, 'rgba(251, 191, 36, 0.48)');
  grad.addColorStop(0.7, 'rgba(16, 185, 129, 0.14)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
