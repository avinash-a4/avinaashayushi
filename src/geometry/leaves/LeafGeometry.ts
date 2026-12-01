/**
 * LeafGeometry.ts — Parametric 3D leaf surface.
 *
 * A leaf is a double-sided curved surface with:
 *   • Lanceolate (lance-shaped) silhouette — narrow base, wide middle, tapered tip
 *   • Slight concave dish curvature across the width
 *   • Subtle central ridge along the length
 *   • Natural edge undulation
 *
 * Parameters u ∈ [0,1] = along the leaf length (base→tip)
 *            v ∈ [0,1] = across the leaf width (left→right)
 */
import * as THREE from 'three';
import type { LeafConfig } from '../roses/RoseConfig';
import { ROSE_QUALITY } from '../roses/RoseConfig';
import { clamp } from '../../utils/MathUtils';

/** Lance-shaped width envelope: 0 at base, peak at u≈0.42, 0 at tip */
function leafWidthEnvelope(u: number): number {
  // Asymmetric: rises quickly, falls slowly
  return Math.sin(Math.pow(u, 0.65) * Math.PI) * Math.pow(1 - u, 0.4);
}

/** Dish curvature across the leaf (z-axis) */
function leafDish(v: number, depth: number): number {
  const c = (v - 0.5) * 2;
  return -(1 - c * c) * depth;
}

/** Central ridge — slight elevation along the midline */
function leafRidge(v: number, u: number, ridgeHeight: number): number {
  const ridgeFalloff = 1 - Math.abs(v - 0.5) * 2;   // 1 at centre, 0 at edge
  return ridgeFalloff * ridgeFalloff * Math.sin(u * Math.PI) * ridgeHeight;
}

/** Subtle edge undulation for organic feel */
function leafEdgeUndulation(v: number, u: number, amplitude: number): number {
  const edge = Math.abs(v - 0.5) * 2;
  return edge * Math.sin(u * Math.PI * 3) * amplitude;
}

export function createLeafGeometry(
  cfg: LeafConfig,
  rng: () => number
): THREE.BufferGeometry {
  const segU = ROSE_QUALITY.leafSegmentsU;
  const segV = ROSE_QUALITY.leafSegmentsV;
  const nU = segU + 1;
  const nV = segV + 1;

  const dishDepth = 0.055 + rng() * 0.025;
  const ridgeH    = 0.030 + rng() * 0.010;
  const undAmp    = 0.012 + rng() * 0.008;

  // Front + back shell
  const totalVerts = nU * nV * 2;
  const positions = new Float32Array(totalVerts * 3);
  const normals   = new Float32Array(totalVerts * 3);
  const uvs       = new Float32Array(totalVerts * 2);

  for (let iu = 0; iu < nU; iu++) {
    const u = iu / segU;
    const wu = leafWidthEnvelope(u);
    const halfW = wu * cfg.maxWidth * 0.5;
    const yBase = u * cfg.length;

    for (let iv = 0; iv < nV; iv++) {
      const v = iv / segV;
      const x = (v - 0.5) * 2 * halfW;
      const y = yBase;
      const z = leafDish(v, dishDepth) + leafRidge(v, u, ridgeH) + leafEdgeUndulation(v, u, undAmp);

      const fIdx = iu * nV + iv;
      const bIdx = nU * nV + fIdx;
      const thickness = 0.012;

      positions[fIdx * 3 + 0] = x;
      positions[fIdx * 3 + 1] = y;
      positions[fIdx * 3 + 2] = z + thickness;

      positions[bIdx * 3 + 0] = x;
      positions[bIdx * 3 + 1] = y;
      positions[bIdx * 3 + 2] = z - thickness;

      uvs[fIdx * 2 + 0] = u; uvs[fIdx * 2 + 1] = v;
      uvs[bIdx * 2 + 0] = u; uvs[bIdx * 2 + 1] = 1 - v;
    }
  }

  // ── Normals via finite differences ───────────────────────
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
      getPos(0, iu - 1, iv, tmpA); getPos(0, iu + 1, iv, tmpB);
      const du = tmpB.clone().sub(tmpA);
      getPos(0, iu, iv - 1, tmpA); getPos(0, iu, iv + 1, tmpB);
      const dv = tmpB.clone().sub(tmpA);
      tmpN.crossVectors(dv, du).normalize();
      normals[fIdx * 3 + 0] = tmpN.x;
      normals[fIdx * 3 + 1] = tmpN.y;
      normals[fIdx * 3 + 2] = tmpN.z;
      const bIdx = nU * nV + fIdx;
      normals[bIdx * 3 + 0] = -tmpN.x;
      normals[bIdx * 3 + 1] = -tmpN.y;
      normals[bIdx * 3 + 2] = -tmpN.z;
    }
  }

  // ── Indices ───────────────────────────────────────────────
  const indices = new Uint32Array(segU * segV * 2 * 2 * 3);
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
          indices[idx++] = a; indices[idx++] = d; indices[idx++] = b;
          indices[idx++] = b; indices[idx++] = d; indices[idx++] = c;
        } else {
          indices[idx++] = a; indices[idx++] = b; indices[idx++] = d;
          indices[idx++] = b; indices[idx++] = c; indices[idx++] = d;
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal',   new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv',       new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeBoundingSphere();
  return geo;
}
