/**
 * BouquetScene.ts — Top-level scene integrator for Phase 2.
 *
 * Assembles the complete bouquet:
 *   • 3 roses (petals + centres)
 *   • 3 curved stems
 *   • 7 leaves
 *
 * Plugs into the existing Application lifecycle:
 *   - constructor adds geometry to scene
 *   - dispose() cleans up all GPU resources
 *
 * Implements Updatable so it can receive per-frame ticks
 * (currently unused but wired for Phase 3+ animations).
 */
import * as THREE from 'three';
import { buildBouquet } from './roses/RoseLayout';
import { buildStems } from './stems/StemGenerator';
import { buildLeaves } from './leaves/LeafGenerator';
import { ROSE_DEBUG } from './roses/RoseConfig';
import type { Updatable } from '../core/RenderLoop';

export class BouquetScene implements Updatable {
  private readonly root: THREE.Group;
  private readonly disposeRoses: () => void;
  private readonly disposeStems: () => void;
  private readonly disposeLeaves: () => void;

  constructor(scene: THREE.Scene) {
    this.root = new THREE.Group();
    this.root.name = 'bouquet-root';

    // ── Roses ─────────────────────────────────────────────
    const bouquet = buildBouquet();
    this.disposeRoses = bouquet.dispose;
    this.root.add(bouquet.group);

    // ── Stems ─────────────────────────────────────────────
    const stems = buildStems();
    this.disposeStems = stems.dispose;
    this.root.add(stems.group);

    // ── Leaves ────────────────────────────────────────────
    const leaves = buildLeaves(stems.curves);
    this.disposeLeaves = leaves.dispose;
    this.root.add(leaves.group);

    // ── Debug helpers (disabled by default) ───────────────
    if (ROSE_DEBUG.showAxes) {
      const axesHelper = new THREE.AxesHelper(2);
      this.root.add(axesHelper);
    }

    scene.add(this.root);
  }

  /** Implements Updatable — available for Phase 3+ animations. */
  update(_deltaTime: number, _elapsedTime: number): void {
    // Placeholder — subtle sway animation can be wired here in Phase 3
  }

  setVisible(visible: boolean): void {
    this.root.visible = visible;
  }

  dispose(): void {
    this.disposeRoses();
    this.disposeStems();
    this.disposeLeaves();
  }
}
