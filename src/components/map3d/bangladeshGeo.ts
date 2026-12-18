// Geographic coordinates, polygon math, river paths, and deterministic 3D relief heightfield for Bangladesh

export const LNG_CENTER = 90.35;
export const LAT_CENTER = 23.72;
export const SCALE_X = 3.6;
export const SCALE_Z = 3.9;

export const WORLD_MIN_X = -9.5;
export const WORLD_MAX_X = 9.5;
export const WORLD_MIN_Z = -12.5;
export const WORLD_MAX_Z = 13.5;

export function latLngToWorld(lat: number, lng: number): { x: number; z: number } {
  return {
    x: (lng - LNG_CENTER) * SCALE_X,
    z: -(lat - LAT_CENTER) * SCALE_Z,
  };
}

export function worldToLatLng(x: number, z: number): { lat: number; lng: number } {
  return {
    lat: LAT_CENTER - z / SCALE_Z,
    lng: LNG_CENTER + x / SCALE_X,
  };
}

// Accurate outline polygon of Bangladesh mainland in [lat, lng]
export const BANGLADESH_POLYGON: [number, number][] = [
  [26.63, 88.4], // Tetulia NW
  [26.42, 88.85], // Panchagarh-Nilphamari
  [26.35, 89.25], // Lalmonirhat
  [26.25, 89.75], // Kurigram N
  [25.7, 89.88], // Kurigram E
  [25.25, 89.9], // Jamalpur-Sherpur border
  [25.18, 90.65], // Netrokona N
  [25.19, 91.42], // Sunamganj N
  [25.16, 92.25], // Sylhet NE (Jaflong)
  [24.9, 92.5], // Sylhet E
  [24.5, 92.22], // Moulvibazar E
  [24.1, 91.85], // Habiganj
  [23.95, 91.22], // Brahmanbaria E
  [23.45, 91.3], // Cumilla E
  [23.0, 91.55], // Feni
  [23.7, 92.15], // Khagrachhari N
  [23.75, 92.42], // Sajek NE
  [22.9, 92.45], // Rangamati E
  [22.15, 92.62], // Bandarban E
  [21.35, 92.35], // Bandarban S
  [20.75, 92.34], // Teknaf S
  [21.15, 92.05], // Cox's Bazar S
  [21.75, 91.85], // Cox's Bazar N
  [22.35, 91.75], // Chattogram coast
  [22.8, 91.35], // Feni-Noakhali coast
  [22.65, 90.95], // Noakhali-Lakshmipur
  [22.15, 90.5], // Patuakhali coast
  [21.82, 90.15], // Kuakata
  [21.95, 89.75], // Barguna-Bagerhat
  [21.7, 89.3], // Sundarbans S
  [21.65, 89.05], // Sundarbans SW
  [22.25, 88.95], // Satkhira W
  [22.95, 88.92], // Jashore W
  [23.62, 88.58], // Meherpur W
  [24.15, 88.7], // Kushtia-Rajshahi
  [24.55, 88.15], // Chapainawabganj W
  [25.05, 88.35], // Naogaon W
  [25.55, 88.45], // Dinajpur W
  [26.05, 88.1], // Thakurgaon W
  [26.45, 88.25], // Panchagarh W
];

export const BANGLADESH_WORLD_POLY: Array<{ x: number; z: number }> = BANGLADESH_POLYGON.map(
  ([lat, lng]) => latLngToWorld(lat, lng),
);

// Offshore Islands [lat, lng, rx, rz]
export const ISLANDS: Array<[number, number, number, number]> = [
  [22.4, 90.68, 0.42, 0.95], // Bhola
  [22.28, 91.1, 0.32, 0.42], // Hatiya
  [22.48, 91.45, 0.25, 0.28], // Sandwip
  [20.62, 92.32, 0.14, 0.25], // St. Martin's
];

// Major rivers [lat, lng]
export const RIVER_PATHS: Array<{ name: string; width: number; pts: [number, number][] }> = [
  {
    name: 'Padma-Jamuna',
    width: 0.15,
    pts: [
      [25.85, 89.75],
      [25.1, 89.65],
      [24.3, 89.78],
      [23.78, 89.75],
      [23.48, 90.28],
      [23.22, 90.63],
      [22.55, 90.85],
    ],
  },
  {
    name: 'Padma-Ganges',
    width: 0.12,
    pts: [
      [24.6, 88.18],
      [24.35, 88.62],
      [24.08, 89.08],
      [23.82, 89.65],
    ],
  },
  {
    name: 'Meghna-Surma',
    width: 0.11,
    pts: [
      [24.92, 92.1],
      [24.88, 91.6],
      [24.5, 91.2],
      [24.05, 90.95],
      [23.58, 90.65],
      [23.22, 90.63],
    ],
  },
  {
    name: 'Karnaphuli',
    width: 0.085,
    pts: [
      [22.8, 92.28],
      [22.52, 92.1],
      [22.34, 91.83],
      [22.22, 91.78],
    ],
  },
  {
    name: 'Teesta',
    width: 0.075,
    pts: [
      [26.25, 89.15],
      [25.85, 89.38],
      [25.55, 89.68],
    ],
  },
];

// Precompute sampled river points in world coordinates for carving channels & UV coloring
const SAMPLED_RIVER_POINTS: Array<{ x: number; z: number; w: number }> = (() => {
  const pts: Array<{ x: number; z: number; w: number }> = [];
  for (const river of RIVER_PATHS) {
    for (let i = 0; i < river.pts.length - 1; i++) {
      const a = latLngToWorld(river.pts[i][0], river.pts[i][1]);
      const b = latLngToWorld(river.pts[i + 1][0], river.pts[i + 1][1]);
      const steps = 10;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        pts.push({
          x: a.x + (b.x - a.x) * t,
          z: a.z + (b.z - a.z) * t,
          w: river.width,
        });
      }
    }
  }
  return pts;
})();

export function isPointInWorldPolygon(x: number, z: number): boolean {
  let inside = false;
  const poly = BANGLADESH_WORLD_POLY;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const zi = poly[i].z;
    const xj = poly[j].x;
    const zj = poly[j].z;
    const intersect =
      zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function distanceToWorldPolygon(x: number, z: number): {
  dist: number;
  nearestX: number;
  nearestZ: number;
} {
  const poly = BANGLADESH_WORLD_POLY;
  let minDistSq = Infinity;
  let nearestX = x;
  let nearestZ = z;

  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const ax = poly[j].x;
    const az = poly[j].z;
    const bx = poly[i].x;
    const bz = poly[i].z;
    const dx = bx - ax;
    const dz = bz - az;
    const lenSq = dx * dx + dz * dz;
    let t = 0;
    if (lenSq > 1e-8) {
      t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lenSq));
    }
    const px = ax + t * dx;
    const pz = az + t * dz;
    const distSq = (x - px) * (x - px) + (z - pz) * (z - pz);
    if (distSq < minDistSq) {
      minDistSq = distSq;
      nearestX = px;
      nearestZ = pz;
    }
  }

  return { dist: Math.sqrt(minDistSq), nearestX, nearestZ };
}

// Fast deterministic value noise + FBM
function hash2(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function noise2D(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm2D(x: number, z: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise2D(x * freq, z * freq);
    freq *= 2.05;
    amp *= 0.5;
  }
  return sum;
}

function ridgeNoise2D(x: number, z: number): number {
  let sum = 0;
  let amp = 0.55;
  let freq = 1;
  for (let i = 0; i < 3; i++) {
    const n = 1.0 - Math.abs(noise2D(x * freq, z * freq) * 2 - 1);
    sum += amp * n * n;
    freq *= 2.15;
    amp *= 0.5;
  }
  return sum;
}

function gaussian2D(
  lat: number,
  lng: number,
  cLat: number,
  cLng: number,
  sLat: number,
  sLng: number,
): number {
  const dLat = (lat - cLat) / sLat;
  const dLng = (lng - cLng) / sLng;
  return Math.exp(-(dLat * dLat + dLng * dLng));
}

export function getRiverProximity(x: number, z: number): number {
  let minRatio = 99;
  for (let i = 0; i < SAMPLED_RIVER_POINTS.length; i++) {
    const p = SAMPLED_RIVER_POINTS[i];
    const dx = x - p.x;
    const dz = z - p.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    const ratio = dist / (p.w * 2.2);
    if (ratio < minRatio) minRatio = ratio;
  }
  return minRatio;
}

// Unified 3D elevation function used by terrain mesh, river ribbons, forest canopy, and district beacons
export function getTerrainHeightWorld(x: number, z: number, edgeFade = 1): number {
  const { lat, lng } = worldToLatLng(x, z);

  // Base alluvial plain sits above the extruded plateau top (0.46)
  let h = 0.52;

  // Gentle organic flood-plain undulation
  const micro = fbm2D(x * 0.65 + 4.1, z * 0.65 - 2.3, 4);
  h += micro * 0.12;

  // Barind Tract (Rajshahi / Naogaon / Chapai) & Madhupur / Lalmai uplands
  const barind = gaussian2D(lat, lng, 24.85, 88.65, 0.55, 0.45);
  const madhupur = gaussian2D(lat, lng, 24.45, 90.15, 0.42, 0.25);
  const lalmai = gaussian2D(lat, lng, 23.42, 91.13, 0.22, 0.16);
  h += (barind * 0.18 + madhupur * 0.16 + lalmai * 0.2) * (0.65 + micro * 0.5);

  // Northern Himalayan Piedmont (Panchagarh / Tetulia gentle rise)
  const piedmont = gaussian2D(lat, lng, 26.4, 88.55, 0.45, 0.55);
  h += piedmont * 0.24 * (0.7 + micro * 0.5);

  // Sylhet / Sunamganj Haor low wetland basin (slightly depressed)
  const haor = gaussian2D(lat, lng, 24.75, 91.2, 0.38, 0.42);
  h -= haor * 0.08;

  // Sylhet & Moulvibazar Tea Garden Hills & Tila Ridges
  const sylhetNorth = gaussian2D(lat, lng, 25.08, 92.12, 0.24, 0.34);
  const moulvibazar = gaussian2D(lat, lng, 24.42, 91.9, 0.38, 0.36);
  const habiganjHills = gaussian2D(lat, lng, 24.2, 91.58, 0.25, 0.22);
  const sylhetRidge = ridgeNoise2D(x * 0.9 + 11, z * 0.9 + 3);
  h += (sylhetNorth * 0.62 + moulvibazar * 0.56 + habiganjHills * 0.34) * (0.55 + sylhetRidge * 0.8);

  // Chattogram Hill Tracts (Khagrachhari, Sajek, Rangamati, Bandarban — tallest peaks!)
  const sajek = gaussian2D(lat, lng, 23.35, 92.25, 0.48, 0.36);
  const rangamati = gaussian2D(lat, lng, 22.65, 92.28, 0.55, 0.34);
  const bandarban = gaussian2D(lat, lng, 22.02, 92.42, 0.62, 0.38);
  const teknafHills = gaussian2D(lat, lng, 21.35, 92.18, 0.52, 0.24);
  const sitakunda = gaussian2D(lat, lng, 22.65, 91.68, 0.32, 0.18);

  const hillMask = Math.min(
    1.35,
    sajek * 0.95 + rangamati * 1.15 + bandarban * 1.45 + teknafHills * 0.65 + sitakunda * 0.48,
  );
  if (hillMask > 0.02) {
    const mountainSpine = ridgeNoise2D(x * 1.05 - 5.2, z * 0.85 + 7.4);
    const crags = ridgeNoise2D(x * 2.4 + 1.7, z * 2.4 - 4.1);
    h += hillMask * (0.52 + mountainSpine * 0.95 + crags * 0.32);
  }

  // Slight river channel depression so water sits nestled inside alluvial banks
  const riverRatio = getRiverProximity(x, z);
  if (riverRatio < 1.35) {
    const carve = Math.max(0, 1 - riverRatio / 1.35);
    h = Math.max(0.47, h - carve * 0.14);
  }

  // Blend smoothly to plateau rim (0.465) right along the border
  return 0.465 + (h - 0.465) * edgeFade;
}
