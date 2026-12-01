/**
 * GlyphPackingEngine.ts — Converts geometric surface frames and name sequences
 * into GPU-ready CharacterInstance objects using actual GlyphAtlas metrics.
 */
import * as THREE from 'three';
import type { GlyphAtlas } from '../GlyphAtlas';
import type { CharacterInstance } from '../CharacterInstance';
import type { SurfaceFrame } from './BotanicalShapeGuide';
import { BOTANICAL_CONFIG } from './BotanicalConfig';

export interface PackGlyphRequest {
  frame: SurfaceFrame;
  char: string;
  height: number;
  color: THREE.Color;
  brightness: number;
  opacity?: number;
  surfaceCategory: number;
  seed: number;
  progress?: number;
  groupId?: number;
  stemWeight?: number;
}

export class GlyphPackingEngine {
  private readonly atlas: GlyphAtlas;
  private readonly defaultAspect: number;

  constructor(atlas: GlyphAtlas) {
    this.atlas = atlas;
    this.defaultAspect = atlas.getMetrics('A').aspect;
  }

  /**
   * Return the horizontal center-to-center advance for a glyph of given height.
   */
  getHorizontalAdvance(height: number, advanceFactor: number): number {
    const quadWidth = height * this.defaultAspect;
    return quadWidth * advanceFactor;
  }

  /**
   * Return the vertical line-to-line step for a glyph of given height.
   */
  getVerticalStep(height: number, leadingFactor: number): number {
    return height * leadingFactor;
  }

  /**
   * Pack a single glyph at the provided world-space frame.
   * Returns null for whitespace so empty gaps advance naturally without quad emission.
   */
  packGlyph(req: PackGlyphRequest): CharacterInstance | null {
    if (req.char === ' ') {
      return null;
    }

    const metrics = this.atlas.getMetrics(req.char);
    const quadWidth = req.height * metrics.aspect;

    return {
      position: req.frame.position,
      normal: req.frame.normal,
      tangent: req.frame.tangent,
      bitangent: req.frame.bitangent,
      char: req.char,
      glyphIndex: metrics.index,
      uvRect: metrics.uv,
      color: req.color,
      scale: [quadWidth, req.height],
      brightness: req.brightness,
      opacity: req.opacity ?? BOTANICAL_CONFIG.opacity,
      surfaceCategory: req.surfaceCategory,
      seed: req.seed,
      progress: req.progress ?? 0,
      groupId: req.groupId ?? 0,
      stemWeight: req.stemWeight ?? 0,
    };
  }
}
