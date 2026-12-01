/**
 * GlyphAtlas.ts — Programmatic canvas-based glyph atlas texture generator.
 *
 * Renders monospace glyphs into a high-resolution 2D texture atlas
 * and calculates exact normalized UV rectangles for GPU shader lookups.
 * Includes pixel-level alpha coverage diagnostics.
 */
import * as THREE from 'three';
import { TYPOGRAPHY_CONFIG } from './TypographyConfig';
import type { GlyphMetrics } from './GlyphMetrics';

export interface AtlasDiagnosticInfo {
  width: number;
  height: number;
  cellWidth: number;
  cellHeight: number;
  glyphCount: number;
  cols: number;
  rows: number;
  sampleAlphaCoverage: Record<string, number>;
}

export class GlyphAtlas {
  private readonly texture: THREE.CanvasTexture;
  private readonly canvas: HTMLCanvasElement;
  private readonly metricsMap = new Map<string, GlyphMetrics>();
  private readonly fallbackMetrics: GlyphMetrics;
  private readonly diagnostics: AtlasDiagnosticInfo;

  constructor() {
    const { width, height, fontSize, fontFamily, fontWeight, padding, characters } =
      TYPOGRAPHY_CONFIG.atlas;

    this.canvas = document.createElement('canvas');
    this.canvas.width = width;
    this.canvas.height = height;

    const ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      throw new Error('Failed to get 2D rendering context for GlyphAtlas');
    }

    // Clear with transparent black
    ctx.clearRect(0, 0, width, height);

    // Font configuration
    ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';

    const uniqueChars = Array.from(new Set(characters));
    const totalChars = uniqueChars.length;

    // Measure widest glyph ('W' or 'M') to ensure zero horizontal clipping
    const measuredW = Math.ceil(ctx.measureText('W').width);
    const cellWidth = Math.max(measuredW, Math.ceil(fontSize * 0.72)) + padding * 2;
    const cellHeight = fontSize + padding * 2;

    const cols = Math.floor(width / cellWidth);
    const rows = Math.ceil(totalChars / cols);

    if (rows * cellHeight > height) {
      console.warn('GlyphAtlas: atlas height may truncate glyphs. Increase atlas dimensions or decrease fontSize.');
    }

    for (let i = 0; i < totalChars; i++) {
      const char = uniqueChars[i];
      const col = i % cols;
      const row = Math.floor(i / cols);

      const cellX = col * cellWidth;
      const cellY = row * cellHeight;

      const drawX = cellX + cellWidth * 0.5;
      const drawY = cellY + cellHeight * 0.52;

      if (char !== ' ') {
        ctx.fillText(char, drawX, drawY);
      }

      // Three.js CanvasTexture has flipY = true by default:
      // canvas row 0 (top) maps to V = 1.0, canvas row height (bottom) maps to V = 0.0.
      const u0 = cellX / width;
      const u1 = (cellX + cellWidth) / width;
      const v0 = 1.0 - (cellY + cellHeight) / height;
      const v1 = 1.0 - cellY / height;

      const metrics: GlyphMetrics = {
        char,
        index: i,
        uv: [u0, v0, u1, v1],
        x: cellX,
        y: cellY,
        cellWidth,
        cellHeight,
        aspect: cellWidth / cellHeight,
        advance: 1.0,
      };

      this.metricsMap.set(char, metrics);
    }

    // Verify actual rendered pixel alpha coverage for key glyphs
    const sampleChars = ['A', 'V', 'I', 'N', 'S', 'H', 'Y', 'U'];
    const sampleAlphaCoverage: Record<string, number> = {};
    for (const ch of sampleChars) {
      const m = this.metricsMap.get(ch);
      if (m) {
        const img = ctx.getImageData(m.x, m.y, m.cellWidth, m.cellHeight).data;
        let nonZero = 0;
        for (let p = 3; p < img.length; p += 4) {
          if (img[p] > 20) nonZero++;
        }
        sampleAlphaCoverage[ch] = Number((nonZero / (m.cellWidth * m.cellHeight)).toFixed(3));
      }
    }

    this.diagnostics = {
      width,
      height,
      cellWidth,
      cellHeight,
      glyphCount: totalChars,
      cols,
      rows,
      sampleAlphaCoverage,
    };

    console.info('[GlyphAtlas Diagnostic]', this.diagnostics);

    // Create Three.js CanvasTexture
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.minFilter = THREE.LinearMipmapLinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.generateMipmaps = true;
    this.texture.needsUpdate = true;

    this.fallbackMetrics = this.metricsMap.get(' ') || this.metricsMap.get('A') || {
      char: ' ',
      index: 0,
      uv: [0, 0, 1, 1],
      x: 0,
      y: 0,
      cellWidth: 32,
      cellHeight: 64,
      aspect: 0.5,
      advance: 1.0,
    };
  }

  getMetrics(char: string): GlyphMetrics {
    return this.metricsMap.get(char) || this.fallbackMetrics;
  }

  getUVRect(char: string): [number, number, number, number] {
    return this.getMetrics(char).uv;
  }

  getTexture(): THREE.CanvasTexture {
    return this.texture;
  }

  getDiagnostics(): AtlasDiagnosticInfo {
    return this.diagnostics;
  }

  dispose(): void {
    this.texture.dispose();
    this.metricsMap.clear();
  }
}
