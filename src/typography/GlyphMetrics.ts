/**
 * GlyphMetrics.ts — Tracks individual character metrics and UV mapping.
 *
 * Provides normalized texture coordinates and physical dimensions
 * for each character encoded in the GlyphAtlas.
 */

export interface GlyphMetrics {
  /** The character represented */
  char: string;
  /** Integer index of glyph in the atlas */
  index: number;
  /** Normalized UV bounds: [uMin, vMin, uMax, vMax] */
  uv: [number, number, number, number];
  /** Pixel x position in atlas */
  x: number;
  /** Pixel y position in atlas */
  y: number;
  /** Cell width in pixels */
  cellWidth: number;
  /** Cell height in pixels */
  cellHeight: number;
  /** Aspect ratio (width / height) */
  aspect: number;
  /** Advance width normalized to cell */
  advance: number;
}
