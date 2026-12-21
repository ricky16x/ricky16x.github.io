// A sky of volumetric cloud under the moon. Each pixel marches a ray through the cloud layer and adds up the light that
// reaches it, on the graphics card, at reduced size: cloud is soft, so scaling it up doesn't show.

const VERTEX = `#version 300 es
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler3D;
uniform sampler3D noise;
uniform vec2 centre;   // the point straight ahead, in pixels from the bottom left
uniform float focal;   // pixels
uniform vec3 eye;
uniform vec3 turn;     // roll, pitch, yaw in radians
uniform float frame;
out vec4 colour;

const vec3 MOON = normalize(vec3(0.27, 0.32, 0.95));
const float TOP = 2.7;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

vec3 skyAt(vec3 rd) {
  float up = max(rd.y, 0.0);
  vec3 c = mix(vec3(0.017, 0.027, 0.05), vec3(0.002, 0.0045, 0.014), smoothstep(0.0, 0.5, up));
  float m = max(dot(rd, MOON), 0.0);
  return c + vec3(0.6, 0.74, 1.0) * (0.012 * pow(m, 9.0) + 0.03 * pow(m, 90.0) + 0.09 * pow(m, 1400.0));
}

/** The things in the sky that cloud can hide: the moon, with its dark seas, and stars. */
vec3 lights(vec3 rd) {
  const float SIZE = 0.036;
  vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), MOON));
  vec2 q = vec2(dot(rd, side), dot(rd, cross(MOON, side))) / SIZE;
  float r = length(q);
  float disc = smoothstep(1.02, 0.97, r);
  vec2 s = q * 0.115 + vec2(0.37, 0.61);
  float seas = texture(noise, vec3(s, 0.13)).b * 0.7 + texture(noise, vec3(s * 2.3, 0.4)).b * 0.3;
  float marks = texture(noise, vec3(s * 4.0, 0.77)).g;
  float face = mix(1.0, 0.36, smoothstep(0.42, 0.6, seas)) * (0.86 + 0.28 * marks) * (1.0 - 0.22 * r * r);
  vec3 c = vec3(1.0, 0.965, 0.89) * face * disc * 0.2;

  // Stars, on a grid over the sky, each somewhere in its own cell
  vec2 g = vec2(atan(rd.x, rd.z), rd.y) * 62.0;
  vec2 cell = floor(g);
  float pick = hash(cell);
  vec2 at = vec2(hash(cell + 3.1), hash(cell + 7.7)) * 0.7 + 0.15;
  float bright = pow(hash(cell + 1.7), 12.0) * 0.9 + 0.012;
  float star = step(0.45, pick) * bright * smoothstep(0.1, 0.0, length(fract(g) - at));
  return c + mix(vec3(0.72, 0.83, 1.0), vec3(1.0, 0.86, 0.7), hash(cell + 9.0)) * star * (1.0 - disc) * smoothstep(0.02, 0.2, rd.y);
}

float remap(float v, float a, float b) { return clamp((v - a) / (b - a), 0.0, 1.0); }

/** With fine off it skips the small billows, which shadows don't show. */
float density(vec3 p, float dist, bool fine) {
  if (p.y < 0.0 || p.y > TOP) return 0.0;
  // Broad banks and gaps, then a few towers that stand above the rest
  float broad = texture(noise, vec3(p.x * 0.021, 0.31, p.z * 0.021)).b;
  float bank = texture(noise, vec3(p.x * 0.067, 0.72, p.z * 0.067)).b;
  float cover = remap(broad * 0.55 + bank * 0.45, 0.24, 0.74);
  float height = 0.7 + 0.95 * cover + 1.5 * smoothstep(0.66, 0.92, cover);
  float h = p.y / height;
  if (h > 1.0) return 0.0;
  float shape = smoothstep(0.0, 0.12, h) * pow(1.0 - h, 0.55);
  float base = texture(noise, p * vec3(0.21, 0.25, 0.21)).r;
  float d = remap(base * (0.42 + 0.75 * cover), 1.0 - shape * (0.62 + 0.3 * cover), 1.0);
  d = remap(base + (shape * 1.15 - 0.92) * (0.7 + 0.6 * cover), 0.34, 0.92);
  if (d <= 0.0) return 0.0;
  if (!fine) return remap(d, 0.3, 1.0) * 1.5;
  float detail = texture(noise, p * 0.83 + vec3(0.0, frame * 0.00002, 0.0)).g;
  if (dist < 14.0) detail = mix(texture(noise, p * 2.45).g, detail, 0.68 + 0.32 * smoothstep(5.0, 14.0, dist));
  return remap(d, (1.0 - detail) * 0.62, 1.0) * 1.5;
}

float phase(float c, float g) { float g2 = g * g; return (1.0 - g2) / pow(1.0 + g2 - 2.0 * g * c, 1.5); }

/** How much moonlight is left by the time it has crossed the cloud above this point. */
float moonlight(vec3 p, float dist) {
  float depth = 0.0, stride = 0.09;
  for (int i = 0; i < 4; i++) {
    depth += density(p + MOON * stride * 1.4 + vec3(0.0, stride * 0.35, 0.0), dist, false) * stride;
    stride *= 2.0;
  }
  // The second term stands in for light that has bounced about inside
  return max(exp(-depth * 5.5), 0.1 * exp(-depth * 1.6));
}

void main() {
  vec2 uv = (gl_FragCoord.xy - centre) / focal;
  float cr = cos(turn.x), sr = sin(turn.x);
  uv = vec2(cr * uv.x + sr * uv.y, -sr * uv.x + cr * uv.y);
  vec3 rd = normalize(vec3(uv, 1.0));
  float cp = cos(turn.y), sp = sin(turn.y);
  rd.yz = vec2(cp * rd.y + sp * rd.z, -sp * rd.y + cp * rd.z);
  float cy = cos(turn.z), sy = sin(turn.z);
  rd.xz = vec2(cy * rd.x + sy * rd.z, -sy * rd.x + cy * rd.z);

  vec3 sky = skyAt(rd);
  float from = 0.0, to = 70.0;
  if (eye.y > TOP) { from = rd.y < 0.0 ? (TOP - eye.y) / rd.y : 1e5; }
  if (rd.y < 0.0) to = min(to, -eye.y / rd.y);
  else if (eye.y < TOP) to = min(to, (TOP - eye.y) / max(rd.y, 1e-4));

  vec3 sum = vec3(0.0);
  float through = 1.0, far = 0.0, weight = 0.0;
  if (from < to) {
    float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * mod(frame, 64.0), vec2(0.06711056, 0.00583715))));
    float c = dot(rd, MOON);
    float scatter = mix(phase(c, 0.62), phase(c, -0.18), 0.55) * 0.62;
    float t = from + 0.08 + jitter * 0.09;
    bool inside = false;
    for (int i = 0; i < 96; i++) {
      if (t > to || through < 0.04) break;
      vec3 p = eye + rd * t;
      float stride = 0.06 + t * 0.055;
      float d = density(p, t, true) * smoothstep(0.05, 0.9, t);
      // Coming out of clear air, go back and find the edge in smaller steps
      if (d > 0.004 && !inside && t > 0.5) { inside = true; t -= stride * 0.8; continue; }
      if (d <= 0.0) inside = false;
      if (d > 0.004) {
        float lit = moonlight(p, t);
        float high = clamp(p.y / 1.7, 0.0, 1.0);
        vec3 ambient = mix(vec3(0.0012, 0.002, 0.005), vec3(0.006, 0.0095, 0.02), high * high);
        vec3 light = ambient + vec3(0.6, 0.75, 1.0) * lit * (0.1 + scatter) * 0.12;
        float a = 1.0 - exp(-d * stride * 6.5);
        // Air between here and there takes on the colour of the horizon
        float air = 1.0 - exp(-t * 0.045);
        vec3 haze = skyAt(normalize(vec3(rd.x, 0.025, rd.z)));
        sum += through * a * mix(light, haze * 0.86, air);
        through *= 1.0 - a;
        stride *= 0.42;
      }
      t += stride * (0.92 + 0.16 * jitter);
    }
  }
  // Towns far below, seen only through the gaps
  vec3 below = vec3(0.003, 0.005, 0.011);
  if (rd.y < -0.01 && through > 0.02) {
    vec2 g = (eye + rd * (-(eye.y + 3.0) / rd.y)).xz;
    float town = smoothstep(0.5, 0.75, texture(noise, vec3(g * 0.03, 0.5)).b);
    float lamps = smoothstep(0.62, 0.9, texture(noise, vec3(g * 0.8, 0.2)).g);
    below += vec3(1.0, 0.56, 0.22) * town * (0.003 + 0.3 * lamps * lamps) * smoothstep(-0.02, -0.14, rd.y);
  }
  below = mix(below, skyAt(vec3(rd.x, 0.02, rd.z)) * 0.9, exp(rd.y * 9.0));
  vec3 col = sum + through * (rd.y > 0.0 ? sky + lights(rd) : mix(sky, below, smoothstep(0.0, -0.03, rd.y)));

  col *= 1.9;
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
  colour = vec4(col + (fract(sin(dot(gl_FragCoord.xy + frame, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 110.0, 1.0);
}`;

const SIZE = 48;

/** Noise that repeats without a seam. Red is billowy with soft edges, green is fine billows, blue is smooth. */
function makeNoise(): Uint8Array {
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const out = new Uint8Array(SIZE ** 3 * 4);

  const billows = (cells: number) => {
    const points = Float32Array.from({ length: cells ** 3 * 3 }, random);
    const at = (v: number) => (v + cells) % cells;
    return (x: number, y: number, z: number) => {
      const [px, py, pz] = [x * cells, y * cells, z * cells];
      const [ix, iy, iz] = [Math.floor(px), Math.floor(py), Math.floor(pz)];
      let best = 9;
      for (let c = -1; c <= 1; c++)
        for (let b = -1; b <= 1; b++)
          for (let a = -1; a <= 1; a++) {
            const i = ((at(iz + c) * cells + at(iy + b)) * cells + at(ix + a)) * 3;
            const dx = ix + a + points[i] - px;
            const dy = iy + b + points[i + 1] - py;
            const dz = iz + c + points[i + 2] - pz;
            best = Math.min(best, dx * dx + dy * dy + dz * dz);
          }
      return 1 - Math.min(1, Math.sqrt(best));
    };
  };
  const smooth = (cells: number) => {
    const values = Float32Array.from({ length: cells ** 3 }, random);
    const ease = (t: number) => t * t * (3 - 2 * t);
    const get = (x: number, y: number, z: number) => values[((z % cells) * cells + (y % cells)) * cells + (x % cells)];
    const mix = (a: number, b: number, t: number) => a + (b - a) * t;
    return (x: number, y: number, z: number) => {
      const [px, py, pz] = [x * cells, y * cells, z * cells];
      const [ix, iy, iz] = [Math.floor(px), Math.floor(py), Math.floor(pz)];
      const [u, v, w] = [ease(px - ix), ease(py - iy), ease(pz - iz)];
      const row = (b: number, c: number) => mix(get(ix, iy + b, iz + c), get(ix + 1, iy + b, iz + c), u);
      return mix(mix(row(0, 0), row(1, 0), v), mix(row(0, 1), row(1, 1), v), w);
    };
  };

  const [b3, b6, b12, b20] = [billows(3), billows(6), billows(12), billows(20)];
  const [s4, s8, s16] = [smooth(4), smooth(8), smooth(16)];
  let i = 0;
  for (let z = 0; z < SIZE; z++)
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++) {
        const [u, v, w] = [x / SIZE, y / SIZE, z / SIZE];
        const soft = s4(u, v, w) * 0.55 + s8(u, v, w) * 0.3 + s16(u, v, w) * 0.15;
        const [m, f] = [b6(u, v, w), b12(u, v, w)];
        const billow = b3(u, v, w) * 0.55 + m * 0.3 + f * 0.15;
        out[i++] = 255 * Math.min(1, billow * 0.72 + soft * 0.36);
        out[i++] = 255 * (m * 0.5 + f * 0.32 + b20(u, v, w) * 0.18);
        out[i++] = 255 * soft;
        out[i++] = 255;
      }
  return out;
}

export interface CloudView {
  /** Pixels of the canvas, and where straight ahead is, from the left. */
  width: number;
  height: number;
  ahead: number;
  focal: number;
  eye: [number, number, number];
  /** Radians. */
  roll: number;
  pitch: number;
  yaw: number;
}

export interface CloudSky {
  draw: (view: CloudView) => void;
  dispose: () => void;
}

/** Null when the browser has no WebGL 2. */
export function createClouds(canvas: HTMLCanvasElement): CloudSky | null {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      console.error(gl.getShaderInfoLog(shader));
      return null;
    }
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_3D, texture);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, SIZE, SIZE, SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, makeNoise());
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const [centre, focal, eye, turn, frame] = ['centre', 'focal', 'eye', 'turn', 'frame'].map(at);
  let count = 0;

  return {
    draw: (v) => {
      if (canvas.width !== v.width || canvas.height !== v.height) {
        canvas.width = v.width;
        canvas.height = v.height;
      }
      gl.viewport(0, 0, v.width, v.height);
      gl.useProgram(program);
      gl.uniform2f(centre, v.ahead, v.height / 2);
      gl.uniform1f(focal, v.focal);
      gl.uniform3f(eye, ...v.eye);
      gl.uniform3f(turn, v.roll, v.pitch, v.yaw);
      gl.uniform1f(frame, count++);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose: () => {
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
    },
  };
}
