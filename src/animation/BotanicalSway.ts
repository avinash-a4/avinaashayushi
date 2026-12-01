/**
 * BotanicalSway.ts — Gentle organic motion using hierarchical THREE.Group transforms.
 *
 * Hierarchy:
 *   bouquetBasePivot (0, -1.5, 0)
 *     ├── roseCenterPivot (at central stem top)
 *     ├── roseLeftPivot   (at left stem top)
 *     └── roseRightPivot  (at right stem top)
 *
 * Computes:
 *   • uStemSwayAngles (vec2): gentle base stem bend applied progressively by height
 *   • uRoseDeltaMatrices[3]: delta world transform matrices for each flower head,
 *     keeping every rose seamlessly attached to the top of its swaying stem while
 *     adding subtle independent 1.8°–2.4° flower tilt.
 *
 * Zero per-frame heap allocations.
 */
import * as THREE from 'three';
import { ANIMATION_CONFIG } from './AnimationConfig';
import { STEM_CONFIGS } from '../geometry/roses/RoseConfig';
import { degToRad } from '../utils/MathUtils';

const BASE_ORIGIN = new THREE.Vector3(0, -1.5, 0);
const STEM_HEIGHT_SPAN = 3.0;

export class BotanicalSway {
  private readonly bouquetGroup: THREE.Group;
  private readonly roseGroups: THREE.Group[] = [];
  private readonly restAttachPoints: THREE.Vector3[] = [];
  private readonly stemWeights: number[] = [];

  /** Delta matrices (M_current * M_rest_inverse) passed to vertex shader */
  private readonly deltaMatrices: THREE.Matrix4[] = [
    new THREE.Matrix4(),
    new THREE.Matrix4(),
    new THREE.Matrix4(),
  ];

  /** Stem base sway angles (radians): [rotX, rotZ] */
  private readonly stemAngles = new THREE.Vector2(0, 0);

  // Pre-allocated scratch math objects (zero GC pressure in render loop)
  private readonly tmpEuler = new THREE.Euler(0, 0, 0, 'XYZ');
  private readonly tmpStemQuat = new THREE.Quaternion();
  private readonly tmpVec = new THREE.Vector3();
  private readonly tmpRestMatInv = new THREE.Matrix4();

  constructor() {
    this.bouquetGroup = new THREE.Group();
    this.bouquetGroup.name = 'sway-bouquet-root';
    this.bouquetGroup.position.copy(BASE_ORIGIN);

    // Order matches groupId: 0=rose-center, 1=rose-left, 2=rose-right
    const ids = ['rose-center', 'rose-left', 'rose-right'];
    for (const id of ids) {
      const stem = STEM_CONFIGS.find((s) => s.roseId === id);
      const topPt = stem
        ? new THREE.Vector3(stem.points[0].x, stem.points[0].y, stem.points[0].z)
        : new THREE.Vector3(0, 1.4, 0);

      const hNorm = Math.min(1, Math.max(0, (topPt.y - BASE_ORIGIN.y) / STEM_HEIGHT_SPAN));
      const bendWeight = Math.pow(hNorm, 1.35);

      const rosePivot = new THREE.Group();
      rosePivot.name = `sway-${id}`;
      rosePivot.position.copy(topPt).sub(BASE_ORIGIN);

      this.bouquetGroup.add(rosePivot);
      this.roseGroups.push(rosePivot);
      this.restAttachPoints.push(topPt);
      this.stemWeights.push(bendWeight);
    }
  }

  /**
   * Compute hierarchical sway transforms at elapsedTime (zero allocations).
   */
  update(elapsedTime: number, enabled: boolean): {
    deltaMatrices: THREE.Matrix4[];
    stemAngles: THREE.Vector2;
  } {
    if (!enabled) {
      this.stemAngles.set(0, 0);
      for (let i = 0; i < 3; i++) {
        this.deltaMatrices[i].identity();
      }
      return { deltaMatrices: this.deltaMatrices, stemAngles: this.stemAngles };
    }

    const s = ANIMATION_CONFIG.sway;

    // 1. Base stem bend (originates near bottom, sweeps smoothly upward)
    const stemRotX =
      Math.sin((elapsedTime * Math.PI * 2) / s.stem.cycleSecondsX) *
      degToRad(s.stem.maxAngleDegX);
    const stemRotZ =
      Math.sin((elapsedTime * Math.PI * 2) / s.stem.cycleSecondsZ + 0.7) *
      degToRad(s.stem.maxAngleDegZ);
    this.stemAngles.set(stemRotX, stemRotZ);

    // 2. Per-flower local sway configurations (opposing left/right phases)
    const roseCfgs = [s.centralRose, s.leftRose, s.rightRose];

    for (let i = 0; i < 3; i++) {
      const cfg = roseCfgs[i];
      const restAttach = this.restAttachPoints[i];
      const w = this.stemWeights[i];

      // Stem-top displaced position matching the vertex shader stem bend
      this.tmpEuler.set(stemRotX * w, 0, stemRotZ * w);
      this.tmpStemQuat.setFromEuler(this.tmpEuler);

      this.tmpVec.copy(restAttach).sub(BASE_ORIGIN).applyQuaternion(this.tmpStemQuat).add(BASE_ORIGIN);

      // Local flower head sway (around its own stem attachment point)
      const omega = (Math.PI * 2) / cfg.cycleSeconds;
      const localX = Math.sin(elapsedTime * omega + cfg.phaseOffset) * degToRad(cfg.maxAngleDegX);
      const localZ = Math.cos(elapsedTime * omega * 0.87 + cfg.phaseOffset) * degToRad(cfg.maxAngleDegZ);

      const group = this.roseGroups[i];
      group.position.copy(this.tmpVec);
      group.rotation.set(stemRotX * w + localX, 0, stemRotZ * w + localZ);
      group.updateMatrix();

      // Rest matrix is pure translation to restAttach
      this.tmpRestMatInv.makeTranslation(-restAttach.x, -restAttach.y, -restAttach.z);

      // deltaMatrix = M_current * M_rest_inverse
      this.deltaMatrices[i].multiplyMatrices(group.matrix, this.tmpRestMatInv);
    }

    return { deltaMatrices: this.deltaMatrices, stemAngles: this.stemAngles };
  }

  getRoseGroup(index: number): THREE.Group | undefined {
    return this.roseGroups[index];
  }

  getDeltaMatrices(): THREE.Matrix4[] {
    return this.deltaMatrices;
  }

  getStemAngles(): THREE.Vector2 {
    return this.stemAngles;
  }
}
