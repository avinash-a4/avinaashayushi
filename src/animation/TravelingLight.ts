/**
 * TravelingLight.ts — Sweeping typographic shimmer driven by a normalized
 * progression coordinate stored on every glyph instance.
 *
 * Computes seamless cyclic progression in [0, 1] for GPU shader evaluation.
 */
import { ANIMATION_CONFIG } from './AnimationConfig';

export interface TravelingLightValues {
  phase: number;
  width: number;
  petalStrength: number;
  foliageStrength: number;
}

export class TravelingLight {
  private readonly values: TravelingLightValues = {
    phase: 0,
    width: ANIMATION_CONFIG.travelingLight.width,
    petalStrength: ANIMATION_CONFIG.travelingLight.petalStrength,
    foliageStrength: ANIMATION_CONFIG.travelingLight.foliageStrength,
  };

  update(elapsedTime: number, enabled: boolean): TravelingLightValues {
    const cfg = ANIMATION_CONFIG.travelingLight;
    if (!enabled) {
      this.values.petalStrength = 0;
      this.values.foliageStrength = 0;
      return this.values;
    }

    // Continuous seamless wrap over [0, 1)
    const raw = (elapsedTime / cfg.cycleSeconds) % 1.0;
    this.values.phase = raw < 0 ? raw + 1.0 : raw;
    this.values.width = cfg.width;
    this.values.petalStrength = cfg.petalStrength;
    this.values.foliageStrength = cfg.foliageStrength;
    return this.values;
  }

  getValues(): TravelingLightValues {
    return this.values;
  }
}
