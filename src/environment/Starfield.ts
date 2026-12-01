/**
 * Starfield.ts — Procedural background star system.
 *
 * Uses THREE.BufferGeometry + THREE.Points for efficiency.
 * Stars are generated from a seeded PRNG for determinism.
 *
 * Phase 4 AmbientTwinkle integration:
 *   • Independent non-synchronized time offsets and frequencies
 *   • ~20% of stars remain nearly calm/static; hero stars gently shimmer
 *   • Cleanly obeys pause/resume state via updateWithAnimationTime()
 */
import * as THREE from 'three';
import { STARFIELD_CONFIG } from '../app/Config';
import { createSeededRandom } from '../utils/MathUtils';
import type { Updatable } from '../core/RenderLoop';

export class Starfield implements Updatable {
  private readonly points: THREE.Points;
  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.PointsMaterial;

  /** Per-star phase offset for independent twinkle. */
  private readonly twinklePhases: Float32Array;
  /** Per-star frequency multiplier (0 = calm/static, 1 = gentle shimmer). */
  private readonly twinkleWeights: Float32Array;
  /** Original size for each star (before twinkle modulation). */
  private readonly baseSizes: Float32Array;
  private twinkleEnabled = true;

  constructor(scene: THREE.Scene) {
    const cfg = STARFIELD_CONFIG;
    const rng = createSeededRandom(cfg.seed);
    const count = cfg.count;

    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    this.twinklePhases = new Float32Array(count);
    this.twinkleWeights = new Float32Array(count);
    this.baseSizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;

      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(2 * rng() - 1);
      const radius = cfg.spread * (0.4 + rng() * 0.6);

      positions[i3 + 0] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i3 + 2] = -Math.abs(radius * Math.cos(phi)) - 20;

      const isBright = rng() < cfg.brightFraction;
      const brightness = isBright ? 0.7 + rng() * 0.3 : 0.15 + rng() * 0.45;

      const tint = rng();
      if (tint < 0.33) {
        colors[i3 + 0] = brightness;
        colors[i3 + 1] = brightness * (0.85 + rng() * 0.15);
        colors[i3 + 2] = brightness * (0.65 + rng() * 0.2);
      } else if (tint < 0.66) {
        colors[i3 + 0] = brightness * (0.65 + rng() * 0.2);
        colors[i3 + 1] = brightness * (0.75 + rng() * 0.15);
        colors[i3 + 2] = brightness;
      } else {
        colors[i3 + 0] = brightness;
        colors[i3 + 1] = brightness;
        colors[i3 + 2] = brightness;
      }

      const baseSize = isBright
        ? cfg.baseSize * cfg.brightSizeMultiplier * (0.6 + rng() * 0.4)
        : cfg.baseSize * (0.3 + rng() * 0.7);

      sizes[i] = baseSize;
      this.baseSizes[i] = baseSize;
      this.twinklePhases[i] = rng() * Math.PI * 2;

      // ~22% remain nearly static, ~63% gentle slow breath, ~15% hero subtle shimmer
      const wRand = rng();
      if (wRand < 0.22) {
        this.twinkleWeights[i] = 0.05;
      } else if (isBright || wRand > 0.85) {
        this.twinkleWeights[i] = 0.8 + rng() * 0.6;
      } else {
        this.twinkleWeights[i] = 0.35 + rng() * 0.45;
      }
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    this.material = new THREE.PointsMaterial({
      size: cfg.baseSize,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    scene.add(this.points);
  }

  setTwinkleEnabled(enabled: boolean): void {
    this.twinkleEnabled = enabled;
  }

  update(_deltaTime: number, elapsedTime: number): void {
    this.updateWithAnimationTime(elapsedTime);
  }

  updateWithAnimationTime(elapsedTime: number): void {
    if (!this.twinkleEnabled) return;
    const sizes = this.geometry.attributes['size'] as THREE.BufferAttribute;
    const data = sizes.array as Float32Array;
    const amp = STARFIELD_CONFIG.twinkleAmplitude;

    for (let i = 0; i < this.baseSizes.length; i++) {
      const weight = this.twinkleWeights[i];
      const phase = this.twinklePhases[i];
      // Calm multi-second cycle with independent frequencies (zero allocation)
      const wave =
        0.65 * Math.sin(elapsedTime * (0.35 + weight * 0.45) + phase) +
        0.35 * Math.sin(elapsedTime * 0.19 + phase * 1.7);
      data[i] = this.baseSizes[i] * (1 + amp * weight * wave);
    }

    sizes.needsUpdate = true;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
