/**
 * TypographyRoseBuilder.ts — Builds a complete typographic rose flower
 * (all 4 petal layers + compact typographic floral centre).
 *
 * No solid meshes or spherical centre primitives are generated.
 */
import * as THREE from 'three';
import { PETAL_LAYERS, ROSE_CENTRE } from '../../geometry/roses/RoseConfig';
import type { RoseInstanceConfig } from '../../geometry/roses/RoseConfig';
import { buildPetalParams } from '../../geometry/roses/PetalGeometry';
import type { CharacterInstance } from '../CharacterInstance';
import type { BotanicalDensityProfile } from './BotanicalConfig';
import { BOTANICAL_CONFIG } from './BotanicalConfig';
import { NameRibbonGenerator } from './NameRibbonGenerator';
import { GlyphPackingEngine } from './GlyphPackingEngine';
import { TypographyPetalBuilder } from './TypographyPetalBuilder';
import { SeededRandom } from '../../utils/SeededRandom';

export class TypographyRoseBuilder {
  private readonly ribbons: NameRibbonGenerator;
  private readonly packer: GlyphPackingEngine;
  private readonly petalBuilder: TypographyPetalBuilder;

  constructor(
    ribbons: NameRibbonGenerator,
    packer: GlyphPackingEngine,
    rng: SeededRandom
  ) {
    this.ribbons = ribbons;
    this.packer = packer;
    this.petalBuilder = new TypographyPetalBuilder(ribbons, packer, rng);
  }

  buildRose(
    roseCfg: RoseInstanceConfig,
    profile: BotanicalDensityProfile,
    out: CharacterInstance[]
  ): void {
    const isCentral = roseCfg.id === 'rose-center';
    const groupId = roseCfg.id === 'rose-center' ? 0 : roseCfg.id === 'rose-left' ? 1 : 2;
    const roseScale = roseCfg.scale;
    const roseRng = new SeededRandom(roseCfg.seed);

    const roseMatrix = new THREE.Matrix4();
    const roseEuler = new THREE.Euler(
      roseCfg.rotation.x,
      roseCfg.rotation.y,
      roseCfg.rotation.z,
      'XYZ'
    );
    const roseQuat = new THREE.Quaternion().setFromEuler(roseEuler);
    roseMatrix.compose(
      new THREE.Vector3(roseCfg.position.x, roseCfg.position.y, roseCfg.position.z),
      roseQuat,
      new THREE.Vector3(roseScale, roseScale, roseScale)
    );

    // 1. Rebuild all 4 petal layers purely from typography
    const GOLDEN_ANGLE = 2.3999;
    let spiralAccum = 0;
    let petalCounter = 0;

    for (let layerIdx = 0; layerIdx < PETAL_LAYERS.length; layerIdx++) {
      const layer = PETAL_LAYERS[layerIdx];
      const angleStep = (Math.PI * 2) / layer.count;
      spiralAccum += GOLDEN_ANGLE + layer.spiralOffset;

      for (let p = 0; p < layer.count; p++) {
        const vs = layer.varianceScale;
        const lVar = (roseRng.next() - 0.5) * 2 * vs;
        const wVar = (roseRng.next() - 0.5) * 2 * vs;
        const cVar = (roseRng.next() - 0.5) * 2 * vs * 0.6;
        const kVar = (roseRng.next() - 0.5) * 2 * vs * 0.5;
        const aVar = (roseRng.next() - 0.5) * angleStep * vs * 0.4;

        const params = buildPetalParams(layer, lVar, wVar, cVar, kVar);

        const azimuth = spiralAccum + p * angleStep + aVar;
        const ax = Math.sin(azimuth) * layer.radiusOffset;
        const az = Math.cos(azimuth) * layer.radiusOffset;
        const ay = layer.heightOffset;

        const petalMatrix = new THREE.Matrix4();
        const petalEuler = new THREE.Euler(layer.tiltAngle, azimuth, 0, 'YXZ');
        const petalQuat = new THREE.Quaternion().setFromEuler(petalEuler);
        petalMatrix.compose(
          new THREE.Vector3(ax, ay, az),
          petalQuat,
          new THREE.Vector3(1, 1, 1)
        );

        const worldMatrix = new THREE.Matrix4().multiplyMatrices(roseMatrix, petalMatrix);
        const normalMatrix = new THREE.Matrix3().getNormalMatrix(worldMatrix);

        this.petalBuilder.buildPetal(
          {
            params,
            worldMatrix,
            normalMatrix,
            layerIndex: layerIdx,
            roseId: roseCfg.id,
            groupId,
            petalIndex: petalCounter++,
            roseScale,
          },
          profile,
          out
        );
      }
    }

    // 2. Build compact typographic floral centre (tight concentric spiral name rings)
    this.buildTypographicCentre(roseMatrix, roseScale, isCentral, groupId, roseRng, profile, out);
  }

  /**
   * Constructs a lush, layered floral centre from concentric curled name rings
   * of AVINAASH and AYUSHI (zero spherical geometry).
   */
  private buildTypographicCentre(
    roseMatrix: THREE.Matrix4,
    roseScale: number,
    isCentral: boolean,
    groupId: number,
    rng: SeededRandom,
    profile: BotanicalDensityProfile,
    out: CharacterInstance[]
  ): void {
    const normalMatrix = new THREE.Matrix3().getNormalMatrix(roseMatrix);
    const localGlyphH = BOTANICAL_CONFIG.glyphHeight.centre * profile.glyphScale;
    const worldGlyphH = localGlyphH * roseScale;
    const advLocal = this.packer.getHorizontalAdvance(localGlyphH, profile.horizontalAdvanceFactor);

    const p = BOTANICAL_CONFIG.palette;
    const cDeep = new THREE.Color(p.deepCrimson);
    const cRose = new THREE.Color(p.roseRed);
    const cCherry = new THREE.Color(p.cherryRed);
    const cPink = new THREE.Color(p.softPink);
    const cGold = new THREE.Color(p.warmGold);

    // 4 concentric spiral bud rings transitioning smoothly into inner petal layer
    const rings = isCentral ? 5 : 4;
    const maxRadius = ROSE_CENTRE.radius * 1.45;
    const baseHeight = ROSE_CENTRE.height + 0.04;

    for (let rIdx = 0; rIdx < rings; rIdx++) {
      const t = (rIdx + 0.5) / rings; // 0 (inner core) -> 1 (outer bud rim)
      const radius = 0.045 + t * maxRadius;
      const circumference = 2 * Math.PI * radius;
      const charCount = Math.max(8, Math.floor(circumference / advLocal));
      const seq = this.ribbons.generateRibbon(charCount, rIdx);

      // Multiple vertical tiers per ring to form curled bud depth
      const verticalSteps = isCentral ? 3 : 2;
      for (let vIdx = 0; vIdx < verticalSteps; vIdx++) {
        const yOff = baseHeight + (1 - t) * 0.14 + vIdx * (localGlyphH * 0.58);
        const tilt = 0.15 + t * 0.42;

        for (let i = 0; i < charCount; i++) {
          const ch = seq[i];
          if (ch === ' ') continue;

          const angle = (i / charCount) * Math.PI * 2 + rIdx * 0.9 + vIdx * 0.25;
          const localPos = new THREE.Vector3(
            Math.sin(angle) * radius,
            yOff,
            Math.cos(angle) * radius
          );

          // Outward radial normal tilted upward
          const radial = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle));
          const up = new THREE.Vector3(0, 1, 0);
          const localNorm = radial.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(up, Math.sin(tilt)).normalize();
          // Circumferential tangent reading left-to-right around the outside of the bud
          const localTan = new THREE.Vector3(Math.cos(angle), 0, -Math.sin(angle)).normalize();
          const localBi = new THREE.Vector3().crossVectors(localNorm, localTan).normalize();

          const worldPos = localPos.applyMatrix4(roseMatrix);
          const worldNorm = localNorm.applyMatrix3(normalMatrix).normalize();
          const worldTan = localTan.applyMatrix3(normalMatrix).normalize();
          const worldBi = localBi.applyMatrix3(normalMatrix).normalize();

          const r = rng.next();
          let color: THREE.Color;
          if (rIdx === 0 && r < 0.22) {
            color = cGold.clone().lerp(cPink, 0.3);
          } else if (t > 0.6) {
            color = r < 0.5 ? cCherry.clone() : cPink.clone();
          } else {
            color = cDeep.clone().lerp(cRose, t * 0.8 + r * 0.2);
          }

          const inst = this.packer.packGlyph({
            frame: { position: worldPos, normal: worldNorm, tangent: worldTan, bitangent: worldBi },
            char: ch,
            height: worldGlyphH * (0.88 + t * 0.2),
            color,
            brightness: 0.78 + t * 0.25 + vIdx * 0.08,
            surfaceCategory: 3, // Flower Centre
            seed: rng.next(),
            progress: (t * 0.6 + (i / charCount) * 0.4) % 1.0,
            groupId,
          });

          if (inst) out.push(inst);
        }
      }
    }
  }
}
