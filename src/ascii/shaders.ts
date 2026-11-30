export const sceneWgsl = `
struct U { a: vec4<f32>, b: vec4<f32> }
@group(0) @binding(0) var<uniform> u: U;

@vertex
fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> {
  var pts = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  return vec4<f32>(pts[i], 0.0, 1.0);
}

fn rot2(p: vec2<f32>, a: f32) -> vec2<f32> {
  let c = cos(a);
  let s = sin(a);
  return vec2<f32>(c * p.x - s * p.y, s * p.x + c * p.y);
}

fn hash(p: vec2<f32>) -> f32 {
  return fract(sin(dot(p, vec2<f32>(12.9898, 78.233))) * 43758.5453);
}

fn sdBox(p: vec3<f32>, b: vec3<f32>) -> f32 {
  let q = abs(p) - b;
  return length(max(q, vec3<f32>(0.0))) + min(max(q.x, max(q.y, q.z)), 0.0);
}

fn sdRound(p: vec3<f32>, b: vec3<f32>, r: f32) -> f32 {
  return sdBox(p, b - vec3<f32>(r)) - r;
}

fn slab(p: vec3<f32>, c: vec3<f32>, a: f32, h: vec3<f32>) -> f32 {
  let q = p - c;
  return sdBox(vec3<f32>(rot2(q.xy, a), q.z), h);
}

fn map(p: vec3<f32>) -> f32 {
  var d = sdRound(p - vec3<f32>(0.0, 0.0, 0.25), vec3<f32>(1.0, 0.78, 0.38), 0.07);
  d = min(d, sdRound(p - vec3<f32>(0.0, -0.03, -0.5), vec3<f32>(0.82, 0.66, 0.6), 0.09));
  d = max(d, -sdBox(p - vec3<f32>(0.0, 0.03, 0.66), vec3<f32>(0.72, 0.52, 0.1)));
  d = min(d, sdRound(p - vec3<f32>(0.0, -0.86, 0.15), vec3<f32>(0.78, 0.08, 0.5), 0.03));
  d = min(d, slab(p, vec3<f32>(-0.28, 1.02, -0.4), 0.45, vec3<f32>(0.5, 0.016, 0.03)));
  d = min(d, slab(p, vec3<f32>(0.3, 1.0, -0.4), -0.4, vec3<f32>(0.45, 0.016, 0.03)));
  d = min(d, sdRound(p - vec3<f32>(-1.08, 0.3, 0.2), vec3<f32>(0.1, 0.14, 0.15), 0.025));
  d = min(d, sdRound(p - vec3<f32>(-1.08, -0.08, 0.2), vec3<f32>(0.1, 0.14, 0.15), 0.025));
  return d;
}

fn calcNormal(p: vec3<f32>) -> vec3<f32> {
  let e = vec2<f32>(0.0012, -0.0012);
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}

fn toModel(v: vec3<f32>, yaw: f32, pitch: f32) -> vec3<f32> {
  let xz = rot2(v.xz, yaw);
  let a = vec3<f32>(xz.x, v.y, xz.y);
  let yz = rot2(a.yz, -pitch);
  return vec3<f32>(a.x, yz.x, yz.y);
}

fn screenLuma(sx: f32, sy: f32, t: f32, pulse: f32, channel: f32) -> f32 {
  let bar = floor(clamp(sx, 0.0, 0.999) * 6.0);
  var v = 0.62 + 0.28 * sin(bar * 2.4 + 0.7 + channel * 1.7);
  if ((bar == 1.0 && sy > 0.34 && sy < 0.66) || (bar == 4.0 && sy > 0.28 && sy < 0.58)) {
    v = 1.0;
  }
  let band = smoothstep(0.0, 0.1, abs(sy - fract(t * 0.16)));
  v = v * (0.72 + 0.28 * band);
  let c = vec2<f32>(sx - 0.5, sy - 0.5) * 2.0;
  v = v * (1.0 - 0.28 * dot(c, c));
  v = v + (hash(vec2<f32>(sx, sy) * 57.0 + floor(t * 8.0)) - 0.5) * 0.05;
  let noise = hash(floor(vec2<f32>(sx * 30.0, sy * 20.0)) + floor(t * 24.0));
  return clamp(mix(v, noise, pulse) + pulse * 0.15, 0.0, 1.0);
}

@fragment
fn fs(@builtin(position) frag: vec4<f32>) -> @location(0) vec4<f32> {
  let res = u.a.xy;
  let t = u.a.w;
  let yaw = u.b.x;
  let pitch = u.b.y;
  let pulse = u.b.z;
  let channel = u.b.w;

  let uv = vec2<f32>((frag.x / res.x * 2.0 - 1.0) * u.a.z, 1.0 - frag.y / res.y * 2.0);
  let ro = toModel(vec3<f32>(0.0, 0.0, 4.4), yaw, pitch);
  let rd = toModel(normalize(vec3<f32>(uv * 0.36, -1.0)), yaw, pitch);

  var tt = 0.0;
  var hit = false;
  for (var i = 0; i < 80; i = i + 1) {
    let d = map(ro + rd * tt);
    if (d < 0.0015) {
      hit = true;
      break;
    }
    tt = tt + d * 0.92;
    if (tt > 9.0) {
      break;
    }
  }
  if (!hit) {
    return vec4<f32>(0.0);
  }

  let p = ro + rd * tt;
  let n = calcNormal(p);
  let l1 = toModel(normalize(vec3<f32>(0.55, 0.8, 0.6)), yaw, pitch);
  let l2 = toModel(normalize(vec3<f32>(-0.8, -0.1, 0.45)), yaw, pitch);
  let ao = clamp(map(p + n * 0.14) / 0.14, 0.0, 1.0);
  let rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
  var luma = 0.12 + 0.62 * max(dot(n, l1), 0.0) + 0.2 * max(dot(n, l2), 0.0) + 0.25 * rim;
  luma = luma * (0.55 + 0.45 * ao);

  var mat = 0.5;
  let onScreen = abs(p.x) < 0.71 && abs(p.y - 0.03) < 0.51 && p.z > 0.54 && p.z < 0.6 && n.z > 0.9;
  if (onScreen) {
    luma = screenLuma(p.x / 0.72 * 0.5 + 0.5, (p.y - 0.03) / 0.52 * 0.5 + 0.5, t, pulse, channel);
    mat = 1.0;
  }
  return vec4<f32>(clamp(luma, 0.0, 1.0), mat, 0.0, 1.0);
}
`

export const glyphWgsl = `
struct U { a: vec4<f32>, b: vec4<f32> }
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var cells: texture_2d<f32>;
@group(0) @binding(2) var atlas: texture_2d<f32>;

@vertex
fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> {
  var pts = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  return vec4<f32>(pts[i], 0.0, 1.0);
}

@fragment
fn fs(@builtin(position) frag: vec4<f32>) -> @location(0) vec4<f32> {
  let gw = u.a.z;
  let gh = u.a.w;
  let px = vec2<i32>(i32(floor(frag.x)), i32(floor(frag.y)));
  let cell = vec2<i32>(i32(floor(frag.x / gw)), i32(floor(frag.y / gh)));
  if (cell.x >= i32(u.a.x) || cell.y >= i32(u.a.y)) {
    return vec4<f32>(0.0);
  }
  let c = textureLoad(cells, cell, 0);
  if (c.a < 0.5) {
    return vec4<f32>(0.0);
  }
  let count = u.b.z;
  let gi = i32(clamp(floor(c.r * (count - 1.0) + 0.5), 0.0, count - 1.0));
  let local = px - cell * vec2<i32>(i32(gw), i32(gh));
  let cov = textureLoad(atlas, vec2<i32>(gi * i32(gw) + local.x, local.y), 0).a;

  let rose = vec3<f32>(0.949, 0.769, 0.812);
  let body = vec3<f32>(0.66, 0.62, 0.68);
  let tint = select(body, rose, c.g > 0.75);
  let col = min(tint * (0.5 + 0.7 * c.r), vec3<f32>(1.0));
  return vec4<f32>(col * cov, cov);
}
`

export const glslVertex = `#version 300 es
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(p, 0.0, 1.0);
}
`

export const glslScene = `#version 300 es
precision highp float;
uniform vec4 uA;
uniform vec4 uB;
out vec4 o;

vec2 rot2(vec2 p, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

float sdBox(vec3 p, vec3 b) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}

float sdRound(vec3 p, vec3 b, float r) {
  return sdBox(p, b - vec3(r)) - r;
}

float slab(vec3 p, vec3 c, float a, vec3 h) {
  vec3 q = p - c;
  return sdBox(vec3(rot2(q.xy, a), q.z), h);
}

float map(vec3 p) {
  float d = sdRound(p - vec3(0.0, 0.0, 0.25), vec3(1.0, 0.78, 0.38), 0.07);
  d = min(d, sdRound(p - vec3(0.0, -0.03, -0.5), vec3(0.82, 0.66, 0.6), 0.09));
  d = max(d, -sdBox(p - vec3(0.0, 0.03, 0.66), vec3(0.72, 0.52, 0.1)));
  d = min(d, sdRound(p - vec3(0.0, -0.86, 0.15), vec3(0.78, 0.08, 0.5), 0.03));
  d = min(d, slab(p, vec3(-0.28, 1.02, -0.4), 0.45, vec3(0.5, 0.016, 0.03)));
  d = min(d, slab(p, vec3(0.3, 1.0, -0.4), -0.4, vec3(0.45, 0.016, 0.03)));
  d = min(d, sdRound(p - vec3(-1.08, 0.3, 0.2), vec3(0.1, 0.14, 0.15), 0.025));
  d = min(d, sdRound(p - vec3(-1.08, -0.08, 0.2), vec3(0.1, 0.14, 0.15), 0.025));
  return d;
}

vec3 calcNormal(vec3 p) {
  vec2 e = vec2(0.0012, -0.0012);
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}

vec3 toModel(vec3 v, float yaw, float pitch) {
  vec2 xz = rot2(v.xz, yaw);
  vec3 a = vec3(xz.x, v.y, xz.y);
  vec2 yz = rot2(a.yz, -pitch);
  return vec3(a.x, yz.x, yz.y);
}

float screenLuma(float sx, float sy, float t, float pulse, float channel) {
  float bar = floor(clamp(sx, 0.0, 0.999) * 6.0);
  float v = 0.62 + 0.28 * sin(bar * 2.4 + 0.7 + channel * 1.7);
  if ((bar == 1.0 && sy > 0.34 && sy < 0.66) || (bar == 4.0 && sy > 0.28 && sy < 0.58)) {
    v = 1.0;
  }
  float band = smoothstep(0.0, 0.1, abs(sy - fract(t * 0.16)));
  v = v * (0.72 + 0.28 * band);
  vec2 c = vec2(sx - 0.5, sy - 0.5) * 2.0;
  v = v * (1.0 - 0.28 * dot(c, c));
  v = v + (hash(vec2(sx, sy) * 57.0 + floor(t * 8.0)) - 0.5) * 0.05;
  float noise = hash(floor(vec2(sx * 30.0, sy * 20.0)) + floor(t * 24.0));
  return clamp(mix(v, noise, pulse) + pulse * 0.15, 0.0, 1.0);
}

void main() {
  vec2 res = uA.xy;
  float t = uA.w;
  float yaw = uB.x;
  float pitch = uB.y;
  float pulse = uB.z;
  float channel = uB.w;

  vec2 uv = vec2((gl_FragCoord.x / res.x * 2.0 - 1.0) * uA.z, gl_FragCoord.y / res.y * 2.0 - 1.0);
  vec3 ro = toModel(vec3(0.0, 0.0, 4.4), yaw, pitch);
  vec3 rd = toModel(normalize(vec3(uv * 0.36, -1.0)), yaw, pitch);

  float tt = 0.0;
  bool hit = false;
  for (int i = 0; i < 80; i++) {
    float d = map(ro + rd * tt);
    if (d < 0.0015) {
      hit = true;
      break;
    }
    tt += d * 0.92;
    if (tt > 9.0) {
      break;
    }
  }
  if (!hit) {
    o = vec4(0.0);
    return;
  }

  vec3 p = ro + rd * tt;
  vec3 n = calcNormal(p);
  vec3 l1 = toModel(normalize(vec3(0.55, 0.8, 0.6)), yaw, pitch);
  vec3 l2 = toModel(normalize(vec3(-0.8, -0.1, 0.45)), yaw, pitch);
  float ao = clamp(map(p + n * 0.14) / 0.14, 0.0, 1.0);
  float rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
  float luma = 0.12 + 0.62 * max(dot(n, l1), 0.0) + 0.2 * max(dot(n, l2), 0.0) + 0.25 * rim;
  luma *= 0.55 + 0.45 * ao;

  float mat = 0.5;
  bool onScreen = abs(p.x) < 0.71 && abs(p.y - 0.03) < 0.51 && p.z > 0.54 && p.z < 0.6 && n.z > 0.9;
  if (onScreen) {
    luma = screenLuma(p.x / 0.72 * 0.5 + 0.5, (p.y - 0.03) / 0.52 * 0.5 + 0.5, t, pulse, channel);
    mat = 1.0;
  }
  o = vec4(clamp(luma, 0.0, 1.0), mat, 0.0, 1.0);
}
`

export const glslGlyph = `#version 300 es
precision highp float;
precision highp int;
uniform vec4 uA;
uniform vec4 uB;
uniform sampler2D uCells;
uniform sampler2D uAtlas;
out vec4 o;

void main() {
  float gw = uA.z;
  float gh = uA.w;
  vec2 px = vec2(floor(gl_FragCoord.x), uB.y - 1.0 - floor(gl_FragCoord.y));
  ivec2 cell = ivec2(int(floor(px.x / gw)), int(floor(px.y / gh)));
  if (cell.x >= int(uA.x) || cell.y >= int(uA.y)) {
    o = vec4(0.0);
    return;
  }
  vec4 c = texelFetch(uCells, ivec2(cell.x, int(uA.y) - 1 - cell.y), 0);
  if (c.a < 0.5) {
    o = vec4(0.0);
    return;
  }
  float count = uB.z;
  int gi = int(clamp(floor(c.r * (count - 1.0) + 0.5), 0.0, count - 1.0));
  ivec2 local = ivec2(int(px.x) - cell.x * int(gw), int(px.y) - cell.y * int(gh));
  float cov = texelFetch(uAtlas, ivec2(gi * int(gw) + local.x, local.y), 0).a;

  vec3 rose = vec3(0.949, 0.769, 0.812);
  vec3 body = vec3(0.66, 0.62, 0.68);
  vec3 tint = c.g > 0.75 ? rose : body;
  vec3 col = min(tint * (0.5 + 0.7 * c.r), vec3(1.0));
  o = vec4(col * cov, cov);
}
`