/**
 * SceneManager.ts — Owns the THREE.Scene and its background.
 *
 * Responsible for creating, configuring and disposing the scene.
 * Other modules receive the scene object via getScene().
 */
import * as THREE from 'three';
import { SCENE_CONFIG } from '../app/Config';

export class SceneManager {
  private readonly scene: THREE.Scene;

  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(SCENE_CONFIG.backgroundColor);

    // Optional: subtle fog to soften distant stars — very light
    this.scene.fog = new THREE.FogExp2(SCENE_CONFIG.backgroundColor, 0.0012);
  }

  getScene(): THREE.Scene {
    return this.scene;
  }

  dispose(): void {
    // Dispose any geometries / materials added directly to the scene
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        if (Array.isArray(object.material)) {
          object.material.forEach((m) => m.dispose());
        } else {
          object.material.dispose();
        }
      }
    });
  }
}
