import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Mountain,
  RotateCw,
  Sun,
  Sunset,
  Sunrise,
  Moon,
  Sparkles,
  Bookmark,
  CloudSun,
  Clock,
  CloudRain,
} from 'lucide-react';
import type { District, DivisionId } from '../data/types';
import { DIVISION_MAP } from '../data/divisions';
import { toBengaliDigits } from '../data/districts';
import type { WeatherVisualKind } from '../lib/liveWeather';
import {
  BANGLADESH_POLYGON,
  ISLANDS,
  RIVER_PATHS,
  WORLD_MAX_X,
  WORLD_MAX_Z,
  WORLD_MIN_X,
  WORLD_MIN_Z,
  distanceToWorldPolygon,
  getRiverProximity,
  getTerrainHeightWorld,
  isPointInWorldPolygon,
  latLngToWorld,
} from './map3d/bangladeshGeo';
import {
  createCompassRoseTexture,
  createGeologicalStrataTexture,
  createOceanBathymetryTexture,
  createRadialGlowTexture,
  createSoftCloudTexture,
  createTerrainPbrTextures,
  createWaterNormalTexture,
} from './map3d/proceduralTextures';

export { latLngToWorld };

export type LightingPreset = 'morning' | 'noon' | 'golden' | 'night';
export type MapLayerMode = 'all' | 'landmarks' | 'hills_coast' | 'bookmarked';

export function detectBangladeshLightingPreset(): LightingPreset {
  const now = new Date();
  const utcHour = now.getUTCHours() + now.getUTCMinutes() / 60;
  const bdHour = (utcHour + 6) % 24;
  if (bdHour >= 5 && bdHour < 10) return 'morning';
  if (bdHour >= 10 && bdHour < 16) return 'noon';
  if (bdHour >= 16 && bdHour < 19) return 'golden';
  return 'night';
}

// Pre-allocated math helpers for zero-GC animation loop
const _boatPos = new THREE.Vector3();
const _boatTan = new THREE.Vector3();
const _boatLook = new THREE.Vector3();

interface BangladeshMap3DProps {
  districts: District[];
  selectedDistrict: District | null;
  activeDivision: DivisionId | 'all';
  bookmarkedIds: Set<string>;
  visitedIds?: Set<string>;
  liveWeatherKind?: WeatherVisualKind;
  onSelectDistrict: (district: District) => void;
  onOpenDistrictModal: (district: District) => void;
}

/**
 * Builds an indexed, high-resolution 3D sculpted terrain mesh clipped cleanly to Bangladesh's border.
 */
function createBangladeshReliefGeometry(): THREE.BufferGeometry {
  const cols = 180;
  const rows = 212;
  const stride = cols + 1;
  const vertexCount = stride * (rows + 1);

  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const insideMask = new Uint8Array(vertexCount);

  const spanX = WORLD_MAX_X - WORLD_MIN_X;
  const spanZ = WORLD_MAX_Z - WORLD_MIN_Z;

  for (let iz = 0; iz <= rows; iz++) {
    const rawZ = WORLD_MIN_Z + (iz / rows) * spanZ;
    for (let ix = 0; ix <= cols; ix++) {
      const rawX = WORLD_MIN_X + (ix / cols) * spanX;
      const idx = iz * stride + ix;

      const inside = isPointInWorldPolygon(rawX, rawZ);
      insideMask[idx] = inside ? 1 : 0;

      let vx = rawX;
      let vz = rawZ;
      let vy = 0.462;

      if (inside) {
        const { dist } = distanceToWorldPolygon(rawX, rawZ);
        const edgeFade = Math.min(1, dist / 0.36);
        vy = getTerrainHeightWorld(rawX, rawZ, edgeFade);
      } else {
        const { nearestX, nearestZ } = distanceToWorldPolygon(rawX, rawZ);
        vx = nearestX;
        vz = nearestZ;
        vy = 0.462;
      }

      positions[idx * 3] = vx;
      positions[idx * 3 + 1] = vy;
      positions[idx * 3 + 2] = vz;

      uvs[idx * 2] = (vx - WORLD_MIN_X) / spanX;
      uvs[idx * 2 + 1] = 1 - (vz - WORLD_MIN_Z) / spanZ;
    }
  }

  const indices: number[] = [];
  const pushValidTri = (a: number, b: number, c: number) => {
    const ax = positions[a * 3];
    const az = positions[a * 3 + 2];
    const bx = positions[b * 3];
    const bz = positions[b * 3 + 2];
    const cx = positions[c * 3];
    const cz = positions[c * 3 + 2];
    const area2 = Math.abs((bx - ax) * (cz - az) - (cx - ax) * (bz - az));
    if (area2 > 1e-6) {
      indices.push(a, b, c);
    }
  };

  for (let iz = 0; iz < rows; iz++) {
    for (let ix = 0; ix < cols; ix++) {
      const a = iz * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;

      if (insideMask[a] || insideMask[b] || insideMask[c] || insideMask[d]) {
        pushValidTri(a, c, b);
        pushValidTri(b, c, d);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Generates deterministic tree coordinates inside authentic ecological zones (Sundarbans, CHT, Sylhet, Madhupur).
 */
function generateForestPositions(): Array<{
  x: number;
  y: number;
  z: number;
  scale: number;
  tint: THREE.Color;
}> {
  const trees: Array<{
    x: number;
    y: number;
    z: number;
    scale: number;
    tint: THREE.Color;
  }> = [];

  const zones: Array<{
    latMin: number;
    latMax: number;
    lngMin: number;
    lngMax: number;
    count: number;
    colors: number[];
    scaleBase: number;
  }> = [
    {
      // Sundarbans Mangrove Forest
      latMin: 21.72,
      latMax: 22.35,
      lngMin: 89.05,
      lngMax: 89.9,
      count: 130,
      colors: [0x14532d, 0x166534, 0x115e59, 0x1e4620],
      scaleBase: 0.95,
    },
    {
      // Chattogram Hill Tracts (Bandarban, Rangamati, Khagrachhari)
      latMin: 21.35,
      latMax: 23.65,
      lngMin: 91.95,
      lngMax: 92.55,
      count: 175,
      colors: [0x15803d, 0x166534, 0x3f6212, 0x065f46],
      scaleBase: 1.05,
    },
    {
      // Sylhet & Moulvibazar Tea Hills & Lawachara
      latMin: 24.22,
      latMax: 25.14,
      lngMin: 91.55,
      lngMax: 92.35,
      count: 80,
      colors: [0x22c55e, 0x16a34a, 0x15803d, 0x4d7c0f],
      scaleBase: 0.88,
    },
    {
      // Madhupur & Bhawal Shal Forest
      latMin: 24.1,
      latMax: 24.65,
      lngMin: 90.02,
      lngMax: 90.38,
      count: 45,
      colors: [0x3f6212, 0x166534, 0x365314],
      scaleBase: 0.85,
    },
  ];

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (const zone of zones) {
    let placed = 0;
    let attempts = 0;
    while (placed < zone.count && attempts < zone.count * 6) {
      attempts++;
      const lat = zone.latMin + rand() * (zone.latMax - zone.latMin);
      const lng = zone.lngMin + rand() * (zone.lngMax - zone.lngMin);
      const { x, z } = latLngToWorld(lat, lng);

      if (!isPointInWorldPolygon(x, z)) continue;
      const { dist } = distanceToWorldPolygon(x, z);
      if (dist < 0.2) continue;
      if (getRiverProximity(x, z) < 0.9) continue;

      const y = getTerrainHeightWorld(x, z, Math.min(1, dist / 0.36));
      if (y > 1.85) continue; // Leave rocky mountain crests bare above treeline

      const colorHex = zone.colors[Math.floor(rand() * zone.colors.length)];
      const scale = zone.scaleBase * (0.78 + rand() * 0.44);
      trees.push({
        x,
        y,
        z,
        scale,
        tint: new THREE.Color(colorHex),
      });
      placed++;
    }
  }

  return trees;
}

export const BangladeshMap3D: React.FC<BangladeshMap3DProps> = ({
  districts,
  selectedDistrict,
  activeDivision,
  bookmarkedIds,
  visitedIds,
  liveWeatherKind = 'partly-cloudy',
  onSelectDistrict,
  onOpenDistrictModal,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hoveredInfo, setHoveredInfo] = useState<{
    district: District;
    x: number;
    y: number;
  } | null>(null);
  const [lighting, setLighting] = useState<LightingPreset>(() => detectBangladeshLightingPreset());
  const [autoTimeSync, setAutoTimeSync] = useState<boolean>(true);
  const [layerMode, setLayerMode] = useState<MapLayerMode>('all');
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [showEnvironment, setShowEnvironment] = useState<boolean>(true);
  const [dockExpanded, setDockExpanded] = useState<boolean>(true);
  const [webglUnavailable, setWebglUnavailable] = useState<boolean>(false);

  // Refs to avoid tearing down Three.js scene on React state updates
  const selectedRef = useRef<District | null>(selectedDistrict);
  const activeDivRef = useRef<DivisionId | 'all'>(activeDivision);
  const bookmarkedRef = useRef<Set<string>>(bookmarkedIds);
  const visitedRef = useRef<Set<string>>(visitedIds ?? new Set());
  const visitedRouteGroupRef = useRef<THREE.Group | null>(null);
  const markerPositionsRef = useRef<Map<string, THREE.Vector3>>(new Map());
  const lightingRef = useRef<LightingPreset>(lighting);
  const weatherKindRef = useRef<WeatherVisualKind>(liveWeatherKind);
  const layerModeRef = useRef<MapLayerMode>(layerMode);
  const autoRotateRef = useRef<boolean>(autoRotate);
  const showEnvRef = useRef<boolean>(showEnvironment);
  const onSelectRef = useRef(onSelectDistrict);
  const onOpenRef = useRef(onOpenDistrictModal);

  selectedRef.current = selectedDistrict;
  activeDivRef.current = activeDivision;
  bookmarkedRef.current = bookmarkedIds;
  visitedRef.current = visitedIds ?? new Set();
  lightingRef.current = lighting;
  weatherKindRef.current = liveWeatherKind;
  layerModeRef.current = layerMode;
  autoRotateRef.current = autoRotate;
  showEnvRef.current = showEnvironment;
  onSelectRef.current = onSelectDistrict;
  onOpenRef.current = onOpenDistrictModal;

  // Rebuild luminous arched golden route lines connecting visited passport districts
  useEffect(() => {
    const group = visitedRouteGroupRef.current;
    if (!group) return;

    while (group.children.length > 0) {
      const child = group.children.pop() as THREE.Line;
      child.geometry?.dispose();
      const mat = child.material as THREE.Material | undefined;
      mat?.dispose();
    }

    const vSet = visitedIds;
    if (!vSet || vSet.size < 2) return;

    const visitedList = districts
      .filter((d) => vSet.has(d.id))
      .sort((a, b) => b.lat - a.lat);

    const posMap = markerPositionsRef.current;
    const lineMat = new THREE.LineBasicMaterial({
      color: 0xfcd34d,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });

    for (let i = 0; i < visitedList.length - 1; i++) {
      const pA = posMap.get(visitedList[i].id);
      const pB = posMap.get(visitedList[i + 1].id);
      if (!pA || !pB) continue;

      const dist = pA.distanceTo(pB);
      const mid = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
      mid.y = Math.max(pA.y, pB.y) + Math.min(2.2, 0.45 + dist * 0.24);

      const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
      const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(20));
      const line = new THREE.Line(geo, lineMat);
      group.add(line);
    }
  }, [visitedIds, districts]);

  const cameraFlyTargetRef = useRef<{
    pos: THREE.Vector3;
    lookAt: THREE.Vector3;
    active: boolean;
  }>({
    pos: new THREE.Vector3(0, 16.5, 18.8),
    lookAt: new THREE.Vector3(0, 0.3, 0),
    active: false,
  });

  useEffect(() => {
    if (selectedDistrict) {
      const { x, z } = latLngToWorld(selectedDistrict.lat, selectedDistrict.lng);
      const y = getTerrainHeightWorld(x, z, 1);
      cameraFlyTargetRef.current = {
        pos: new THREE.Vector3(x + 2.3, y + 5.6, z + 6.1),
        lookAt: new THREE.Vector3(x, y + 0.35, z),
        active: true,
      };
    } else if (activeDivision !== 'all') {
      const divMeta = DIVISION_MAP[activeDivision];
      const { x, z } = latLngToWorld(divMeta.centerLat, divMeta.centerLng);
      cameraFlyTargetRef.current = {
        pos: new THREE.Vector3(x + 3.4, 10.8, z + 11.2),
        lookAt: new THREE.Vector3(x, 0.4, z),
        active: true,
      };
    }
  }, [selectedDistrict, activeDivision]);

  const handleCameraPreset = (preset: 'overview' | 'hills' | 'sundarbans' | 'north') => {
    if (preset === 'overview') {
      cameraFlyTargetRef.current = {
        pos: new THREE.Vector3(0, 16.5, 18.8),
        lookAt: new THREE.Vector3(0, 0.3, 0),
        active: true,
      };
    } else if (preset === 'hills') {
      const { x, z } = latLngToWorld(22.25, 92.2);
      cameraFlyTargetRef.current = {
        pos: new THREE.Vector3(x + 4.2, 6.2, z + 6.4),
        lookAt: new THREE.Vector3(x, 1.1, z),
        active: true,
      };
    } else if (preset === 'sundarbans') {
      const { x, z } = latLngToWorld(22.05, 89.52);
      cameraFlyTargetRef.current = {
        pos: new THREE.Vector3(x - 3.2, 6.6, z + 7.6),
        lookAt: new THREE.Vector3(x, 0.45, z),
        active: true,
      };
    } else if (preset === 'north') {
      const { x, z } = latLngToWorld(25.65, 89.0);
      cameraFlyTargetRef.current = {
        pos: new THREE.Vector3(x + 2.5, 8.8, z + 9.8),
        lookAt: new THREE.Vector3(x, 0.5, z),
        active: true,
      };
    }
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Software-WebGL probe
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    // 2. Scene, Camera, Studio Environment & Horizon Fog
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1f24);
    scene.fog = new THREE.FogExp2(0x102830, 0.011);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      40,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      240,
    );
    camera.position.set(0, 16.5, 18.8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.2;
    controls.minPolarAngle = 0.22;
    controls.minDistance = 4.5;
    controls.maxDistance = 36;
    controls.autoRotate = !isSoftwareGl && autoRotateRef.current;
    controls.autoRotateSpeed = 0.4;

    controls.addEventListener('start', () => {
      cameraFlyTargetRef.current.active = false;
    });

    // 3. Procedural Atmospheric Sky Dome with Solar Disc
    const skyGeo = new THREE.SphereGeometry(115, 32, 20);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTopColor: { value: new THREE.Color(0x0a2334) },
        uHorizonColor: { value: new THREE.Color(0x284b54) },
        uSunColor: { value: new THREE.Color(0xfdba74) },
        uSunDir: { value: new THREE.Vector3(-0.6, 0.45, 0.5).normalize() },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunColor;
        uniform vec3 uSunDir;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y * 1.6, 0.0, 1.0);
          vec3 sky = mix(uHorizonColor, uTopColor, pow(h, 0.65));
          float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
          sky += uSunColor * pow(sunAmt, 14.0) * 0.45;
          sky += uSunColor * pow(sunAmt, 140.0) * 0.85;
          gl_FragColor = vec4(sky, 1.0);
        }
      `,
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyMesh);

    // 4. Three-Point Studio & Natural Sunlight Rig
    const hemiLight = new THREE.HemisphereLight(0xbaf2ff, 0x1e3f28, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe4b5, 2.5);
    keyLight.position.set(-18, 16, 14);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 70;
    keyLight.shadow.camera.left = -18;
    keyLight.shadow.camera.right = 18;
    keyLight.shadow.camera.top = 18;
    keyLight.shadow.camera.bottom = -18;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x67e8f9, 0.85);
    rimLight.position.set(16, 12, -16);
    scene.add(rimLight);

    // 5. Procedural PBR Textures
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const terrainPbr = createTerrainPbrTextures(maxAniso);
    const strataTex = createGeologicalStrataTexture(maxAniso);
    const compassTex = createCompassRoseTexture(maxAniso);
    const oceanBathymetryTex = createOceanBathymetryTexture(maxAniso);
    const waterNormalTex = createWaterNormalTexture(maxAniso);
    const riverNormalTex = createWaterNormalTexture(maxAniso);
    riverNormalTex.repeat.set(4, 24);
    const cloudTex = createSoftCloudTexture();
    const glowTex = createRadialGlowTexture();

    // 6. Animated Bay of Bengal Ocean with Bathymetry & Wave Swell
    const oceanGeo = new THREE.PlaneGeometry(140, 140, 64, 64);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: oceanBathymetryTex,
      normalMap: waterNormalTex,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughness: 0.16,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.35,
    });
    oceanMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      oceanMat.userData.shader = shader;
      shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float wave1 = sin(position.x * 0.42 + uTime * 1.05) * 0.032;
        float wave2 = cos(position.z * 0.48 - uTime * 0.88) * 0.028;
        transformed.y += wave1 + wave2;
        `,
      );
    };
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.position.y = -0.02;
    oceanMesh.receiveShadow = true;
    scene.add(oceanMesh);

    // Subtle littoral sand/continental shelf base beneath the island delta
    const shelfGeo = new THREE.CircleGeometry(15, 64);
    shelfGeo.rotateX(-Math.PI / 2);
    const shelfMat = new THREE.MeshStandardMaterial({
      color: 0x165e63,
      transparent: true,
      opacity: 0.35,
      roughness: 0.8,
      depthWrite: false,
    });
    const shelfMesh = new THREE.Mesh(shelfGeo, shelfMat);
    shelfMesh.position.set(0.3, 0.005, 1.5);
    scene.add(shelfMesh);

    // 7. Extruded Geological Cliff Base of Bangladesh
    const bdShape = new THREE.Shape();
    BANGLADESH_POLYGON.forEach(([lat, lng], idx) => {
      const { x, z } = latLngToWorld(lat, lng);
      if (idx === 0) bdShape.moveTo(x, -z);
      else bdShape.lineTo(x, -z);
    });
    bdShape.closePath();

    const baseGeo = new THREE.ExtrudeGeometry(bdShape, {
      depth: 0.44,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.07,
      bevelSegments: 3,
      curveSegments: 8,
    });
    baseGeo.rotateX(-Math.PI / 2);

    const baseWallMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: strataTex,
      roughness: 0.88,
      metalness: 0.08,
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseWallMat);
    baseMesh.position.y = 0.01;
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    scene.add(baseMesh);

    // Coastal surf foam & luminous border contour rim
    const rimPts = BANGLADESH_POLYGON.map(([lat, lng]) => {
      const { x, z } = latLngToWorld(lat, lng);
      return new THREE.Vector3(x, 0.472, z);
    });
    rimPts.push(rimPts[0].clone());
    const rimGeo = new THREE.BufferGeometry().setFromPoints(rimPts);
    const rimMat = new THREE.LineBasicMaterial({
      color: 0xa7f3d0,
      transparent: true,
      opacity: 0.56,
    });
    scene.add(new THREE.Line(rimGeo, rimMat));

    const surfPts = BANGLADESH_POLYGON.map(([lat, lng]) => {
      const { x, z } = latLngToWorld(lat, lng);
      return new THREE.Vector3(x * 1.012, 0.035, z * 1.012);
    });
    surfPts.push(surfPts[0].clone());
    const surfGeo = new THREE.BufferGeometry().setFromPoints(surfPts);
    const surfMat = new THREE.LineBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.35,
    });
    scene.add(new THREE.Line(surfGeo, surfMat));

    // Cartographic Compass Rose resting flush on SW Bay of Bengal water
    const compassGeo = new THREE.PlaneGeometry(3.4, 3.4);
    compassGeo.rotateX(-Math.PI / 2);
    const compassMat = new THREE.MeshBasicMaterial({
      map: compassTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const compassMesh = new THREE.Mesh(compassGeo, compassMat);
    compassMesh.position.set(-6.6, 0.05, 8.6);
    scene.add(compassMesh);

    // 8. High-Resolution Sculpted 3D Relief Mesh with PBR Satellite Albedo + Normal + Roughness
    const reliefGeo = createBangladeshReliefGeometry();
    const reliefMat = new THREE.MeshStandardMaterial({
      map: terrainPbr.albedoMap,
      normalMap: terrainPbr.normalMap,
      normalScale: new THREE.Vector2(1.45, 1.45),
      roughnessMap: terrainPbr.roughnessMap,
      roughness: 1.0,
      metalness: 0.04,
      envMapIntensity: 0.65,
    });
    const reliefMesh = new THREE.Mesh(reliefGeo, reliefMat);
    reliefMesh.castShadow = true;
    reliefMesh.receiveShadow = true;
    scene.add(reliefMesh);

    // 9. Offshore Islands with Sandy Shores & Lush Inland Caps
    const islandBeachMat = new THREE.MeshStandardMaterial({
      color: 0xd9c28b,
      roughness: 0.82,
      metalness: 0.04,
    });
    const islandGreenMat = new THREE.MeshStandardMaterial({
      color: 0x2f7d4d,
      roughness: 0.78,
      metalness: 0.04,
    });
    ISLANDS.forEach(([lat, lng, rx, rz]) => {
      const { x, z } = latLngToWorld(lat, lng);
      const beachShape = new THREE.Shape();
      beachShape.absellipse(0, 0, rx * 1.12, rz * 1.12, 0, Math.PI * 2, false, 0);
      const beachGeo = new THREE.ExtrudeGeometry(beachShape, {
        depth: 0.16,
        bevelEnabled: true,
        bevelSize: 0.04,
        bevelThickness: 0.04,
        bevelSegments: 2,
      });
      beachGeo.rotateX(-Math.PI / 2);
      const beachMesh = new THREE.Mesh(beachGeo, islandBeachMat);
      beachMesh.position.set(x, 0.0, z);
      beachMesh.receiveShadow = true;
      beachMesh.castShadow = true;
      scene.add(beachMesh);

      const capGeo = new THREE.SphereGeometry(1, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2);
      capGeo.scale(rx * 0.92, 0.24, rz * 0.92);
      const capMesh = new THREE.Mesh(capGeo, islandGreenMat);
      capMesh.position.set(x, 0.18, z);
      capMesh.receiveShadow = true;
      capMesh.castShadow = true;
      scene.add(capMesh);
    });

    // 10. Sculpted 3D Meandering Rivers, Sandbars & Animated Country Boats
    const riverMat = new THREE.MeshPhysicalMaterial({
      color: 0x22a6d4,
      normalMap: riverNormalTex,
      normalScale: new THREE.Vector2(0.42, 0.42),
      roughness: 0.09,
      metalness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.6,
    });
    const bankMat = new THREE.MeshStandardMaterial({
      color: 0xc2b280,
      roughness: 0.88,
      metalness: 0.02,
    });

    const riverCurves: THREE.CatmullRomCurve3[] = [];
    RIVER_PATHS.forEach((river) => {
      const densePts: THREE.Vector3[] = [];
      for (let i = 0; i < river.pts.length - 1; i++) {
        const a = latLngToWorld(river.pts[i][0], river.pts[i][1]);
        const b = latLngToWorld(river.pts[i + 1][0], river.pts[i + 1][1]);
        for (let s = 0; s < 5; s++) {
          const t = s / 5;
          const x = a.x + (b.x - a.x) * t;
          const z = a.z + (b.z - a.z) * t;
          const y = getTerrainHeightWorld(x, z, 1) + 0.028;
          densePts.push(new THREE.Vector3(x, y, z));
        }
      }
      const last = latLngToWorld(
        river.pts[river.pts.length - 1][0],
        river.pts[river.pts.length - 1][1],
      );
      densePts.push(new THREE.Vector3(last.x, getTerrainHeightWorld(last.x, last.z, 1) + 0.02, last.z));

      const curve = new THREE.CatmullRomCurve3(densePts);
      riverCurves.push(curve);

      const bankGeo = new THREE.TubeGeometry(curve, 64, river.width * 1.38, 6, false);
      bankGeo.scale(1, 0.18, 1);
      const bankMesh = new THREE.Mesh(bankGeo, bankMat);
      bankMesh.position.y = 0.41;
      bankMesh.receiveShadow = true;
      scene.add(bankMesh);

      const waterGeo = new THREE.TubeGeometry(curve, 64, river.width, 6, false);
      waterGeo.scale(1, 0.22, 1);
      const waterMesh = new THREE.Mesh(waterGeo, riverMat);
      waterMesh.position.y = 0.415;
      waterMesh.receiveShadow = true;
      scene.add(waterMesh);
    });

    // Procedural 3-part wooden country boats ('nouka') gliding along Padma, Ganges & Meghna
    const boatHullGeo = new THREE.ConeGeometry(0.032, 0.14, 5);
    boatHullGeo.rotateX(Math.PI / 2);
    boatHullGeo.scale(1, 0.5, 1);
    const boatHullMat = new THREE.MeshStandardMaterial({
      color: 0x78350f,
      roughness: 0.78,
      metalness: 0.05,
    });
    const boatCanopyGeo = new THREE.CylinderGeometry(0.022, 0.024, 0.06, 6, 1, false, 0, Math.PI);
    boatCanopyGeo.rotateZ(Math.PI / 2);
    boatCanopyGeo.rotateY(Math.PI / 2);
    const boatCanopyMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.85,
      metalness: 0.02,
    });
    const boatLanternGeo = new THREE.SphereGeometry(0.011, 6, 6);
    const boatLanternMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
    });

    const animatedBoats: Array<{
      group: THREE.Group;
      curve: THREE.CatmullRomCurve3;
      offset: number;
      speed: number;
    }> = [];
    for (let bIdx = 0; bIdx < 9; bIdx++) {
      const curve = riverCurves[bIdx % Math.min(3, riverCurves.length)];
      if (!curve) continue;
      const boatGroup = new THREE.Group();
      const hull = new THREE.Mesh(boatHullGeo, boatHullMat);
      const canopy = new THREE.Mesh(boatCanopyGeo, boatCanopyMat);
      canopy.position.set(0, 0.014, 0);
      const lantern = new THREE.Mesh(boatLanternGeo, boatLanternMat);
      lantern.position.set(0, 0.024, 0.055);
      boatGroup.add(hull, canopy, lantern);
      scene.add(boatGroup);
      animatedBoats.push({
        group: boatGroup,
        curve,
        offset: (bIdx * 0.19) % 1,
        speed: 0.012 + (bIdx % 3) * 0.004,
      });
    }

    // 11. Instanced 3D Tropical Forest & Mangrove Canopy
    const environmentGroup = new THREE.Group();
    const treePositions = generateForestPositions();
    const treeCount = treePositions.length;

    const trunkGeo = new THREE.CylinderGeometry(0.015, 0.024, 0.12, 6);
    trunkGeo.translate(0, 0.06, 0);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x4b3621,
      roughness: 0.9,
      metalness: 0.02,
    });
    const trunkInstanced = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    trunkInstanced.castShadow = !isSoftwareGl;

    const canopyGeo = new THREE.IcosahedronGeometry(0.09, 1);
    canopyGeo.scale(1, 1.25, 1);
    canopyGeo.translate(0, 0.16, 0);
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.85,
      metalness: 0.02,
      flatShading: true,
    });
    const canopyInstanced = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);
    canopyInstanced.castShadow = !isSoftwareGl;
    canopyInstanced.receiveShadow = true;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < treeCount; i++) {
      const t = treePositions[i];
      dummy.position.set(t.x, t.y - 0.01, t.z);
      dummy.rotation.set(0, (i * 1.7) % (Math.PI * 2), 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      trunkInstanced.setMatrixAt(i, dummy.matrix);
      canopyInstanced.setMatrixAt(i, dummy.matrix);
      canopyInstanced.setColorAt(i, t.tint);
    }
    trunkInstanced.instanceMatrix.needsUpdate = true;
    canopyInstanced.instanceMatrix.needsUpdate = true;
    if (canopyInstanced.instanceColor) canopyInstanced.instanceColor.needsUpdate = true;
    trunkInstanced.computeBoundingSphere();
    canopyInstanced.computeBoundingSphere();
    environmentGroup.add(trunkInstanced, canopyInstanced);

    // 12. Soft Drifting Atmospheric Clouds
    const cloudGroup = new THREE.Group();
    const cloudMat = new THREE.SpriteMaterial({
      map: cloudTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const cloudEntries: Array<{
      cluster: THREE.Group;
      baseX: number;
      baseZ: number;
      speed: number;
      phase: number;
    }> = [];

    for (let c = 0; c < 11; c++) {
      const cluster = new THREE.Group();
      const baseX = -7 + ((c * 3.7) % 15);
      const baseZ = -10 + ((c * 4.3) % 21);
      const alt = 4.1 + (c % 4) * 0.45;
      for (let p = 0; p < 4; p++) {
        const sprite = new THREE.Sprite(cloudMat);
        sprite.position.set(
          (p - 1.5) * 0.65,
          (p % 2) * 0.14,
          Math.sin(p * 2.1 + c) * 0.4,
        );
        const s = 1.9 + ((p + c) % 3) * 0.65;
        sprite.scale.set(s * 1.4, s * 0.75, 1);
        cluster.add(sprite);
      }
      cluster.position.set(baseX, alt, baseZ);
      cloudGroup.add(cluster);
      cloudEntries.push({
        cluster,
        baseX,
        baseZ,
        speed: 0.16 + (c % 3) * 0.05,
        phase: c * 1.1,
      });
    }
    environmentGroup.add(cloudGroup);
    scene.add(environmentGroup);

    // 13. Architectural 4-Part 3D District Beacons (64 Districts seated on exact relief height)
    const markersGroup = new THREE.Group();
    const hitTargets: THREE.Mesh[] = [];
    const markerEntries: Array<{
      district: District;
      group: THREE.Group;
      crown: THREE.Mesh;
      ring: THREE.Mesh;
      beam: THREE.Mesh;
      glowPool: THREE.Mesh;
      baseY: number;
    }> = [];

    const plinthGeo = new THREE.CylinderGeometry(0.15, 0.21, 0.09, 10);
    const collarGeo = new THREE.CylinderGeometry(0.1, 0.14, 0.05, 10);
    const pillarGeo = new THREE.CylinderGeometry(0.055, 0.09, 0.42, 8);
    const crownGeo = new THREE.OctahedronGeometry(0.115, 0);
    const ringGeo = new THREE.TorusGeometry(0.24, 0.025, 8, 28);
    ringGeo.rotateX(Math.PI / 2);
    const beamGeo = new THREE.CylinderGeometry(0.015, 0.11, 2.2, 12, 1, true);
    beamGeo.translate(0, 1.1, 0);
    const glowPoolGeo = new THREE.PlaneGeometry(0.68, 0.68);
    glowPoolGeo.rotateX(-Math.PI / 2);
    const hitGeo = new THREE.CylinderGeometry(0.32, 0.32, 1.15, 8);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });

    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0xe7e5e4,
      roughness: 0.72,
      metalness: 0.12,
    });
    const collarMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.24,
      metalness: 0.82,
    });
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const glowPoolMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    districts.forEach((district) => {
      const { x, z } = latLngToWorld(district.lat, district.lng);
      const { dist } = distanceToWorldPolygon(x, z);
      const edgeFade = Math.min(1, dist / 0.36);
      const terrainY = isPointInWorldPolygon(x, z)
        ? getTerrainHeightWorld(x, z, edgeFade)
        : 0.52;
      const divMeta = DIVISION_MAP[district.division];

      const group = new THREE.Group();
      group.position.set(x, terrainY - 0.01, z);

      // Part 1: Stone plinth
      const plinth = new THREE.Mesh(plinthGeo, plinthMat);
      plinth.position.y = 0.045;
      plinth.castShadow = true;

      // Part 2: Brushed brass collar
      const collar = new THREE.Mesh(collarGeo, collarMat);
      collar.position.y = 0.115;

      // Part 3: Division-colored architectural column
      const pillarMat = new THREE.MeshStandardMaterial({
        color: divMeta.accentHex,
        roughness: 0.28,
        metalness: 0.65,
      });
      const pillar = new THREE.Mesh(pillarGeo, pillarMat);
      pillar.position.y = 0.34;
      pillar.castShadow = true;

      // Part 4: Crystalline finial
      const crownMat = new THREE.MeshPhysicalMaterial({
        color: 0xfef08a,
        emissive: divMeta.accentHex,
        emissiveIntensity: 0.48,
        roughness: 0.1,
        metalness: 0.25,
        clearcoat: 1.0,
      });
      const crown = new THREE.Mesh(crownGeo, crownMat);
      crown.position.y = 0.67;

      // Part 5: Selection / bookmark halo ring
      const haloMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.65,
        roughness: 0.22,
        metalness: 0.7,
      });
      const ring = new THREE.Mesh(ringGeo, haloMat);
      ring.position.y = 0.07;
      ring.visible = false;

      // Part 6: Skyward beacon light beam for active district
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.y = 0.55;
      beam.visible = false;

      // Part 7: Ground ambient glow pool (brightens at night)
      const glowPool = new THREE.Mesh(glowPoolGeo, glowPoolMat);
      glowPool.position.y = 0.025;

      // Invisible raycast target on Layer 1
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.y = 0.5;
      hitMesh.layers.set(1);
      hitMesh.userData.district = district;
      hitTargets.push(hitMesh);

      group.add(plinth, collar, pillar, crown, ring, beam, glowPool, hitMesh);
      markersGroup.add(group);
      markerPositionsRef.current.set(
        district.id,
        new THREE.Vector3(group.position.x, terrainY + 0.68, group.position.z),
      );
      markerEntries.push({
        district,
        group,
        crown,
        ring,
        beam,
        glowPool,
        baseY: terrainY - 0.01,
      });
    });

    scene.add(markersGroup);

    const visitedRouteGroup = new THREE.Group();
    scene.add(visitedRouteGroup);
    visitedRouteGroupRef.current = visitedRouteGroup;

    // Initial route arc sync when scene mounts
    if (visitedRef.current.size >= 2) {
      const vList = districts
        .filter((d) => visitedRef.current.has(d.id))
        .sort((a, b) => b.lat - a.lat);
      const lineMat = new THREE.LineBasicMaterial({
        color: 0xfcd34d,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
      });
      for (let i = 0; i < vList.length - 1; i++) {
        const pA = markerPositionsRef.current.get(vList[i].id);
        const pB = markerPositionsRef.current.get(vList[i + 1].id);
        if (!pA || !pB) continue;
        const dist = pA.distanceTo(pB);
        const mid = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
        mid.y = Math.max(pA.y, pB.y) + Math.min(2.2, 0.45 + dist * 0.24);
        const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
        const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(20));
        visitedRouteGroup.add(new THREE.Line(geo, lineMat));
      }
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 14. Raycasting for Hover & Click
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let hoveredDistrictId: string | null = null;
    let lastHoverTime = 0;
    let pointerDownPos = { x: 0, y: 0 };

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTime < 45) return;
      lastHoverTime = now;

      updatePointer(e.clientX, e.clientY);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitTargets, false);

      if (hits.length > 0) {
        const d = hits[0].object.userData.district as District;
        hoveredDistrictId = d.id;
        renderer.domElement.style.cursor = 'pointer';
        const rect = renderer.domElement.getBoundingClientRect();
        setHoveredInfo({
          district: d,
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        });
      } else {
        hoveredDistrictId = null;
        renderer.domElement.style.cursor = 'grab';
        setHoveredInfo(null);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (Math.hypot(dx, dy) > 6) return;

      updatePointer(e.clientX, e.clientY);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitTargets, false);
      if (hits.length > 0) {
        const d = hits[0].object.userData.district as District;
        onSelectRef.current(d);
      }
    };

    const onDoubleClick = (e: MouseEvent) => {
      updatePointer(e.clientX, e.clientY);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitTargets, false);
      if (hits.length > 0) {
        const d = hits[0].object.userData.district as District;
        onOpenRef.current(d);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('dblclick', onDoubleClick);

    // 15. Resize Observer
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // 16. Animation & Paced Software-WebGL Loop
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    // 15b. Procedural Live Weather Atmospheric Layers (Rain streaks + Hill Mist)
    const rainCount = 460;
    const rainPositions = new Float32Array(rainCount * 6);
    const rainSpeeds = new Float32Array(rainCount);
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * 16;
      const ry = Math.random() * 9.5 + 0.8;
      const rz = (Math.random() - 0.5) * 19;
      const base = i * 6;
      rainPositions[base] = rx;
      rainPositions[base + 1] = ry;
      rainPositions[base + 2] = rz;
      rainPositions[base + 3] = rx - 0.14;
      rainPositions[base + 4] = ry - 0.62;
      rainPositions[base + 5] = rz + 0.08;
      rainSpeeds[i] = 7.5 + Math.random() * 4.5;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0xa5f3fc,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const rainLines = new THREE.LineSegments(rainGeo, rainMat);
    rainLines.visible = false;
    scene.add(rainLines);

    const mistCount = 28;
    const mistPositions = new Float32Array(mistCount * 3);
    const mistSeeds: Array<{ x: number; z: number; y: number; speed: number; phase: number }> = [];
    for (let i = 0; i < mistCount; i++) {
      // Cluster mist gently across Sylhet, CHT hills, and northern river plains
      const x = (Math.random() - 0.42) * 10;
      const z = (Math.random() - 0.45) * 12;
      const y = 1.45 + Math.random() * 1.4;
      mistPositions[i * 3] = x;
      mistPositions[i * 3 + 1] = y;
      mistPositions[i * 3 + 2] = z;
      mistSeeds.push({
        x,
        z,
        y,
        speed: 0.18 + Math.random() * 0.25,
        phase: Math.random() * Math.PI * 2,
      });
    }
    const mistGeo = new THREE.BufferGeometry();
    mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPositions, 3));
    const mistMat = new THREE.PointsMaterial({
      map: cloudTex,
      color: 0xd1fae5,
      size: 4.8,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    });
    const mistPoints = new THREE.Points(mistGeo, mistMat);
    mistPoints.visible = false;
    scene.add(mistPoints);

    function applyLightingMood(preset: LightingPreset) {
      if (preset === 'morning') {
        (scene.fog as THREE.FogExp2).color.setHex(0x1f3a44);
        skyMat.uniforms.uTopColor.value.setHex(0x112b3c);
        skyMat.uniforms.uHorizonColor.value.setHex(0x4f7882);
        skyMat.uniforms.uSunColor.value.setHex(0xfde68a);
        skyMat.uniforms.uSunDir.value.set(0.7, 0.36, 0.4).normalize();
        keyLight.color.setHex(0xfef3c7);
        keyLight.intensity = 2.25;
        keyLight.position.set(20, 14, 11);
        hemiLight.color.setHex(0xbae6fd);
        hemiLight.groundColor.setHex(0x1b3a27);
        hemiLight.intensity = 0.95;
        cloudMat.color.setHex(0xfff7ed);
        glowPoolMat.opacity = 0.18;
      } else if (preset === 'noon') {
        (scene.fog as THREE.FogExp2).color.setHex(0x1b4054);
        skyMat.uniforms.uTopColor.value.setHex(0x0b314d);
        skyMat.uniforms.uHorizonColor.value.setHex(0x3a6f8f);
        skyMat.uniforms.uSunColor.value.setHex(0xffffff);
        skyMat.uniforms.uSunDir.value.set(0.25, 0.85, 0.3).normalize();
        keyLight.color.setHex(0xfffbeb);
        keyLight.intensity = 2.6;
        keyLight.position.set(8, 28, 10);
        hemiLight.color.setHex(0xe0f2fe);
        hemiLight.groundColor.setHex(0x1f472c);
        hemiLight.intensity = 1.08;
        cloudMat.color.setHex(0xffffff);
        glowPoolMat.opacity = 0.12;
      } else if (preset === 'night') {
        (scene.fog as THREE.FogExp2).color.setHex(0x06101c);
        skyMat.uniforms.uTopColor.value.setHex(0x020712);
        skyMat.uniforms.uHorizonColor.value.setHex(0x0f253a);
        skyMat.uniforms.uSunColor.value.setHex(0xbae6fd);
        skyMat.uniforms.uSunDir.value.set(0.45, 0.55, -0.5).normalize();
        keyLight.color.setHex(0x93c5fd);
        keyLight.intensity = 1.05;
        keyLight.position.set(14, 20, -14);
        hemiLight.color.setHex(0x38bdf8);
        hemiLight.groundColor.setHex(0x071a13);
        hemiLight.intensity = 0.52;
        cloudMat.color.setHex(0x64748b);
        glowPoolMat.opacity = 0.78;
      } else {
        (scene.fog as THREE.FogExp2).color.setHex(0x172b32);
        skyMat.uniforms.uTopColor.value.setHex(0x0a1c2b);
        skyMat.uniforms.uHorizonColor.value.setHex(0x3b4952);
        skyMat.uniforms.uSunColor.value.setHex(0xfb923c);
        skyMat.uniforms.uSunDir.value.set(-0.68, 0.32, 0.5).normalize();
        keyLight.color.setHex(0xffd29d);
        keyLight.intensity = 2.65;
        keyLight.position.set(-18, 13, 14);
        hemiLight.color.setHex(0x7dd3fc);
        hemiLight.groundColor.setHex(0x173122);
        hemiLight.intensity = 0.88;
        cloudMat.color.setHex(0xffedd5);
        glowPoolMat.opacity = 0.32;
      }
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      applyLightingMood(lightingRef.current);

      // Animate ocean normal ripples, coastal surf, and river current flow
      waterNormalTex.offset.x = elapsed * 0.018;
      waterNormalTex.offset.y = elapsed * 0.012;
      riverNormalTex.offset.y = -elapsed * 0.16;
      surfMat.opacity = 0.24 + Math.sin(elapsed * 1.4) * 0.12;
      if (oceanMat.userData.shader) {
        oceanMat.userData.shader.uniforms.uTime.value = elapsed;
      }

      // Glide 3D wooden country boats along river curves
      boatLanternMat.emissiveIntensity = lightingRef.current === 'night' ? 3.2 : lightingRef.current === 'golden' ? 1.8 : 0.4;
      for (let i = 0; i < animatedBoats.length; i++) {
        const b = animatedBoats[i];
        const t = (b.offset + elapsed * b.speed) % 1;
        b.curve.getPointAt(t, _boatPos);
        b.curve.getTangentAt(t, _boatTan);
        const waterY = _boatPos.y * 0.22 + 0.442;
        _boatTan.y *= 0.22;
        b.group.position.set(_boatPos.x, waterY, _boatPos.z);
        _boatLook.copy(b.group.position).add(_boatTan);
        b.group.lookAt(_boatLook);
      }

      // Environment toggle & gentle drifting clouds
      environmentGroup.visible = showEnvRef.current;
      if (environmentGroup.visible) {
        for (let i = 0; i < cloudEntries.length; i++) {
          const ce = cloudEntries[i];
          ce.cluster.position.x =
            ((ce.baseX + elapsed * ce.speed + 11) % 22) - 11;
          ce.cluster.position.z =
            ce.baseZ + Math.sin(elapsed * 0.15 + ce.phase) * 0.6;
        }
      }

      // Live weather particles: rain streaks & drifting valley mist
      const wKind = weatherKindRef.current;
      const isRaining = showEnvRef.current && (wKind === 'rain' || wKind === 'storm');
      const isMisty = showEnvRef.current && (wKind === 'fog' || wKind === 'rain' || wKind === 'storm');
      rainLines.visible = isRaining;
      mistPoints.visible = isMisty;

      const targetFogDensity =
        wKind === 'fog' ? 0.025 : wKind === 'storm' ? 0.021 : wKind === 'rain' ? 0.018 : 0.012;
      const fogObj = scene.fog as THREE.FogExp2;
      fogObj.density = THREE.MathUtils.damp(fogObj.density, targetFogDensity, 2.2, delta);

      if (isRaining) {
        const attr = rainGeo.getAttribute('position') as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        const speedMult = wKind === 'storm' ? 1.45 : 1.0;
        for (let i = 0; i < rainCount; i++) {
          const base = i * 6;
          const dy = rainSpeeds[i] * speedMult * delta;
          arr[base + 1] -= dy;
          arr[base + 4] -= dy;
          if (arr[base + 1] < 0.45) {
            const rx = (Math.random() - 0.5) * 16;
            const ry = 8.5 + Math.random() * 2.5;
            const rz = (Math.random() - 0.5) * 19;
            arr[base] = rx;
            arr[base + 1] = ry;
            arr[base + 2] = rz;
            arr[base + 3] = rx - 0.14;
            arr[base + 4] = ry - 0.62;
            arr[base + 5] = rz + 0.08;
          }
        }
        attr.needsUpdate = true;
        rainMat.opacity = wKind === 'storm' ? 0.56 : 0.36;
        // Subtle storm lightning glint
        if (wKind === 'storm' && Math.sin(elapsed * 2.7) * Math.sin(elapsed * 7.3) > 0.96) {
          keyLight.intensity += 0.85;
        }
      }

      if (isMisty) {
        const attr = mistGeo.getAttribute('position') as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        for (let i = 0; i < mistCount; i++) {
          const s = mistSeeds[i];
          arr[i * 3] = ((s.x + elapsed * s.speed + 8) % 16) - 8;
          arr[i * 3 + 1] = s.y + Math.sin(elapsed * 0.4 + s.phase) * 0.18;
        }
        attr.needsUpdate = true;
        mistMat.opacity = wKind === 'fog' ? 0.28 : 0.14;
      }

      // Smooth damped camera fly-to
      const fly = cameraFlyTargetRef.current;
      if (fly.active) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, fly.pos.x, 5.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, fly.pos.y, 5.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, fly.pos.z, 5.5, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, fly.lookAt.x, 6.5, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, fly.lookAt.y, 6.5, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, fly.lookAt.z, 6.5, delta);
        if (camera.position.distanceTo(fly.pos) < 0.08) {
          fly.active = false;
        }
      }

      controls.autoRotate = !isSoftwareGl && autoRotateRef.current && !selectedRef.current;
      controls.update();

      // Animate & filter 64 district beacons
      const selId = selectedRef.current?.id;
      const divFilter = activeDivRef.current;
      const layer = layerModeRef.current;
      const bookmarks = bookmarkedRef.current;
      const visited = visitedRef.current;

      for (let i = 0; i < markerEntries.length; i++) {
        const entry = markerEntries[i];
        const d = entry.district;
        const isSelected = d.id === selId;
        const isHovered = d.id === hoveredDistrictId;
        const isBookmarked = bookmarks.has(d.id);
        const isVisited = visited.has(d.id);
        const matchesDiv = divFilter === 'all' || d.division === divFilter;

        let emphasized = true;
        if (layer === 'hills_coast') {
          emphasized = d.elevationLevel !== 2;
        } else if (layer === 'bookmarked') {
          emphasized = isBookmarked;
        } else if (layer === 'landmarks') {
          emphasized = d.attractions.length >= 2;
        }

        const targetScale = !matchesDiv
          ? 0.45
          : isSelected
            ? 1.6
            : isHovered
              ? 1.32
              : isVisited
                ? 1.16
                : emphasized
                  ? 1.0
                  : 0.65;

        entry.group.scale.x = THREE.MathUtils.damp(entry.group.scale.x, targetScale, 8, delta);
        entry.group.scale.y = entry.group.scale.x;
        entry.group.scale.z = entry.group.scale.x;

        entry.crown.rotation.y = elapsed * (isVisited ? 1.6 : 1.1) + i * 0.2;
        entry.crown.position.y = 0.67 + Math.sin(elapsed * 2.2 + i) * 0.035;

        const crownMat = entry.crown.material as THREE.MeshPhysicalMaterial;
        if (isVisited && !isSelected) {
          crownMat.color.setHex(0xfde68a);
          crownMat.emissive.setHex(0xf59e0b);
          crownMat.emissiveIntensity = 0.92 + Math.sin(elapsed * 2.6 + i) * 0.16;
        } else {
          const baseHex = DIVISION_MAP[d.division].accentHex;
          crownMat.color.setHex(baseHex);
          crownMat.emissive.setHex(baseHex);
          crownMat.emissiveIntensity = isSelected ? 0.95 : 0.48;
        }

        entry.beam.visible = isSelected;
        entry.glowPool.visible =
          matchesDiv && (isSelected || isBookmarked || isVisited || lightingRef.current === 'night');

        entry.ring.visible = isSelected || isBookmarked || isVisited;
        if (entry.ring.visible) {
          const ringScale = isSelected
            ? 1.15 + Math.sin(elapsed * 3) * 0.08
            : isVisited
              ? 1.04 + Math.sin(elapsed * 2.4 + i) * 0.06
              : 0.95;
          entry.ring.scale.set(ringScale, ringScale, ringScale);
          (entry.ring.material as THREE.MeshStandardMaterial).color.setHex(
            isSelected ? 0xf42a41 : 0xfbbf24,
          );
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('dblclick', onDoubleClick);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      terrainPbr.albedoMap.dispose();
      terrainPbr.normalMap.dispose();
      terrainPbr.roughnessMap.dispose();
      strataTex.dispose();
      compassTex.dispose();
      oceanBathymetryTex.dispose();
      waterNormalTex.dispose();
      riverNormalTex.dispose();
      cloudTex.dispose();
      glowTex.dispose();
      reliefGeo.dispose();
      baseGeo.dispose();
      oceanGeo.dispose();
      skyGeo.dispose();
      compassGeo.dispose();
      surfGeo.dispose();
      beamGeo.dispose();
      glowPoolGeo.dispose();
      boatHullGeo.dispose();
      boatCanopyGeo.dispose();
      boatLanternGeo.dispose();
      rainGeo.dispose();
      rainMat.dispose();
      mistGeo.dispose();
      mistMat.dispose();
      while (visitedRouteGroup.children.length > 0) {
        const line = visitedRouteGroup.children.pop() as THREE.Line;
        line.geometry?.dispose();
        (line.material as THREE.Material | undefined)?.dispose();
      }
      visitedRouteGroupRef.current = null;
      markerPositionsRef.current.clear();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [districts]);

  return (
    <div className="relative w-full h-[540px] lg:h-[620px] rounded-2xl overflow-hidden border border-emerald-400/25 border-t-emerald-200/30 bg-[#051015] shadow-[0_28px_60px_-18px_rgba(0,0,0,0.9),0_6px_0_0_#030907,0_0_32px_-8px_rgba(16,185,129,0.2)]">
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Graceful fallback if WebGL is unavailable */}
      {webglUnavailable && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B1F1C] text-white p-6 text-center">
          <Compass className="w-10 h-10 text-emerald-400 mb-3" />
          <p className="text-lg font-semibold">৩ডি মানচিত্র লোড করা যায়নি</p>
          <p className="text-sm text-emerald-100/80 mt-1">
            নিচের ৬৪ জেলার তালিকা থেকে যেকোনো জেলা নির্বাচন করে বিস্তারিত দেখুন।
          </p>
        </div>
      )}

      {/* Minimal Top-Left Viewport Identity & Active District Readout */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-start justify-between gap-4">
        <div className="pointer-events-auto bg-[#0B1914]/90 border border-white/15 rounded-xl px-4 py-2.5 text-white max-w-md">
          <div className="text-xs text-emerald-300/90 font-medium flex flex-wrap items-center gap-1.5">
            <span>ইন্টারেক্টিভ ৩ডি মানচিত্র · ড্র্যাগ করে ঘোরান, পিনে ক্লিক করুন</span>
            {(liveWeatherKind === 'rain' || liveWeatherKind === 'storm' || liveWeatherKind === 'fog') && (
              <>
                <span aria-hidden="true" className="text-white/35">·</span>
                <span className="inline-flex items-center gap-1 text-sky-300">
                  <CloudRain className="w-3 h-3" />
                  <span>
                    {liveWeatherKind === 'fog'
                      ? 'হালকা কুয়াশা'
                      : liveWeatherKind === 'storm'
                        ? 'বজ্রবৃষ্টি অ্যানিমেশন'
                        : 'বৃষ্টি অ্যানিমেশন'}
                  </span>
                </span>
              </>
            )}
          </div>
          <div className="text-sm md:text-base font-semibold mt-0.5 flex items-center gap-2">
            {selectedDistrict ? (
              <>
                <span>{selectedDistrict.nameBn} জেলা</span>
                <span aria-hidden="true" className="text-white/40">
                  ·
                </span>
                <span className="text-emerald-300 text-xs font-normal">
                  {selectedDistrict.divisionBn} বিভাগ
                </span>
              </>
            ) : (
              <span>বাংলাদেশের ৬৪ জেলা (৩ডি রিলিফ টপোগ্রাফি)</span>
            )}
          </div>
        </div>

        {selectedDistrict && (
          <button
            type="button"
            onClick={() => onOpenDistrictModal(selectedDistrict)}
            className="pointer-events-auto px-4 py-2.5 rounded-xl bg-[#006A4E] hover:bg-[#005840] text-white text-xs md:text-sm font-semibold border border-emerald-400/30 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {selectedDistrict.nameBn} বিস্তারিত দেখুন →
          </button>
        )}
      </div>

      {/* Hover Tooltip anchored to 3D beacon */}
      {hoveredInfo && (
        <div
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full pb-3"
          style={{
            left: Math.min(
              Math.max(hoveredInfo.x, 95),
              Math.max(120, (mountRef.current?.clientWidth ?? 900) - 105),
            ),
            top: Math.max(hoveredInfo.y, 70),
          }}
        >
          <div className="bg-[#0B1914]/95 border border-emerald-400/40 text-white rounded-xl px-3.5 py-2 shadow-lg min-w-[180px]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-sm">{hoveredInfo.district.nameBn}</span>
              <span className="text-[11px] text-emerald-300">
                {hoveredInfo.district.divisionBn}
              </span>
            </div>
            <p className="text-[11px] text-slate-300 mt-0.5 line-clamp-1">
              {hoveredInfo.district.famousForBn}
            </p>
            <div className="text-[10px] text-amber-300/90 mt-1 font-mono-num">
              {toBengaliDigits(hoveredInfo.district.lat.toFixed(2))}° N,{' '}
              {toBengaliDigits(hoveredInfo.district.lng.toFixed(2))}° E
            </div>
          </div>
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock (Zero Mid-Screen Obstruction) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(960px,95%)] z-10 flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockExpanded((v) => !v)}
          className="mb-1.5 px-3 py-1 rounded-t-lg bg-[#0B1914]/95 border border-b-0 border-white/15 text-white/90 text-xs font-medium flex items-center gap-1.5 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
        >
          {dockExpanded ? (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>কন্ট্রোল লুকান</span>
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>৩ডি কন্ট্রোল দেখান</span>
            </>
          )}
        </button>

        {dockExpanded && (
          <div className="w-full bg-[#0B1914]/95 border border-white/15 rounded-2xl px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-white">
            {/* Camera Presets */}
            <div className="flex items-center gap-1 flex-wrap">
              <button
                type="button"
                onClick={() => handleCameraPreset('overview')}
                className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1"
              >
                <Compass className="w-3.5 h-3.5 text-emerald-300" />
                <span>সম্পূর্ণ বাংলাদেশ</span>
              </button>
              <button
                type="button"
                onClick={() => handleCameraPreset('hills')}
                className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1"
              >
                <Mountain className="w-3.5 h-3.5 text-teal-300" />
                <span>পার্বত্য চট্টগ্রাম</span>
              </button>
              <button
                type="button"
                onClick={() => handleCameraPreset('sundarbans')}
                className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                সুন্দরবন
              </button>
              <button
                type="button"
                onClick={() => handleCameraPreset('north')}
                className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                উত্তরবঙ্গ
              </button>
            </div>

            {/* Layer Filter */}
            <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setLayerMode('all')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  layerMode === 'all' ? 'bg-[#006A4E] text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                সব (৬৪)
              </button>
              <button
                type="button"
                onClick={() => setLayerMode('hills_coast')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  layerMode === 'hills_coast'
                    ? 'bg-[#006A4E] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                পাহাড় ও উপকূল
              </button>
              <button
                type="button"
                onClick={() => setLayerMode('landmarks')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1 ${
                  layerMode === 'landmarks'
                    ? 'bg-[#006A4E] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                <span>দর্শনীয়</span>
              </button>
              <button
                type="button"
                onClick={() => setLayerMode('bookmarked')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1 ${
                  layerMode === 'bookmarked'
                    ? 'bg-amber-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Bookmark className="w-3 h-3" />
                <span>বুকমার্ক</span>
              </button>
            </div>

            {/* Lighting, Nature & Auto-Rotate */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setAutoTimeSync(true);
                  setLighting(detectBangladeshLightingPreset());
                }}
                title="বাংলাদেশের লাইভ সময় অনুযায়ী আলো"
                className={`px-2 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 ${
                  autoTimeSync ? 'bg-emerald-500/25 text-emerald-200' : 'hover:bg-white/10 text-slate-300'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>সময়</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAutoTimeSync(false);
                  setLighting('morning');
                }}
                title="ভোরের আলো"
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  !autoTimeSync && lighting === 'morning' ? 'bg-amber-500/30 text-amber-200' : 'hover:bg-white/10 text-slate-300'
                }`}
              >
                <Sunrise className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setAutoTimeSync(false);
                  setLighting('noon');
                }}
                title="দুপুরের আলো"
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  !autoTimeSync && lighting === 'noon' ? 'bg-sky-500/30 text-sky-200' : 'hover:bg-white/10 text-slate-300'
                }`}
              >
                <Sun className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setAutoTimeSync(false);
                  setLighting('golden');
                }}
                title="গোধূলি আলো"
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  !autoTimeSync && lighting === 'golden' ? 'bg-orange-500/30 text-orange-200' : 'hover:bg-white/10 text-slate-300'
                }`}
              >
                <Sunset className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setAutoTimeSync(false);
                  setLighting('night');
                }}
                title="রাতের আলো ও শহর"
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  !autoTimeSync && lighting === 'night' ? 'bg-indigo-500/30 text-sky-200' : 'hover:bg-white/10 text-slate-300'
                }`}
              >
                <Moon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowEnvironment((v) => !v)}
                title="বনাঞ্চল ও মেঘ"
                className={`px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 ${
                  showEnvironment ? 'bg-teal-500/25 text-teal-200' : 'bg-white/5 text-slate-400'
                }`}
              >
                <CloudSun className="w-3.5 h-3.5" />
                <span>প্রকৃতি</span>
              </button>
              <button
                type="button"
                onClick={() => setAutoRotate((v) => !v)}
                title="অটো রোটেট"
                className={`px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 ${
                  autoRotate ? 'bg-emerald-500/25 text-emerald-200' : 'bg-white/5 text-slate-400'
                }`}
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>ঘূর্ণন</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
