/**
 * AnimationManager.ts — Master Phase 4 animation orchestrator.
 *
 * Registers with RenderLoop as a single Updatable and drives:
 *   • AnimationClock  (clamped delta-time, pause/resume, reduced-motion, visibility)
 *   • BreathingGlow   (per-rose & foliage sinusoidal brightness)
 *   • TravelingLight  (ribbon shimmer sweep)
 *   • BotanicalSway   (hierarchical flower & stem organic motion)
 *   • ParticleDrift   (subtle cosmic halo particles)
 *   • AmbientTwinkle  (calm starfield shimmer)
 */
import * as THREE from 'three';
import { ANIMATION_CONFIG } from './AnimationConfig';
import { AnimationClock } from './AnimationClock';
import { BreathingGlow } from './BreathingGlow';
import { TravelingLight } from './TravelingLight';
import { BotanicalSway } from './BotanicalSway';
import { ParticleDrift } from './ParticleDrift';
import { AmbientTwinkle } from './AmbientTwinkle';
import type { Updatable } from '../core/RenderLoop';
import type { TypographyManager } from '../typography/TypographyManager';
import type { Starfield } from '../environment/Starfield';

export interface AnimationStateSnapshot {
  paused: boolean;
  elapsed: number;
  speed: number;
  reducedMotion: boolean;
  breathing: [number, number, number, number];
  shimmerPhase: number;
  stemAnglesDeg: [number, number];
}

export class AnimationManager implements Updatable {
  private readonly clock: AnimationClock;
  private readonly breathing: BreathingGlow;
  private readonly travelingLight: TravelingLight;
  private readonly sway: BotanicalSway;
  private readonly particles: ParticleDrift;
  private readonly twinkle: AmbientTwinkle;
  private readonly typography: TypographyManager;

  // Feature toggles initialized from centralized config
  private breathingEnabled: boolean = ANIMATION_CONFIG.enabled.breathing;
  private travelingLightEnabled: boolean = ANIMATION_CONFIG.enabled.travelingLight;
  private swayEnabled: boolean = ANIMATION_CONFIG.enabled.botanicalSway;
  private particlesEnabled: boolean = ANIMATION_CONFIG.enabled.particleDrift;
  private twinkleEnabled: boolean = ANIMATION_CONFIG.enabled.starTwinkle;

  constructor(
    scene: THREE.Scene,
    typography: TypographyManager,
    starfield: Starfield
  ) {
    this.typography = typography;
    this.clock = new AnimationClock();
    this.breathing = new BreathingGlow();
    this.travelingLight = new TravelingLight();
    this.sway = new BotanicalSway();
    this.particles = new ParticleDrift(scene);
    this.twinkle = new AmbientTwinkle(starfield);
  }

  update(deltaTime: number, _elapsedTime: number): void {
    const t = this.clock.advance(deltaTime);

    // 1. Breathing Glow -> shader uniforms
    const breathVec = this.breathing.update(t, this.breathingEnabled);

    // 2. Traveling Light -> shader uniforms
    const shimmer = this.travelingLight.update(t, this.travelingLightEnabled);

    // 3. Botanical Sway -> hierarchical rose delta matrices & stem bend angles
    const swayData = this.sway.update(t, this.swayEnabled);

    // Apply all typography animation uniforms in one zero-allocation call
    this.typography.applyAnimationState({
      elapsedTime: t,
      groupBrightness: breathVec,
      shimmerPhase: shimmer.phase,
      shimmerWidth: shimmer.width,
      shimmerPetalStrength: shimmer.petalStrength,
      shimmerFoliageStrength: shimmer.foliageStrength,
      roseDeltaMatrices: swayData.deltaMatrices,
      stemSwayAngles: swayData.stemAngles,
    });

    // 4. Cosmic Particle Drift
    this.particles.update(t, this.particlesEnabled);

    // 5. Starfield Ambient Twinkle
    this.twinkle.update(t, this.twinkleEnabled);
  }

  togglePause(): boolean {
    return this.clock.togglePause();
  }

  isPaused(): boolean {
    return this.clock.isPaused();
  }

  setParticlesVisible(visible: boolean): void {
    this.particlesEnabled = visible;
    this.particles.update(this.clock.getElapsed(), visible);
  }

  getStateSnapshot(): AnimationStateSnapshot {
    const b = this.breathing.getValues();
    const s = this.travelingLight.getValues();
    const a = this.sway.getStemAngles();
    return {
      paused: this.clock.isPaused(),
      elapsed: Number(this.clock.getElapsed().toFixed(3)),
      speed: this.clock.getSpeed(),
      reducedMotion: this.clock.isReducedMotion(),
      breathing: [
        Number(b.x.toFixed(3)),
        Number(b.y.toFixed(3)),
        Number(b.z.toFixed(3)),
        Number(b.w.toFixed(3)),
      ],
      shimmerPhase: Number(s.phase.toFixed(3)),
      stemAnglesDeg: [
        Number(((a.x * 180) / Math.PI).toFixed(3)),
        Number(((a.y * 180) / Math.PI).toFixed(3)),
      ],
    };
  }

  dispose(): void {
    this.clock.dispose();
    this.particles.dispose();
  }
}
