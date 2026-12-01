/**
 * AnimationClock.ts — Deterministic, delta-time-driven animation clock
 * with seamless pause/resume, speed scaling, tab-visibility handling,
 * and prefers-reduced-motion awareness.
 */
import { ANIMATION_CONFIG } from './AnimationConfig';

export class AnimationClock {
  private elapsed = 0;
  private paused = false;
  private tabHidden = false;
  private reducedMotion = false;
  private speed: number = ANIMATION_CONFIG.speed;
  private motionMediaQuery: MediaQueryList | null = null;

  constructor() {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      this.motionMediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.reducedMotion = this.motionMediaQuery.matches;
      this.motionMediaQuery.addEventListener('change', this.onMotionPrefChange);
    }

    if (typeof document !== 'undefined') {
      this.tabHidden = document.hidden;
      document.addEventListener('visibilitychange', this.onVisibilityChange);
    }
  }

  private readonly onMotionPrefChange = (e: MediaQueryListEvent): void => {
    this.reducedMotion = e.matches;
  };

  private readonly onVisibilityChange = (): void => {
    this.tabHidden = document.hidden;
  };

  /**
   * Advance clock by clamped delta seconds. No-op when paused or tab hidden.
   */
  advance(deltaSeconds: number): number {
    if (this.paused) return this.elapsed;
    if (ANIMATION_CONFIG.pauseOnHiddenTab && this.tabHidden) return this.elapsed;

    // Clamp delta to prevent jumps after debugger pauses or tab restore
    const clampedDt = Math.min(Math.max(deltaSeconds, 0), 0.1);
    const motionScale =
      ANIMATION_CONFIG.respectReducedMotion && this.reducedMotion ? 0.25 : 1.0;

    this.elapsed += clampedDt * this.speed * motionScale;
    return this.elapsed;
  }

  getElapsed(): number {
    return this.elapsed;
  }

  isPaused(): boolean {
    return this.paused;
  }

  isReducedMotion(): boolean {
    return this.reducedMotion;
  }

  pause(): void {
    this.paused = true;
  }

  resume(): void {
    this.paused = false;
  }

  togglePause(): boolean {
    this.paused = !this.paused;
    return this.paused;
  }

  setSpeed(speed: number): void {
    this.speed = Math.max(0, speed);
  }

  getSpeed(): number {
    return this.speed;
  }

  dispose(): void {
    if (this.motionMediaQuery) {
      this.motionMediaQuery.removeEventListener('change', this.onMotionPrefChange);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
    }
  }
}
