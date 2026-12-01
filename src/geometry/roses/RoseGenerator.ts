/**
 * RoseGenerator.ts — Assembles a complete single rose from its parts:
 *   1. Petal distribution (all layers)
 *   2. Rose centre (dome + micro-petals)
 *
 * Returns a THREE.Group and a dispose() function.
 */
import * as THREE from 'three';
import { buildPetalDistribution } from './PetalDistribution';
import { buildRoseCenter } from './RoseCenter';

export interface RoseAsset {
  group: THREE.Group;
  dispose(): void;
}

export function buildRose(seed: number): RoseAsset {
  const group = new THREE.Group();

  // All geometry/material references for lifecycle management
  const allGeometries: THREE.BufferGeometry[] = [];
  const allMaterials: THREE.Material[] = [];

  // ── Petals ────────────────────────────────────────────────
  const petalResult = buildPetalDistribution(seed);
  allGeometries.push(...petalResult.geometries);
  allMaterials.push(...petalResult.materials);
  group.add(petalResult.group);

  // ── Centre ────────────────────────────────────────────────
  const centreResult = buildRoseCenter(seed);
  allGeometries.push(...centreResult.geometries);
  allMaterials.push(...centreResult.materials);
  group.add(centreResult.group);

  function dispose(): void {
    allGeometries.forEach((g) => g.dispose());
    allMaterials.forEach((m) => m.dispose());
  }

  return { group, dispose };
}
