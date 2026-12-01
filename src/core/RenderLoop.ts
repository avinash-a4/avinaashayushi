/**
 * RenderLoop.ts — Centralized animation loop.
 *
 * Uses requestAnimationFrame + THREE.Clock for delta-time.
 * Manages an ordered list of updatable objects so each module
 * can register its own per-frame logic without coupling to
 * this class's internals.
 *
 * Usage:
 *   loop.register({ update: (dt, elapsed) => { ... } });
 *   loop.start();
 */
import * as THREE from 'three';
import { Renderer } from './Renderer';
import { SceneManager } from './SceneManager';
import { CameraManager } from './CameraManager';
import { PerformanceMonitor } from '../utils/PerformanceMonitor';

/** Any object that wants per-frame updates implements this interface. */
export interface Updatable {
  update(deltaTime: number, elapsedTime: number): void;
}

export class RenderLoop {
  private readonly renderer: Renderer;
  private readonly sceneManager: SceneManager;
  private readonly cameraManager: CameraManager;
  private readonly perfMonitor: PerformanceMonitor;
  private readonly clock: THREE.Clock;
  private readonly updatables: Updatable[] = [];
  private rafHandle: number | null = null;
  private running = false;

  constructor(
    renderer: Renderer,
    sceneManager: SceneManager,
    cameraManager: CameraManager,
    perfMonitor: PerformanceMonitor
  ) {
    this.renderer = renderer;
    this.sceneManager = sceneManager;
    this.cameraManager = cameraManager;
    this.perfMonitor = perfMonitor;
    this.clock = new THREE.Clock(false);
  }

  /** Register an object to receive per-frame updates. */
  register(updatable: Updatable): void {
    this.updatables.push(updatable);
  }

  /** Unregister an object from the update list. */
  unregister(updatable: Updatable): void {
    const idx = this.updatables.indexOf(updatable);
    if (idx !== -1) this.updatables.splice(idx, 1);
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.clock.start();
    this.tick();
  }

  stop(): void {
    this.running = false;
    if (this.rafHandle !== null) {
      cancelAnimationFrame(this.rafHandle);
      this.rafHandle = null;
    }
    this.clock.stop();
  }

  private readonly tick = (): void => {
    if (!this.running) return;

    // Schedule next frame first to maintain stable timing
    this.rafHandle = requestAnimationFrame(this.tick);

    const delta = this.clock.getDelta();
    const elapsed = this.clock.getElapsedTime();

    // Update all registered updatables
    for (const updatable of this.updatables) {
      updatable.update(delta, elapsed);
    }

    // Render
    this.renderer.render(
      this.sceneManager.getScene(),
      this.cameraManager.getCamera()
    );

    // Update performance monitor after render (so info is current)
    this.perfMonitor.update(this.renderer.getRenderer().info);
  };

  dispose(): void {
    this.stop();
    this.updatables.length = 0;
  }
}
