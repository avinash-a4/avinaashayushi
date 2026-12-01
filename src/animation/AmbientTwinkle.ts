/**
 * AmbientTwinkle.ts — Coordinates calm, non-synchronized star twinkling
 * with the Starfield subsystem.
 *
 * Ensures stars have independent timing offsets (some softly breathing,
 * others almost static) and respects pause/resume state cleanly.
 */
import type { Starfield } from '../environment/Starfield';

export class AmbientTwinkle {
  private readonly starfield: Starfield;

  constructor(starfield: Starfield) {
    this.starfield = starfield;
  }

  update(elapsedTime: number, enabled: boolean): void {
    this.starfield.setTwinkleEnabled(enabled);
    if (enabled) {
      this.starfield.updateWithAnimationTime(elapsedTime);
    }
  }
}
