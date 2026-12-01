/**
 * character.frag.glsl — GPU Instanced Typography Fragment Shader (Phase 4).
 *
 * Features:
 *   • Distance-adaptive alpha-discard for crisp close-up text and lush distant silhouettes
 *   • Sculptural key/fill/rim lighting
 *   • Breathing Glow (per-rose & foliage sinusoidal brightness)
 *   • Traveling Light (narrow Gaussian shimmer along ribbon progression)
 */

precision highp float;

uniform sampler2D uAtlas;
uniform float uAlphaTest;
uniform float uTime;
uniform int uShaderMode;

// Phase 4 animation uniforms
uniform vec4 uGroupBrightness; // [center, left, right, foliage]
uniform float uShimmerPhase;
uniform float uShimmerWidth;
uniform float uShimmerPetalStrength;
uniform float uShimmerFoliageStrength;
uniform vec3 uPetalHighlightColor;
uniform vec3 uFoliageHighlightColor;

varying vec2 vUv;
varying vec3 vColor;
varying float vBrightness;
varying float vOpacity;
varying float vCategory;
varying float vProgress;
varying float vGroupId;
varying vec3 vNormal;
varying vec3 vWorldPosition;

float getGroupBreath() {
  if (vGroupId < 0.5) return uGroupBrightness.x;
  if (vGroupId < 1.5) return uGroupBrightness.y;
  if (vGroupId < 2.5) return uGroupBrightness.z;
  return uGroupBrightness.w;
}

void main() {
  if (uShaderMode == 4) {
    gl_FragColor = vec4(vColor, 1.0);
    #include <colorspace_fragment>
    return;
  }

  vec4 atlasSample = texture2D(uAtlas, vUv);

  float camDist = length(cameraPosition - vWorldPosition);
  float adaptiveAlphaTest = mix(uAlphaTest, 0.06, smoothstep(5.0, 13.0, camDist));

  if (atlasSample.a < adaptiveAlphaTest) {
    discard;
  }

  float glyphAlpha = clamp(atlasSample.a * vOpacity, 0.0, 1.0);

  if (uShaderMode == 2) {
    gl_FragColor = vec4(vec3(1.0), glyphAlpha);
    #include <colorspace_fragment>
    return;
  }

  if (uShaderMode == 3) {
    gl_FragColor = vec4(1.0, 0.1, 0.85, glyphAlpha);
    #include <colorspace_fragment>
    return;
  }

  if (uShaderMode == 1) {
    gl_FragColor = vec4(vColor * vBrightness * 1.25, glyphAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    return;
  }

  // Sculptural 3D lighting
  vec3 n = normalize(vNormal);
  vec3 viewDir = normalize(cameraPosition - vWorldPosition);
  vec3 keyDir = normalize(vec3(0.35, 0.85, 0.65));
  vec3 fillDir = normalize(vec3(-0.65, -0.15, 0.55));

  float keyDiff = max(dot(n, keyDir), 0.0);
  float fillDiff = max(dot(n, fillDir), 0.0);
  float rim = pow(1.0 - clamp(abs(dot(n, viewDir)), 0.0, 1.0), 2.0);

  float lightFactor = 0.52 + keyDiff * 0.78 + fillDiff * 0.24 + rim * 0.30;

  // Phase 4 Breathing Glow
  float breath = getGroupBreath();
  vec3 rgb = vColor * (vBrightness * breath) * lightFactor;

  // Phase 4 Traveling Light shimmer (narrow Gaussian sweep along ribbon progression)
  float distPhase = abs(fract(vProgress - uShimmerPhase + 0.5) - 0.5);
  float pulse = exp(-(distPhase * distPhase) / max(0.0001, 2.0 * uShimmerWidth * uShimmerWidth));

  if (vCategory < 3.5) {
    rgb += uPetalHighlightColor * (pulse * uShimmerPetalStrength * (0.45 + 0.55 * lightFactor));
  } else {
    rgb += uFoliageHighlightColor * (pulse * uShimmerFoliageStrength * (0.45 + 0.55 * lightFactor));
  }

  gl_FragColor = vec4(rgb, glyphAlpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
