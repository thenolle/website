import { screenHeight, screenWidth } from './constants.ts'

const SW = `${screenWidth}.0`
const SH = `${screenHeight}.0`

export const sceneWgsl = `
struct U { a: vec4<f32>, b: vec4<f32>, m0: vec4<f32>, m1: vec4<f32>, m2: vec4<f32> }
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var screens: texture_2d<f32>;

const SW: f32 = ${SW};
const SH: f32 = ${SH};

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

fn sdCylZ(p: vec3<f32>, r: f32, h: f32) -> f32 {
  let d = vec2<f32>(length(p.xy) - r, abs(p.z) - h);
  return min(max(d.x, d.y), 0.0) + length(max(d, vec2<f32>(0.0)));
}

fn slab(p: vec3<f32>, c: vec3<f32>, a: f32, h: vec3<f32>) -> f32 {
  let q = p - c;
  return sdBox(vec3<f32>(rot2(q.xy, a), q.z), h);
}

fn dials(p: vec3<f32>) -> f32 {
  return min(sdCylZ(p - vec3<f32>(0.86, 0.26, 0.64), 0.075, 0.035), sdCylZ(p - vec3<f32>(0.86, -0.02, 0.64), 0.075, 0.035));
}

fn led(p: vec3<f32>) -> f32 {
  return length(p - vec3<f32>(0.86, -0.4, 0.65)) - 0.035;
}

fn map(p: vec3<f32>) -> f32 {
  var d = sdRound(p - vec3<f32>(0.0, 0.0, 0.25), vec3<f32>(1.0, 0.78, 0.38), 0.07);
  d = min(d, sdRound(p - vec3<f32>(0.0, -0.03, -0.5), vec3<f32>(0.82, 0.66, 0.6), 0.09));
  d = max(d, -sdBox(p - vec3<f32>(0.0, 0.03, 0.66), vec3<f32>(0.72, 0.52, 0.1)));
  d = min(d, sdRound(p - vec3<f32>(0.0, -0.86, 0.15), vec3<f32>(0.78, 0.08, 0.5), 0.03));
  d = min(d, sdRound(p - vec3<f32>(0.0, 0.7, -0.35), vec3<f32>(0.22, 0.07, 0.2), 0.03));
  d = min(d, slab(p, vec3<f32>(-0.28, 0.98, -0.4), 0.45 + 0.08 * sin(u.a.w * 1.3), vec3<f32>(0.5, 0.016, 0.03)));
  d = min(d, slab(p, vec3<f32>(0.3, 0.97, -0.4), -0.4 + 0.08 * sin(u.a.w * 1.1 + 1.7), vec3<f32>(0.45, 0.016, 0.03)));
  d = min(d, sdRound(p - vec3<f32>(-1.08, 0.3, 0.2), vec3<f32>(0.1, 0.14, 0.15), 0.025));
  d = min(d, sdRound(p - vec3<f32>(-1.08, -0.08, 0.2), vec3<f32>(0.1, 0.14, 0.15), 0.025));
  d = min(d, dials(p));
  d = min(d, led(p));
  return d;
}

fn calcNormal(p: vec3<f32>) -> vec3<f32> {
  let e = vec2<f32>(0.0012, -0.0012);
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}

fn softShadow(origin: vec3<f32>, dir: vec3<f32>) -> f32 {
  var res = 1.0;
  var t = 0.03;
  for (var i = 0; i < 20; i = i + 1) {
    let hh = map(origin + dir * t);
    res = min(res, 8.0 * hh / t);
    t = t + clamp(hh, 0.02, 0.25);
    if (res < 0.02 || t > 3.0) {
      break;
    }
  }
  return clamp(res, 0.0, 1.0);
}

fn toModel(v: vec3<f32>) -> vec3<f32> {
  return vec3<f32>(dot(u.m0.xyz, v), dot(u.m1.xyz, v), dot(u.m2.xyz, v));
}

fn windowDist(pxy: vec2<f32>) -> f32 {
  let q = abs(pxy - vec2<f32>(0.0, 0.03)) - (vec2<f32>(0.72, 0.52) - vec2<f32>(0.09));
  return length(max(q, vec2<f32>(0.0))) + min(max(q.x, q.y), 0.0) - 0.09;
}

fn screenAt(w: vec2<f32>, ch: f32) -> vec3<f32> {
  let x = i32(clamp(w.x, 0.0, 0.999) * SW);
  let y = i32(ch) * ${screenHeight} + i32((1.0 - clamp(w.y, 0.0, 0.999)) * SH);
  return textureLoad(screens, vec2<i32>(x, y), 0).rgb;
}

fn avgScreen(ch: f32) -> vec3<f32> {
  return (screenAt(vec2<f32>(0.25, 0.25), ch) + screenAt(vec2<f32>(0.75, 0.25), ch) + screenAt(vec2<f32>(0.25, 0.75), ch) + screenAt(vec2<f32>(0.75, 0.75), ch) + screenAt(vec2<f32>(0.5, 0.5), ch)) * 0.2;
}

@fragment
fn fs(@builtin(position) frag: vec4<f32>) -> @location(0) vec4<f32> {
  let res = u.a.xy;
  let t = u.a.w;
  let pulse = u.b.x;
  let channel = u.b.y;
  let rose = vec3<f32>(0.949, 0.769, 0.812);

  let uv = vec2<f32>((frag.x / res.x * 2.0 - 1.0) * u.a.z, 1.0 - frag.y / res.y * 2.0);
  let ow = vec3<f32>(0.0, 0.0, 4.4);
  let rw = normalize(vec3<f32>(uv * 0.36, -1.0));
  let ro = toModel(ow);
  let rd = toModel(rw);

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
    if (rw.y < -0.001) {
      let tf = (-1.02 - ow.y) / rw.y;
      let fp = ow + rw * tf;
      let r = length(vec2<f32>(fp.x * 0.85, fp.z));
      let dd = (1.0 - smoothstep(0.2, 1.6, r)) * 0.32;
      if (dd > 0.07) {
        return vec4<f32>(0.55, 0.5, 0.58, dd);
      }
    }
    return vec4<f32>(0.0);
  }

  let p = ro + rd * tt;
  let n = calcNormal(p);
  let l1 = toModel(normalize(vec3<f32>(0.55, 0.8, 0.6)));
  let l2 = toModel(normalize(vec3<f32>(-0.8, -0.1, 0.45)));
  let sh = softShadow(p + n * 0.02, l1);
  let ao = clamp(map(p + n * 0.14) / 0.14, 0.0, 1.0);
  let hv = normalize(l1 - rd);
  let spec = pow(max(dot(n, hv), 0.0), 28.0) * sh;
  let rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);

  var luma = 0.12 + 0.6 * max(dot(n, l1), 0.0) * sh + 0.18 * max(dot(n, l2), 0.0) + 0.22 * rim + 0.4 * spec;
  luma = luma * (0.55 + 0.45 * ao);
  var tint = mix(vec3<f32>(0.66, 0.62, 0.68), rose, rim * 0.55);

  let faceFront = n.z > 0.9 && p.z > 0.54 && p.z < 0.7;
  if (faceFront) {
    let wd = windowDist(p.xy);
    if (p.z < 0.585) {
      if (wd < 0.0) {
        let s = vec2<f32>(p.x / 0.72 * 0.5 + 0.5, (p.y - 0.03) / 0.52 * 0.5 + 0.5);
        let c = (s - 0.5) * 2.0;
        var w = s + c * dot(c, c) * 0.03;
        w.x = w.x + 0.006 * sin(w.y * 50.0 + t * 6.0) * (0.3 + pulse) + 0.05 * step(0.975, fract(t / 7.0)) * (hash(vec2<f32>(floor(w.y * 18.0), floor(t * 20.0))) - 0.5);
        w.x = w.x + pulse * 0.05 * (hash(vec2<f32>(floor(w.y * 24.0), floor(t * 30.0))) - 0.5);
        var rgb = screenAt(w, channel);
        let band = smoothstep(0.0, 0.12, abs(w.y - fract(t * 0.16)));
        rgb = rgb * (0.78 + 0.22 * band) * (1.0 - 0.3 * dot(c, c));
        rgb = rgb * (0.95 + 0.05 * sin(t * 2.2)) + vec3<f32>(0.06) * smoothstep(0.04, 0.0, abs(w.y - fract(t * 0.23 + 0.5)));
        let streak = (1.0 - smoothstep(0.0, 0.06, abs(c.x * 0.7 + c.y - 0.55))) * 0.2;
        let nz = hash(floor(vec2<f32>(w.x * 36.0, w.y * 28.0)) + floor(t * 24.0));
        rgb = mix(rgb, vec3<f32>(nz), pulse) + vec3<f32>(streak);
        rgb = rgb + vec3<f32>((hash(floor(w * 40.0) + floor(t * 8.0)) - 0.5) * 0.03);
        let lum = dot(rgb, vec3<f32>(0.299, 0.587, 0.114));
        luma = clamp(0.2 + 0.8 * lum + 0.1 * pulse, 0.12, 1.0);
        tint = clamp(rgb * 1.1, vec3<f32>(0.2), vec3<f32>(1.0));
      } else {
        luma = 0.1;
        tint = vec3<f32>(0.3, 0.28, 0.32);
      }
    } else if (dials(p) < 0.012) {
      let upper = p.y > 0.12;
      let centre = select(vec2<f32>(0.86, -0.02), vec2<f32>(0.86, 0.26), upper);
      let ang = atan2(p.y - centre.y, p.x - centre.x);
      let notch = smoothstep(0.93, 1.0, cos(ang - t * select(-0.9, 0.7, upper)));
      tint = mix(rose, vec3<f32>(0.18, 0.15, 0.2), notch);
      luma = max(luma, 0.55);
    } else if (led(p) < 0.012) {
      tint = rose;
      luma = 0.3 + 0.7 * step(0.5, fract(t * 0.7));
    } else {
      if (p.x < -0.74 && abs(p.y) < 0.6) {
        luma = luma * (0.6 + 0.4 * step(0.5, fract(p.y * 16.0)));
      }
      let glow = exp(-max(wd, 0.0) * 7.0);
      let avg = avgScreen(channel);
      tint = mix(tint, avg, glow * 0.5);
      luma = luma + glow * 0.3 * dot(avg, vec3<f32>(0.299, 0.587, 0.114));
    }
  }

  return vec4<f32>(clamp(tint, vec3<f32>(0.0), vec3<f32>(1.0)), clamp(luma, 0.1, 1.0));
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
  if (c.a < 0.05) {
    return vec4<f32>(0.0);
  }
  let count = u.b.z;
  let gi = i32(clamp(floor(c.a * (count - 1.0) + 0.5), 0.0, count - 1.0));
  let local = px - cell * vec2<i32>(i32(gw), i32(gh));
  let cov = textureLoad(atlas, vec2<i32>(gi * i32(gw) + local.x, local.y), 0).a;
  let col = min(c.rgb * (0.55 + 0.65 * c.a), vec3<f32>(1.0));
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
precision highp int;
uniform vec4 uA;
uniform vec4 uB;
uniform vec4 uM0;
uniform vec4 uM1;
uniform vec4 uM2;
uniform sampler2D uScreens;
out vec4 o;

const float SW = ${SW};
const float SH = ${SH};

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

float sdCylZ(vec3 p, float r, float h) {
  vec2 d = vec2(length(p.xy) - r, abs(p.z) - h);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}

float slab(vec3 p, vec3 c, float a, vec3 h) {
  vec3 q = p - c;
  return sdBox(vec3(rot2(q.xy, a), q.z), h);
}

float dials(vec3 p) {
  return min(sdCylZ(p - vec3(0.86, 0.26, 0.64), 0.075, 0.035), sdCylZ(p - vec3(0.86, -0.02, 0.64), 0.075, 0.035));
}

float led(vec3 p) {
  return length(p - vec3(0.86, -0.4, 0.65)) - 0.035;
}

float map(vec3 p) {
  float d = sdRound(p - vec3(0.0, 0.0, 0.25), vec3(1.0, 0.78, 0.38), 0.07);
  d = min(d, sdRound(p - vec3(0.0, -0.03, -0.5), vec3(0.82, 0.66, 0.6), 0.09));
  d = max(d, -sdBox(p - vec3(0.0, 0.03, 0.66), vec3(0.72, 0.52, 0.1)));
  d = min(d, sdRound(p - vec3(0.0, -0.86, 0.15), vec3(0.78, 0.08, 0.5), 0.03));
  d = min(d, sdRound(p - vec3(0.0, 0.7, -0.35), vec3(0.22, 0.07, 0.2), 0.03));
  d = min(d, slab(p, vec3(-0.28, 0.98, -0.4), 0.45 + 0.08 * sin(uA.w * 1.3), vec3(0.5, 0.016, 0.03)));
  d = min(d, slab(p, vec3(0.3, 0.97, -0.4), -0.4 + 0.08 * sin(uA.w * 1.1 + 1.7), vec3(0.45, 0.016, 0.03)));
  d = min(d, sdRound(p - vec3(-1.08, 0.3, 0.2), vec3(0.1, 0.14, 0.15), 0.025));
  d = min(d, sdRound(p - vec3(-1.08, -0.08, 0.2), vec3(0.1, 0.14, 0.15), 0.025));
  d = min(d, dials(p));
  d = min(d, led(p));
  return d;
}

vec3 calcNormal(vec3 p) {
  vec2 e = vec2(0.0012, -0.0012);
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}

float softShadow(vec3 origin, vec3 dir) {
  float res = 1.0;
  float t = 0.03;
  for (int i = 0; i < 20; i++) {
    float hh = map(origin + dir * t);
    res = min(res, 8.0 * hh / t);
    t += clamp(hh, 0.02, 0.25);
    if (res < 0.02 || t > 3.0) {
      break;
    }
  }
  return clamp(res, 0.0, 1.0);
}

vec3 toModel(vec3 v) {
  return vec3(dot(uM0.xyz, v), dot(uM1.xyz, v), dot(uM2.xyz, v));
}

float windowDist(vec2 pxy) {
  vec2 q = abs(pxy - vec2(0.0, 0.03)) - (vec2(0.72, 0.52) - vec2(0.09));
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.09;
}

vec3 screenAt(vec2 w, float ch) {
  int x = int(clamp(w.x, 0.0, 0.999) * SW);
  int y = int(ch) * ${screenHeight} + int((1.0 - clamp(w.y, 0.0, 0.999)) * SH);
  return texelFetch(uScreens, ivec2(x, y), 0).rgb;
}

vec3 avgScreen(float ch) {
  return (screenAt(vec2(0.25, 0.25), ch) + screenAt(vec2(0.75, 0.25), ch) + screenAt(vec2(0.25, 0.75), ch) + screenAt(vec2(0.75, 0.75), ch) + screenAt(vec2(0.5, 0.5), ch)) * 0.2;
}

void main() {
  vec2 res = uA.xy;
  float t = uA.w;
  float pulse = uB.x;
  float channel = uB.y;
  vec3 rose = vec3(0.949, 0.769, 0.812);

  vec2 uv = vec2((gl_FragCoord.x / res.x * 2.0 - 1.0) * uA.z, gl_FragCoord.y / res.y * 2.0 - 1.0);
  vec3 ow = vec3(0.0, 0.0, 4.4);
  vec3 rw = normalize(vec3(uv * 0.36, -1.0));
  vec3 ro = toModel(ow);
  vec3 rd = toModel(rw);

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
    if (rw.y < -0.001) {
      float tf = (-1.02 - ow.y) / rw.y;
      vec3 fp = ow + rw * tf;
      float r = length(vec2(fp.x * 0.85, fp.z));
      float dd = (1.0 - smoothstep(0.2, 1.6, r)) * 0.32;
      if (dd > 0.07) {
        o = vec4(0.55, 0.5, 0.58, dd);
        return;
      }
    }
    o = vec4(0.0);
    return;
  }

  vec3 p = ro + rd * tt;
  vec3 n = calcNormal(p);
  vec3 l1 = toModel(normalize(vec3(0.55, 0.8, 0.6)));
  vec3 l2 = toModel(normalize(vec3(-0.8, -0.1, 0.45)));
  float sh = softShadow(p + n * 0.02, l1);
  float ao = clamp(map(p + n * 0.14) / 0.14, 0.0, 1.0);
  vec3 hv = normalize(l1 - rd);
  float spec = pow(max(dot(n, hv), 0.0), 28.0) * sh;
  float rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);

  float luma = 0.12 + 0.6 * max(dot(n, l1), 0.0) * sh + 0.18 * max(dot(n, l2), 0.0) + 0.22 * rim + 0.4 * spec;
  luma *= 0.55 + 0.45 * ao;
  vec3 tint = mix(vec3(0.66, 0.62, 0.68), rose, rim * 0.55);

  bool faceFront = n.z > 0.9 && p.z > 0.54 && p.z < 0.7;
  if (faceFront) {
    float wd = windowDist(p.xy);
    if (p.z < 0.585) {
      if (wd < 0.0) {
        vec2 s = vec2(p.x / 0.72 * 0.5 + 0.5, (p.y - 0.03) / 0.52 * 0.5 + 0.5);
        vec2 c = (s - 0.5) * 2.0;
        vec2 w = s + c * dot(c, c) * 0.03;
        w.x += 0.006 * sin(w.y * 50.0 + t * 6.0) * (0.3 + pulse) + 0.05 * step(0.975, fract(t / 7.0)) * (hash(vec2(floor(w.y * 18.0), floor(t * 20.0))) - 0.5);
        w.x += pulse * 0.05 * (hash(vec2(floor(w.y * 24.0), floor(t * 30.0))) - 0.5);
        vec3 rgb = screenAt(w, channel);
        float band = smoothstep(0.0, 0.12, abs(w.y - fract(t * 0.16)));
        rgb = rgb * (0.78 + 0.22 * band) * (1.0 - 0.3 * dot(c, c));
        rgb = rgb * (0.95 + 0.05 * sin(t * 2.2)) + vec3(0.06) * smoothstep(0.04, 0.0, abs(w.y - fract(t * 0.23 + 0.5)));
        float streak = (1.0 - smoothstep(0.0, 0.06, abs(c.x * 0.7 + c.y - 0.55))) * 0.2;
        float nz = hash(floor(vec2(w.x * 36.0, w.y * 28.0)) + floor(t * 24.0));
        rgb = mix(rgb, vec3(nz), pulse) + vec3(streak);
        rgb += vec3((hash(floor(w * 40.0) + floor(t * 8.0)) - 0.5) * 0.03);
        float lum = dot(rgb, vec3(0.299, 0.587, 0.114));
        luma = clamp(0.2 + 0.8 * lum + 0.1 * pulse, 0.12, 1.0);
        tint = clamp(rgb * 1.1, vec3(0.2), vec3(1.0));
      } else {
        luma = 0.1;
        tint = vec3(0.3, 0.28, 0.32);
      }
    } else if (dials(p) < 0.012) {
      bool upper = p.y > 0.12;
      vec2 centre = upper ? vec2(0.86, 0.26) : vec2(0.86, -0.02);
      float ang = atan(p.y - centre.y, p.x - centre.x);
      float notch = smoothstep(0.93, 1.0, cos(ang - t * (upper ? 0.7 : -0.9)));
      tint = mix(rose, vec3(0.18, 0.15, 0.2), notch);
      luma = max(luma, 0.55);
    } else if (led(p) < 0.012) {
      tint = rose;
      luma = 0.3 + 0.7 * step(0.5, fract(t * 0.7));
    } else {
      if (p.x < -0.74 && abs(p.y) < 0.6) {
        luma *= 0.6 + 0.4 * step(0.5, fract(p.y * 16.0));
      }
      float glow = exp(-max(wd, 0.0) * 7.0);
      vec3 avg = avgScreen(channel);
      tint = mix(tint, avg, glow * 0.5);
      luma += glow * 0.3 * dot(avg, vec3(0.299, 0.587, 0.114));
    }
  }

  o = vec4(clamp(tint, 0.0, 1.0), clamp(luma, 0.1, 1.0));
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
  if (c.a < 0.05) {
    o = vec4(0.0);
    return;
  }
  float count = uB.z;
  int gi = int(clamp(floor(c.a * (count - 1.0) + 0.5), 0.0, count - 1.0));
  ivec2 local = ivec2(int(px.x) - cell.x * int(gw), int(px.y) - cell.y * int(gh));
  float cov = texelFetch(uAtlas, ivec2(gi * int(gw) + local.x, local.y), 0).a;
  vec3 col = min(c.rgb * (0.55 + 0.65 * c.a), vec3(1.0));
  o = vec4(col * cov, cov);
}
`