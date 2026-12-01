/**
 * StemGeometry.ts — Parametric curved stem built from
 * THREE.CatmullRomCurve3 + THREE.TubeGeometry.
 *
 * Each stem follows a smooth organic curve through its
 * configured control points, converging towards the bouquet base.
 */
import * as THREE from 'three';
import type { StemConfig } from '../roses/RoseConfig';
import { ROSE_QUALITY } from '../roses/RoseConfig';

export interface StemGeometryResult {
  mesh: THREE.Mesh;
  curve: THREE.CatmullRomCurve3;
  geometry: THREE.TubeGeometry;
  material: THREE.MeshStandardMaterial;
}

export function createStemGeometry(cfg: StemConfig): StemGeometryResult {
  const points = cfg.points.map(
    (p) => new THREE.Vector3(p.x, p.y, p.z)
  );

  const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.5);

  const geometry = new THREE.TubeGeometry(
    curve,
    ROSE_QUALITY.stemTubularSegments,
    cfg.radius,
    ROSE_QUALITY.stemRadialSegments,
    false
  );

  const material = new THREE.MeshStandardMaterial({
    color: cfg.color,
    roughness: cfg.roughness,
    metalness: 0.0,
  });

  const mesh = new THREE.Mesh(geometry, material);
  return { mesh, curve, geometry, material };
}
