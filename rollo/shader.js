// Shader de Rollo (el mismo de la app Android).
export const FRAG = `precision highp float;
varying vec2 vUv;
uniform sampler2D uTex; uniform float uMirror; uniform sampler2D uLut;
uniform vec2 uCrop; uniform float uAspect, uFish, uGrain, uVig, uLeak, uAberr, uSeed;
uniform vec2 uGrainScale;
uniform float uSoft, uHal, uFlash, uDust;
float luma(vec3 c){ return dot(c, vec3(0.3, 0.59, 0.11)); }
uniform vec2 uCenter;
vec3 src(vec2 uv){ uv = (uv - 0.5) * uCrop + uCenter; vec2 t = vec2(uMirror > 0.5 ? 1.0 - uv.x : uv.x, uv.y); return texture2D(uTex, t).rgb; }
vec3 lut(vec3 c){
  float b = c.b * 31.0; float b0 = floor(b); float b1 = min(b0 + 1.0, 31.0); float f = b - b0;
  float y = (c.g * 31.0 + 0.5) / 32.0;
  vec3 p0 = texture2D(uLut, vec2((c.r * 31.0 + 0.5 + b0 * 32.0) / 1024.0, y)).rgb;
  vec3 p1 = texture2D(uLut, vec2((c.r * 31.0 + 0.5 + b1 * 32.0) / 1024.0, y)).rgb;
  return mix(p0, p1, f); }
float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void main(){
  vec2 uv = vUv; vec2 d = uv - 0.5; float mask = 1.0;
  if (uFish > 0.0) {
    vec2 q = d * vec2(uAspect, 1.0); float R = 0.5 * min(uAspect, 1.0);
    float rd = max(length(q) / R, 1e-4); float k = uFish * 1.3;
    float rs = rd * (1.0 + k * rd * rd) / (1.0 + k);
    uv = 0.5 + d * (rs / rd);
    mask = 1.0 - smoothstep(0.97, 1.0, rd);
  }
  vec3 col;
  if (uAberr > 0.0) { vec2 dir = d * uAberr * 2.0;
    col = vec3(src(uv + dir).r, src(uv).g, src(uv - dir).b);
  } else { col = src(uv); }
  if (uSoft > 0.0) {
    float w = uSoft * smoothstep(0.12, 0.72, length(d) * 1.4142);
    if (w > 0.01) {
      vec2 o = vec2(0.009, 0.009 * uAspect) * w;
      vec3 bl = src(uv + vec2(o.x, 0.0)) + src(uv - vec2(o.x, 0.0)) + src(uv + vec2(0.0, o.y)) + src(uv - vec2(0.0, o.y))
              + src(uv + o) + src(uv - o) + src(uv + vec2(o.x, -o.y)) + src(uv + vec2(-o.x, o.y));
      col = mix(col, bl / 8.0, min(1.0, w * 1.6));
    }
  }
  if (uHal > 0.0) {
    vec2 r1 = vec2(0.012, 0.012 * uAspect), r2 = r1 * 2.2; float h = 0.0;
    h += smoothstep(0.72, 1.0, luma(src(uv + vec2(r1.x, 0.0)))) + smoothstep(0.72, 1.0, luma(src(uv - vec2(r1.x, 0.0))));
    h += smoothstep(0.72, 1.0, luma(src(uv + vec2(0.0, r1.y)))) + smoothstep(0.72, 1.0, luma(src(uv - vec2(0.0, r1.y))));
    h += 0.6 * (smoothstep(0.72, 1.0, luma(src(uv + r2))) + smoothstep(0.72, 1.0, luma(src(uv - r2))));
    h += 0.6 * (smoothstep(0.72, 1.0, luma(src(uv + vec2(r2.x, -r2.y)))) + smoothstep(0.72, 1.0, luma(src(uv + vec2(-r2.x, r2.y)))));
    h = h / 6.4 * (1.0 - smoothstep(0.8, 1.0, luma(col)) * 0.5);
    vec3 glow = vec3(1.0, 0.27, 0.1) * h * uHal;
    col = 1.0 - (1.0 - col) * (1.0 - clamp(glow, 0.0, 1.0));
  }
  if (uFlash > 0.0) {
    float fd = length(d * vec2(uAspect, 1.0) / max(uAspect, 1.0)) * 1.25;
    col *= 1.0 + uFlash * (0.6 - smoothstep(0.0, 0.8, fd));
  }
  col = lut(clamp(col, 0.0, 1.0));
  if (uLeak > 0.0) {
    float l1 = smoothstep(0.75, 0.0, distance(vUv, vec2(1.02, 0.82)));
    float l2 = smoothstep(0.5, 0.0, distance(vUv, vec2(-0.05, 0.12)));
    vec3 lc = clamp(vec3(1.0, 0.45, 0.14) * l1 * uLeak + vec3(0.95, 0.22, 0.1) * l2 * uLeak * 0.6, 0.0, 1.0);
    col = 1.0 - (1.0 - col) * (1.0 - lc);
  }
  float vd = length(d) * 1.4142;
  col *= 1.0 - uVig * smoothstep(0.35, 1.05, vd);
  float n = hash(floor(vUv * uGrainScale) + uSeed) - 0.5;
  float lum = dot(col, vec3(0.3, 0.59, 0.11));
  col += n * uGrain * (1.0 - abs(lum - 0.5) * 0.9);
  if (uDust > 0.0) {
    float sp = hash(floor(vUv * uGrainScale * 0.4) + uSeed * 3.7);
    if (sp > 1.0 - uDust * 0.0022) col = mix(col, vec3(0.93, 0.92, 0.88), 0.75);
    float sp2 = hash(floor(vUv * uGrainScale * 0.15) + uSeed * 1.3 + 17.0);
    if (sp2 > 1.0 - uDust * 0.0012) col *= 0.45;
    float sc = hash(vec2(floor(vUv.x * uGrainScale.x * 0.5), floor(uSeed)));
    if (sc > 1.0 - uDust * 0.0035) col = mix(col, vec3(0.9), 0.35);
  }
  col *= mask;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;
