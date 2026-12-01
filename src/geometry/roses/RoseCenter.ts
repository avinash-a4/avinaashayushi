/**
 * RoseCenter.ts — The inner heart of a rose: a compact dome
 * surrounded by tightly spiralled micro-petals.
 *
 * The centre transitions naturally into the innermost petal layer.
 * It uses a darker crimson palette and is designed to later host
 * the AVINAASH × AYUSHI heart typography (Phase 3+).
 */
import * as THREE from 'three';
import { ROSE_CENTRE, ROSE_MATERIAL, ROSE_QUALITY } from './RoseConfig';
import { createSeededRandom } from '../../utils/MathUtils';

/**
 * Build the rose centre group.
 * Returns the group, its geometries, and its materials for lifecycle management.
 */
export function buildRoseCenter(seed: number): {
  group: THREE.Group;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
} {
  const rng = createSeededRandom(seed + 999);
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // ── Central dome ─────────────────────────────────────────
  const domeGeo = new THREE.SphereGeometry(
    ROSE_CENTRE.radius,
    ROSE_QUALITY.centreSegments,
    ROSE_QUALITY.centreSegments,
    0, Math.PI * 2,
    0, Math.PI * 0.65   // Only the upper hemisphere
  );
  geometries.push(domeGeo);

  const domeMat = new THREE.MeshStandardMaterial({
    color: ROSE_MATERIAL.centreColor,
    roughness: 0.85,
    metalness: 0.0,
    emissive: new THREE.Color(ROSE_MATERIAL.centreEmissive),
    emissiveIntensity: ROSE_MATERIAL.centreEmissiveIntensity,
    side: THREE.FrontSide,
  });
  materials.push(domeMat);

  const domeMesh = new THREE.Mesh(domeGeo, domeMat);
  domeMesh.position.y = ROSE_CENTRE.height;
  group.add(domeMesh);

  // ── Micro-petals arranged in a tight spiral ───────────────
  const mp = ROSE_CENTRE.microPetalCount;
  const GOLDEN = 2.3999;

  for (let i = 0; i < mp; i++) {
    const t = i / mp;                     // 0 → 1 (innermost → outermost)
    const azimuth = i * GOLDEN;
    const r = ROSE_CENTRE.radius * (0.6 + t * 1.2);
    const height = ROSE_CENTRE.height + (1 - t) * 0.12;
    const tilt = 0.15 + t * 0.5;          // More upright near centre
    const scale = 0.08 + t * 0.10;        // Smaller near centre

    // Tiny ellipsoid scaled to look like a curled micro-petal
    const mpGeo = new THREE.SphereGeometry(1, 6, 5);
    geometries.push(mpGeo);

    const mpMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(ROSE_MATERIAL.innerPetalColor).lerp(
        new THREE.Color(ROSE_MATERIAL.centreColor), 1 - t
      ),
      roughness: 0.80,
      metalness: 0.0,
    });
    materials.push(mpMat);

    const mpMesh = new THREE.Mesh(mpGeo, mpMat);

    // Scale to elongated teardrop
    const lVar = 1 + (rng() - 0.5) * 0.2;
    mpMesh.scale.set(scale * 0.5, scale * (1.2 + lVar * 0.3), scale * 0.6);

    mpMesh.position.set(
      Math.sin(azimuth) * r,
      height,
      Math.cos(azimuth) * r
    );
    mpMesh.rotation.order = 'YXZ';
    mpMesh.rotation.y = azimuth;
    mpMesh.rotation.x = tilt;

    group.add(mpMesh);
  }

  return { group, geometries, materials };
}
