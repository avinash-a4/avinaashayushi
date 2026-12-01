/**
 * StemGenerator.ts — Builds all stems from STEM_CONFIGS.
 *
 * Returns a Group containing all stem meshes and a dispose fn.
 * Also exposes each stem's curve for leaf placement queries.
 */
import * as THREE from 'three';
import { STEM_CONFIGS } from '../roses/RoseConfig';
import { createStemGeometry } from './StemGeometry';

export interface StemAsset {
  group: THREE.Group;
  /** Access curve by stem roseId — used by LeafGenerator */
  curves: Map<string, THREE.CatmullRomCurve3>;
  dispose(): void;
}

export function buildStems(): StemAsset {
  const group = new THREE.Group();
  const curves = new Map<string, THREE.CatmullRomCurve3>();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  for (const cfg of STEM_CONFIGS) {
    const result = createStemGeometry(cfg);
    group.add(result.mesh);
    curves.set(cfg.roseId, result.curve);
    geometries.push(result.geometry);
    materials.push(result.material);
  }

  function dispose(): void {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  }

  return { group, curves, dispose };
}
