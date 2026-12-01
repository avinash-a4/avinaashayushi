/**
 * ParticleDrift.ts — Subtle cosmic dust particles drifting gently around the bouquet.
 *
 * Uses a single THREE.Points + ShaderMaterial (1 GPU draw call, zero CPU per-frame work).
 * Particles orbit in an outer halo around the bouquet so they never obstruct the typography.
 */
import * as THREE from 'three';
import { ANIMATION_CONFIG } from './AnimationConfig';
import { BOTANICAL_CONFIG } from '../typography/botanical/BotanicalConfig';
import { SeededRandom } from '../utils/SeededRandom';

const PARTICLE_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uYMin;
  uniform float uYMax;
  uniform float uDriftY;
  uniform float uDriftDiag;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float span = uYMax - uYMin;
    float yProgress = mod((position.y - uYMin) + uTime * uDriftY * aSpeed, span);
    float y = uYMin + yProgress;

    // Smooth fade-in at bottom and fade-out at top of drift volume
    float edgeFade = smoothstep(0.0, 0.18, yProgress / span) *
                     (1.0 - smoothstep(0.82, 1.0, yProgress / span));

    // Gentle diagonal & sinusoidal float
    float x = position.x + sin(uTime * 0.35 * aSpeed + aPhase) * 0.25 + uTime * uDriftDiag * 0.08 * sin(aPhase);
    float z = position.z + cos(uTime * 0.30 * aSpeed + aPhase * 1.3) * 0.25;

    // Gentle opacity pulse
    float twinkle = 0.55 + 0.45 * sin(uTime * 1.1 * aSpeed + aPhase * 2.1);

    vColor = aColor;
    vAlpha = edgeFade * twinkle;

    vec4 mvPos = modelViewMatrix * vec4(x, y, z, 1.0);
    gl_PointSize = aSize * uPixelRatio * (10.0 / max(1.0, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const PARTICLE_FRAG = /* glsl */ `
  precision highp float;

  uniform float uMaxOpacity;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    // Soft radial glow falloff
    float falloff = pow(1.0 - d * 2.0, 2.2);
    gl_FragColor = vec4(vColor, falloff * vAlpha * uMaxOpacity);
    #include <colorspace_fragment>
  }
`;

export class ParticleDrift {
  private readonly points: THREE.Points;
  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.ShaderMaterial;

  constructor(scene: THREE.Scene) {
    const cfg = ANIMATION_CONFIG.particles;
    const rng = new SeededRandom(cfg.seed);
    const count = cfg.count;

    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const speeds = new Float32Array(count);

    const cWhite = new THREE.Color(BOTANICAL_CONFIG.palette.softWhite);
    const cPink = new THREE.Color(BOTANICAL_CONFIG.palette.softPink);
    const cEmerald = new THREE.Color(BOTANICAL_CONFIG.palette.brightGreen);
    const tmpColor = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const angle = rng.next() * Math.PI * 2;
      const radius = cfg.minRadius + Math.sqrt(rng.next()) * (cfg.maxRadius - cfg.minRadius);
      const y = cfg.yMin + rng.next() * (cfg.yMax - cfg.yMin);

      positions[i3 + 0] = Math.cos(angle) * radius;
      positions[i3 + 1] = y;
      positions[i3 + 2] = Math.sin(angle) * radius;

      // Mostly warm white, occasional soft pink, rare emerald
      const tint = rng.next();
      if (tint < 0.68) {
        tmpColor.copy(cWhite);
      } else if (tint < 0.90) {
        tmpColor.copy(cPink);
      } else {
        tmpColor.copy(cEmerald);
      }

      colors[i3 + 0] = tmpColor.r;
      colors[i3 + 1] = tmpColor.g;
      colors[i3 + 2] = tmpColor.b;

      sizes[i] = cfg.baseSize * (0.55 + rng.next() * 0.85);
      phases[i] = rng.next() * Math.PI * 2;
      speeds[i] = 0.6 + rng.next() * 0.8;
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    this.geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    this.geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

    this.material = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uYMin: { value: cfg.yMin },
        uYMax: { value: cfg.yMax },
        uDriftY: { value: cfg.driftSpeedY },
        uDriftDiag: { value: cfg.driftSpeedDiag },
        uMaxOpacity: { value: cfg.maxOpacity },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.name = 'cosmic-particle-drift';
    this.points.renderOrder = 3;
    scene.add(this.points);
  }

  update(elapsedTime: number, enabled: boolean): void {
    this.points.visible = enabled;
    if (!enabled) return;
    this.material.uniforms['uTime'].value = elapsedTime;
  }

  dispose(): void {
    this.points.parent?.remove(this.points);
    this.geometry.dispose();
    this.material.dispose();
  }
}
