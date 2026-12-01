/**
 * CharacterInstance.ts — In-memory representation of an individual 3D character instance.
 *
 * Stores local surface basis (position, normal, tangent, bitangent),
 * glyph identity, dimensions, botanical color, and Phase 4 animation metadata.
 */
import * as THREE from 'three';

export interface CharacterInstance {
  /** 3D world position (offset slightly along normal) */
  position: THREE.Vector3;
  /** Surface normal at the sample point */
  normal: THREE.Vector3;
  /** Tangent vector (character baseline horizontal) */
  tangent: THREE.Vector3;
  /** Bitangent vector (character vertical upward) */
  bitangent: THREE.Vector3;

  /** The character represented */
  char: string;
  /** Glyph index in atlas */
  glyphIndex: number;
  /** Normalized UV bounds: [u0, v0, u1, v1] */
  uvRect: [number, number, number, number];

  /** Base RGB color */
  color: THREE.Color;
  /** Character quad scale [width, height] */
  scale: [number, number];

  /** Brightness multiplier (0.5 to 1.5) */
  brightness: number;
  /** Opacity (0.0 to 1.0) */
  opacity: number;

  /**
   * Surface category for shading & animation:
   * 0: Outer Petal
   * 1: Middle Petal
   * 2: Inner Petal
   * 3: Flower Centre
   * 4: Leaf
   * 5: Stem
   */
  surfaceCategory: number;

  /** Deterministic seed for per-character micro-variations */
  seed: number;

  /** Normalized progression [0, 1] along ribbon/structure for traveling light */
  progress?: number;

  /** Hierarchical group ID: 0=center rose, 1=left rose, 2=right rose, 3=foliage */
  groupId?: number;

  /** Normalized stem-bend weight [0, 1] for foliage sway anchored at bouquet base */
  stemWeight?: number;
}
