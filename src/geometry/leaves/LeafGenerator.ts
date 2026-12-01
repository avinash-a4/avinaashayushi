/**
 * LeafGenerator.ts — Positions leaves along stem curves.
 *
 * For each leaf config, it:
 *   1. Samples the stem curve at the specified t value.
 *   2. Gets the stem tangent at that point.
 *   3. Builds a leaf geometry and orients it:
 *      - Rotates around the tangent by the azimuth angle.
 *      - Tilts away from the stem by the tilt angle.
 */
import * as THREE from 'three';
import { LEAF_CONFIGS } from '../roses/RoseConfig';
import { createLeafGeometry } from './LeafGeometry';
import { createSeededRandom } from '../../utils/MathUtils';

export interface LeafAsset {
  group: THREE.Group;
  dispose(): void;
}

export function buildLeaves(
  curves: Map<string, THREE.CatmullRomCurve3>
): LeafAsset {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  for (const cfg of LEAF_CONFIGS) {
    const curve = curves.get(cfg.stemId);
    if (!curve) continue;

    const rng = createSeededRandom(cfg.seed);

    // ── Stem attachment point ────────────────────────────
    const attachPoint = curve.getPoint(cfg.stemT);
    const tangent = curve.getTangent(cfg.stemT).normalize();

    // ── Leaf geometry ────────────────────────────────────
    const geo = createLeafGeometry(cfg, rng);
    geometries.push(geo);

    const mat = new THREE.MeshStandardMaterial({
      color: cfg.color,
      roughness: 0.80,
      metalness: 0.0,
      side: THREE.FrontSide,
    });
    materials.push(mat);

    const mesh = new THREE.Mesh(geo, mat);

    // ── Orient the leaf ──────────────────────────────────
    // Build a frame from the tangent: tangent=Y, choose arbitrary up
    const up = new THREE.Vector3(0, 1, 0);
    if (Math.abs(tangent.dot(up)) > 0.95) {
      up.set(1, 0, 0);
    }
    const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
    const leafForward = new THREE.Vector3().crossVectors(right, tangent).normalize();

    // Rotate the leaf around the stem tangent axis by azimuth
    const azimuthQuat = new THREE.Quaternion().setFromAxisAngle(tangent, cfg.azimuth);
    const tiltAxis = right.clone().applyQuaternion(azimuthQuat);
    const tiltQuat = new THREE.Quaternion().setFromAxisAngle(tiltAxis, cfg.tilt);

    // The leaf geometry's length axis is +Y, so we align +Y with leafForward
    // then apply azimuth + tilt
    const alignQuat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      leafForward
    );
    mesh.quaternion.multiplyQuaternions(tiltQuat, alignQuat);
    mesh.quaternion.premultiply(azimuthQuat);

    mesh.position.copy(attachPoint);
    group.add(mesh);
  }

  function dispose(): void {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  }

  return { group, dispose };
}
