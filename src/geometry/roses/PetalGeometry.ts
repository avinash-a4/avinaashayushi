/**
 * PetalGeometry.ts — Parametric 3D petal surface.
 *
 * Creates a single rose petal as a custom THREE.BufferGeometry.
 * The surface is defined by two parameters u ∈ [0,1] (length)
 * and v ∈ [0,1] (width) with the following shape functions:
 *
 *   Width profile  W(u) = widthEnvelope(u) × maxWidth
 *   Height profile H(u) = longitudinalCurve(u)
 *   Cup profile    C(v) = transverseCurve(v)
 *   Edge curl      E(v, u) = edgeCurl × v-based offset
 *
 * Both the front face and back face are generated so the petal
 * has real thickness and is visible from behind.
 */
import * as THREE from 'three';
import { PETAL_BASE, ROSE_QUALITY } from './RoseConfig';
import type { PetalLayerConfig } from './RoseConfig';
import { clamp } from '../../utils/MathUtils';

export interface PetalParams {
  length: number;
  maxWidth: number;
  thickness: number;
  cupDepth: number;
  transverseCurve: number;
  tipSharpness: number;
  edgeCurl: number;
  backLean: number;
  /** Small deterministic nudges from the layer's varianceScale */
  lengthVar: number;
  widthVar: number;
  cupVar: number;
  curvatureVar: number;
}

/**
 * Build a single petal's PetalParams by merging PETAL_BASE
 * with a layer config and per-petal variance values.
 */
export function buildPetalParams(
  layer: PetalLayerConfig,
  lengthVar: number,
  widthVar: number,
  cupVar: number,
  curvatureVar: number
): PetalParams {
  return {
    length: PETAL_BASE.length * layer.lengthScale * (1 + lengthVar),
    maxWidth: PETAL_BASE.maxWidth * layer.widthScale * (1 + widthVar),
    thickness: PETAL_BASE.thickness,
    cupDepth: PETAL_BASE.cupDepth * layer.cupScale * (1 + cupVar),
    transverseCurve: PETAL_BASE.transverseCurve * (1 + curvatureVar * 0.5),
    tipSharpness: PETAL_BASE.tipSharpness,
    edgeCurl: PETAL_BASE.edgeCurl,
    backLean: PETAL_BASE.backLean,
    lengthVar,
    widthVar,
    cupVar,
    curvatureVar,
  };
}

/**
 * Width envelope: 0 at base, rises to 1 at widthPeakU, then narrows.
 * Uses a smooth blend of sin curves for organic shape.
 */
function widthEnvelope(u: number): number {
  const peak = PETAL_BASE.widthPeakU;
  if (u <= peak) {
    // Rising phase — slightly concave rise
    const t = u / peak;
    return Math.pow(Math.sin(t * Math.PI * 0.5), 0.7);
  } else {
    // Falling phase to tip — controlled narrowing
    const t = (u - peak) / (1 - peak);
    return 1 - Math.pow(t, 1.0 / PETAL_BASE.tipSharpness) * 0.95;
  }
}

/**
 * Longitudinal curvature — raises the petal midpoint relative to base/tip.
 * Returns a y-offset scaled to the petal's cup depth.
 */
function longitudinalCup(u: number, cupDepth: number): number {
  // Smooth arch; maximum at u ≈ 0.45
  return Math.sin(u * Math.PI) * cupDepth;
}

/**
 * Transverse bowl curvature — sinks the centre of the petal relative
 * to the edges, giving a concave inner surface.
 * v = 0 or 1 → edge, v = 0.5 → deepest point.
 */
function transverseBowl(v: number, transverseCurve: number): number {
  // Parabolic bowl deepest at v=0.5
  const centered = (v - 0.5) * 2; // [-1 .. 1]
  return -(1 - centered * centered) * transverseCurve;
}

/**
 * Edge curl — adds inward curvature to the left/right edges.
 * Near-zero at the petal base and tip; maximum at mid-length.
 */
function edgeCurlOffset(v: number, u: number, edgeCurl: number): number {
  const edgeFactor = Math.abs(v - 0.5) * 2; // 0=centre, 1=edge
  const lengthFactor = Math.sin(u * Math.PI);
  return edgeFactor * edgeFactor * lengthFactor * edgeCurl;
}

/**
 * Generate one petal's BufferGeometry.
 * The petal lies in the XY plane at construction time;
 * callers rotate and position it via the parent Group.
 *
 * Front face: z > 0  (inner/concave surface faces +z)
 * Back face:  z < 0  (outer/convex surface)
 */
export function createPetalGeometry(params: PetalParams): THREE.BufferGeometry {
  const segU = ROSE_QUALITY.petalSegmentsU;
  const segV = ROSE_QUALITY.petalSegmentsV;
  const nU = segU + 1;
  const nV = segV + 1;
  const totalVerts = nU * nV * 2; // × 2 for front + back shell

  const positions = new Float32Array(totalVerts * 3);
  const normals   = new Float32Array(totalVerts * 3);
  const uvs       = new Float32Array(totalVerts * 2);

  // ── Sample surface at each grid point ────────────────────
  // Front shell: index 0 .. nU*nV-1
  // Back shell:  index nU*nV .. 2*nU*nV-1
  for (let iu = 0; iu < nU; iu++) {
    const u = iu / segU;
    const wu = widthEnvelope(u);
    const halfW = wu * params.maxWidth * 0.5;
    const yBase = u * params.length;

    for (let iv = 0; iv < nV; iv++) {
      const v = iv / segV;
      // Lateral position: symmetric about the centre line
      const x = (v - 0.5) * 2 * halfW;

      // Longitudinal elevation
      const yCup = longitudinalCup(u, params.cupDepth);
      // Transverse bowl (z-direction for inner cup)
      const zBowl = transverseBowl(v, params.transverseCurve);
      // Edge curl (pulls edges inward in z)
      const zCurl = edgeCurlOffset(v, u, params.edgeCurl);
      // Slight backward lean of the petal
      const zLean = -u * params.backLean * params.length * 0.5;

      const y = yBase + yCup;
      const z = zBowl - zCurl + zLean;

      const frontIdx = (iu * nV + iv);
      const backIdx  = nU * nV + frontIdx;

      // Front face (inner, concave) — slight thickness offset toward +z
      positions[frontIdx * 3 + 0] = x;
      positions[frontIdx * 3 + 1] = y;
      positions[frontIdx * 3 + 2] = z + params.thickness * 0.4;

      // Back face — offset toward -z
      positions[backIdx * 3 + 0] = x;
      positions[backIdx * 3 + 1] = y;
      positions[backIdx * 3 + 2] = z - params.thickness * 0.4;

      // UV
      uvs[frontIdx * 2 + 0] = u;
      uvs[frontIdx * 2 + 1] = v;
      uvs[backIdx  * 2 + 0] = u;
      uvs[backIdx  * 2 + 1] = 1 - v;
    }
  }

  // ── Compute normals analytically ──────────────────────────
  // For each grid point, approximate normal from finite differences
  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();
  const tmpN = new THREE.Vector3();

  function getPos(shell: number, iu: number, iv: number, out: THREE.Vector3): void {
    const base = (shell * nU * nV + clamp(iu, 0, segU) * nV + clamp(iv, 0, segV)) * 3;
    out.set(positions[base], positions[base + 1], positions[base + 2]);
  }

  for (let iu = 0; iu < nU; iu++) {
    for (let iv = 0; iv < nV; iv++) {
      const fIdx = iu * nV + iv;

      // Front: dv × du points toward +Z (matching shell 0 at +thickness*0.4)
      getPos(0, iu - 1, iv, tmpA);
      getPos(0, iu + 1, iv, tmpB);
      const du = tmpB.clone().sub(tmpA);

      getPos(0, iu, iv - 1, tmpA);
      getPos(0, iu, iv + 1, tmpB);
      const dv = tmpB.clone().sub(tmpA);

      tmpN.crossVectors(dv, du).normalize();
      normals[fIdx * 3 + 0] = tmpN.x;
      normals[fIdx * 3 + 1] = tmpN.y;
      normals[fIdx * 3 + 2] = tmpN.z;

      // Back — flipped normal pointing toward -Z (matching shell 1 at -thickness*0.4)
      const bIdx = nU * nV + fIdx;
      normals[bIdx * 3 + 0] = -tmpN.x;
      normals[bIdx * 3 + 1] = -tmpN.y;
      normals[bIdx * 3 + 2] = -tmpN.z;
    }
  }

  // ── Build indices ─────────────────────────────────────────
  // Front face (+Z): CCW winding when viewed from +Z -> (a, d, b) and (b, d, c)
  // Back face  (-Z): CCW winding when viewed from -Z -> (a, b, d) and (b, c, d)
  const triCount = segU * segV * 2 * 2;   // × 2 faces, × 2 triangles per quad
  const indices = new Uint32Array(triCount * 3);
  let idx = 0;

  for (let shell = 0; shell < 2; shell++) {
    const off = shell * nU * nV;
    for (let iu = 0; iu < segU; iu++) {
      for (let iv = 0; iv < segV; iv++) {
        const a = off + iu * nV + iv;
        const b = off + (iu + 1) * nV + iv;
        const c = off + (iu + 1) * nV + (iv + 1);
        const d = off + iu * nV + (iv + 1);

        if (shell === 0) {
          // Front (+Z) — CCW from +Z
          indices[idx++] = a; indices[idx++] = d; indices[idx++] = b;
          indices[idx++] = b; indices[idx++] = d; indices[idx++] = c;
        } else {
          // Back (-Z) — CCW from -Z
          indices[idx++] = a; indices[idx++] = b; indices[idx++] = d;
          indices[idx++] = b; indices[idx++] = c; indices[idx++] = d;
        }
      }
    }
  }

  // ── Assemble geometry ─────────────────────────────────────
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal',   new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv',       new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeBoundingSphere();

  return geo;
}
