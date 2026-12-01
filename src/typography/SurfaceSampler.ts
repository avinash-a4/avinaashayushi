/**
 * SurfaceSampler.ts — 3D surface sampling engine for the bouquet.
 *
 * Samples mathematically accurate surface coordinates, normals,
 * tangents, and bitangents across:
 *   • Rose petals (both outer +Z and inner -Z faces, word-aligned ribbons)
 *   • Rose centres (central domes & micro-petals)
 *   • Leaves (exact 3D curved lanceolate surfaces, longitudinal name ribbons)
 *   • Stems (Catmull-Rom tube conduits, longitudinal upright name ribbons)
 */
import * as THREE from 'three';
import {
  BOUQUET_LAYOUT,
  PETAL_LAYERS,
  PETAL_BASE,
  ROSE_CENTRE,
  LEAF_CONFIGS,
  STEM_CONFIGS,
} from '../geometry/roses/RoseConfig';
import { buildPetalParams } from '../geometry/roses/PetalGeometry';
import type { PetalParams } from '../geometry/roses/PetalGeometry';
import { createStemGeometry } from '../geometry/stems/StemGeometry';
import { SeededRandom } from '../utils/SeededRandom';
import type { DensitySettings } from './TypographyConfig';
import { TYPOGRAPHY_CONFIG } from './TypographyConfig';

export interface SamplePoint {
  position: THREE.Vector3;
  normal: THREE.Vector3;
  tangent: THREE.Vector3;
  bitangent: THREE.Vector3;
  surfaceCategory: number;
  scaleFactor: number;
  seed: number;
  /** Identifies a contiguous text line/ribbon so names start cleanly */
  ribbonId: number;
  /** 0 = start with AVINAASH, 1 = start with AYUSHI */
  ribbonParity: 0 | 1;
}

export class SurfaceSampler {
  private readonly rng: SeededRandom;
  private nextRibbonId = 0;

  constructor(seed: number = TYPOGRAPHY_CONFIG.seed) {
    this.rng = new SeededRandom(seed);
  }

  sampleBouquet(density: DensitySettings): SamplePoint[] {
    this.nextRibbonId = 0;
    const samples: SamplePoint[] = [];
    this.sampleRoses(density, samples);
    this.sampleStems(density, samples);
    this.sampleLeaves(density, samples);
    return samples;
  }

  sampleSingleTestPetal(
    worldMatrix: THREE.Matrix4,
    density: DensitySettings
  ): SamplePoint[] {
    this.nextRibbonId = 0;
    const out: SamplePoint[] = [];
    const outerLayer = PETAL_LAYERS[PETAL_LAYERS.length - 1];
    const params = buildPetalParams(outerLayer, 0, 0, 0, 0);
    const normalMatrix = new THREE.Matrix3().getNormalMatrix(worldMatrix);
    this.samplePetalSurface(params, worldMatrix, normalMatrix, 0, true, density, out);
    return out;
  }

  private sampleRoses(density: DensitySettings, out: SamplePoint[]): void {
    const GOLDEN_ANGLE = 2.3999;

    for (let rIdx = 0; rIdx < BOUQUET_LAYOUT.length; rIdx++) {
      const roseCfg = BOUQUET_LAYOUT[rIdx];
      const isCentral = roseCfg.id === 'rose-center';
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

      let spiralAccum = 0;

      for (let layerIdx = 0; layerIdx < PETAL_LAYERS.length; layerIdx++) {
        const layer = PETAL_LAYERS[layerIdx];
        const angleStep = (Math.PI * 2) / layer.count;
        spiralAccum += GOLDEN_ANGLE + layer.spiralOffset;

        // PETAL_LAYERS order: 0=inner, 1&2=middle, 3=outer
        let category = 1;
        if (layerIdx === 0) category = 2; // Inner
        else if (layerIdx === 1 || layerIdx === 2) category = 1; // Middle
        else category = 0; // Outer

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

          this.samplePetalSurface(params, worldMatrix, normalMatrix, category, isCentral, density, out);
        }
      }

      this.sampleRoseCenter(roseMatrix, isCentral, roseRng, out);
    }
  }

  private samplePetalSurface(
    params: PetalParams,
    worldMatrix: THREE.Matrix4,
    normalMatrix: THREE.Matrix3,
    category: number,
    isCentral: boolean,
    density: DensitySettings,
    out: SamplePoint[]
  ): void {
    const stepU = density.stepU * (category === 2 ? 0.85 : 1.0);
    const stepV = density.stepV;
    let rowIdx = 0;

    for (let u = 0.20; u <= 0.90; u += stepU) {
      const wu = this.widthEnvelope(u);
      if (wu < 0.10) continue;

      const vHalf = Math.min(0.44, 0.44 * wu);
      const vStart = 0.5 - vHalf;
      const vEnd = 0.5 + vHalf;

      // Alternate lead name per row (u) so both AVINAASH & AYUSHI appear on every petal
      const outerParity = (rowIdx % 2) as 0 | 1;
      const innerParity = ((rowIdx + 1) % 2) as 0 | 1;
      rowIdx++;

      // Outer (+Z) face ribbon
      const outerRibbon = this.nextRibbonId++;
      for (let v = vStart; v <= vEnd; v += stepV) {
        const local = this.evaluatePetal(u, v, params, 1);
        this.pushPetalSample(local, worldMatrix, normalMatrix, category, isCentral, outerRibbon, outerParity, out);
      }

      // Inner (-Z) face ribbon (v descending so text reads left-to-right from inside)
      const innerRibbon = this.nextRibbonId++;
      for (let v = vEnd; v >= vStart; v -= stepV) {
        const local = this.evaluatePetal(u, v, params, -1);
        this.pushPetalSample(local, worldMatrix, normalMatrix, category, isCentral, innerRibbon, innerParity, out);
      }
    }
  }

  private pushPetalSample(
    local: { pos: THREE.Vector3; normal: THREE.Vector3; tangent: THREE.Vector3; bitangent: THREE.Vector3 },
    worldMatrix: THREE.Matrix4,
    normalMatrix: THREE.Matrix3,
    category: number,
    isCentral: boolean,
    ribbonId: number,
    ribbonParity: 0 | 1,
    out: SamplePoint[]
  ): void {
    const worldPos = local.pos.clone().applyMatrix4(worldMatrix);
    const worldNorm = local.normal.clone().applyMatrix3(normalMatrix).normalize();
    const worldTan = local.tangent.clone().applyMatrix3(normalMatrix).normalize();
    const worldBi = local.bitangent.clone().applyMatrix3(normalMatrix).normalize();

    worldPos.addScaledVector(worldNorm, TYPOGRAPHY_CONFIG.surfaceOffset);

    let scaleFactor = isCentral ? 1.06 : 0.94;
    if (category === 0) scaleFactor *= 1.08;
    else if (category === 2) scaleFactor *= 0.90;

    out.push({
      position: worldPos,
      normal: worldNorm,
      tangent: worldTan,
      bitangent: worldBi,
      surfaceCategory: category,
      scaleFactor,
      seed: this.rng.next(),
      ribbonId,
      ribbonParity,
    });
  }

  private sampleRoseCenter(
    roseMatrix: THREE.Matrix4,
    isCentral: boolean,
    rng: SeededRandom,
    out: SamplePoint[]
  ): void {
    const normalMatrix = new THREE.Matrix3().getNormalMatrix(roseMatrix);
    const r = ROSE_CENTRE.radius * 1.15;
    const h = ROSE_CENTRE.height + 0.04;

    const count = isCentral ? 140 : 96;
    const GOLDEN = 2.3999;
    const ribbonId = this.nextRibbonId++;

    for (let i = 0; i < count; i++) {
      const t = i / count;
      const phi = 0.14 + t * 0.45 * Math.PI;
      const theta = i * GOLDEN;

      const localPos = new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        h + r * Math.cos(phi) * 0.65,
        r * Math.sin(phi) * Math.sin(theta)
      );

      const localNorm = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta),
        Math.cos(phi),
        Math.sin(phi) * Math.sin(theta)
      ).normalize();

      const localTan = new THREE.Vector3(-Math.sin(theta), 0, Math.cos(theta)).normalize();
      const localBi = new THREE.Vector3().crossVectors(localNorm, localTan).normalize();

      const worldPos = localPos.applyMatrix4(roseMatrix);
      const worldNorm = localNorm.applyMatrix3(normalMatrix).normalize();
      const worldTan = localTan.applyMatrix3(normalMatrix).normalize();
      const worldBi = localBi.applyMatrix3(normalMatrix).normalize();

      worldPos.addScaledVector(worldNorm, TYPOGRAPHY_CONFIG.surfaceOffset);

      out.push({
        position: worldPos,
        normal: worldNorm,
        tangent: worldTan,
        bitangent: worldBi,
        surfaceCategory: 3, // Flower Center
        scaleFactor: isCentral ? 0.85 : 0.72,
        seed: rng.next(),
        ribbonId,
        ribbonParity: (i % 2) as 0 | 1,
      });
    }
  }

  /**
   * Sample all 3 curved stems longitudinally so complete names (AVINAASH AYUSHI)
   * flow upward along each stem's curvature.
   */
  private sampleStems(density: DensitySettings, out: SamplePoint[]): void {
    for (const cfg of STEM_CONFIGS) {
      const stemResult = createStemGeometry(cfg);
      const curve = stemResult.curve;
      const radius = cfg.radius;
      stemResult.geometry.dispose();
      stemResult.material.dispose();

      const stepT = density.stemStepT;
      const numAngles = density.stemAngles;

      for (let a = 0; a < numAngles; a++) {
        const ribbonId = this.nextRibbonId++;
        const baseTheta = (a / numAngles) * Math.PI * 2;

        // Iterate bottom-to-top (t from 0.94 down to 0.06) so characters spell upward along the stem
        for (let t = 0.94; t >= 0.06; t -= stepT) {
          const pt = curve.getPoint(t);
          const upAlongStem = curve.getTangent(t).negate().normalize();

          const ref = new THREE.Vector3(0, 0, 1);
          if (Math.abs(upAlongStem.dot(ref)) > 0.92) {
            ref.set(1, 0, 0);
          }
          const binormal = new THREE.Vector3().crossVectors(upAlongStem, ref).normalize();
          const normal0 = new THREE.Vector3().crossVectors(binormal, upAlongStem).normalize();

          const theta = baseTheta + (1 - t) * 1.2;
          const radial = normal0
            .clone()
            .multiplyScalar(Math.cos(theta))
            .addScaledVector(binormal, Math.sin(theta))
            .normalize();

          const pos = pt.clone().addScaledVector(radial, radius + TYPOGRAPHY_CONFIG.surfaceOffset * 1.2);

          // Longitudinal text orientation: tangent = upAlongStem (word flows upward along stem),
          // bitangent = radial × upAlongStem so T × B = N (right-handed).
          const charUp = new THREE.Vector3().crossVectors(radial, upAlongStem).normalize();

          out.push({
            position: pos,
            normal: radial,
            tangent: upAlongStem,
            bitangent: charUp,
            surfaceCategory: 5, // Stem
            scaleFactor: 0.95,
            seed: this.rng.next(),
            ribbonId,
            ribbonParity: (a % 2) as 0 | 1,
          });
        }
      }
    }
  }

  /**
   * Sample the 7 leaves positioned along the stems.
   * Characters flow longitudinally along the leaf length (base -> tip) so whole names fit cleanly.
   */
  private sampleLeaves(density: DensitySettings, out: SamplePoint[]): void {
    const curveMap = new Map<string, THREE.CatmullRomCurve3>();
    for (const scfg of STEM_CONFIGS) {
      const res = createStemGeometry(scfg);
      curveMap.set(scfg.roseId, res.curve);
      res.geometry.dispose();
      res.material.dispose();
    }

    for (const lcfg of LEAF_CONFIGS) {
      const curve = curveMap.get(lcfg.stemId);
      if (!curve) continue;

      const leafRng = new SeededRandom(lcfg.seed);
      const dishDepth = 0.055 + leafRng.next() * 0.025;
      const ridgeH = 0.030 + leafRng.next() * 0.010;
      const undAmp = 0.012 + leafRng.next() * 0.008;

      const attachPoint = curve.getPoint(lcfg.stemT);
      const tangent = curve.getTangent(lcfg.stemT).normalize();

      const up = new THREE.Vector3(0, 1, 0);
      if (Math.abs(tangent.dot(up)) > 0.95) up.set(1, 0, 0);
      const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
      const leafForward = new THREE.Vector3().crossVectors(right, tangent).normalize();

      const azimuthQuat = new THREE.Quaternion().setFromAxisAngle(tangent, lcfg.azimuth);
      const tiltAxis = right.clone().applyQuaternion(azimuthQuat);
      const tiltQuat = new THREE.Quaternion().setFromAxisAngle(tiltAxis, lcfg.tilt);

      const alignQuat = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        leafForward
      );
      const finalQuat = new THREE.Quaternion().multiplyQuaternions(tiltQuat, alignQuat);
      finalQuat.premultiply(azimuthQuat);

      const leafMatrix = new THREE.Matrix4().compose(
        attachPoint,
        finalQuat,
        new THREE.Vector3(1, 1, 1)
      );
      const normalMatrix = new THREE.Matrix3().getNormalMatrix(leafMatrix);

      // Iterate strips across v, and run each ribbon longitudinally along u (base -> tip)
      for (const faceSign of [1, -1] as const) {
        for (let v = 0.22; v <= 0.78; v += density.leafStepV) {
          const ribbonId = this.nextRibbonId++;
          for (let u = 0.14; u <= 0.88; u += density.leafStepU) {
            const wu = Math.sin(Math.pow(u, 0.65) * Math.PI) * Math.pow(1 - u, 0.4);
            if (wu < 0.15) continue;

            // Clamp v softly inward near base/tip so letters stay inside leaf silhouette
            const vClamped = 0.5 + (v - 0.5) * Math.min(1.0, wu * 1.15);
            const local = this.evaluateLeaf(u, vClamped, lcfg.length, lcfg.maxWidth, dishDepth, ridgeH, undAmp, faceSign);

            const worldPos = local.pos.applyMatrix4(leafMatrix);
            const worldNorm = local.normal.applyMatrix3(normalMatrix).normalize();
            const worldTan = local.tangent.applyMatrix3(normalMatrix).normalize();
            const worldBi = local.bitangent.applyMatrix3(normalMatrix).normalize();

            worldPos.addScaledVector(worldNorm, TYPOGRAPHY_CONFIG.surfaceOffset * 1.35);

            out.push({
              position: worldPos,
              normal: worldNorm,
              tangent: worldTan,
              bitangent: worldBi,
              surfaceCategory: 4, // Leaf
              scaleFactor: 0.92,
              seed: leafRng.next(),
              ribbonId,
              ribbonParity: (ribbonId % 2) as 0 | 1,
            });
          }
        }
      }
    }
  }

  // ── Helper Math ──────────────────────────────────────────

  private widthEnvelope(u: number): number {
    const peak = PETAL_BASE.widthPeakU;
    if (u <= peak) {
      const t = u / peak;
      return Math.pow(Math.sin(t * Math.PI * 0.5), 0.7);
    } else {
      const t = (u - peak) / (1 - peak);
      return 1 - Math.pow(t, 1.0 / PETAL_BASE.tipSharpness) * 0.95;
    }
  }

  private evalPetalPoint(u: number, v: number, params: PetalParams, faceSign: 1 | -1): THREE.Vector3 {
    const wu = this.widthEnvelope(u);
    const halfW = wu * params.maxWidth * 0.5;

    const x = (v - 0.5) * 2 * halfW;
    const yBase = u * params.length;
    const yCup = Math.sin(u * Math.PI) * params.cupDepth;

    const centered = (v - 0.5) * 2;
    const zBowl = -(1 - centered * centered) * params.transverseCurve;
    const edgeFactor = Math.abs(v - 0.5) * 2;
    const lengthFactor = Math.sin(u * Math.PI);
    const zCurl = edgeFactor * edgeFactor * lengthFactor * params.edgeCurl;
    const zLean = -u * params.backLean * params.length * 0.5;

    const y = yBase + yCup;
    const z = zBowl - zCurl + zLean + faceSign * params.thickness * 0.4;
    return new THREE.Vector3(x, y, z);
  }

  private evaluatePetal(
    u: number,
    v: number,
    params: PetalParams,
    faceSign: 1 | -1
  ): {
    pos: THREE.Vector3;
    normal: THREE.Vector3;
    tangent: THREE.Vector3;
    bitangent: THREE.Vector3;
  } {
    const pos = this.evalPetalPoint(u, v, params, faceSign);
    const eps = 0.015;

    const pU0 = this.evalPetalPoint(Math.max(0, u - eps), v, params, faceSign);
    const pU1 = this.evalPetalPoint(Math.min(1, u + eps), v, params, faceSign);
    const bitangent = pU1.sub(pU0).normalize();

    const pV0 = this.evalPetalPoint(u, Math.max(0, v - eps), params, faceSign);
    const pV1 = this.evalPetalPoint(u, Math.min(1, v + eps), params, faceSign);
    const tangent = pV1.sub(pV0).normalize();

    if (faceSign < 0) {
      tangent.negate();
    }

    const normal = new THREE.Vector3().crossVectors(tangent, bitangent).normalize();
    return { pos, normal, tangent, bitangent };
  }

  private evalLeafPoint(
    u: number,
    v: number,
    length: number,
    maxWidth: number,
    dishDepth: number,
    ridgeH: number,
    undAmp: number,
    faceSign: 1 | -1
  ): THREE.Vector3 {
    const wu = Math.sin(Math.pow(u, 0.65) * Math.PI) * Math.pow(1 - u, 0.4);
    const halfW = wu * maxWidth * 0.5;
    const x = (v - 0.5) * 2 * halfW;
    const y = u * length;
    const c = (v - 0.5) * 2;
    const zDish = -(1 - c * c) * dishDepth;
    const ridgeFalloff = 1 - Math.abs(v - 0.5) * 2;
    const zRidge = ridgeFalloff * ridgeFalloff * Math.sin(u * Math.PI) * ridgeH;
    const edge = Math.abs(v - 0.5) * 2;
    const zUnd = edge * Math.sin(u * Math.PI * 3) * undAmp;
    const z = zDish + zRidge + zUnd + faceSign * 0.012;
    return new THREE.Vector3(x, y, z);
  }

  private evaluateLeaf(
    u: number,
    v: number,
    length: number,
    maxWidth: number,
    dishDepth: number,
    ridgeH: number,
    undAmp: number,
    faceSign: 1 | -1
  ): {
    pos: THREE.Vector3;
    normal: THREE.Vector3;
    tangent: THREE.Vector3;
    bitangent: THREE.Vector3;
  } {
    const pos = this.evalLeafPoint(u, v, length, maxWidth, dishDepth, ridgeH, undAmp, faceSign);
    const eps = 0.015;

    // Longitudinal tangent along leaf length (+Y) so full names fit cleanly on every leaf
    const pU0 = this.evalLeafPoint(Math.max(0, u - eps), v, length, maxWidth, dishDepth, ridgeH, undAmp, faceSign);
    const pU1 = this.evalLeafPoint(Math.min(1, u + eps), v, length, maxWidth, dishDepth, ridgeH, undAmp, faceSign);
    const dU = pU1.sub(pU0).normalize();

    const pV0 = this.evalLeafPoint(u, Math.max(0, v - eps), length, maxWidth, dishDepth, ridgeH, undAmp, faceSign);
    const pV1 = this.evalLeafPoint(u, Math.min(1, v + eps), length, maxWidth, dishDepth, ridgeH, undAmp, faceSign);
    const dV = pV1.sub(pV0).normalize();

    // Surface normal points +Z on top (dV × dU), -Z on underside
    const normal = new THREE.Vector3().crossVectors(dV, dU).normalize();
    if (faceSign < 0) normal.negate();

    // Text tangent runs along length dU; bitangent = normal × tangent (so T × B = N)
    const tangent = dU.clone();
    const bitangent = new THREE.Vector3().crossVectors(normal, tangent).normalize();

    return { pos, normal, tangent, bitangent };
  }
}
