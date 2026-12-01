/**
 * BotanicalAssembly.ts — Orchestrates the complete typography-first
 * 3D bouquet reconstruction:
 *   • 3 complete typographic roses (Central, Left, Right)
 *   • 3 cylindrical typographic stems
 *   • 7 lanceolate typographic leaves
 *
 * Uses BotanicalShapeGuide invisibly; emits zero solid botanical meshes.
 */
import { BOUQUET_LAYOUT } from '../../geometry/roses/RoseConfig';
import type { CharacterInstance } from '../CharacterInstance';
import type { GlyphAtlas } from '../GlyphAtlas';
import type { DensityPreset } from '../TypographyConfig';
import { BOTANICAL_CONFIG, BOTANICAL_DENSITY_PROFILES } from './BotanicalConfig';
import { BotanicalShapeGuide } from './BotanicalShapeGuide';
import { NameRibbonGenerator } from './NameRibbonGenerator';
import { GlyphPackingEngine } from './GlyphPackingEngine';
import { TypographyRoseBuilder } from './TypographyRoseBuilder';
import { TypographyLeafBuilder } from './TypographyLeafBuilder';
import { TypographyStemBuilder } from './TypographyStemBuilder';
import { SeededRandom } from '../../utils/SeededRandom';

export class BotanicalAssembly {
  private readonly ribbons: NameRibbonGenerator;
  private readonly packer: GlyphPackingEngine;
  private readonly rng: SeededRandom;
  private readonly roseBuilder: TypographyRoseBuilder;
  private readonly leafBuilder: TypographyLeafBuilder;
  private readonly stemBuilder: TypographyStemBuilder;

  constructor(atlas: GlyphAtlas) {
    this.ribbons = new NameRibbonGenerator();
    this.packer = new GlyphPackingEngine(atlas);
    this.rng = new SeededRandom(BOTANICAL_CONFIG.seed);
    this.roseBuilder = new TypographyRoseBuilder(this.ribbons, this.packer, this.rng);
    this.leafBuilder = new TypographyLeafBuilder(this.ribbons, this.packer, this.rng);
    this.stemBuilder = new TypographyStemBuilder(this.ribbons, this.packer, this.rng);
  }

  /**
   * Construct the entire 3D typographic bouquet for the requested density preset.
   */
  buildBouquet(preset: DensityPreset): CharacterInstance[] {
    this.rng.reset(BOTANICAL_CONFIG.seed);
    const profile = BOTANICAL_DENSITY_PROFILES[preset];
    const instances: CharacterInstance[] = [];

    // 1. Construct the 3 typographic roses (petals + typographic centres)
    for (const roseCfg of BOUQUET_LAYOUT) {
      this.roseBuilder.buildRose(roseCfg, profile, instances);
    }

    // 2. Construct invisible stem & leaf guides, then populate with green typography
    const stemMap = BotanicalShapeGuide.buildStemCurveMap();
    this.stemBuilder.buildStems(stemMap, profile, instances);

    const leafGuides = BotanicalShapeGuide.buildLeafGuides(stemMap);
    this.leafBuilder.buildLeaves(leafGuides, profile, instances);

    return instances;
  }
}
