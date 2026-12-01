/**
 * ResizeManager.ts — Responsive window resize handler.
 *
 * Debounces the native resize event and propagates updated
 * dimensions to the renderer and camera.
 */
import { Renderer } from './Renderer';
import { CameraManager } from './CameraManager';

export class ResizeManager {
  private readonly renderer: Renderer;
  private readonly cameraManager: CameraManager;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly debounceMs = 100;

  constructor(renderer: Renderer, cameraManager: CameraManager) {
    this.renderer = renderer;
    this.cameraManager = cameraManager;
    window.addEventListener('resize', this.onResize);
  }

  private readonly onResize = (): void => {
    if (this.debounceTimer !== null) {
      clearTimeout(this.debounceTimer);
    }
    this.debounceTimer = setTimeout(this.applyResize, this.debounceMs);
  };

  private readonly applyResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.resize(w, h);
    this.cameraManager.resize(w, h);
  };

  dispose(): void {
    window.removeEventListener('resize', this.onResize);
    if (this.debounceTimer !== null) {
      clearTimeout(this.debounceTimer);
    }
  }
}
