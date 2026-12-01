/**
 * CameraManager.ts — PerspectiveCamera setup and accessors.
 *
 * The camera's initial framing is designed to show a future
 * vertically oriented bouquet (~6 units tall) centred at the
 * scene origin.
 */
import * as THREE from 'three';
import { CAMERA_CONFIG } from '../app/Config';

export class CameraManager {
  private readonly camera: THREE.PerspectiveCamera;

  /** Store the initial state so we can reset to it later. */
  private readonly initialPosition: THREE.Vector3;
  private readonly initialTarget: THREE.Vector3;

  constructor() {
    this.camera = new THREE.PerspectiveCamera(
      CAMERA_CONFIG.fov,
      window.innerWidth / window.innerHeight,
      CAMERA_CONFIG.near,
      CAMERA_CONFIG.far
    );

    const { x, y, z } = CAMERA_CONFIG.position;
    this.camera.position.set(x, y, z);
    this.camera.lookAt(
      CAMERA_CONFIG.target.x,
      CAMERA_CONFIG.target.y,
      CAMERA_CONFIG.target.z
    );

    this.initialPosition = this.camera.position.clone();
    this.initialTarget = new THREE.Vector3(
      CAMERA_CONFIG.target.x,
      CAMERA_CONFIG.target.y,
      CAMERA_CONFIG.target.z
    );
  }

  getCamera(): THREE.PerspectiveCamera {
    return this.camera;
  }

  getInitialPosition(): THREE.Vector3 {
    return this.initialPosition.clone();
  }

  getInitialTarget(): THREE.Vector3 {
    return this.initialTarget.clone();
  }

  resize(width: number, height: number): void {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  dispose(): void {
    // No GPU resources on the camera itself
  }
}
