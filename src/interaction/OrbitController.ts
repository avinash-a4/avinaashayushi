/**
 * OrbitController.ts — Interactive camera controls.
 *
 * Wraps Three.js OrbitControls with:
 *   • Damping
 *   • Configurable zoom / rotation limits
 *   • Camera reset
 *   • Touch support (built into OrbitControls)
 */
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CameraManager } from '../core/CameraManager';
import { Renderer } from '../core/Renderer';
import { ORBIT_CONFIG } from '../app/Config';
import type { Updatable } from '../core/RenderLoop';

export class OrbitController implements Updatable {
  private readonly controls: OrbitControls;
  private readonly cameraManager: CameraManager;

  constructor(cameraManager: CameraManager, renderer: Renderer) {
    this.cameraManager = cameraManager;

    this.controls = new OrbitControls(
      cameraManager.getCamera(),
      renderer.getCanvas()
    );

    // Apply configuration
    this.controls.enableDamping = ORBIT_CONFIG.enableDamping;
    this.controls.dampingFactor = ORBIT_CONFIG.dampingFactor;
    this.controls.minDistance = ORBIT_CONFIG.minDistance;
    this.controls.maxDistance = ORBIT_CONFIG.maxDistance;
    this.controls.minPolarAngle = ORBIT_CONFIG.minPolarAngle;
    this.controls.maxPolarAngle = ORBIT_CONFIG.maxPolarAngle;
    this.controls.rotateSpeed = ORBIT_CONFIG.rotateSpeed;
    this.controls.zoomSpeed = ORBIT_CONFIG.zoomSpeed;
    this.controls.panSpeed = ORBIT_CONFIG.panSpeed;
    this.controls.screenSpacePanning = ORBIT_CONFIG.screenSpacePanning;

    // Target — the future bouquet origin
    const target = cameraManager.getInitialTarget();
    this.controls.target.copy(target);
    this.controls.update();
  }

  /** Implements Updatable — called once per frame by RenderLoop. */
  update(_deltaTime: number, _elapsedTime: number): void {
    this.controls.update();
  }

  /**
   * Smoothly reset the camera back to its initial position.
   * A GSAP tween will be wired here in a later phase;
   * for now we do an instant reset.
   */
  reset(): void {
    const pos = this.cameraManager.getInitialPosition();
    const tgt = this.cameraManager.getInitialTarget();
    this.controls.object.position.copy(pos);
    this.controls.target.copy(tgt);
    this.controls.update();
  }

  getControls(): OrbitControls {
    return this.controls;
  }

  dispose(): void {
    this.controls.dispose();
  }
}
