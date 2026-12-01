/**
 * TypographyPetalBuilder.ts — Constructs an entire 3D rose petal
 * solely from tightly packed AVINAASH and AYUSHI name ribbons.
 *
 * Uses BotanicalShapeGuide as an invisible spatial manifold:
 *   • Curved horizontal rows pack across the petal width from base to tip,
 *     naturally narrowing where the petal tapers.
 *   • Edge contour ribbons trace the left/right petal margins so every
 *     petal has an unmistakable botanical silhouette without solid meshes.
 */
import * as THREE from 'three';
import type { PetalParams } from '../../geometry/roses/PetalGeometry';
import type { CharacterInstance } from '../CharacterInstance';
import type { BotanicalDensityProfile } from './BotanicalConfig';
import { BOTANICAL_CONFIG } from './BotanicalConfig';
import { BotanicalShapeGuide } from './BotanicalShapeGuide';
import type { SurfaceFrame } from './BotanicalShapeGuide';
import { NameRibbonGenerator } from './NameRibbonGenerator';
import { GlyphPackingEngine } from './GlyphPackingEngine';
import { SeededRandom } from '../../utils/SeededRandom';

export interface PetalBuildOptions {
  params: PetalParams;
  worldMatrix: THREE.Matrix4;
  normalMatrix: THREE.Matrix3;
  layerIndex: number; // 0=inner, 1=second, 2=middle, 3=outer
  roseId: string;
  groupId: number; // 0=center, 1=left, 2=right
  petalIndex: number;
  roseScale: number;
}

export class TypographyPetalBuilder {
  private readonly ribbons: NameRibbonGenerator;
  private readonly packer: GlyphPackingEngine;
  private readonly rng: SeededRandom;

  constructor(
    ribbons: NameRibbonGenerator,
    packer: GlyphPackingEngine,
    rng: SeededRandom
  ) {
    this.ribbons = ribbons;
    this.packer = packer;
    this.rng = rng;
  }

  buildPetal(
    opts: PetalBuildOptions,
    profile: BotanicalDensityProfile,
    out: CharacterInstance[]
  ): void {
    const { params, worldMatrix, normalMatrix, layerIndex, roseId, groupId, petalIndex, roseScale } = opts;

    // Base height by layer (scaled by parent roseScale so all roses remain proportional)
    const gh = BOTANICAL_CONFIG.glyphHeight;
    let baseH: number = gh.middlePetal;
    let category = 1;
    if (layerIndex === 0) {
      baseH = gh.innerPetal;
      category = 2;
    } else if (layerIndex === 1) {
      baseH = gh.secondPetal;
      category = 1;
    } else if (layerIndex === 2) {
      baseH = gh.middlePetal;
      category = 1;
    } else {
      baseH = gh.outerPetal;
      category = 0;
    }

    // Glyph height in local petal units (scales down cleanly on side roses)
    const localGlyphH = baseH * profile.glyphScale;
    const worldGlyphH = localGlyphH * roseScale;
    const advanceLocal = this.packer.getHorizontalAdvance(localGlyphH, profile.horizontalAdvanceFactor);
    const stepULocal = this.packer.getVerticalStep(localGlyphH, profile.verticalLeadingFactor);
    const stepU = Math.max(0.032, stepULocal / Math.max(0.25, params.length));

    const faces: Array<1 | -1> = profile.doubleSidedPetals ? [1, -1] : [1];

    // 1. Interior curved name ribbons from base (u=0.08) to upper petal tip (u=0.95)
    let rowIdx = petalIndex;
    for (let u = 0.08; u <= 0.95; u += stepU) {
      const arcWidth = BotanicalShapeGuide.evalPetalSliceArcWidth(u, params);
      if (arcWidth < advanceLocal * 1.1) continue;

      const charSlots = Math.max(1, Math.floor(arcWidth / advanceLocal));
      const vMargin = 0.05;
      const vSpan = 1.0 - vMargin * 2;

      for (const faceSign of faces) {
        const seq = this.ribbons.generateRibbon(charSlots, rowIdx + (faceSign < 0 ? 1 : 0));

        for (let k = 0; k < charSlots; k++) {
          const ch = seq[k];
          if (ch === ' ') continue;

          // Center the row across the petal width
          const tFrac = charSlots === 1 ? 0.5 : k / (charSlots - 1);
          const v = faceSign > 0
            ? vMargin + tFrac * vSpan
            : 1.0 - vMargin - tFrac * vSpan;

          const localFrame = BotanicalShapeGuide.evalPetalFrame(
            u,
            v,
            params,
            faceSign,
            BOTANICAL_CONFIG.petalHalfThickness
          );
          const worldFrame = this.transformFrame(localFrame, worldMatrix, normalMatrix);

          const isEdge = k === 0 || k === charSlots - 1 || u > 0.86;
          const color = this.pickPetalColor(roseId, layerIndex, u, isEdge, faceSign);
          const brightness = this.computeBrightness(u, isEdge, faceSign);

          const inst = this.packer.packGlyph({
            frame: worldFrame,
            char: ch,
            height: worldGlyphH,
            color,
            brightness,
            surfaceCategory: category,
            seed: this.rng.next(),
            progress: (u * 0.65 + tFrac * 0.25 + layerIndex * 0.05) % 1.0,
            groupId,
          });

          if (inst) out.push(inst);
        }
      }
      rowIdx++;
    }

    // 2. Crisp edge-contour ribbons along left & right margins for sharp botanical silhouette
    if (profile.includeEdgeContours) {
      const edgeHLocal = localGlyphH * 0.86;
      const edgeHWorld = edgeHLocal * roseScale;
      const edgeAdv = this.packer.getHorizontalAdvance(edgeHLocal, 0.72);
      const edgeCount = Math.max(6, Math.floor(params.length / edgeAdv));

      for (const sideV of [0.04, 0.96] as const) {
        const seq = this.ribbons.generateContourRibbon(edgeCount, petalIndex + (sideV > 0.5 ? 1 : 0));
        for (let i = 0; i < edgeCount; i++) {
          const ch = seq[i];
          if (ch === ' ') continue;

          const u = 0.08 + (i / (edgeCount - 1)) * 0.88;
          const localFrame = BotanicalShapeGuide.evalPetalFrame(
            u,
            sideV,
            params,
            1,
            BOTANICAL_CONFIG.petalHalfThickness * 1.1
          );
          // Orient contour tangent along petal edge (upward u)
          const edgeTan = localFrame.bitangent.clone();
          if (sideV > 0.5) edgeTan.negate();
          const edgeBi = new THREE.Vector3().crossVectors(localFrame.normal, edgeTan).normalize();
          localFrame.tangent.copy(edgeTan);
          localFrame.bitangent.copy(edgeBi);

          const worldFrame = this.transformFrame(localFrame, worldMatrix, normalMatrix);
          const color = this.pickPetalColor(roseId, layerIndex, u, true, 1);

          const inst = this.packer.packGlyph({
            frame: worldFrame,
            char: ch,
            height: edgeHWorld,
            color,
            brightness: 1.08 + u * 0.14,
            surfaceCategory: category,
            seed: this.rng.next(),
            progress: (u * 0.8 + (sideV > 0.5 ? 0.15 : 0.0)) % 1.0,
            groupId,
          });
          if (inst) out.push(inst);
        }
      }
    }
  }

  private transformFrame(
    local: SurfaceFrame,
    worldMatrix: THREE.Matrix4,
    normalMatrix: THREE.Matrix3
  ): SurfaceFrame {
    return {
      position: local.position.clone().applyMatrix4(worldMatrix),
      normal: local.normal.clone().applyMatrix3(normalMatrix).normalize(),
      tangent: local.tangent.clone().applyMatrix3(normalMatrix).normalize(),
      bitangent: local.bitangent.clone().applyMatrix3(normalMatrix).normalize(),
    };
  }

  /**
   * Botanical petal color grading:
   *   • Central rose: vibrant crimson/cherry with soft-pink upper rim highlights
   *   • Left rose: deeper rich crimson
   *   • Right rose: luminous rose-red
   */
  private pickPetalColor(
    roseId: string,
    layerIndex: number,
    u: number,
    isEdge: boolean,
    faceSign: 1 | -1
  ): THREE.Color {
    const p = BOTANICAL_CONFIG.palette;
    const r = this.rng.next();

    const cDeep = new THREE.Color(p.deepCrimson);
    const cRose = new THREE.Color(p.roseRed);
    const cCherry = new THREE.Color(p.cherryRed);
    const cPink = new THREE.Color(p.softPink);
    const cGold = new THREE.Color(p.warmGold);

    // Subtle tonal difference between the 3 roses
    if (roseId === 'rose-left') {
      if (isEdge && u > 0.65) return cRose.clone().lerp(cCherry, 0.5);
      return r < 0.55 ? cDeep : cRose;
    }

    if (roseId === 'rose-right') {
      if (isEdge && u > 0.65) return cCherry.clone().lerp(cPink, 0.35);
      return r < 0.5 ? cRose : cCherry;
    }

    // Central rose (highest visual richness & contrast)
    if (layerIndex === 0) {
      // Inner layer: bright cherry + soft pink + subtle warm gold glint
      if (isEdge && r < 0.18) return cGold.clone().lerp(cPink, 0.45);
      if (u > 0.65 || isEdge) return r < 0.6 ? cCherry : cPink;
      return r < 0.5 ? cRose : cCherry;
    }

    if (layerIndex <= 2) {
      // Middle layers: rich rose-red to cherry gradient from base to tip
      if (isEdge && u > 0.72) return r < 0.5 ? cPink : cCherry;
      const t = Math.min(1, u * 0.85 + (faceSign < 0 ? 0.15 : 0));
      return cDeep.clone().lerp(r < 0.5 ? cRose : cCherry, 0.45 + t * 0.55);
    }

    // Outer layer: deep crimson body with luminous rose/pink petal tips
    if (isEdge && u > 0.70) return cCherry.clone().lerp(cPink, 0.3);
    return cDeep.clone().lerp(cRose, u * 0.65 + r * 0.25);
  }

  private computeBrightness(u: number, isEdge: boolean, faceSign: 1 | -1): number {
    const jitter = (this.rng.next() - 0.5) * BOTANICAL_CONFIG.brightnessVariance;
    const base = 0.78 + u * 0.26 + (isEdge ? 0.12 : 0) + (faceSign < 0 ? 0.05 : 0);
    return Math.max(0.55, base + jitter);
  }
}
