/**
 * BotanicalConfig.ts — Centralized configuration for the Phase 3.5
 * typography-first botanical reconstruction.
 *
 * Defines density profiles, monospace glyph advance/line-height ratios,
 * botanical color palettes, and per-structure glyph dimensions.
 */
import type { DensityPreset } from '../TypographyConfig';

export interface BotanicalDensityProfile {
  /** Multiplier applied to glyph height (larger = fewer rows, smaller = finer detail) */
  glyphScale: number;
  /** Center-to-center horizontal kerning advance relative to quad width */
  horizontalAdvanceFactor: number;
  /** Row-to-row vertical leading relative to quad height */
  verticalLeadingFactor: number;
  /** Number of concentric spiral glyphs in each rose centre */
  centreGlyphCountCentral: number;
  centreGlyphCountSide: number;
  /** Number of longitudinal name columns around each cylindrical stem */
  stemCircumferenceColumns: number;
  /** Number of leaf rows across each blade face */
  leafRows: number;
  /** Whether to generate double-sided (front+back) petal ribbons */
  doubleSidedPetals: boolean;
  /** Include crisp edge contour ribbons along petal and leaf margins */
  includeEdgeContours: boolean;
}

export const BOTANICAL_DENSITY_PROFILES: Record<DensityPreset, BotanicalDensityProfile> = {
  LOW: {
    glyphScale: 1.24,
    horizontalAdvanceFactor: 0.65,
    verticalLeadingFactor: 0.68,
    centreGlyphCountCentral: 180,
    centreGlyphCountSide: 120,
    stemCircumferenceColumns: 5,
    leafRows: 5,
    doubleSidedPetals: true,
    includeEdgeContours: true,
  },
  BALANCED: {
    glyphScale: 1.0,
    horizontalAdvanceFactor: 0.60,
    verticalLeadingFactor: 0.62,
    centreGlyphCountCentral: 320,
    centreGlyphCountSide: 220,
    stemCircumferenceColumns: 7,
    leafRows: 7,
    doubleSidedPetals: true,
    includeEdgeContours: true,
  },
  HIGH: {
    glyphScale: 0.84,
    horizontalAdvanceFactor: 0.54,
    verticalLeadingFactor: 0.56,
    centreGlyphCountCentral: 520,
    centreGlyphCountSide: 360,
    stemCircumferenceColumns: 9,
    leafRows: 9,
    doubleSidedPetals: true,
    includeEdgeContours: true,
  },
};

export const BOTANICAL_CONFIG = {
  /** Primary repeating names */
  names: ['AVINAASH', 'AYUSHI'] as const,

  /** Seed for deterministic organic variation */
  seed: 1337,

  /**
   * Half-thickness offset between front (+Z) and back (-Z) typographic faces
   * on double-sided petals and leaves (world units).
   */
  petalHalfThickness: 0.012,
  leafHalfThickness: 0.010,

  /** Base quad height (in world units) per botanical structure at BALANCED density */
  glyphHeight: {
    innerPetal: 0.072,
    secondPetal: 0.082,
    middlePetal: 0.092,
    outerPetal: 0.102,
    centre: 0.062,
    leaf: 0.092,
    stem: 0.074,
  },

  /** Stem cylindrical radius multiplier so name columns form a fuller stem */
  stemRadiusBoost: 1.25,

  /** Botanical color palette */
  palette: {
    // Petals
    deepCrimson: 0x8F1029,
    roseRed: 0xC91535,
    cherryRed: 0xE52D4D,
    softPink: 0xFF718B,

    // Leaves & Stems
    darkGreen: 0x07552E,
    emerald: 0x168A4B,
    brightGreen: 0x38B96B,

    // Accents
    warmGold: 0xF2C76B,
    softWhite: 0xFFF0E8,
  },

  /** Opacity & brightness variation */
  opacity: 0.98,
  brightnessVariance: 0.16,
} as const;
