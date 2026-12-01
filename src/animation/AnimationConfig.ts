/**
 * AnimationConfig.ts — Centralized configuration for Phase 4 animations.
 *
 * Controls toggles, timing cycles, brightness envelopes, sway angles,
 * traveling light parameters, and particle drift settings.
 */

export const ANIMATION_CONFIG = {
  /** Master & subsystem feature toggles */
  enabled: {
    breathing: true,
    travelingLight: true,
    botanicalSway: true,
    particleDrift: true,
    starTwinkle: true,
  },

  /** Global animation speed multiplier (1.0 = normal) */
  speed: 1.0,

  /** Pause automatically when browser tab is backgrounded */
  pauseOnHiddenTab: true,

  /** Respect OS prefers-reduced-motion setting (slows/softens motion) */
  respectReducedMotion: true,

  /**
   * 1. Breathing Glow — slow sinusoidal illumination
   */
  breathing: {
    centralRose: {
      cycleSeconds: 5.8,
      minBrightness: 0.90,
      maxBrightness: 1.18,
      phaseOffset: 0.0,
    },
    leftRose: {
      cycleSeconds: 6.5,
      minBrightness: 0.90,
      maxBrightness: 1.12,
      phaseOffset: 1.75,
    },
    rightRose: {
      cycleSeconds: 7.1,
      minBrightness: 0.90,
      maxBrightness: 1.13,
      phaseOffset: 3.55,
    },
    foliage: {
      cycleSeconds: 7.2,
      minBrightness: 0.92,
      maxBrightness: 1.12,
      phaseOffset: 0.95,
    },
  },

  /**
   * 2. Traveling Light — subtle luminous highlight sweeping name ribbons
   */
  travelingLight: {
    cycleSeconds: 12.0,
    /** Normalized Gaussian width along ribbon progression */
    width: 0.085,
    /** Highlight strength added to rose typography */
    petalStrength: 0.26,
    /** Highlight strength added to green stems & leaves */
    foliageStrength: 0.20,
    /** Warm rose-gold highlight tint */
    petalHighlightColor: 0xffd2b8,
    /** Soft emerald-mint highlight tint */
    foliageHighlightColor: 0x9effc8,
  },

  /**
   * 3. Botanical Sway — slow organic motion (~1.5°–2.5° max)
   */
  sway: {
    /** Base stem bend originating from bouquet base (0, -1.5, 0) */
    stem: {
      maxAngleDegX: 1.1,
      maxAngleDegZ: 1.35,
      cycleSecondsX: 10.4,
      cycleSecondsZ: 8.8,
    },
    /** Central rose independent tilt around its stem attachment point */
    centralRose: {
      maxAngleDegX: 1.8,
      maxAngleDegZ: 2.1,
      cycleSeconds: 8.2,
      phaseOffset: 0.2,
    },
    /** Left rose opposing gentle tilt */
    leftRose: {
      maxAngleDegX: 2.1,
      maxAngleDegZ: 2.4,
      cycleSeconds: 9.1,
      phaseOffset: 2.1,
    },
    /** Right rose opposing gentle tilt */
    rightRose: {
      maxAngleDegX: 2.0,
      maxAngleDegZ: 2.3,
      cycleSeconds: 9.6,
      phaseOffset: 4.8,
    },
  },

  /**
   * 4. Cosmic Particle Drift — subtle luminous ambient halo particles
   */
  particles: {
    count: 96,
    seed: 707,
    minRadius: 1.8,
    maxRadius: 5.2,
    yMin: -2.2,
    yMax: 3.8,
    baseSize: 18.0,
    driftSpeedY: 0.11,
    driftSpeedDiag: 0.045,
    maxOpacity: 0.55,
  },
} as const;
