/**
 * Renderer.ts — WebGL renderer configuration and canvas management.
 *
 * Encapsulates THREE.WebGLRenderer setup:
 *   • ACESFilmic tone mapping
 *   • sRGB output colour space
 *   • Adaptive pixel ratio (capped)
 *   • Proper canvas sizing
 */
import * as THREE from 'three';
import { RENDERER_CONFIG, APP_CONFIG } from '../app/Config';

export class Renderer {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly canvas: HTMLCanvasElement;

  constructor() {
    const canvas = document.getElementById(APP_CONFIG.canvasId);
    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new Error(`Canvas element #${APP_CONFIG.canvasId} not found.`);
    }
    this.canvas = canvas;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: RENDERER_CONFIG.antialias,
      alpha: RENDERER_CONFIG.alpha,
      powerPreference: RENDERER_CONFIG.powerPreference,
      preserveDrawingBuffer: true,
    });

    // Output colour space — must be set before first render
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Tone mapping for a filmic look
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = RENDERER_CONFIG.exposure;

    // Adaptive pixel ratio, capped to avoid GPU overload
    const dpr = Math.min(window.devicePixelRatio, RENDERER_CONFIG.maxPixelRatio);
    this.renderer.setPixelRatio(dpr);

    // Size to the window
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);

    // Shadow maps — disabled for Phase 1; enable when needed
    this.renderer.shadowMap.enabled = false;
  }

  getRenderer(): THREE.WebGLRenderer {
    return this.renderer;
  }

  getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  resize(width: number, height: number): void {
    const dpr = Math.min(window.devicePixelRatio, RENDERER_CONFIG.maxPixelRatio);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
  }

  render(scene: THREE.Scene, camera: THREE.Camera): void {
    this.renderer.render(scene, camera);
  }

  dispose(): void {
    this.renderer.dispose();
  }
}
