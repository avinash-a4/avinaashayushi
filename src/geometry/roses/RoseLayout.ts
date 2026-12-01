/**
 * RoseLayout.ts — Bouquet composer.
 *
 * Creates all three rose instances, positions them according
 * to BOUQUET_LAYOUT, and returns a single Group and dispose fn.
 *
 * Also activates the Phase 2 rose light on the Lighting system.
 */
import * as THREE from 'three';
import { BOUQUET_LAYOUT } from './RoseConfig';
import { buildRose } from './RoseGenerator';
import type { RoseAsset } from './RoseGenerator';

export interface BouquetAsset {
  group: THREE.Group;
  dispose(): void;
  /** Map from rose id → rose group for future per-rose manipulation */
  roseGroups: Map<string, THREE.Group>;
}

export function buildBouquet(): BouquetAsset {
  const bouquetGroup = new THREE.Group();
  const disposes: Array<() => void> = [];
  const roseGroups = new Map<string, THREE.Group>();

  for (const cfg of BOUQUET_LAYOUT) {
    const asset: RoseAsset = buildRose(cfg.seed);
    disposes.push(asset.dispose);

    // Apply layout transform
    asset.group.position.set(cfg.position.x, cfg.position.y, cfg.position.z);
    asset.group.rotation.set(cfg.rotation.x, cfg.rotation.y, cfg.rotation.z);
    asset.group.scale.setScalar(cfg.scale);

    bouquetGroup.add(asset.group);
    roseGroups.set(cfg.id, asset.group);
  }

  function dispose(): void {
    disposes.forEach((fn) => fn());
  }

  return { group: bouquetGroup, dispose, roseGroups };
}
