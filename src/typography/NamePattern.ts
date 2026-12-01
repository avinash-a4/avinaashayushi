/**
 * NamePattern.ts — Sequence and text pattern generator for AVINAASH and AYUSHI.
 *
 * Ensures complete, readable names are repeated systematically across surfaces
 * without character scrambling or disjointed fragments.
 */
import { TYPOGRAPHY_CONFIG } from './TypographyConfig';

export class NamePattern {
  private readonly nameA: string;
  private readonly nameB: string;
  private readonly combinedPattern: string;

  constructor() {
    this.nameA = TYPOGRAPHY_CONFIG.names[0]; // 'AVINAASH'
    this.nameB = TYPOGRAPHY_CONFIG.names[1]; // 'AYUSHI'
    // Standard repeating pattern with clean single-space separator
    this.combinedPattern = `${this.nameA} ${this.nameB} `;
  }

  /**
   * Returns a continuous string of exact requested length
   * maintaining intact whole names and natural separators.
   */
  generateSequence(
    length: number,
    options: {
      startIndex?: number;
      separator?: string;
      leadName?: 'AVINAASH' | 'AYUSHI' | 'ALTERNATE';
    } = {}
  ): string {
    const { startIndex = 0, separator = ' ', leadName = 'ALTERNATE' } = options;

    let baseUnit = '';
    if (leadName === 'AVINAASH') {
      baseUnit = `${this.nameA}${separator}`;
    } else if (leadName === 'AYUSHI') {
      baseUnit = `${this.nameB}${separator}`;
    } else {
      baseUnit = `${this.nameA}${separator}${this.nameB}${separator}`;
    }

    let result = '';
    const repeatCount = Math.ceil((length + (startIndex % baseUnit.length)) / baseUnit.length) + 1;
    const fullStream = baseUnit.repeat(repeatCount);
    const start = startIndex % baseUnit.length;
    result = fullStream.substring(start, start + length);

    return result;
  }

  /**
   * Get character at a specific continuous index in the primary repeating pattern.
   */
  getCharAt(index: number): string {
    const mod = ((index % this.combinedPattern.length) + this.combinedPattern.length) % this.combinedPattern.length;
    return this.combinedPattern[mod];
  }

  /**
   * Get an unbroken name sequence for a surface ribbon/line of length N characters.
   */
  getRibbon(length: number, lineIndex: number, alternateByLine: boolean = true): string {
    const lead = alternateByLine && lineIndex % 2 === 1 ? 'AYUSHI' : 'AVINAASH';
    // Offset each line slightly so names don't align in a rigid grid column
    const offset = lineIndex * 3;
    return this.generateSequence(length, {
      startIndex: offset,
      leadName: lead,
      separator: ' ',
    });
  }
}
