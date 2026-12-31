// THE FOUNDER'S MOVING GRADIENT, WITHOUT THE LIBRARIES ROUND IT.
//
// The gradient is locked: src/components/Background.jsx says what it is, and this file draws exactly that, pixel for pixel
// (scripts/sky-compare.mjs holds the two next to each other). On the home page it arrives with React, three.js and
// @shadergradient/react, about 300 KB; those build one shader for every material there could be. With the locked numbers put
// in, what is left of it is one sheet of 192 by 192 squares that a slow noise moves up and down, one even light, and a
// grain. That is what stands here, in about 3 KB, so a page of words opens at once on an old phone and still has the light.
//
// Written from the shaders of @shadergradient/react 2.4.20 and three.js r157 (both MIT) and Stefan Gustavson's classic noise
// (MIT). The order of the arithmetic is theirs on purpose: a grain is a threshold, and another order moves single grains.
// To change the look, change Background.jsx first (which only the founder can ask for), then these numbers.

const SHEET = 192; // squares on a side: fewer of them move single grains

// color1 #2A1018, color2 #7A1E4B, color3 #E8985E; uSpeed .16, uDensity 1.3, uStrength 1.5; reflection .1 leaves metalness .2;
// brightness 1.05 is the even light (times pi, and divided by it again where it meets the sheet)
const HEIGHTS = `#version 300 es
precision highp float;
in vec3 position;
uniform mat4 lens, stand;
uniform float seconds;
out vec3 at;
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
vec3 fade(vec3 t) { return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }
float cnoise(vec3 P) {
  vec3 Pi0 = floor(P);
  vec3 Pi1 = Pi0 + vec3(1.0);
  Pi0 = mod289(Pi0);
  Pi1 = mod289(Pi1);
  vec3 Pf0 = fract(P);
  vec3 Pf1 = Pf0 - vec3(1.0);
  vec4 ix = vec4(Pi0.x, Pi1.x, Pi0.x, Pi1.x);
  vec4 iy = vec4(Pi0.yy, Pi1.yy);
  vec4 iz0 = Pi0.zzzz;
  vec4 iz1 = Pi1.zzzz;
  vec4 ixy = permute(permute(ix) + iy);
  vec4 ixy0 = permute(ixy + iz0);
  vec4 ixy1 = permute(ixy + iz1);
  vec4 gx0 = ixy0 * (1.0 / 7.0);
  vec4 gy0 = fract(floor(gx0) * (1.0 / 7.0)) - 0.5;
  gx0 = fract(gx0);
  vec4 gz0 = vec4(0.5) - abs(gx0) - abs(gy0);
  vec4 sz0 = step(gz0, vec4(0.0));
  gx0 -= sz0 * (step(0.0, gx0) - 0.5);
  gy0 -= sz0 * (step(0.0, gy0) - 0.5);
  vec4 gx1 = ixy1 * (1.0 / 7.0);
  vec4 gy1 = fract(floor(gx1) * (1.0 / 7.0)) - 0.5;
  gx1 = fract(gx1);
  vec4 gz1 = vec4(0.5) - abs(gx1) - abs(gy1);
  vec4 sz1 = step(gz1, vec4(0.0));
  gx1 -= sz1 * (step(0.0, gx1) - 0.5);
  gy1 -= sz1 * (step(0.0, gy1) - 0.5);
  vec3 g000 = vec3(gx0.x, gy0.x, gz0.x), g100 = vec3(gx0.y, gy0.y, gz0.y), g010 = vec3(gx0.z, gy0.z, gz0.z), g110 = vec3(gx0.w, gy0.w, gz0.w);
  vec3 g001 = vec3(gx1.x, gy1.x, gz1.x), g101 = vec3(gx1.y, gy1.y, gz1.y), g011 = vec3(gx1.z, gy1.z, gz1.z), g111 = vec3(gx1.w, gy1.w, gz1.w);
  vec4 norm0 = taylorInvSqrt(vec4(dot(g000, g000), dot(g010, g010), dot(g100, g100), dot(g110, g110)));
  g000 *= norm0.x;
  g010 *= norm0.y;
  g100 *= norm0.z;
  g110 *= norm0.w;
  vec4 norm1 = taylorInvSqrt(vec4(dot(g001, g001), dot(g011, g011), dot(g101, g101), dot(g111, g111)));
  g001 *= norm1.x;
  g011 *= norm1.y;
  g101 *= norm1.z;
  g111 *= norm1.w;
  float n000 = dot(g000, Pf0);
  float n100 = dot(g100, vec3(Pf1.x, Pf0.yz));
  float n010 = dot(g010, vec3(Pf0.x, Pf1.y, Pf0.z));
  float n110 = dot(g110, vec3(Pf1.xy, Pf0.z));
  float n001 = dot(g001, vec3(Pf0.xy, Pf1.z));
  float n101 = dot(g101, vec3(Pf1.x, Pf0.y, Pf1.z));
  float n011 = dot(g011, vec3(Pf0.x, Pf1.yz));
  float n111 = dot(g111, Pf1);
  vec3 f = fade(Pf0);
  vec4 n_z = mix(vec4(n000, n100, n010, n110), vec4(n001, n101, n011, n111), f.z);
  vec2 n_yz = mix(n_z.xy, n_z.zw, f.y);
  return 2.2 * mix(n_yz.x, n_yz.y, f.x);
}
void main() {
  float t = seconds * 0.16;
  vec3 from = 0.43 * position * 1.3;
  float up = 0.75 * cnoise(from + t);
  vec3 pos = position + vec3(0.0, 0.0, 1.0) * up * 1.5;
  at = pos;
  gl_Position = lens * stand * vec4(pos, 1.0);
}`;

const COLOURS = `#version 300 es
precision highp float;
in vec3 at;
out vec4 light;
const vec3 c1 = vec3(42.0, 16.0, 24.0) / 255.0, c2 = vec3(122.0, 30.0, 75.0) / 255.0, c3 = vec3(232.0, 152.0, 94.0) / 255.0;
void main() {
  vec3 base = mix(mix(c1, c2, smoothstep(-3.0, 3.0, at.x)), c3, at.z);
  light = vec4(3.2986722862692828 * (0.3183098861837907 * (base * (1.0 - 0.2))), 1.0);
}`;

// The grain: three.js's halftone with a radius of 2, its three screens turned by 15, 30 and 45 degrees, every dot knocked out
// of its place by chance. Their getSample() read one and the same point nine times over; once gives the same number.
const WHOLE = `#version 300 es
precision highp float;
in vec2 corner;
out vec2 uv;
out vec2 place;
void main() {
  uv = corner * 0.5 + 0.5;
  place = corner;
  gl_Position = vec4(corner, 0.0, 1.0);
}`;
const GRAIN = `#version 300 es
precision highp float;
#define PI2 6.28318531
in vec2 uv;
in vec2 place;
uniform sampler2D sheet;
uniform vec2 size;
out vec4 light;
const float RADIUS = 2.0;
float hypot(float x, float y) { return sqrt(x * x + y * y); }
float rand(vec2 seed) { return fract(sin(dot(seed.xy, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 look(vec2 p) { return texture(sheet, vec2(p.x / size.x, p.y / size.y)).rgb; }
float dotted(float much, vec2 c, vec2 p) {
  float reach = pow(abs(much), 1.125) * RADIUS - hypot(c.x - p.x, c.y - p.y);
  return reach > 0.0 ? clamp(reach / 1.0, 0.0, 1.0) : 0.0;
}
float screened(vec2 p, float angle, int channel) {
  vec2 n = vec2(cos(angle), sin(angle));
  float threshold = RADIUS * 0.5;
  float dot_normal = n.x * p.x + n.y * p.y;
  float dot_line = -n.y * p.x + n.x * p.y;
  vec2 offset = vec2(n.x * dot_normal, n.y * dot_normal);
  float offset_normal = mod(hypot(offset.x, offset.y), RADIUS);
  float normal_dir = (dot_normal < 0.0) ? 1.0 : -1.0;
  float normal_scale = ((offset_normal < threshold) ? -offset_normal : RADIUS - offset_normal) * normal_dir;
  float offset_line = mod(hypot(p.x - offset.x, p.y - offset.y), RADIUS);
  float line_dir = (dot_line < 0.0) ? 1.0 : -1.0;
  float line_scale = ((offset_line < threshold) ? -offset_line : RADIUS - offset_line) * line_dir;
  vec2 p1 = vec2(p.x - n.x * normal_scale + n.y * line_scale, p.y - n.y * normal_scale - n.x * line_scale);
  float off_mag = 1.0 * threshold * 0.5;
  float off_angle = rand(vec2(floor(p1.x), floor(p1.y))) * PI2;
  p1.x += cos(off_angle) * off_mag;
  p1.y += sin(off_angle) * off_mag;
  float normal_step = normal_dir * ((offset_normal < threshold) ? RADIUS : -RADIUS);
  float line_step = line_dir * ((offset_line < threshold) ? RADIUS : -RADIUS);
  vec2 p2 = vec2(p1.x - n.x * normal_step, p1.y - n.y * normal_step);
  vec2 p3 = vec2(p1.x + n.y * line_step, p1.y - n.x * line_step);
  vec2 p4 = vec2(p1.x - n.x * normal_step + n.y * line_step, p1.y - n.y * normal_step - n.x * line_step);
  float res = dotted(look(p1)[channel], p1, p);
  res += dotted(look(p2)[channel], p2, p);
  res += dotted(look(p3)[channel], p3, p);
  res += dotted(look(p4)[channel], p4, p);
  return clamp(res, 0.0, 1.0);
}
void main() {
  vec2 p = vec2(uv.x * size.x, uv.y * size.y) - place * 3.0;
  vec3 colour = texture(sheet, uv).rgb;
  vec3 c = vec3(screened(p, 0.2617993877991494, 0), screened(p, 0.5235987755982988, 1), screened(p, 0.7853981633974483, 2));
  c *= vec3(notEqual(colour, vec3(0.0)));
  light = vec4(c, any(notEqual(colour, vec3(0.0))) ? 1.0 : 0.0);
}`;

/** Where the library's camera stands: 38 degrees wide, 3.4 away, polar 80, azimuth 180; the sheet turned by 50, 0, -60. */
const STAND = [
  -0.5, -0.663413941860199, 0.5566704273223877, 0, -0.8660253882408142, 0.3830222189426422, -0.32139381766319275, 0,
  -7.871878195995179e-17, -0.6427876353263855, -0.7660444378852844, 0, 0, -1.1102230246251565e-16, -3.4000000953674316, 1,
];
const NEAR = 0.1;
const FAR = 1000;
const TALL = 1 / Math.tan((38 * Math.PI) / 360);

function program(gl, vs, fs, first) {
  const p = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(kind);
    gl.shaderSource(s, text);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, first);
  gl.linkProgram(p);
  return p;
}

/**
 * The gradient on this canvas, or null where it cannot be drawn. `size(w, h)` in pixels of the page, as the library does it
 * (never more on a sharp screen: the soft grain of a phone is part of the look). Once `ready()`, `draw(seconds, top, bottom)`
 * draws one moment, and only the rows asked for.
 */
export function gradient(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: "low-power" });
  if (!gl) return null;
  // the driver reads the shaders aside where it can, so nobody waits for it (ready() below)
  const aside = gl.getExtension("KHR_parallel_shader_compile");
  const sheet = program(gl, HEIGHTS, COLOURS, "position");
  const grain = program(gl, WHOLE, GRAIN, "corner");
  let at = null;

  // the sheet, ten wide and ten high, lying flat until the noise lifts it
  const n = SHEET + 1;
  const points = new Float32Array(n * n * 3);
  for (let y = 0, i = 0; y < n; y++)
    for (let x = 0; x < n; x++, i += 3) {
      points[i] = x * (10 / SHEET) - 5;
      points[i + 1] = -(y * (10 / SHEET) - 5);
    }
  const faces = new Uint16Array(SHEET * SHEET * 6);
  for (let y = 0, i = 0; y < SHEET; y++)
    for (let x = 0; x < SHEET; x++) {
      const a = x + n * y;
      const b = a + n;
      faces[i++] = a;
      faces[i++] = b;
      faces[i++] = a + 1;
      faces[i++] = b;
      faces[i++] = b + 1;
      faces[i++] = a + 1;
    }
  const hold = (data, wide, index) => {
    const v = gl.createVertexArray();
    gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, wide, gl.FLOAT, false, 0, 0);
    if (index) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
    }
    return v;
  };
  const cloth = hold(points, 3, faces);
  const whole = hold(new Float32Array([-1, 3, -1, -1, 3, -1]), 2);

  const target = gl.createFramebuffer();
  const depth = gl.createRenderbuffer();
  let texture = null;
  let wide = 0;
  let high = 0;
  gl.depthFunc(gl.LEQUAL);
  gl.clearColor(0, 0, 0, 0);
  gl.enable(gl.SCISSOR_TEST);

  const size = (w, h) => {
    if (w === wide && h === high) return;
    wide = canvas.width = w;
    high = canvas.height = h;
    gl.deleteTexture(texture);
    texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    gl.viewport(0, 0, w, h);
    if (at) lens();
  };
  const lens = () => {
    const [w, h] = [wide, high];
    gl.useProgram(sheet);
    gl.uniformMatrix4fv(at.lens, false, [TALL / (w / h), 0, 0, 0, 0, TALL, 0, 0, 0, 0, -(FAR + NEAR) / (FAR - NEAR), -1, 0, 0, (-2 * FAR * NEAR) / (FAR - NEAR), 0]);
    gl.uniformMatrix4fv(at.stand, false, STAND);
    gl.useProgram(grain);
    gl.uniform2f(at.size, w, h);
  };

  /** True once it can be drawn. */
  const ready = () => {
    if (at) return true;
    if (aside && !(gl.getProgramParameter(sheet, aside.COMPLETION_STATUS_KHR) && gl.getProgramParameter(grain, aside.COMPLETION_STATUS_KHR))) return false;
    if (!gl.getProgramParameter(sheet, gl.LINK_STATUS) || !gl.getProgramParameter(grain, gl.LINK_STATUS)) return false;
    const u = (p, n) => gl.getUniformLocation(p, n);
    at = { lens: u(sheet, "lens"), stand: u(sheet, "stand"), seconds: u(sheet, "seconds"), size: u(grain, "size") };
    lens();
    return true;
  };

  const draw = (seconds, top = 0, bottom = high) => {
    const from = Math.max(0, high - Math.ceil(bottom));
    const rows = Math.min(high, high - Math.floor(top)) - from;
    if (rows <= 0) return;
    // the grain looks a few points round itself
    const low = Math.max(0, from - 8);
    gl.scissor(0, low, wide, Math.min(high - low, rows + 16));
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(sheet);
    gl.uniform1f(at.seconds, seconds);
    gl.bindVertexArray(cloth);
    gl.drawElements(gl.TRIANGLES, SHEET * SHEET * 6, gl.UNSIGNED_SHORT, 0);
    gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.DEPTH_TEST);
    gl.scissor(0, 0, wide, high);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.scissor(0, from, wide, rows);
    gl.useProgram(grain);
    gl.bindVertexArray(whole);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return { size, ready, draw, gl };
}
