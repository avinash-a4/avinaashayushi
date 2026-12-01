/**
 * TextDistributor.ts — Assigns name characters, botanical colors, and dimensions
 * to surface sample points.
 *
 * Uses ribbonId boundaries so every petal row, leaf strip, and stem conduit
 * begins cleanly on an intact AVINAASH or AYUSHI word without mid-word truncation.
 */
import * as THREE from 'three';
import type { SamplePoint } from './SurfaceSampler';
import type { CharacterInstance } from './CharacterInstance';
import type { GlyphAtlas } from './GlyphAtlas';
import { NamePattern } from './NamePattern';
import { TYPOGRAPHY_CONFIG } from './TypographyConfig';
import type { DensitySettings } from './TypographyConfig';

export class TextDistributor {
  private readonly namePattern: NamePattern;
  private readonly colorPalette: {
    outerPetal: THREE.Color[];
    midPetal: THREE.Color[];
    innerPetal: THREE.Color[];
    center: THREE.Color[];
    leaf: THREE.Color[];
    stem: THREE.Color[];
  };

  constructor() {
    this.namePattern = new NamePattern();

    const c = TYPOGRAPHY_CONFIG.colors;
    this.colorPalette = {
      outerPetal: [
        new THREE.Color(c.roseRed),
        new THREE.Color(c.cherryRed),
        new THREE.Color(c.deepCrimson).lerp(new THREE.Color(c.roseRed), 0.7),
      ],
      midPetal: [
        new THREE.Color(c.cherryRed),
        new THREE.Color(c.roseRed),
        new THREE.Color(c.softPink).lerp(new THREE.Color(c.cherryRed), 0.55),
      ],
      innerPetal: [
        new THREE.Color(c.cherryRed),
        new THREE.Color(c.softPink),
        new THREE.Color(c.warmGold).lerp(new THREE.Color(c.softPink), 0.55),
      ],
      center: [
        new THREE.Color(c.cherryRed),
        new THREE.Color(c.softPink),
        new THREE.Color(c.warmGold),
      ],
      leaf: [
        new THREE.Color(c.emerald),
        new THREE.Color(c.brightGreen),
        new THREE.Color(c.emerald).lerp(new THREE.Color(c.brightGreen), 0.5),
      ],
      stem: [
        new THREE.Color(c.emerald),
        new THREE.Color(c.brightGreen),
        new THREE.Color(c.darkGreen).lerp(new THREE.Color(c.brightGreen), 0.65),
      ],
    };
  }

  /**
   * Distribute typography across all sample points and create CharacterInstances.
   */
  distribute(
    samples: SamplePoint[],
    atlas: GlyphAtlas,
    density: DensitySettings
  ): CharacterInstance[] {
    const instances: CharacterInstance[] = [];
    const aspect = TYPOGRAPHY_CONFIG.characterAspect;
    const baseSizes = TYPOGRAPHY_CONFIG.baseCharacterSize;
    const scaleMult = density.scaleMultiplier;

    let currentRibbonId = -1;
    let ribbonCharIdx = 0;

    for (let i = 0; i < samples.length; i++) {
      const sample = samples[i];
      const cat = sample.surfaceCategory;

      // Reset cleanly at the start of each surface ribbon, alternating lead name
      if (sample.ribbonId !== currentRibbonId) {
        currentRibbonId = sample.ribbonId;
        // Start alternating ribbons with AVINAASH (0) or AYUSHI (9 in "AVINAASH AYUSHI ")
        ribbonCharIdx = sample.ribbonParity === 0 ? 0 : 9;
      }

      const char = this.namePattern.getCharAt(ribbonCharIdx++);

      // Skip whitespace rendering as quads, but preserve layout progression
      if (char === ' ') {
        continue;
      }

      const metrics = atlas.getMetrics(char);

      let baseHeight: number = baseSizes.midPetal;
      if (cat === 0) baseHeight = baseSizes.outerPetal;
      else if (cat === 2) baseHeight = baseSizes.innerPetal;
      else if (cat === 3) baseHeight = baseSizes.flowerCenter;
      else if (cat === 4) baseHeight = baseSizes.leaf;
      else if (cat === 5) baseHeight = baseSizes.stem;

      const charHeight = baseHeight * sample.scaleFactor * scaleMult;
      const charWidth = charHeight * aspect;

      const colorList = this.getColorListForCategory(cat);
      const colorIdx = Math.floor(sample.seed * colorList.length) % colorList.length;
      const baseColor = colorList[colorIdx].clone();

      const brightness = 0.96 + (sample.seed - 0.5) * TYPOGRAPHY_CONFIG.material.brightnessVariation;
      const opacity = TYPOGRAPHY_CONFIG.material.opacity;

      instances.push({
        position: sample.position,
        normal: sample.normal,
        tangent: sample.tangent,
        bitangent: sample.bitangent,
        char,
        glyphIndex: metrics.index,
        uvRect: metrics.uv,
        color: baseColor,
        scale: [charWidth, charHeight],
        brightness,
        opacity,
        surfaceCategory: cat,
        seed: sample.seed,
      });
    }

    return instances;
  }

  private getColorListForCategory(category: number): THREE.Color[] {
    switch (category) {
      case 0: return this.colorPalette.outerPetal;
      case 1: return this.colorPalette.midPetal;
      case 2: return this.colorPalette.innerPetal;
      case 3: return this.colorPalette.center;
      case 4: return this.colorPalette.leaf;
      case 5: return this.colorPalette.stem;
      default: return this.colorPalette.midPetal;
    }
  }
}
