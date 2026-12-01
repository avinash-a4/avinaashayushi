/**
 * Config.ts — Centralized application configuration.
 *
 * All tuneable constants live here. No other module should
 * hard-code values that belong to this file.
 */

// ── Renderer ──────────────────────────────────────────────
export const RENDERER_CONFIG = {
  /** Antialias pass for smoother edges */
  antialias: true,
  /** Alpha channel for potential compositing */
  alpha: false,
  /** Cap pixel ratio to avoid overloading mobile GPUs */
  maxPixelRatio: 2,
  /** ACESFilmic tone mapping exposure */
  exposure: 1.1,
  /** Power preference hint for the GPU */
  powerPreference: 'high-performance' as WebGLPowerPreference,
} as const;

// ── Camera ────────────────────────────────────────────────
export const CAMERA_CONFIG = {
  /** Vertical field of view in degrees */
  fov: 55,
  /** Near clipping plane */
  near: 0.1,
  /** Far clipping plane */
  far: 1000,
  /** Initial camera position — frames a ~6-unit tall future bouquet */
  position: { x: 0, y: 2, z: 14 } as const,
  /** Camera target — slightly elevated for Phase 2 bouquet */
  target: { x: 0, y: 0.8, z: 0 } as const,
} as const;

// ── OrbitControls ─────────────────────────────────────────
export const ORBIT_CONFIG = {
  /** Enable physics-like deceleration */
  enableDamping: true,
  dampingFactor: 0.06,
  /** Zoom bounds */
  minDistance: 3,
  maxDistance: 60,
  /** Vertical angle limits in radians (prevent flipping) */
  minPolarAngle: 0.15,
  maxPolarAngle: Math.PI - 0.15,
  /** Rotation speed multiplier */
  rotateSpeed: 0.8,
  /** Zoom speed multiplier */
  zoomSpeed: 1.0,
  /** Pan speed multiplier */
  panSpeed: 0.8,
  /** Enable screen-space panning for intuitive right-click drag */
  screenSpacePanning: true,
} as const;

// ── Scene ─────────────────────────────────────────────────
export const SCENE_CONFIG = {
  /** Near-black cosmic background colour */
  backgroundColor: 0x030308,
  backgroundAlpha: 1,
} as const;

// ── Starfield ─────────────────────────────────────────────
export const STARFIELD_CONFIG = {
  /** Total number of background stars */
  count: 1800,
  /** Seed for deterministic random distribution */
  seed: 42,
  /** Half-extent of the star volume (units) */
  spread: 220,
  /** Depth range for star distribution */
  depthRange: 300,
  /** Base star size */
  baseSize: 0.9,
  /** Size multiplier for occasional bright stars */
  brightSizeMultiplier: 3.2,
  /** Fraction of stars that are "bright" */
  brightFraction: 0.06,
  /** Twinkle animation speed */
  twinkleSpeed: 0.0007,
  /** Twinkle amplitude (0–1) */
  twinkleAmplitude: 0.4,
} as const;

// ── Lighting ──────────────────────────────────────────────
export const LIGHTING_CONFIG = {
  /** Soft cosmic ambient fill */
  ambientColor: 0x3a202c,
  ambientIntensity: 0.75,
  /** Hemisphere sky/ground bounce for natural depth */
  hemiSkyColor: 0xffe4ec,
  hemiGroundColor: 0x10281c,
  hemiIntensity: 0.9,
  /** Key light — warm overhead directional light (no 1/d² attenuation) */
  keyLightColor: 0xfff4e4,
  keyLightIntensity: 2.4,
  keyLightPosition: { x: 5, y: 10, z: 8 },
  /** Fill light — cool/emerald front-left fill */
  fillLightColor: 0x8aa8d6,
  fillLightIntensity: 1.0,
  fillLightPosition: { x: -8, y: 1, z: 7 },
  /** Rim light — warm rose backlight for petal edge separation */
  rimLightColor: 0xff5a7a,
  rimLightIntensity: 1.4,
  rimLightPosition: { x: 0, y: 4, z: -10 },
  /** Local rose point light (Three.js r170 physical candela units) */
  roseLightColor: 0xff3b5c,
  roseLightIntensity: 28,
  roseLightPosition: { x: 0, y: 2.6, z: 3.2 },
} as const;

// ── Placeholder ───────────────────────────────────────────
export const PLACEHOLDER_CONFIG = {
  /** Wireframe ring to mark the future bouquet origin */
  ringRadius: 1.0,
  ringTube: 0.015,
  ringColor: 0x2a0a12,
  axisLength: 0.6,
  axisOpacity: 0.25,
} as const;

// ── Performance Monitor ───────────────────────────────────
export const PERF_CONFIG = {
  /** Set to true to show the overlay in development */
  enabled: true,
  /** Update interval in milliseconds */
  updateInterval: 500,
} as const;

// ── Application ───────────────────────────────────────────
export const APP_CONFIG = {
  canvasId: 'app-canvas',
  version: '4.0.0-phase4',
} as const;
