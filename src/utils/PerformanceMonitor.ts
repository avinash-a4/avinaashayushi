/**
 * PerformanceMonitor.ts — Development-only FPS / stats overlay.
 *
 * Creates and updates a small HUD panel that shows:
 *   • FPS
 *   • frame time (ms)
 *   • WebGL draw calls
 *   • triangle count
 *   • active typography instance count
 *
 * Enabled / disabled through PERF_CONFIG.enabled.
 */
import * as THREE from 'three';
import { PERF_CONFIG } from '../app/Config';

interface PerfSample {
  fps: number;
  frameMs: number;
  drawCalls: number;
  triangles: number;
}

export class PerformanceMonitor {
  private readonly panel: HTMLDivElement;
  private frameCount = 0;
  private lastUpdate = performance.now();
  private sample: PerfSample = { fps: 0, frameMs: 0, drawCalls: 0, triangles: 0 };
  private extraInfo: string = '';

  constructor() {
    this.panel = document.createElement('div');
    this.panel.id = 'perf-monitor';
    if (!PERF_CONFIG.enabled) {
      this.panel.classList.add('hidden');
    }
    document.body.appendChild(this.panel);
  }

  setExtraInfo(info: string): void {
    this.extraInfo = info;
  }

  /**
   * Call once per animation frame with the renderer's info object.
   * @param info  THREE.WebGLRenderer.info
   */
  update(info: THREE.WebGLRenderer['info']): void {
    const now = performance.now();
    this.frameCount++;

    if (now - this.lastUpdate >= PERF_CONFIG.updateInterval) {
      const elapsed = now - this.lastUpdate;
      this.sample.fps = Math.round((this.frameCount * 1000) / elapsed);
      // Compute accurate average frame duration over the sampling window
      this.sample.frameMs = Math.round((elapsed / this.frameCount) * 10) / 10;
      this.sample.drawCalls = info.render.calls;
      // Guard against non-finite counters
      this.sample.triangles = Number.isFinite(info.render.triangles) ? info.render.triangles : 0;

      this.render();

      this.frameCount = 0;
      this.lastUpdate = now;
    }
  }

  private render(): void {
    if (!PERF_CONFIG.enabled) return;
    this.panel.innerHTML =
      `FPS&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;${this.sample.fps}<br>` +
      `Frame&nbsp;&nbsp;&nbsp;&nbsp;${this.sample.frameMs} ms<br>` +
      `Draw&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;${this.sample.drawCalls}<br>` +
      `Triangles ${this.sample.triangles.toLocaleString()}` +
      (this.extraInfo ? `<br>${this.extraInfo}` : '');
  }

  setVisible(visible: boolean): void {
    this.panel.classList.toggle('hidden', !visible);
  }

  dispose(): void {
    this.panel.remove();
  }
}
