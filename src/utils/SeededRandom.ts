/**
 * SeededRandom.ts — Deterministic pseudo-random number generator.
 *
 * Uses Mulberry32 algorithm for fast, high-quality 32-bit PRNG.
 * Ensures reproducible character distribution across sessions.
 */

export class SeededRandom {
  private s: number;

  constructor(seed: number = 42) {
    this.s = seed >>> 0;
  }

  /** Return pseudo-random float in [0, 1) */
  next(): number {
    this.s += 0x6d2b79f5;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
  }

  /** Return pseudo-random float in [min, max) */
  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  /** Return pseudo-random integer in [min, max] */
  rangeInt(min: number, max: number): number {
    return Math.floor(this.range(min, max + 1));
  }

  /** Select a random element from an array */
  choice<T>(array: readonly T[]): T {
    const index = Math.floor(this.next() * array.length);
    return array[index];
  }

  /** In-place Fisher-Yates shuffle */
  shuffle<T>(array: T[]): T[] {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      const temp = array[i];
      array[i] = array[j];
      array[j] = temp;
    }
    return array;
  }

  /** Reset the seed */
  reset(seed: number): void {
    this.s = seed >>> 0;
  }
}
