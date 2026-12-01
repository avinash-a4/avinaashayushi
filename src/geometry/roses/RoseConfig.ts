/**
 * RoseConfig.ts — All tuneable parameters for the rose geometry engine.
 *
 * Every geometric value that controls petal shape, layer counts,
 * bouquet layout, materials, leaves and stems lives here.
 * No hard-coded constants in geometry modules.
 */

// ── Quality presets ───────────────────────────────────────
export const ROSE_QUALITY = {
  /** Longitudinal subdivisions per petal (along length) */
  petalSegmentsU: 20,
  /** Transverse subdivisions per petal (across width) */
  petalSegmentsV: 12,
  /** Tube segments for stems */
  stemTubularSegments: 32,
  /** Radial segments for stems */
  stemRadialSegments: 8,
  /** Leaf surface subdivisions */
  leafSegmentsU: 18,
  leafSegmentsV: 10,
  /** Centre dome segments */
  centreSegments: 12,
} as const;

// ── Petal base shape ──────────────────────────────────────
export const PETAL_BASE = {
  /** Petal length from base to tip (scene units) */
  length: 1.0,
  /** Maximum width at the widest point */
  maxWidth: 0.72,
  /** Surface thickness — controls how "thick" the cross-section is */
  thickness: 0.08,
  /** How far along u the petal reaches maximum width (0–1) */
  widthPeakU: 0.52,
  /** Longitudinal cup depth — raises edges relative to centre-line */
  cupDepth: 0.14,
  /** Transverse curvature — bowl shape across the width */
  transverseCurve: 0.22,
  /** Tip shape sharpness exponent — higher = pointier tip */
  tipSharpness: 1.6,
  /** Edge curl angle (radians) — positive = curl inward */
  edgeCurl: 0.28,
  /** Slight backward lean of petal (radians) */
  backLean: 0.12,
} as const;

// ── Petal layers ──────────────────────────────────────────
export interface PetalLayerConfig {
  count: number;
  radiusOffset: number;      // Radial distance from rose axis
  heightOffset: number;      // Height of attachment point
  tiltAngle: number;         // Tilt from vertical (radians) — 0=upright
  lengthScale: number;       // Scale relative to PETAL_BASE.length
  widthScale: number;        // Scale relative to PETAL_BASE.maxWidth
  cupScale: number;          // Cup depth multiplier
  spiralOffset: number;      // Extra spiral angle between petals (radians)
  varianceScale: number;     // Deterministic variation magnitude (0–1)
}

export const PETAL_LAYERS: PetalLayerConfig[] = [
  // ── Inner layer — small, upright, tight ──────────────
  {
    count: 6,
    radiusOffset: 0.22,
    heightOffset: 0.30,
    tiltAngle: 0.30,
    lengthScale: 0.58,
    widthScale: 0.55,
    cupScale: 1.5,
    spiralOffset: 0.4,
    varianceScale: 0.08,
  },
  // ── Second layer — slightly open ─────────────────────
  {
    count: 7,
    radiusOffset: 0.38,
    heightOffset: 0.18,
    tiltAngle: 0.52,
    lengthScale: 0.76,
    widthScale: 0.76,
    cupScale: 1.2,
    spiralOffset: 0.35,
    varianceScale: 0.10,
  },
  // ── Middle layer ─────────────────────────────────────
  {
    count: 9,
    radiusOffset: 0.56,
    heightOffset: 0.06,
    tiltAngle: 0.72,
    lengthScale: 0.92,
    widthScale: 0.92,
    cupScale: 1.0,
    spiralOffset: 0.30,
    varianceScale: 0.12,
  },
  // ── Outer layer — large, open ─────────────────────────
  {
    count: 11,
    radiusOffset: 0.78,
    heightOffset: -0.08,
    tiltAngle: 1.00,
    lengthScale: 1.10,
    widthScale: 1.08,
    cupScale: 0.75,
    spiralOffset: 0.22,
    varianceScale: 0.14,
  },
];

// ── Rose centre ───────────────────────────────────────────
export const ROSE_CENTRE = {
  /** Radius of the central dome / inner bud */
  radius: 0.18,
  /** Number of micro-petals forming the centre */
  microPetalCount: 8,
  /** Height of the centre above the rose attachment point */
  height: 0.35,
  /** Dome segment count */
  domeSegments: 10,
} as const;

// ── Bouquet layout ────────────────────────────────────────
export interface RoseInstanceConfig {
  id: string;
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };   // Euler angles (radians)
  scale: number;
  /** Random seed for per-rose deterministic variation */
  seed: number;
}

export const BOUQUET_LAYOUT: RoseInstanceConfig[] = [
  // ── Central rose ─────────────────────────────────────
  {
    id: 'rose-center',
    position: { x: 0.0,  y: 1.6,  z: 0.0  },
    rotation: { x: -0.10, y: 0.0,  z: 0.0  },
    scale: 1.00,
    seed: 100,
  },
  // ── Left rose ─────────────────────────────────────────
  {
    id: 'rose-left',
    position: { x: -1.55, y: 0.85, z: -0.35 },
    rotation: { x: -0.08, y: 0.28, z: 0.22 },
    scale: 0.75,
    seed: 200,
  },
  // ── Right rose ────────────────────────────────────────
  {
    id: 'rose-right',
    position: { x: 1.60,  y: 0.90, z: -0.20 },
    rotation: { x: -0.06, y: -0.32, z: -0.18 },
    scale: 0.78,
    seed: 300,
  },
];

// ── Materials ─────────────────────────────────────────────
export const ROSE_MATERIAL = {
  // Rich velvety crimson substrate: clearly red in ROSES ONLY mode,
  // while providing crisp tonal contrast beneath bright cherry/pink typography.
  outerPetalColor:  0x5e091b,   // Deep velvety crimson
  outerPetalColor2: 0x4c0715,   // Dark rose

  midPetalColor:    0x780c22,   // Rich crimson red
  midPetalColor2:   0x680a1d,   // Deep red

  innerPetalColor:  0x8c1028,   // Cherry crimson
  innerPetalColor2: 0x700c20,

  // Petal back face
  petalBackColor:   0x4a0816,

  // Centre
  centreColor:      0x3a0510,

  roughness: 0.60,
  metalness: 0.00,
  /** Soft emissive warmth */
  centreEmissive: 0x220409,
  centreEmissiveIntensity: 0.35,
} as const;

// ── Stem ─────────────────────────────────────────────────
export interface StemConfig {
  roseId: string;
  /** Control points for the CatmullRom curve */
  points: Array<{ x: number; y: number; z: number }>;
  radius: number;
  color: number;
  roughness: number;
  seed: number;
}

export const STEM_CONFIGS: StemConfig[] = [
  {
    roseId: 'rose-center',
    points: [
      { x: 0.0,  y: 1.4,   z: 0.0  },
      { x: 0.05, y: 0.6,   z: 0.1  },
      { x: 0.0,  y: -0.2,  z: 0.05 },
      { x: 0.0,  y: -1.5,  z: 0.0  },
    ],
    radius: 0.055,
    color: 0x07552E,
    roughness: 0.65,
    seed: 10,
  },
  {
    roseId: 'rose-left',
    points: [
      { x: -1.55, y: 0.65,  z: -0.35 },
      { x: -1.1,  y: 0.1,   z: -0.1  },
      { x: -0.6,  y: -0.5,  z: 0.0   },
      { x: 0.0,   y: -1.5,  z: 0.0   },
    ],
    radius: 0.042,
    color: 0x07552E,
    roughness: 0.65,
    seed: 20,
  },
  {
    roseId: 'rose-right',
    points: [
      { x: 1.60,  y: 0.70,  z: -0.20 },
      { x: 1.15,  y: 0.15,  z: -0.1  },
      { x: 0.65,  y: -0.5,  z: 0.0   },
      { x: 0.0,   y: -1.5,  z: 0.0   },
    ],
    radius: 0.044,
    color: 0x07552E,
    roughness: 0.65,
    seed: 30,
  },
];

// ── Leaves ────────────────────────────────────────────────
export interface LeafConfig {
  stemId: string;
  /** Parameter along the stem curve (0=top, 1=bottom) */
  stemT: number;
  /** Rotation around stem axis (radians) */
  azimuth: number;
  /** Tilt of leaf away from stem (radians) */
  tilt: number;
  length: number;
  maxWidth: number;
  color: number;
  seed: number;
}

export const LEAF_CONFIGS: LeafConfig[] = [
  // Central stem leaves
  { stemId: 'rose-center', stemT: 0.35, azimuth: 1.1,  tilt: 0.9, length: 1.0, maxWidth: 0.38, color: 0x168A4B, seed: 50 },
  { stemId: 'rose-center', stemT: 0.35, azimuth: -1.9, tilt: 0.9, length: 0.9, maxWidth: 0.34, color: 0x07552E, seed: 51 },
  { stemId: 'rose-center', stemT: 0.62, azimuth: 2.5,  tilt: 1.0, length: 0.85, maxWidth: 0.32, color: 0x168A4B, seed: 52 },
  // Left stem leaf
  { stemId: 'rose-left',   stemT: 0.42, azimuth: 0.5,  tilt: 1.0, length: 0.78, maxWidth: 0.30, color: 0x168A4B, seed: 60 },
  { stemId: 'rose-left',   stemT: 0.42, azimuth: -2.1, tilt: 1.0, length: 0.72, maxWidth: 0.28, color: 0x07552E, seed: 61 },
  // Right stem leaf
  { stemId: 'rose-right',  stemT: 0.44, azimuth: -0.5, tilt: 1.0, length: 0.80, maxWidth: 0.30, color: 0x07552E, seed: 70 },
  { stemId: 'rose-right',  stemT: 0.44, azimuth: 2.4,  tilt: 1.0, length: 0.74, maxWidth: 0.28, color: 0x168A4B, seed: 71 },
];

// ── Debug ────────────────────────────────────────────────
export const ROSE_DEBUG = {
  /** Show flower origin axes */
  showAxes: false,
  /** Show petal attachment points */
  showPetalOrigins: false,
  /** Wireframe mode */
  wireframe: false,
} as const;
