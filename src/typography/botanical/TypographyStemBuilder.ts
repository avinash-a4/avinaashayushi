/**
 * TypographyStemBuilder.ts — Builds all 3 curved stems solely from
 * cylindrical green AVINAASH and AYUSHI name ribbons.
 *
 * Uses the Catmull-Rom stem spline guides without rendering any solid tube mesh.
 */
import * as THREE from 'three';
import type { CharacterInstance } from '../CharacterInstance';
import type { BotanicalDensityProfile } from './BotanicalConfig';
import { BOTANICAL_CONFIG } from './BotanicalConfig';
import { NameRibbonGenerator } from './NameRibbonGenerator';
import { GlyphPackingEngine } from './GlyphPackingEngine';
import { SeededRandom } from '../../utils/SeededRandom';

export class TypographyStemBuilder {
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

  buildStems(
    stemMap: Map<string, { curve: THREE.CatmullRomCurve3; radius: number }>,
    profile: BotanicalDensityProfile,
    out: CharacterInstance[]
  ): void {
    const glyphH = BOTANICAL_CONFIG.glyphHeight.stem * profile.glyphScale;
    const advLen = this.packer.getHorizontalAdvance(glyphH, profile.horizontalAdvanceFactor);

    const p = BOTANICAL_CONFIG.palette;
    const cDark = new THREE.Color(p.darkGreen);
    const cEmerald = new THREE.Color(p.emerald);
    const cBright = new THREE.Color(p.brightGreen);

    let stemIdx = 0;
    for (const [, entry] of stemMap) {
      const { curve, radius } = entry;
      const effectiveRadius = radius * BOTANICAL_CONFIG.stemRadiusBoost;
      const arcLength = curve.getLength();
      const charsPerColumn = Math.max(18, Math.floor((arcLength * 0.94) / advLen));
      const columns = profile.stemCircumferenceColumns;

      for (let col = 0; col < columns; col++) {
        const seq = this.ribbons.generateRibbon(charsPerColumn, stemIdx + col);
        const baseTheta = (col / columns) * Math.PI * 2;

        // Walk bottom-to-top (t: 0.97 -> 0.03) so names flow upward along the stem
        for (let k = 0; k < charsPerColumn; k++) {
          const ch = seq[k];
          if (ch === ' ') continue;

          const frac = k / (charsPerColumn - 1);
          const t = 0.97 - frac * 0.94;
          const pt = curve.getPoint(t);
          const upAlongStem = curve.getTangent(t).negate().normalize();

          const ref = new THREE.Vector3(0, 0, 1);
          if (Math.abs(upAlongStem.dot(ref)) > 0.92) {
            ref.set(1, 0, 0);
          }
          const binormal = new THREE.Vector3().crossVectors(upAlongStem, ref).normalize();
          const normal0 = new THREE.Vector3().crossVectors(binormal, upAlongStem).normalize();

          // Gentle helical wrap around the stem cylinder
          const theta = baseTheta + frac * 1.4;
          const radial = normal0
            .clone()
            .multiplyScalar(Math.cos(theta))
            .addScaledVector(binormal, Math.sin(theta))
            .normalize();

          const pos = pt.clone().addScaledVector(radial, effectiveRadius);
          // Longitudinal orientation: tangent = upAlongStem, bitangent = radial × upAlongStem
          const charUp = new THREE.Vector3().crossVectors(radial, upAlongStem).normalize();

          const r = this.rng.next();
          const color = r < 0.35 ? cDark.clone().lerp(cEmerald, 0.5) : r < 0.8 ? cEmerald.clone() : cBright.clone();

          const stemHNorm = Math.min(1, Math.max(0, (pos.y + 1.5) / 3.0));
          const inst = this.packer.packGlyph({
            frame: {
              position: pos,
              normal: radial,
              tangent: upAlongStem,
              bitangent: charUp,
            },
            char: ch,
            height: glyphH,
            color,
            brightness: 0.88 + r * 0.24,
            surfaceCategory: 5, // Stem
            seed: this.rng.next(),
            progress: (frac * 0.85 + col * 0.03) % 1.0,
            groupId: 3,
            stemWeight: Math.pow(stemHNorm, 1.35),
          });

          if (inst) out.push(inst);
        }
      }
      stemIdx++;
    }
  }
}
