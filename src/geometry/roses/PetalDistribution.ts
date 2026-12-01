/**
 * PetalDistribution.ts — Builds the layered spiral petal arrangement
 * for a single rose flower head.
 *
 * PETAL_LAYERS is ordered from innermost (index 0) to outermost (index 3):
 *   0: Inner layer (tight upright cherry-red petals)
 *   1: Second layer (rich rose-red petals)
 *   2: Middle layer (crimson-red petals)
 *   3: Outer layer (deep crimson expansive petals)
 */
import * as THREE from 'three';
import { PETAL_LAYERS, ROSE_MATERIAL } from './RoseConfig';
import { createPetalGeometry, buildPetalParams } from './PetalGeometry';
import { createSeededRandom } from '../../utils/MathUtils';

/** Colour palette indexed from inner (0) to outer (3), matching PETAL_LAYERS order. */
const LAYER_COLORS: number[] = [
  ROSE_MATERIAL.innerPetalColor,
  ROSE_MATERIAL.midPetalColor2,
  ROSE_MATERIAL.midPetalColor,
  ROSE_MATERIAL.outerPetalColor,
];

/**
 * Create a THREE.Group containing all petals for one rose,
 * with the flower head centred at the Group's local origin.
 *
 * @param seed  Integer seed for deterministic variance
 */
export function buildPetalDistribution(seed: number): {
  group: THREE.Group;
  materials: THREE.MeshStandardMaterial[];
  geometries: THREE.BufferGeometry[];
} {
  const rng = createSeededRandom(seed);
  const group = new THREE.Group();
  const materials: THREE.MeshStandardMaterial[] = [];
  const geometries: THREE.BufferGeometry[] = [];

  const GOLDEN_ANGLE = 2.3999;
  let spiralAccum = 0;

  PETAL_LAYERS.forEach((layer, layerIdx) => {
    const layerColor = LAYER_COLORS[Math.min(layerIdx, LAYER_COLORS.length - 1)];

    const mat = new THREE.MeshStandardMaterial({
      color: layerColor,
      roughness: ROSE_MATERIAL.roughness,
      metalness: ROSE_MATERIAL.metalness,
      side: THREE.FrontSide,
    });
    materials.push(mat);

    const angleStep = (Math.PI * 2) / layer.count;
    spiralAccum += GOLDEN_ANGLE + layer.spiralOffset;

    for (let p = 0; p < layer.count; p++) {
      const vs = layer.varianceScale;
      const lVar = (rng() - 0.5) * 2 * vs;
      const wVar = (rng() - 0.5) * 2 * vs;
      const cVar = (rng() - 0.5) * 2 * vs * 0.6;
      const kVar = (rng() - 0.5) * 2 * vs * 0.5;
      const aVar = (rng() - 0.5) * angleStep * vs * 0.4;

      const params = buildPetalParams(layer, lVar, wVar, cVar, kVar);
      const geo = createPetalGeometry(params);
      geometries.push(geo);

      const mesh = new THREE.Mesh(geo, mat);

      const azimuth = spiralAccum + p * angleStep + aVar;
      const ax = Math.sin(azimuth) * layer.radiusOffset;
      const az = Math.cos(azimuth) * layer.radiusOffset;
      const ay = layer.heightOffset;

      mesh.position.set(ax, ay, az);
      mesh.rotation.order = 'YXZ';
      mesh.rotation.y = azimuth;
      mesh.rotation.x = layer.tiltAngle;

      group.add(mesh);
    }
  });

  return { group, materials, geometries };
}
