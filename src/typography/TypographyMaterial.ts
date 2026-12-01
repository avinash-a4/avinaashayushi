/**
 * TypographyMaterial.ts — THREE.ShaderMaterial wrapper for instanced typography.
 *
 * Manages shader uniforms for Phase 3.5 rendering and Phase 4 GPU animations
 * (BreathingGlow, TravelingLight, and BotanicalSway).
 */
import * as THREE from 'three';
import { ANIMATION_CONFIG } from '../animation/AnimationConfig';
import vertShaderSource from '../shaders/typography/character.vert.glsl?raw';
import fragShaderSource from '../shaders/typography/character.frag.glsl?raw';

export type ShaderDebugMode = 0 | 1 | 2 | 3 | 4;

export interface TypographyAnimationUniforms {
  elapsedTime: number;
  groupBrightness: THREE.Vector4;
  shimmerPhase: number;
  shimmerWidth: number;
  shimmerPetalStrength: number;
  shimmerFoliageStrength: number;
  roseDeltaMatrices: THREE.Matrix4[];
  stemSwayAngles: THREE.Vector2;
}

export class TypographyMaterial {
  private readonly material: THREE.ShaderMaterial;

  constructor(atlasTexture: THREE.CanvasTexture) {
    const tl = ANIMATION_CONFIG.travelingLight;

    this.material = new THREE.ShaderMaterial({
      vertexShader: vertShaderSource,
      fragmentShader: fragShaderSource,
      uniforms: {
        uAtlas: { value: atlasTexture },
        uAlphaTest: { value: 0.28 },
        uTime: { value: 0.0 },
        uShaderMode: { value: 0 },

        // Phase 4 animation uniforms
        uGroupBrightness: { value: new THREE.Vector4(1, 1, 1, 1) },
        uShimmerPhase: { value: 0.0 },
        uShimmerWidth: { value: tl.width },
        uShimmerPetalStrength: { value: tl.petalStrength },
        uShimmerFoliageStrength: { value: tl.foliageStrength },
        uPetalHighlightColor: { value: new THREE.Color(tl.petalHighlightColor) },
        uFoliageHighlightColor: { value: new THREE.Color(tl.foliageHighlightColor) },
        uRoseDeltaMatrices: {
          value: [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()],
        },
        uStemSwayAngles: { value: new THREE.Vector2(0, 0) },
      },
      transparent: false,
      depthWrite: true,
      depthTest: true,
      side: THREE.FrontSide,
    });
  }

  getMaterial(): THREE.ShaderMaterial {
    return this.material;
  }

  updateTime(time: number): void {
    this.material.uniforms['uTime'].value = time;
  }

  applyAnimationUniforms(state: TypographyAnimationUniforms): void {
    const u = this.material.uniforms;
    u['uTime'].value = state.elapsedTime;
    (u['uGroupBrightness'].value as THREE.Vector4).copy(state.groupBrightness);
    u['uShimmerPhase'].value = state.shimmerPhase;
    u['uShimmerWidth'].value = state.shimmerWidth;
    u['uShimmerPetalStrength'].value = state.shimmerPetalStrength;
    u['uShimmerFoliageStrength'].value = state.shimmerFoliageStrength;
    (u['uStemSwayAngles'].value as THREE.Vector2).copy(state.stemSwayAngles);

    const mats = u['uRoseDeltaMatrices'].value as THREE.Matrix4[];
    for (let i = 0; i < 3; i++) {
      mats[i].copy(state.roseDeltaMatrices[i]);
    }
  }

  setShaderMode(mode: ShaderDebugMode): void {
    this.material.uniforms['uShaderMode'].value = mode;
  }

  setSide(side: THREE.Side): void {
    this.material.side = side;
    this.material.needsUpdate = true;
  }

  setDepthConfig(depthTest: boolean, depthWrite: boolean): void {
    this.material.depthTest = depthTest;
    this.material.depthWrite = depthWrite;
    this.material.needsUpdate = true;
  }

  dispose(): void {
    this.material.dispose();
  }
}
