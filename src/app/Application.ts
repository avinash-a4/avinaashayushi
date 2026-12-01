/**
 * Application.ts — Root application class.
 *
 * Phase 4 — The Living Bouquet:
 * Integrates AnimationManager (BreathingGlow, TravelingLight, BotanicalSway,
 * ParticleDrift, AmbientTwinkle) with pause/resume support via key 'A'.
 */
import { Renderer } from '../core/Renderer';
import { SceneManager } from '../core/SceneManager';
import { CameraManager } from '../core/CameraManager';
import { ResizeManager } from '../core/ResizeManager';
import { RenderLoop } from '../core/RenderLoop';
import { OrbitController } from '../interaction/OrbitController';
import { Lighting } from '../environment/Lighting';
import { Starfield } from '../environment/Starfield';
import { PerformanceMonitor } from '../utils/PerformanceMonitor';
import { BouquetScene } from '../geometry/BouquetScene';
import { TypographyManager } from '../typography/TypographyManager';
import { AnimationManager } from '../animation/AnimationManager';
import type { DiagnosticMode } from '../typography/TypographyManager';
import type { ShaderDebugMode } from '../typography/TypographyMaterial';
import type { DensityPreset } from '../typography/TypographyConfig';

export class Application {
  private readonly renderer: Renderer;
  private readonly sceneManager: SceneManager;
  private readonly cameraManager: CameraManager;
  private readonly resizeManager: ResizeManager;
  private readonly renderLoop: RenderLoop;
  private readonly orbitController: OrbitController;
  private readonly lighting: Lighting;
  private readonly starfield: Starfield;
  private readonly perfMonitor: PerformanceMonitor;
  private readonly bouquet: BouquetScene;
  private readonly typography: TypographyManager;
  private readonly animation: AnimationManager;

  constructor() {
    // ── Core systems ──────────────────────────────────────
    this.renderer      = new Renderer();
    this.sceneManager  = new SceneManager();
    this.cameraManager = new CameraManager();
    this.resizeManager = new ResizeManager(this.renderer, this.cameraManager);
    this.perfMonitor   = new PerformanceMonitor();

    // ── Render loop ───────────────────────────────────────
    this.renderLoop = new RenderLoop(
      this.renderer,
      this.sceneManager,
      this.cameraManager,
      this.perfMonitor
    );

    // ── Interaction ───────────────────────────────────────
    this.orbitController = new OrbitController(this.cameraManager, this.renderer);
    this.renderLoop.register(this.orbitController);

    // ── Environment ───────────────────────────────────────
    const scene = this.sceneManager.getScene();
    this.lighting = new Lighting(scene);
    this.lighting.enableRoseLight(scene);

    this.starfield = new Starfield(scene);

    // ── Botanical Shape Guide Geometry (hidden in PRODUCTION) ─
    this.bouquet = new BouquetScene(scene);

    // ── Phase 3.5 Typographic Botanical Sculpture ─────────
    this.typography = new TypographyManager(scene);

    // ── Phase 4 Living Bouquet Animation Engine ───────────
    this.animation = new AnimationManager(scene, this.typography, this.starfield);
    this.renderLoop.register(this.animation);

    // Default to pure typographic PRODUCTION mode
    this.setDiagnosticMode('PRODUCTION');

    // ── UI ────────────────────────────────────────────────
    this.buildUI();

    // ── Keyboard shortcuts ────────────────────────────────
    window.addEventListener('keydown', this.onKeyDown);

    // Expose diagnostic handle
    (window as unknown as Record<string, unknown>)['__BOUQUET_APP__'] = this;
  }

  public setDiagnosticMode(mode: DiagnosticMode): void {
    const showGuideMeshes = mode === 'GUIDE MESHES ONLY';
    this.bouquet.setVisible(showGuideMeshes);

    const showParticles =
      mode === 'PRODUCTION' || mode === 'TYPOGRAPHY ONLY' || mode === 'UNLIT DEBUG';
    this.animation.setParticlesVisible(showParticles);

    this.typography.setDiagnosticMode(mode);
    this.updatePerfStats();
  }

  public setShaderMode(mode: ShaderDebugMode): void {
    this.typography.setShaderMode(mode);
  }

  public setDepthConfig(depthTest: boolean, depthWrite: boolean): void {
    this.typography.setDepthConfig(depthTest, depthWrite);
  }

  public toggleAnimation(): boolean {
    const paused = this.animation.togglePause();
    this.updatePerfStats();
    return paused;
  }

  public getDiagnostics() {
    return {
      mode: this.typography.getDiagnosticMode(),
      density: this.typography.getDensity(),
      glyphs: this.typography.getCharacterCount(),
      animation: this.animation.getStateSnapshot(),
      attributes: this.typography.getValidationReport(),
      atlas: this.typography.getAtlasDiagnostics(),
      renderInfo: this.renderer.getRenderer().info.render,
      cameraPos: this.cameraManager.getCamera().position.toArray(),
    };
  }

  private updatePerfStats(): void {
    const count = this.typography.getCharacterCount();
    const density = this.typography.getDensity();
    const diag = this.typography.getDiagnosticMode();
    const animState = this.animation.isPaused() ? 'PAUSED' : 'LIVING';
    this.perfMonitor.setExtraInfo(
      `Glyphs&nbsp;&nbsp;&nbsp;&nbsp;${count}<br>` +
      `Density&nbsp;&nbsp;&nbsp;${density}<br>` +
      `Mode&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;${diag}<br>` +
      `Anim&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;${animState}`
    );
  }

  private buildUI(): void {
    const existing = document.getElementById('ui-hint');
    if (existing) existing.remove();

    const hint = document.createElement('div');
    hint.id = 'ui-hint';
    hint.innerHTML =
      'Drag to rotate&nbsp;&nbsp;•&nbsp;&nbsp;Scroll to zoom&nbsp;&nbsp;•&nbsp;&nbsp;Right-drag to pan<br>' +
      'R = Reset camera&nbsp;&nbsp;•&nbsp;&nbsp;T = Density (LOW/BALANCED/HIGH)&nbsp;&nbsp;•&nbsp;&nbsp;<span style="color:#ffd2b8">A = Pause/Resume animation</span><br>' +
      '<span style="color:#7fff7f">0=Hide Typography, 1=Guide Meshes, 3=Unlit, 4=PRODUCTION, 5=Atlas</span>';
    document.body.appendChild(hint);
  }

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    switch (e.key) {
      case 'a':
      case 'A':
        this.toggleAnimation();
        break;

      case 'r':
      case 'R':
        this.orbitController.reset();
        break;

      case 't':
      case 'T': {
        const current = this.typography.getDensity();
        let next: DensityPreset = 'BALANCED';
        if (current === 'LOW') next = 'BALANCED';
        else if (current === 'BALANCED') next = 'HIGH';
        else if (current === 'HIGH') next = 'LOW';

        this.typography.setDensity(next);
        this.updatePerfStats();
        break;
      }

      case '0':
        this.setDiagnosticMode('TYPOGRAPHY HIDDEN');
        break;

      case '1':
        this.setDiagnosticMode('GUIDE MESHES ONLY');
        break;

      case '2':
        this.setDiagnosticMode('TYPOGRAPHY ONLY');
        break;

      case '3':
        this.setDiagnosticMode('UNLIT DEBUG');
        break;

      case '4':
        this.setDiagnosticMode('PRODUCTION');
        break;

      case '5':
        this.setDiagnosticMode('ATLAS INSPECTION');
        break;

      case '6':
        this.setDiagnosticMode('TEST 1: SCREEN A');
        break;

      case '7':
        this.setDiagnosticMode('TEST 2: GLYPH ATLAS');
        break;

      case '8':
        this.setDiagnosticMode('TEST 3: WORLD TEXT');
        break;

      case '9':
        this.setDiagnosticMode('TEST 4: SINGLE PETAL');
        break;

      case 'p':
      case 'P':
        this.captureScreenshot();
        break;
    }
  };

  private captureScreenshot(): void {
    const canvas = this.renderer.getCanvas();
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `bouquet_${this.typography.getDiagnosticMode().replace(/[^A-Z0-9]/gi, '_')}_${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
    console.info(`Screenshot captured: ${link.download}`);
  }

  start(): void {
    this.renderLoop.start();
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    this.renderLoop.dispose();
    this.orbitController.dispose();
    this.animation.dispose();
    this.starfield.dispose();
    this.lighting.dispose();
    this.typography.dispose();
    this.bouquet.dispose();
    this.sceneManager.dispose();
    this.renderer.dispose();
    this.resizeManager.dispose();
    this.perfMonitor.dispose();
  }
}
