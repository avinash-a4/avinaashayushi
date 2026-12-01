/**
 * BotanicalShapeGuide.ts — Invisible mathematical shape guides for the bouquet.
 *
 * Uses the exact Phase 2 parametric definitions (PETAL_BASE, PETAL_LAYERS,
 * BOUQUET_LAYOUT, ROSE_CENTRE, STEM_CONFIGS, LEAF_CONFIGS) solely as spatial
 * manifolds to place typographic elements. Generates zero visible geometry.
 */
import * as THREE from 'three';
import {
  PETAL_BASE,
  STEM_CONFIGS,
  LEAF_CONFIGS,
} from '../../geometry/roses/RoseConfig';
import type { PetalParams } from '../../geometry/roses/PetalGeometry';
import type { LeafConfig } from '../../geometry/roses/RoseConfig';
import { SeededRandom } from '../../utils/SeededRandom';

export interface SurfaceFrame {
  position: THREE.Vector3;
  normal: THREE.Vector3;
  tangent: THREE.Vector3;
  bitangent: THREE.Vector3;
}

export interface LeafGuide {
  config: LeafConfig;
  matrix: THREE.Matrix4;
  normalMatrix: THREE.Matrix3;
  dishDepth: number;
  ridgeHeight: number;
  undulationAmp: number;
}

export class BotanicalShapeGuide {
  /**
   * Petal width envelope in [0, 1] matching Phase 2's parametric petal profile.
   */
  static petalWidthEnvelope(u: number): number {
    const peak = PETAL_BASE.widthPeakU;
    if (u <= peak) {
      const t = Math.max(0, u / peak);
      return Math.pow(Math.sin(t * Math.PI * 0.5), 0.7);
    }
    const t = Math.min(1, (u - peak) / (1 - peak));
    return Math.max(0, 1 - Math.pow(t, 1.0 / PETAL_BASE.tipSharpness) * 0.95);
  }

  /**
   * Evaluate local 3D point on a parametric petal manifold.
   */
  static evalPetalPoint(
    u: number,
    v: number,
    params: PetalParams,
    halfThicknessOffset: number
  ): THREE.Vector3 {
    const wu = this.petalWidthEnvelope(u);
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
    const z = zBowl - zCurl + zLean + halfThicknessOffset;
    return new THREE.Vector3(x, y, z);
  }

  /**
   * Evaluate full orthonormal tangent frame (tangent, bitangent, normal) on a petal.
   * For faceSign === 1 (+Z outer), text advances along +v.
   * For faceSign === -1 (-Z inner), text advances along -v so it reads left-to-right from inside.
   */
  static evalPetalFrame(
    u: number,
    v: number,
    params: PetalParams,
    faceSign: 1 | -1,
    halfThickness: number
  ): SurfaceFrame {
    const offset = faceSign * halfThickness;
    const pos = this.evalPetalPoint(u, v, params, offset);
    const eps = 0.012;

    const pU0 = this.evalPetalPoint(Math.max(0, u - eps), v, params, offset);
    const pU1 = this.evalPetalPoint(Math.min(1, u + eps), v, params, offset);
    const bitangent = pU1.sub(pU0).normalize();

    const pV0 = this.evalPetalPoint(u, Math.max(0, v - eps), params, offset);
    const pV1 = this.evalPetalPoint(u, Math.min(1, v + eps), params, offset);
    const tangent = pV1.sub(pV0).normalize();

    if (faceSign < 0) {
      tangent.negate();
    }

    const normal = new THREE.Vector3().crossVectors(tangent, bitangent).normalize();
    return { position: pos, normal, tangent, bitangent };
  }

  /**
   * Approximate arc width of a petal slice at normalized height u.
   */
  static evalPetalSliceArcWidth(u: number, params: PetalParams): number {
    const steps = 8;
    let arc = 0;
    let prev = this.evalPetalPoint(u, 0.04, params, 0);
    for (let i = 1; i <= steps; i++) {
      const v = 0.04 + (0.92 * i) / steps;
      const curr = this.evalPetalPoint(u, v, params, 0);
      arc += curr.distanceTo(prev);
      prev = curr;
    }
    return arc;
  }

  /**
   * Build Catmull-Rom spline curves from STEM_CONFIGS without creating Three.js tube meshes.
   */
  static buildStemCurveMap(): Map<string, { curve: THREE.CatmullRomCurve3; radius: number }> {
    const map = new Map<string, { curve: THREE.CatmullRomCurve3; radius: number }>();
    for (const cfg of STEM_CONFIGS) {
      const points = cfg.points.map((p) => new THREE.Vector3(p.x, p.y, p.z));
      const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.5);
      map.set(cfg.roseId, { curve, radius: cfg.radius });
    }
    return map;
  }

  /**
   * Lanceolate leaf width envelope in [0, 1].
   */
  static leafWidthEnvelope(u: number): number {
    return Math.sin(Math.pow(Math.max(0, Math.min(1, u)), 0.65) * Math.PI) *
      Math.pow(Math.max(0, 1 - u), 0.4);
  }

  /**
   * Compute attachment transform guides for all configured leaves.
   */
  static buildLeafGuides(
    stemMap: Map<string, { curve: THREE.CatmullRomCurve3; radius: number }>
  ): LeafGuide[] {
    const guides: LeafGuide[] = [];
    for (const lcfg of LEAF_CONFIGS) {
      const stemEntry = stemMap.get(lcfg.stemId);
      if (!stemEntry) continue;

      const rng = new SeededRandom(lcfg.seed);
      const dishDepth = 0.055 + rng.next() * 0.025;
      const ridgeHeight = 0.030 + rng.next() * 0.010;
      const undulationAmp = 0.012 + rng.next() * 0.008;

      const attachPoint = stemEntry.curve.getPoint(lcfg.stemT);
      const tangent = stemEntry.curve.getTangent(lcfg.stemT).normalize();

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

      const matrix = new THREE.Matrix4().compose(attachPoint, finalQuat, new THREE.Vector3(1, 1, 1));
      const normalMatrix = new THREE.Matrix3().getNormalMatrix(matrix);

      guides.push({
        config: lcfg,
        matrix,
        normalMatrix,
        dishDepth,
        ridgeHeight,
        undulationAmp,
      });
    }
    return guides;
  }

  /**
   * Evaluate local 3D point on a leaf blade.
   */
  static evalLeafPoint(
    u: number,
    v: number,
    guide: LeafGuide,
    halfThicknessOffset: number
  ): THREE.Vector3 {
    const wu = this.leafWidthEnvelope(u);
    const halfW = wu * guide.config.maxWidth * 0.5;
    const x = (v - 0.5) * 2 * halfW;
    const y = u * guide.config.length;

    const c = (v - 0.5) * 2;
    const zDish = -(1 - c * c) * guide.dishDepth;
    const ridgeFalloff = 1 - Math.abs(v - 0.5) * 2;
    const zRidge = ridgeFalloff * ridgeFalloff * Math.sin(u * Math.PI) * guide.ridgeHeight;
    const edge = Math.abs(v - 0.5) * 2;
    const zUnd = edge * Math.sin(u * Math.PI * 3) * guide.undulationAmp;

    return new THREE.Vector3(x, y, zDish + zRidge + zUnd + halfThicknessOffset);
  }

  /**
   * Evaluate leaf tangent frame where text flows longitudinally from stem base (u=0) to tip (u=1).
   */
  static evalLeafFrame(
    u: number,
    v: number,
    guide: LeafGuide,
    faceSign: 1 | -1,
    halfThickness: number
  ): SurfaceFrame {
    const offset = faceSign * halfThickness;
    const pos = this.evalLeafPoint(u, v, guide, offset);
    const eps = 0.012;

    const pU0 = this.evalLeafPoint(Math.max(0, u - eps), v, guide, offset);
    const pU1 = this.evalLeafPoint(Math.min(1, u + eps), v, guide, offset);
    const dU = pU1.sub(pU0).normalize();

    const pV0 = this.evalLeafPoint(u, Math.max(0, v - eps), guide, offset);
    const pV1 = this.evalLeafPoint(u, Math.min(1, v + eps), guide, offset);
    const dV = pV1.sub(pV0).normalize();

    const normal = new THREE.Vector3().crossVectors(dV, dU).normalize();
    if (faceSign < 0) normal.negate();

    const tangent = dU.clone();
    const bitangent = new THREE.Vector3().crossVectors(normal, tangent).normalize();

    return { position: pos, normal, tangent, bitangent };
  }
}
