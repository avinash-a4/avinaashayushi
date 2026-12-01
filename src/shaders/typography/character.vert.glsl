/**
 * character.vert.glsl — GPU Instanced Typography Vertex Shader (Phase 4).
 *
 * Applies:
 *   • Per-flower hierarchical delta sway matrices (uRoseDeltaMatrices[3])
 *   • Height-weighted organic stem/leaf sway anchored at bouquet base (0, -1.5, 0)
 *   • Local surface tangent-space quad expansion
 */

// Per-instance attributes (custom only — position & uv injected by Three.js)
attribute vec3 instancePosition;
attribute vec3 instanceNormal;
attribute vec3 instanceTangent;
attribute vec3 instanceBitangent;
attribute vec2 instanceScale;
attribute vec4 instanceUVRect; // [u0, v0, u1, v1]
attribute vec3 instanceColor;
attribute vec4 instanceParams; // [brightness, opacity, category, seed]
attribute vec4 instanceAnim;   // [progress, groupId, stemWeight, unused]

uniform float uTime;
uniform mat4 uRoseDeltaMatrices[3];
uniform vec2 uStemSwayAngles;

varying vec2 vUv;
varying vec3 vColor;
varying float vBrightness;
varying float vOpacity;
varying float vCategory;
varying float vProgress;
varying float vGroupId;
varying vec3 vNormal;
varying vec3 vWorldPosition;

mat3 buildStemRot(float ax, float az) {
  float cx = cos(ax);
  float sx = sin(ax);
  float cz = cos(az);
  float sz = sin(az);
  // Column-major Rx(ax) * Rz(az) matching THREE.Euler(ax, 0, az, 'XYZ')
  return mat3(
    vec3(cz,  cx * sz, sx * sz),
    vec3(-sz, cx * cz, sx * cz),
    vec3(0.0, -sx,     cx)
  );
}

void main() {
  float groupId = instanceAnim.y;
  float stemWeight = instanceAnim.z;

  vec3 basePos = instancePosition;
  vec3 t = normalize(instanceTangent);
  vec3 b = normalize(instanceBitangent);
  vec3 n = normalize(instanceNormal);

  if (groupId < 0.5) {
    mat4 dm = uRoseDeltaMatrices[0];
    basePos = (dm * vec4(basePos, 1.0)).xyz;
    mat3 dm3 = mat3(dm);
    t = normalize(dm3 * t);
    b = normalize(dm3 * b);
    n = normalize(dm3 * n);
  } else if (groupId < 1.5) {
    mat4 dm = uRoseDeltaMatrices[1];
    basePos = (dm * vec4(basePos, 1.0)).xyz;
    mat3 dm3 = mat3(dm);
    t = normalize(dm3 * t);
    b = normalize(dm3 * b);
    n = normalize(dm3 * n);
  } else if (groupId < 2.5) {
    mat4 dm = uRoseDeltaMatrices[2];
    basePos = (dm * vec4(basePos, 1.0)).xyz;
    mat3 dm3 = mat3(dm);
    t = normalize(dm3 * t);
    b = normalize(dm3 * b);
    n = normalize(dm3 * n);
  } else {
    // Foliage (stems & leaves): bend gracefully from bouquet base (0, -1.5, 0)
    vec3 pivot = vec3(0.0, -1.5, 0.0);
    mat3 stemRot = buildStemRot(uStemSwayAngles.x * stemWeight, uStemSwayAngles.y * stemWeight);
    basePos = pivot + stemRot * (basePos - pivot);
    t = normalize(stemRot * t);
    b = normalize(stemRot * b);
    n = normalize(stemRot * n);
  }

  vec3 localPos = basePos
    + (position.x * instanceScale.x) * t
    + (position.y * instanceScale.y) * b;

  vec4 worldPosition = modelMatrix * vec4(localPos, 1.0);

  vWorldPosition = worldPosition.xyz;
  vNormal = normalize(mat3(modelMatrix) * n);
  vColor = instanceColor;
  vBrightness = instanceParams.x;
  vOpacity = instanceParams.y;
  vCategory = instanceParams.z;
  vProgress = instanceAnim.x;
  vGroupId = groupId;

  vUv = vec2(
    mix(instanceUVRect.x, instanceUVRect.z, uv.x),
    mix(instanceUVRect.y, instanceUVRect.w, uv.y)
  );

  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
