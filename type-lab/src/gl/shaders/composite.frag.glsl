#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_mask;
uniform vec2 u_resolution;
uniform float u_time;

// Distortion
uniform int u_glitchEnabled;
uniform float u_glitchAmount;
uniform int u_warpEnabled;
uniform float u_warpAmount;
uniform float u_warpScale;
uniform int u_rippleEnabled;
uniform float u_rippleAmount;
uniform float u_rippleScale;
uniform int u_swirlEnabled;
uniform float u_swirlAmount;
uniform int u_pixelateEnabled;
uniform float u_pixelateAmount;

// Noise & texture
uniform int u_flowEnabled;
uniform float u_flowScale;
uniform float u_flowDensity;
uniform int u_grainEnabled;
uniform float u_grainAmount;
uniform int u_cellularEnabled;
uniform float u_cellularScale;
uniform float u_cellularStrength;
uniform int u_turbulenceEnabled;
uniform float u_turbulenceAmount;
uniform float u_turbulenceScale;
uniform int u_speckleEnabled;
uniform float u_speckleAmount;
uniform float u_speckleScale;
uniform int u_ditherEnabled;
uniform float u_ditherStrength;
uniform int u_edgeEnabled;
uniform float u_edgeAmount;

// Mask
uniform int u_erodeEnabled;
uniform float u_erodeAmount;
uniform int u_dilateEnabled;
uniform float u_dilateAmount;
uniform int u_featherEnabled;
uniform float u_featherAmount;
uniform int u_thresholdEnabled;
uniform float u_thresholdAmount;

// Color
uniform vec3 u_inkColor;
uniform vec3 u_paperColor;
uniform int u_invertEnabled;

float bayer4(ivec2 coord) {
  const float m[16] = float[16](
    0.0, 8.0, 2.0, 10.0,
    12.0, 4.0, 14.0, 6.0,
    3.0, 11.0, 1.0, 9.0,
    15.0, 7.0, 13.0, 5.0
  );
  return m[coord.y * 4 + coord.x] / 16.0;
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

vec2 hash2(vec2 p) {
  return vec2(hash(p), hash(p + vec2(17.3, 9.1)));
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 5; i++) {
    value += amp * noise(p);
    p *= 2.02;
    amp *= 0.5;
  }
  return value;
}

float sampleMask(vec2 uv) {
  return texture(u_mask, uv).r;
}

float maskAt(vec2 uv) {
  vec2 px = 1.0 / u_resolution;
  float m = sampleMask(uv);

  if (u_erodeEnabled == 1) {
    float r = u_erodeAmount * 6.0;
    m = min(m, sampleMask(uv + vec2(px.x * r, 0.0)));
    m = min(m, sampleMask(uv - vec2(px.x * r, 0.0)));
    m = min(m, sampleMask(uv + vec2(0.0, px.y * r)));
    m = min(m, sampleMask(uv - vec2(0.0, px.y * r)));
    m = min(m, sampleMask(uv + px * r));
    m = min(m, sampleMask(uv - px * r));
  }

  if (u_dilateEnabled == 1) {
    float r = u_dilateAmount * 6.0;
    m = max(m, sampleMask(uv + vec2(px.x * r, 0.0)));
    m = max(m, sampleMask(uv - vec2(px.x * r, 0.0)));
    m = max(m, sampleMask(uv + vec2(0.0, px.y * r)));
    m = max(m, sampleMask(uv - vec2(0.0, px.y * r)));
    m = max(m, sampleMask(uv + px * r));
    m = max(m, sampleMask(uv - px * r));
  }

  if (u_featherEnabled == 1) {
    float softness = mix(0.001, 0.2, u_featherAmount);
    m = smoothstep(0.5 - softness, 0.5 + softness, m);
  }

  if (u_thresholdEnabled == 1) {
    float t = mix(0.1, 0.9, u_thresholdAmount);
    m = step(t, m);
  }

  return m;
}

float maskEdge(vec2 uv) {
  vec2 px = 1.0 / u_resolution;
  float m = maskAt(uv);
  float gx = maskAt(uv + vec2(px.x, 0.0)) - maskAt(uv - vec2(px.x, 0.0));
  float gy = maskAt(uv + vec2(0.0, px.y)) - maskAt(uv - vec2(0.0, px.y));
  return clamp(length(vec2(gx, gy)) * 4.0, 0.0, 1.0);
}

vec2 applyDistortion(vec2 uv) {
  if (u_pixelateEnabled == 1 && u_pixelateAmount > 0.001) {
    float block = mix(2.0, 80.0, u_pixelateAmount);
    vec2 cells = u_resolution / block;
    uv = (floor(uv * cells) + 0.5) / cells;
  }

  if (u_swirlEnabled == 1 && u_swirlAmount > 0.001) {
    vec2 c = uv - 0.5;
    float dist = length(c);
    float angle = u_swirlAmount * dist * 6.0;
    float s = sin(angle);
    float co = cos(angle);
    uv = vec2(c.x * co - c.y * s, c.x * s + c.y * co) + 0.5;
  }

  if (u_rippleEnabled == 1 && u_rippleAmount > 0.001) {
    float wave = sin((uv.y + uv.x * 0.35) * u_rippleScale * 18.0 + u_time * 1.5);
    uv.x += wave * u_rippleAmount * 0.025;
    uv.y += cos(uv.x * u_rippleScale * 14.0) * u_rippleAmount * 0.015;
  }

  if (u_warpEnabled == 1 && u_warpAmount > 0.001) {
    vec2 p = uv * u_warpScale * 4.0;
    vec2 warp = vec2(fbm(p), fbm(p + vec2(4.7, 2.1))) * 2.0 - 1.0;
    uv += warp * u_warpAmount * 0.04;
  }

  if (u_glitchEnabled == 1 && u_glitchAmount > 0.001) {
    float row = floor(uv.y * u_resolution.y);
    float band = step(0.985, hash(vec2(row, floor(u_time * 3.0))));
    float shift = (hash(vec2(row, 19.7)) - 0.5) * u_glitchAmount * 0.08 * band;
    uv.x = fract(uv.x + shift);
  }

  return uv;
}

float flowPattern(vec2 uv) {
  vec2 p = uv * u_resolution / max(u_resolution.x, u_resolution.y) * u_flowScale;
  float n1 = fbm(p);
  float n2 = fbm(p * 1.7 + vec2(4.2, 1.8));
  float field = n1 + n2 * 0.5;
  float lines = abs(sin(field * 28.0 + fbm(p * 0.6) * 6.0));
  lines = 1.0 - smoothstep(0.0, 0.12, lines);
  return mix(1.0, lines, u_flowDensity);
}

float cellularPattern(vec2 uv) {
  vec2 p = uv * u_cellularScale * 12.0;
  vec2 i = floor(p);
  vec2 f = fract(p);
  float minDist = 1.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 neighbor = vec2(float(x), float(y));
      vec2 point = hash2(i + neighbor);
      vec2 diff = neighbor + point - f;
      minDist = min(minDist, length(diff));
    }
  }
  float cells = smoothstep(0.05, 0.45, minDist);
  return mix(1.0, cells, u_cellularStrength);
}

float turbulencePattern(vec2 uv) {
  vec2 p = uv * u_turbulenceScale * 8.0;
  float n = fbm(p);
  n = fbm(p + n * 2.5);
  n = fbm(p + n * 2.0);
  return mix(1.0, n, u_turbulenceAmount);
}

float specklePattern(vec2 uv) {
  vec2 p = floor(uv * u_resolution / max(1.0, u_speckleScale));
  float s = step(1.0 - u_speckleAmount * 0.12, hash(p));
  return s;
}

float grainPattern(vec2 uv) {
  float g = hash(floor(uv * u_resolution * 0.9)) * 2.0 - 1.0;
  return g * u_grainAmount;
}

float ditherPattern(vec2 uv, float density) {
  ivec2 coord = ivec2(mod(gl_FragCoord.xy, 4.0));
  float threshold = bayer4(coord);
  float grain = hash(floor(gl_FragCoord.xy * 0.75)) * 0.08;
  return step(threshold + grain, density);
}

void main() {
  vec2 uv = applyDistortion(v_uv);
  float mask = maskAt(uv);

  if (mask < 0.02) {
    fragColor = vec4(u_paperColor, 1.0);
    return;
  }

  float edge = maskEdge(uv);
  float interior = mask;

  if (u_edgeEnabled == 1) {
    float edgeNoise = fbm(uv * u_resolution * 0.08) * 2.0 - 1.0;
    float edgeWarp = edge * u_edgeAmount * 0.35;
    interior = smoothstep(0.35 - edgeWarp, 0.65 + edgeWarp, mask + edgeNoise * edgeWarp);
  }

  float density = interior;

  if (u_flowEnabled == 1) density *= flowPattern(uv);
  if (u_cellularEnabled == 1) density *= cellularPattern(uv);
  if (u_turbulenceEnabled == 1) density *= turbulencePattern(uv);
  if (u_speckleEnabled == 1) density *= specklePattern(uv);
  if (u_grainEnabled == 1) density += grainPattern(uv);

  density = clamp(density, 0.0, 1.0);

  float ink = density;

  if (u_ditherEnabled == 1) {
    float dithered = ditherPattern(uv, mix(1.0, density, u_ditherStrength));
    ink = mix(density, dithered, u_ditherStrength);
  }

  ink = step(0.5, ink);

  vec3 color = mix(u_paperColor, u_inkColor, ink);
  if (u_invertEnabled == 1) {
    color = mix(u_inkColor, u_paperColor, ink);
  }

  fragColor = vec4(color, 1.0);
}
