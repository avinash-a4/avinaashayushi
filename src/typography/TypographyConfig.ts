/**
 * TypographyConfig.ts — Centralized configuration for the GPU ASCII Typography Engine.
 *
 * Controls names, font metrics, density profiles, color palettes,
 * surface offsets, and rendering parameters.
 */

export type DensityPreset = 'LOW' | 'BALANCED' | 'HIGH';

export interface DensitySettings {
  /** Step interval along petal length (u) */
  stepU: number;
  /** Step interval across petal width (v) */
  stepV: number;
  /** Step interval along leaf length */
  leafStepU: number;
  /** Step interval across leaf width */
  leafStepV: number;
  /** Step interval along stem curve */
  stemStepT: number;
  /** Angular divisions around stem circumference */
  stemAngles: number;
  /** Base scale multiplier for all characters */
  scaleMultiplier: number;
  /** Approximate target character limit */
  maxCharacters: number;
}

export const DENSITY_PRESETS: Record<DensityPreset, DensitySettings> = {
  LOW: {
    stepU: 0.145,
    stepV: 0.145,
    leafStepU: 0.13,
    leafStepV: 0.25,
    stemStepT: 0.040,
    stemAngles: 4,
    scaleMultiplier: 1.15,
    maxCharacters: 8000,
  },
  BALANCED: {
    stepU: 0.105,
    stepV: 0.105,
    leafStepU: 0.095,
    leafStepV: 0.18,
    stemStepT: 0.025,
    stemAngles: 5,
    scaleMultiplier: 1.0,
    maxCharacters: 18000,
  },
  HIGH: {
    stepU: 0.072,
    stepV: 0.075,
    leafStepU: 0.068,
    leafStepV: 0.125,
    stemStepT: 0.017,
    stemAngles: 6,
    scaleMultiplier: 0.84,
    maxCharacters: 32000,
  },
};

export const TYPOGRAPHY_CONFIG = {
  /** Primary name strings for repeating sequence generation */
  names: ['AVINAASH', 'AYUSHI'] as const,

  /** Active density preset */
  defaultDensity: 'BALANCED' as DensityPreset,

  /** Outward offset along surface normal to eliminate z-fighting */
  surfaceOffset: 0.022,

  /**
   * Base character dimensions in 3D world units.
   * Sized so names are visible at bouquet framing and crisp when zoomed in.
   */
  baseCharacterSize: {
    outerPetal: 0.145,
    midPetal: 0.125,
    innerPetal: 0.102,
    flowerCenter: 0.078,
    leaf: 0.135,
    stem: 0.115,
  },

  /** Character aspect ratio (width / height) for monospace glyphs */
  characterAspect: 0.66,

  /** Color palette matching botanical theme */
  colors: {
    // Red petals
    deepCrimson: 0x8F1029,
    roseRed: 0xC91535,
    cherryRed: 0xE52D4D,
    softPink: 0xFF718B,

    // Green foliage
    darkGreen: 0x07552E,
    emerald: 0x168A4B,
    brightGreen: 0x38B96B,

    // Accents & highlights
    warmGold: 0xF2C76B,
    softWhite: 0xFFF0E8,
  },

  /** Glyph Atlas rendering settings */
  atlas: {
    width: 1024,
    height: 1024,
    fontSize: 72,
    fontFamily: '"Courier New", Courier, monospace',
    fontWeight: 'bold',
    padding: 12,
    /** All characters supported in the atlas */
    characters: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789×•.,!?-:;\'"()/*',
  },

  /** Material rendering parameters */
  material: {
    alphaTest: 0.12,
    brightnessVariation: 0.22,
    opacity: 0.96,
  },

  /** Seed for deterministic placement */
  seed: 42,
} as const;
