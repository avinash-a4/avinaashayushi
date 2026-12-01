/**
 * TypographyManager.ts — High-level lifecycle, orchestration, and diagnostic suite
 * for the Phase 3.5 Typography-First Botanical Reconstruction.
 *
 * In PRODUCTION mode, the entire visible bouquet is built exclusively
 * from AVINAASH and AYUSHI glyphs via BotanicalAssembly.
 * Solid Phase 2 meshes remain hidden unless explicitly toggled in GUIDE DEBUG mode.
 */
import * as THREE from 'three';
import { GlyphAtlas } from './GlyphAtlas';
import { TypographyMaterial } from './TypographyMaterial';
import type { ShaderDebugMode, TypographyAnimationUniforms } from './TypographyMaterial';
import { BotanicalAssembly } from './botanical/BotanicalAssembly';
import { SurfaceSampler } from './SurfaceSampler';
import { TextDistributor } from './TextDistributor';
import { CharacterRenderer } from './CharacterRenderer';
import type { CharacterInstance } from './CharacterInstance';
import type { AttributeValidationReport } from './CharacterRenderer';
import { DENSITY_PRESETS, TYPOGRAPHY_CONFIG } from './TypographyConfig';
import type { DensityPreset } from './TypographyConfig';
import type { Updatable } from '../core/RenderLoop';
import { PETAL_LAYERS, ROSE_MATERIAL } from '../geometry/roses/RoseConfig';
import { buildPetalParams, createPetalGeometry } from '../geometry/roses/PetalGeometry';

export type DiagnosticMode =
  | 'GUIDE MESHES ONLY'
  | 'TYPOGRAPHY ONLY'
  | 'UNLIT DEBUG'
  | 'PRODUCTION'
  | 'ATLAS INSPECTION'
  | 'TYPOGRAPHY HIDDEN'
  | 'TEST 1: SCREEN A'
  | 'TEST 2: GLYPH ATLAS'
  | 'TEST 3: WORLD TEXT'
  | 'TEST 4: SINGLE PETAL';

export class TypographyManager implements Updatable {
  private readonly root: THREE.Group;
  private readonly diagRoot: THREE.Group;
  private readonly atlas: GlyphAtlas;
  private readonly material: TypographyMaterial;
  private readonly assembly: BotanicalAssembly;
  private readonly sampler: SurfaceSampler;
  private readonly distributor: TextDistributor;
  private readonly atlasPlane: THREE.Mesh;

  private renderer: CharacterRenderer | null = null;
  private isolatedRenderer: CharacterRenderer | null = null;
  private isolatedPetalMesh: THREE.Mesh | null = null;

  private currentDensity: DensityPreset;
  private currentDiagMode: DiagnosticMode = 'PRODUCTION';

  constructor(scene: THREE.Scene) {
    this.root = new THREE.Group();
    this.root.name = 'typography-root';
    scene.add(this.root);

    this.diagRoot = new THREE.Group();
    this.diagRoot.name = 'typography-diag-root';
    scene.add(this.diagRoot);

    this.currentDensity = TYPOGRAPHY_CONFIG.defaultDensity;

    // 1. Initialize Glyph Atlas
    this.atlas = new GlyphAtlas();

    // 2. Initialize Shader Material
    this.material = new TypographyMaterial(this.atlas.getTexture());

    // 3. Initialize Phase 3.5 Botanical Typographic Assembly
    this.assembly = new BotanicalAssembly(this.atlas);

    // Keep sampler/distributor available for isolated single-petal TEST 4
    this.sampler = new SurfaceSampler();
    this.distributor = new TextDistributor();

    // 4. Diagnostic Atlas Plane
    const atlasGeo = new THREE.PlaneGeometry(5.5, 5.5);
    const atlasMat = new THREE.MeshBasicMaterial({
      map: this.atlas.getTexture(),
      side: THREE.DoubleSide,
      transparent: true,
    });
    this.atlasPlane = new THREE.Mesh(atlasGeo, atlasMat);
    this.atlasPlane.position.set(0, 0.9, 6.0);
    this.atlasPlane.visible = false;
    scene.add(this.atlasPlane);

    // 5. Build initial typography-first bouquet
    this.rebuildInstances(this.currentDensity);
  }

  setDensity(preset: DensityPreset): void {
    if (this.currentDensity === preset && this.renderer !== null) {
      return;
    }
    this.currentDensity = preset;
    this.rebuildInstances(preset);
  }

  getDensity(): DensityPreset {
    return this.currentDensity;
  }

  getCharacterCount(): number {
    if (this.isolatedRenderer && this.diagRoot.visible) {
      return this.isolatedRenderer.getInstanceCount();
    }
    return this.renderer ? this.renderer.getInstanceCount() : 0;
  }

  getValidationReport(): AttributeValidationReport | null {
    return this.renderer ? this.renderer.getValidationReport() : null;
  }

  getAtlasDiagnostics() {
    return this.atlas.getDiagnostics();
  }

  setShaderMode(mode: ShaderDebugMode): void {
    this.material.setShaderMode(mode);
  }

  setDepthConfig(depthTest: boolean, depthWrite: boolean): void {
    this.material.setDepthConfig(depthTest, depthWrite);
  }

  applyAnimationState(state: TypographyAnimationUniforms): void {
    this.material.applyAnimationUniforms(state);
  }

  private clearIsolatedDiag(): void {
    if (this.isolatedRenderer) {
      this.diagRoot.remove(this.isolatedRenderer.getMesh());
      this.isolatedRenderer.dispose();
      this.isolatedRenderer = null;
    }
    if (this.isolatedPetalMesh) {
      this.diagRoot.remove(this.isolatedPetalMesh);
      this.isolatedPetalMesh.geometry.dispose();
      if (Array.isArray(this.isolatedPetalMesh.material)) {
        this.isolatedPetalMesh.material.forEach((m) => m.dispose());
      } else {
        this.isolatedPetalMesh.material.dispose();
      }
      this.isolatedPetalMesh = null;
    }
    this.diagRoot.visible = false;
  }

  setDiagnosticMode(mode: DiagnosticMode): void {
    this.currentDiagMode = mode;
    this.clearIsolatedDiag();
    this.material.setDepthConfig(true, true);
    this.material.setSide(THREE.FrontSide);

    switch (mode) {
      case 'GUIDE MESHES ONLY':
        this.root.visible = false;
        this.atlasPlane.visible = false;
        break;

      case 'TYPOGRAPHY HIDDEN':
        this.root.visible = false;
        this.atlasPlane.visible = false;
        break;

      case 'TYPOGRAPHY ONLY':
      case 'PRODUCTION':
        this.root.visible = true;
        this.material.setShaderMode(0);
        this.atlasPlane.visible = false;
        break;

      case 'UNLIT DEBUG':
        this.root.visible = true;
        this.material.setShaderMode(1);
        this.atlasPlane.visible = false;
        break;

      case 'ATLAS INSPECTION':
        this.root.visible = true;
        this.material.setShaderMode(0);
        this.atlasPlane.visible = true;
        break;

      case 'TEST 1: SCREEN A':
        this.root.visible = false;
        this.atlasPlane.visible = false;
        this.material.setSide(THREE.DoubleSide);
        this.buildTest1ScreenA();
        break;

      case 'TEST 2: GLYPH ATLAS':
        this.root.visible = false;
        this.atlasPlane.visible = true;
        break;

      case 'TEST 3: WORLD TEXT':
        this.root.visible = false;
        this.atlasPlane.visible = false;
        this.material.setSide(THREE.DoubleSide);
        this.buildTest3WorldText();
        break;

      case 'TEST 4: SINGLE PETAL':
        this.root.visible = false;
        this.atlasPlane.visible = false;
        this.buildTest4SinglePetal();
        break;
    }
  }

  getDiagnosticMode(): DiagnosticMode {
    return this.currentDiagMode;
  }

  private buildTest1ScreenA(): void {
    const m = this.atlas.getMetrics('A');
    const inst: CharacterInstance = {
      position: new THREE.Vector3(0, 1.0, 5.0),
      normal: new THREE.Vector3(0, 0, 1),
      tangent: new THREE.Vector3(1, 0, 0),
      bitangent: new THREE.Vector3(0, 1, 0),
      char: 'A',
      glyphIndex: m.index,
      uvRect: m.uv,
      color: new THREE.Color(1, 0.2, 0.9),
      scale: [1.6, 2.4],
      brightness: 1.0,
      opacity: 1.0,
      surfaceCategory: 0,
      seed: 0.5,
    };
    this.material.setShaderMode(1);
    this.isolatedRenderer = new CharacterRenderer([inst], this.material);
    this.diagRoot.add(this.isolatedRenderer.getMesh());
    this.diagRoot.visible = true;
  }

  private buildTest3WorldText(): void {
    const lines = ['AVINAASH', 'AYUSHI', 'AVINAASH', 'AYUSHI'];
    const instances: CharacterInstance[] = [];
    const charW = 0.48;
    const charH = 0.72;
    const spacingX = 0.54;
    const spacingY = 0.95;

    lines.forEach((line, rowIdx) => {
      const startX = -((line.length - 1) * spacingX) * 0.5;
      const y = 2.2 - rowIdx * spacingY;
      const color = rowIdx % 2 === 0 ? new THREE.Color(0xff2e55) : new THREE.Color(0x38b96b);

      for (let colIdx = 0; colIdx < line.length; colIdx++) {
        const ch = line[colIdx];
        const m = this.atlas.getMetrics(ch);
        instances.push({
          position: new THREE.Vector3(startX + colIdx * spacingX, y, 0),
          normal: new THREE.Vector3(0, 0, 1),
          tangent: new THREE.Vector3(1, 0, 0),
          bitangent: new THREE.Vector3(0, 1, 0),
          char: ch,
          glyphIndex: m.index,
          uvRect: m.uv,
          color: color.clone(),
          scale: [charW, charH],
          brightness: 1.0,
          opacity: 1.0,
          surfaceCategory: 0,
          seed: 0.5,
        });
      }
    });

    this.material.setShaderMode(1);
    this.isolatedRenderer = new CharacterRenderer(instances, this.material);
    this.diagRoot.add(this.isolatedRenderer.getMesh());
    this.diagRoot.visible = true;
  }

  private buildTest4SinglePetal(): void {
    const outerLayer = PETAL_LAYERS[PETAL_LAYERS.length - 1];
    const params = buildPetalParams(outerLayer, 0, 0, 0, 0);
    const petalGeo = createPetalGeometry(params);
    const petalMat = new THREE.MeshStandardMaterial({
      color: ROSE_MATERIAL.outerPetalColor,
      roughness: ROSE_MATERIAL.roughness,
      metalness: ROSE_MATERIAL.metalness,
      side: THREE.FrontSide,
    });

    this.isolatedPetalMesh = new THREE.Mesh(petalGeo, petalMat);
    const scale = 3.2;
    this.isolatedPetalMesh.position.set(0, -0.8, 0);
    this.isolatedPetalMesh.rotation.set(0.25, 0, 0);
    this.isolatedPetalMesh.scale.setScalar(scale);
    this.isolatedPetalMesh.updateMatrixWorld(true);
    this.diagRoot.add(this.isolatedPetalMesh);

    const density = DENSITY_PRESETS[this.currentDensity];
    const samples = this.sampler.sampleSingleTestPetal(this.isolatedPetalMesh.matrixWorld, density);
    for (const s of samples) {
      s.scaleFactor *= scale;
    }

    const instances = this.distributor.distribute(samples, this.atlas, density);
    this.material.setShaderMode(0);
    this.isolatedRenderer = new CharacterRenderer(instances, this.material);
    this.diagRoot.add(this.isolatedRenderer.getMesh());
    this.diagRoot.visible = true;
  }

  private rebuildInstances(preset: DensityPreset): void {
    if (this.renderer) {
      this.root.remove(this.renderer.getMesh());
      this.renderer.dispose();
      this.renderer = null;
    }

    const instances = this.assembly.buildBouquet(preset);
    this.renderer = new CharacterRenderer(instances, this.material);
    this.root.add(this.renderer.getMesh());
  }

  update(_deltaTime: number, elapsedTime: number): void {
    this.material.updateTime(elapsedTime);
  }

  dispose(): void {
    this.clearIsolatedDiag();
    if (this.renderer) {
      this.root.remove(this.renderer.getMesh());
      this.renderer.dispose();
      this.renderer = null;
    }
    this.material.dispose();
    this.atlas.dispose();
    this.atlasPlane.geometry.dispose();
    if (Array.isArray(this.atlasPlane.material)) {
      this.atlasPlane.material.forEach((m) => m.dispose());
    } else {
      this.atlasPlane.material.dispose();
    }
    this.atlasPlane.parent?.remove(this.atlasPlane);
    this.diagRoot.parent?.remove(this.diagRoot);
    this.root.parent?.remove(this.root);
  }
}
