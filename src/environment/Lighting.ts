/**
 * Lighting.ts — Scene lighting system.
 *
 * Uses distance-independent DirectionalLights + HemisphereLight
 * paired with calibrated physical PointLights (Three.js r170+ candela units)
 * so crimson petals, emerald leaves, and green stems are richly illuminated
 * against the dark cosmic backdrop.
 */
import * as THREE from 'three';
import { LIGHTING_CONFIG } from '../app/Config';

export class Lighting {
  private readonly ambient: THREE.AmbientLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly fillLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;

  // Extension light slots
  private roseLight: THREE.PointLight | null = null;
  private heartLight: THREE.PointLight | null = null;

  constructor(scene: THREE.Scene) {
    // ── Ambient ───────────────────────────────────────────
    this.ambient = new THREE.AmbientLight(
      LIGHTING_CONFIG.ambientColor,
      LIGHTING_CONFIG.ambientIntensity
    );
    scene.add(this.ambient);

    // ── Hemisphere ────────────────────────────────────────
    this.hemiLight = new THREE.HemisphereLight(
      LIGHTING_CONFIG.hemiSkyColor,
      LIGHTING_CONFIG.hemiGroundColor,
      LIGHTING_CONFIG.hemiIntensity
    );
    scene.add(this.hemiLight);

    // ── Key ───────────────────────────────────────────────
    this.keyLight = new THREE.DirectionalLight(
      LIGHTING_CONFIG.keyLightColor,
      LIGHTING_CONFIG.keyLightIntensity
    );
    const kp = LIGHTING_CONFIG.keyLightPosition;
    this.keyLight.position.set(kp.x, kp.y, kp.z);
    scene.add(this.keyLight);

    // ── Fill ──────────────────────────────────────────────
    this.fillLight = new THREE.DirectionalLight(
      LIGHTING_CONFIG.fillLightColor,
      LIGHTING_CONFIG.fillLightIntensity
    );
    const fp = LIGHTING_CONFIG.fillLightPosition;
    this.fillLight.position.set(fp.x, fp.y, fp.z);
    scene.add(this.fillLight);

    // ── Rim ───────────────────────────────────────────────
    this.rimLight = new THREE.DirectionalLight(
      LIGHTING_CONFIG.rimLightColor,
      LIGHTING_CONFIG.rimLightIntensity
    );
    const rp = LIGHTING_CONFIG.rimLightPosition;
    this.rimLight.position.set(rp.x, rp.y, rp.z);
    scene.add(this.rimLight);
  }

  // ── Extension points ──────────────────────────────────────

  /** Activate the rose petal warm accent point light. */
  enableRoseLight(scene: THREE.Scene): void {
    if (this.roseLight) return;
    this.roseLight = new THREE.PointLight(
      LIGHTING_CONFIG.roseLightColor,
      LIGHTING_CONFIG.roseLightIntensity,
      25,
      2
    );
    const p = LIGHTING_CONFIG.roseLightPosition;
    this.roseLight.position.set(p.x, p.y, p.z);
    scene.add(this.roseLight);
  }

  /** Activate the heart glow point light (Phase 4+). */
  enableHeartLight(scene: THREE.Scene): void {
    if (this.heartLight) return;
    this.heartLight = new THREE.PointLight(0xff4060, 0, 15, 2);
    this.heartLight.position.set(0, 0.5, 1);
    scene.add(this.heartLight);
  }

  dispose(): void {
    [
      this.ambient,
      this.hemiLight,
      this.keyLight,
      this.fillLight,
      this.rimLight,
      this.roseLight,
      this.heartLight,
    ].forEach((light) => {
      if (light) light.dispose();
    });
  }
}
