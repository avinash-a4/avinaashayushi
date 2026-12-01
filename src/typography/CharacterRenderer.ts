/**
 * CharacterRenderer.ts — GPU Instanced Mesh Renderer for Typography.
 *
 * Batches tens of thousands of character instances into a single
 * THREE.InstancedBufferGeometry, executing in a single draw call.
 * Validates all 8 per-instance GPU attributes on construction.
 */
import * as THREE from 'three';
import type { CharacterInstance } from './CharacterInstance';
import type { TypographyMaterial } from './TypographyMaterial';

export interface AttributeValidationReport {
  instanceCount: number;
  minScale: [number, number];
  maxScale: [number, number];
  boundsMin: [number, number, number];
  boundsMax: [number, number, number];
  invalidVectors: number;
  invalidUVRects: number;
  zeroLengthNormals: number;
  zeroLengthTangents: number;
  invalidColors: number;
  attributeSummary: Array<{ name: string; itemSize: number; length: number; expectedLength: number }>;
}

export class CharacterRenderer {
  private readonly mesh: THREE.Mesh;
  private readonly geometry: THREE.InstancedBufferGeometry;
  private readonly instanceCount: number;
  private readonly validationReport: AttributeValidationReport;

  constructor(instances: CharacterInstance[], typographyMaterial: TypographyMaterial) {
    this.instanceCount = instances.length;

    // 1. Create base unit quad geometry (centered at origin, facing +Z)
    this.geometry = new THREE.InstancedBufferGeometry();
    this.geometry.instanceCount = this.instanceCount;

    const quadPositions = new Float32Array([
      -0.5, -0.5, 0.0,
       0.5, -0.5, 0.0,
       0.5,  0.5, 0.0,
      -0.5,  0.5, 0.0,
    ]);

    const quadUVs = new Float32Array([
      0.0, 0.0,
      1.0, 0.0,
      1.0, 1.0,
      0.0, 1.0,
    ]);

    const quadIndices = new Uint16Array([
      0, 1, 2,
      0, 2, 3,
    ]);

    this.geometry.setAttribute('position', new THREE.BufferAttribute(quadPositions, 3));
    this.geometry.setAttribute('uv', new THREE.BufferAttribute(quadUVs, 2));
    this.geometry.setIndex(new THREE.BufferAttribute(quadIndices, 1));

    // 2. Populate per-instance attribute arrays
    const posArray   = new Float32Array(this.instanceCount * 3);
    const normArray  = new Float32Array(this.instanceCount * 3);
    const tanArray   = new Float32Array(this.instanceCount * 3);
    const biArray    = new Float32Array(this.instanceCount * 3);
    const scaleArray = new Float32Array(this.instanceCount * 2);
    const uvRectArray= new Float32Array(this.instanceCount * 4);
    const colArray   = new Float32Array(this.instanceCount * 3);
    const paramArray = new Float32Array(this.instanceCount * 4);
    const animArray  = new Float32Array(this.instanceCount * 4);

    for (let i = 0; i < this.instanceCount; i++) {
      const inst = instances[i];
      const i2 = i * 2;
      const i3 = i * 3;
      const i4 = i * 4;

      posArray[i3 + 0] = inst.position.x;
      posArray[i3 + 1] = inst.position.y;
      posArray[i3 + 2] = inst.position.z;

      normArray[i3 + 0] = inst.normal.x;
      normArray[i3 + 1] = inst.normal.y;
      normArray[i3 + 2] = inst.normal.z;

      tanArray[i3 + 0] = inst.tangent.x;
      tanArray[i3 + 1] = inst.tangent.y;
      tanArray[i3 + 2] = inst.tangent.z;

      biArray[i3 + 0] = inst.bitangent.x;
      biArray[i3 + 1] = inst.bitangent.y;
      biArray[i3 + 2] = inst.bitangent.z;

      scaleArray[i2 + 0] = inst.scale[0];
      scaleArray[i2 + 1] = inst.scale[1];

      uvRectArray[i4 + 0] = inst.uvRect[0];
      uvRectArray[i4 + 1] = inst.uvRect[1];
      uvRectArray[i4 + 2] = inst.uvRect[2];
      uvRectArray[i4 + 3] = inst.uvRect[3];

      colArray[i3 + 0] = inst.color.r;
      colArray[i3 + 1] = inst.color.g;
      colArray[i3 + 2] = inst.color.b;

      paramArray[i4 + 0] = inst.brightness;
      paramArray[i4 + 1] = inst.opacity;
      paramArray[i4 + 2] = inst.surfaceCategory;
      paramArray[i4 + 3] = inst.seed;

      animArray[i4 + 0] = inst.progress ?? 0;
      animArray[i4 + 1] = inst.groupId ?? 0;
      animArray[i4 + 2] = inst.stemWeight ?? 0;
      animArray[i4 + 3] = 0;
    }

    // 3. Attach instanced attributes to geometry
    this.geometry.setAttribute('instancePosition', new THREE.InstancedBufferAttribute(posArray, 3));
    this.geometry.setAttribute('instanceNormal', new THREE.InstancedBufferAttribute(normArray, 3));
    this.geometry.setAttribute('instanceTangent', new THREE.InstancedBufferAttribute(tanArray, 3));
    this.geometry.setAttribute('instanceBitangent', new THREE.InstancedBufferAttribute(biArray, 3));
    this.geometry.setAttribute('instanceScale', new THREE.InstancedBufferAttribute(scaleArray, 2));
    this.geometry.setAttribute('instanceUVRect', new THREE.InstancedBufferAttribute(uvRectArray, 4));
    this.geometry.setAttribute('instanceColor', new THREE.InstancedBufferAttribute(colArray, 3));
    this.geometry.setAttribute('instanceParams', new THREE.InstancedBufferAttribute(paramArray, 4));
    this.geometry.setAttribute('instanceAnim', new THREE.InstancedBufferAttribute(animArray, 4));

    this.mesh = new THREE.Mesh(this.geometry, typographyMaterial.getMaterial());
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    this.mesh.name = 'typography-instanced-mesh';

    this.validationReport = this.validateAttributes(
      posArray,
      normArray,
      tanArray,
      biArray,
      scaleArray,
      uvRectArray,
      colArray
    );
  }

  private validateAttributes(
    pos: Float32Array,
    norm: Float32Array,
    tan: Float32Array,
    bi: Float32Array,
    scale: Float32Array,
    uvs: Float32Array,
    cols: Float32Array
  ): AttributeValidationReport {
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;
    let minW = Infinity, maxW = -Infinity;
    let minH = Infinity, maxH = -Infinity;
    let invalidVectors = 0;
    let invalidUVRects = 0;
    let zeroLengthNormals = 0;
    let zeroLengthTangents = 0;
    let invalidColors = 0;

    for (let i = 0; i < this.instanceCount; i++) {
      const i2 = i * 2;
      const i3 = i * 3;
      const i4 = i * 4;

      const px = pos[i3 + 0], py = pos[i3 + 1], pz = pos[i3 + 2];
      const nx = norm[i3 + 0], ny = norm[i3 + 1], nz = norm[i3 + 2];
      const tx = tan[i3 + 0], ty = tan[i3 + 1], tz = tan[i3 + 2];
      const bx = bi[i3 + 0], by = bi[i3 + 1], bz = bi[i3 + 2];

      if (
        !Number.isFinite(px) || !Number.isFinite(py) || !Number.isFinite(pz) ||
        !Number.isFinite(nx) || !Number.isFinite(ny) || !Number.isFinite(nz) ||
        !Number.isFinite(tx) || !Number.isFinite(ty) || !Number.isFinite(tz) ||
        !Number.isFinite(bx) || !Number.isFinite(by) || !Number.isFinite(bz)
      ) {
        invalidVectors++;
      }

      if (px < minX) minX = px; if (px > maxX) maxX = px;
      if (py < minY) minY = py; if (py > maxY) maxY = py;
      if (pz < minZ) minZ = pz; if (pz > maxZ) maxZ = pz;

      const nLenSq = nx * nx + ny * ny + nz * nz;
      const tLenSq = tx * tx + ty * ty + tz * tz;
      if (nLenSq < 1e-6) zeroLengthNormals++;
      if (tLenSq < 1e-6) zeroLengthTangents++;

      const sw = scale[i2 + 0], sh = scale[i2 + 1];
      if (sw < minW) minW = sw; if (sw > maxW) maxW = sw;
      if (sh < minH) minH = sh; if (sh > maxH) maxH = sh;

      const u0 = uvs[i4 + 0], v0 = uvs[i4 + 1], u1 = uvs[i4 + 2], v1 = uvs[i4 + 3];
      if (
        !Number.isFinite(u0) || !Number.isFinite(v0) || !Number.isFinite(u1) || !Number.isFinite(v1) ||
        u0 < 0 || u1 > 1 || v0 < 0 || v1 > 1 || u0 >= u1 || v0 >= v1
      ) {
        invalidUVRects++;
      }

      const cr = cols[i3 + 0], cg = cols[i3 + 1], cb = cols[i3 + 2];
      if (
        !Number.isFinite(cr) || !Number.isFinite(cg) || !Number.isFinite(cb) ||
        cr < 0 || cg < 0 || cb < 0 || cr > 1 || cg > 1 || cb > 1
      ) {
        invalidColors++;
      }
    }

    const expectedSizes: Array<[string, number]> = [
      ['instancePosition', 3],
      ['instanceNormal', 3],
      ['instanceTangent', 3],
      ['instanceBitangent', 3],
      ['instanceScale', 2],
      ['instanceUVRect', 4],
      ['instanceColor', 3],
      ['instanceParams', 4],
      ['instanceAnim', 4],
    ];

    const attributeSummary = expectedSizes.map(([name, expectedSize]) => {
      const attr = this.geometry.getAttribute(name) as THREE.InstancedBufferAttribute | undefined;
      return {
        name,
        itemSize: attr ? attr.itemSize : -1,
        length: attr ? attr.array.length : -1,
        expectedLength: this.instanceCount * expectedSize,
      };
    });

    const report: AttributeValidationReport = {
      instanceCount: this.instanceCount,
      minScale: [Number(minW.toFixed(4)), Number(minH.toFixed(4))],
      maxScale: [Number(maxW.toFixed(4)), Number(maxH.toFixed(4))],
      boundsMin: [Number(minX.toFixed(2)), Number(minY.toFixed(2)), Number(minZ.toFixed(2))],
      boundsMax: [Number(maxX.toFixed(2)), Number(maxY.toFixed(2)), Number(maxZ.toFixed(2))],
      invalidVectors,
      invalidUVRects,
      zeroLengthNormals,
      zeroLengthTangents,
      invalidColors,
      attributeSummary,
    };

    console.info('[CharacterRenderer Attribute Audit]', report);
    return report;
  }

  getValidationReport(): AttributeValidationReport {
    return this.validationReport;
  }

  getMesh(): THREE.Mesh {
    return this.mesh;
  }

  getInstanceCount(): number {
    return this.instanceCount;
  }

  dispose(): void {
    this.geometry.dispose();
  }
}
