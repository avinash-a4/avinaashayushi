/**
 * NameRibbonGenerator.ts — Generates continuous, readable alternating
 * sequences of AVINAASH and AYUSHI sized to fit organic botanical rows.
 */
import { BOTANICAL_CONFIG } from './BotanicalConfig';

export class NameRibbonGenerator {
  private readonly nameA: string;
  private readonly nameB: string;

  constructor() {
    this.nameA = BOTANICAL_CONFIG.names[0]; // AVINAASH
    this.nameB = BOTANICAL_CONFIG.names[1]; // AYUSHI
  }

  /**
   * Generate a continuous character sequence of exact target character count
   * (including single-space word separators) alternating between AVINAASH and AYUSHI.
   *
   * @param charCount  Number of character slots along the ribbon
   * @param rowIndex   Row parity index to alternate lead name across rows
   */
  generateRibbon(charCount: number, rowIndex: number): string {
    if (charCount <= 0) return '';

    const lead = rowIndex % 2 === 0 ? this.nameA : this.nameB;
    const follow = rowIndex % 2 === 0 ? this.nameB : this.nameA;
    const cycle = `${lead} ${follow} `;

    let buffer = '';
    while (buffer.length < charCount) {
      buffer += cycle;
    }

    return buffer.slice(0, charCount);
  }

  /**
   * Generate a sequence intended for an edge outline / vein contour without trailing space gaps.
   */
  generateContourRibbon(charCount: number, parity: number): string {
    if (charCount <= 0) return '';
    const lead = parity % 2 === 0 ? this.nameA : this.nameB;
    const follow = parity % 2 === 0 ? this.nameB : this.nameA;
    const cycle = `${lead}×${follow} `;

    let buffer = '';
    while (buffer.length < charCount) {
      buffer += cycle;
    }

    return buffer.slice(0, charCount);
  }
}
