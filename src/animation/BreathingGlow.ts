/**
 * BreathingGlow.ts — Slow, smooth sinusoidal illumination across the
 * three roses and green foliage.
 *
 * Uses independent phase offsets and eased sine curves so the bouquet
 * breathes organically without synchronized flashing.
 */
import * as THREE from 'three';
import { ANIMATION_CONFIG } from './AnimationConfig';

export interface BreathingState {
  /** Per-group brightness multipliers: [centerRose, leftRose, rightRose, foliage] */
  groupBrightness: THREE.Vector4;
}

export class BreathingGlow {
  private readonly state: BreathingState = {
    groupBrightness: new THREE.Vector4(1.0, 1.0, 1.0, 1.0),
  };

  /**
   * Evaluate smooth eased sine factor in [min, max].
   */
  private evalBreath(
    time: number,
    cycleSeconds: number,
    minB: number,
    maxB: number,
    phaseOffset: number
  ): number {
    const omega = (Math.PI * 2) / cycleSeconds;
    // Normalized [0, 1] wave, smoothed with cubic Hermite easing for gentle peaks
    const raw = 0.5 + 0.5 * Math.sin(time * omega + phaseOffset);
    const smooth = raw * raw * (3 - 2 * raw);
    return minB + (maxB - minB) * smooth;
  }

  update(elapsedTime: number, enabled: boolean): THREE.Vector4 {
    if (!enabled) {
      this.state.groupBrightness.set(1.0, 1.0, 1.0, 1.0);
      return this.state.groupBrightness;
    }

    const b = ANIMATION_CONFIG.breathing;
    const c = this.evalBreath(
      elapsedTime,
      b.centralRose.cycleSeconds,
      b.centralRose.minBrightness,
      b.centralRose.maxBrightness,
      b.centralRose.phaseOffset
    );
    const l = this.evalBreath(
      elapsedTime,
      b.leftRose.cycleSeconds,
      b.leftRose.minBrightness,
      b.leftRose.maxBrightness,
      b.leftRose.phaseOffset
    );
    const r = this.evalBreath(
      elapsedTime,
      b.rightRose.cycleSeconds,
      b.rightRose.minBrightness,
      b.rightRose.maxBrightness,
      b.rightRose.phaseOffset
    );
    const f = this.evalBreath(
      elapsedTime,
      b.foliage.cycleSeconds,
      b.foliage.minBrightness,
      b.foliage.maxBrightness,
      b.foliage.phaseOffset
    );

    this.state.groupBrightness.set(c, l, r, f);
    return this.state.groupBrightness;
  }

  getValues(): THREE.Vector4 {
    return this.state.groupBrightness;
  }
}
