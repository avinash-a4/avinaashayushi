/**
 * TypographyLeafBuilder.ts — Builds all 7 lanceolate leaves solely from
 * green AVINAASH and AYUSHI typography.
 *
 * Includes:
 *   • Curved longitudinal name ribbons filling the lanceolate blade
 *   • Brighter, denser central midrib vein ribbon
 *   • Crisp edge outline ribbons defining the pointed tip and blade silhouette
 *   • No underlying solid green leaf mesh
 */
import * as THREE from 'three';
import type { CharacterInstance } from '../CharacterInstance';
import type { BotanicalDensityProfile } from './BotanicalConfig';
import { BOTANICAL_CONFIG } from './BotanicalConfig';
import { BotanicalShapeGuide } from './BotanicalShapeGuide';
import type { LeafGuide, SurfaceFrame } from './BotanicalShapeGuide';
import { NameRibbonGenerator } from './NameRibbonGenerator';
import { GlyphPackingEngine } from './GlyphPackingEngine';
import { SeededRandom } from '../../utils/SeededRandom';

export class TypographyLeafBuilder {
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

  buildLeaves(
    guides: LeafGuide[],
    profile: BotanicalDensityProfile,
    out: CharacterInstance[]
  ): void {
    const localGlyphH = BOTANICAL_CONFIG.glyphHeight.leaf * profile.glyphScale;
    const advLen = this.packer.getHorizontalAdvance(localGlyphH, profile.horizontalAdvanceFactor);

    const p = BOTANICAL_CONFIG.palette;
    const cDark = new THREE.Color(p.darkGreen);
    const cEmerald = new THREE.Color(p.emerald);
    const cBright = new THREE.Color(p.brightGreen);

    guides.forEach((guide, leafIdx) => {
      const len = guide.config.length;
      const totalCharsAlongLen = Math.max(8, Math.floor((len * 0.86) / advLen));
      const rowCount = profile.leafRows; // Odd count keeps v=0.5 as the exact central vein

      for (const faceSign of [1, -1] as const) {
        for (let r = 0; r < rowCount; r++) {
          const vBase = rowCount === 1 ? 0.5 : 0.08 + (r / (rowCount - 1)) * 0.84;
          const isMidrib = Math.abs(vBase - 0.5) < 0.08;
          const isEdge = r === 0 || r === rowCount - 1;

          const seq = this.ribbons.generateRibbon(totalCharsAlongLen, leafIdx + r);

          for (let k = 0; k < totalCharsAlongLen; k++) {
            const ch = seq[k];
            if (ch === ' ') continue;

            const u = 0.08 + (k / (totalCharsAlongLen - 1)) * 0.86;
            const wu = BotanicalShapeGuide.leafWidthEnvelope(u);

            // Omit outer rows near the narrow base & pointed tip so characters taper into the midrib cleanly
            const distFromCenter = Math.abs(vBase - 0.5) * 2;
            if (!isMidrib && distFromCenter > wu * 0.98) continue;

            const localFrame = BotanicalShapeGuide.evalLeafFrame(
              u,
              vBase,
              guide,
              faceSign,
              BOTANICAL_CONFIG.leafHalfThickness
            );
            const worldFrame = this.transformFrame(localFrame, guide.matrix, guide.normalMatrix);

            let color: THREE.Color;
            let brightness = 0.92;
            let h = localGlyphH;

            if (isMidrib) {
              color = cBright.clone();
              brightness = 1.18;
              h = localGlyphH * 1.05;
            } else if (isEdge) {
              color = cEmerald.clone().lerp(cBright, 0.45);
              brightness = 1.04;
              h = localGlyphH * 0.92;
            } else {
              color = this.rng.next() < 0.45 ? cDark.clone().lerp(cEmerald, 0.5) : cEmerald.clone();
              brightness = 0.86 + (this.rng.next() - 0.5) * 0.16;
            }

            const stemHNorm = Math.min(1, Math.max(0, (worldFrame.position.y + 1.5) / 3.0));
            const inst = this.packer.packGlyph({
              frame: worldFrame,
              char: ch,
              height: h,
              color,
              brightness,
              surfaceCategory: 4, // Leaf
              seed: this.rng.next(),
              progress: k / Math.max(1, totalCharsAlongLen - 1),
              groupId: 3,
              stemWeight: Math.pow(stemHNorm, 1.35),
            });
            if (inst) out.push(inst);
          }
        }
      }
    });
  }

  private transformFrame(
    local: SurfaceFrame,
    matrix: THREE.Matrix4,
    normalMatrix: THREE.Matrix3
  ): SurfaceFrame {
    return {
      position: local.position.clone().applyMatrix4(matrix),
      normal: local.normal.clone().applyMatrix3(normalMatrix).normalize(),
      tangent: local.tangent.clone().applyMatrix3(normalMatrix).normalize(),
      bitangent: local.bitangent.clone().applyMatrix3(normalMatrix).normalize(),
    };
  }
}
