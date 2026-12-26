// Dibuja una imagen, video o cámara con un estilo de Rollo usando WebGL.
import { FRAG } from './shader.js';
import { hacerLut } from './estilos.js';

const VERT = 'attribute vec4 aPos; attribute vec2 aUv; varying vec2 vUv; void main(){ gl_Position = aPos; vUv = aUv; }';
const UNIF = ['uTex', 'uLut', 'uMirror', 'uCrop', 'uCenter', 'uAspect', 'uFish', 'uGrain', 'uVig', 'uLeak', 'uAberr', 'uSeed', 'uGrainScale', 'uSoft', 'uHal', 'uFlash', 'uDust'];

/** Recorte tipo "cover": qué parte de la fuente se ve, en 0..1. */
export function recorte(aspFuente, aspSalida, zoom = 1) {
  let x = 1, y = 1;
  if (aspFuente > aspSalida) x = aspSalida / aspFuente; else y = aspFuente / aspSalida;
  return [x / zoom, y / zoom];
}

export class Motor {
  constructor(canvas) {
    this.canvas = canvas;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.gl = null; });
    canvas.addEventListener('webglcontextrestored', () => this.iniciar());
    this.iniciar();
  }

  iniciar() {
    const gl = this.canvas.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error('Este navegador no tiene WebGL');
    const sh = (tipo, src) => {
      const s = gl.createShader(tipo);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(p);
    gl.useProgram(p);
    this.u = Object.fromEntries(UNIF.map(n => [n, gl.getUniformLocation(p, n)]));
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 0, 1, -1, 1, 0, -1, 1, 0, 1, 1, 1, 1, 1]), gl.STATIC_DRAW);
    [['aPos', 0], ['aUv', 8]].forEach(([n, o]) => {
      const a = gl.getAttribLocation(p, n);
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 16, o);
    });
    this.tex = [0, 1].map(i => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
        gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    });
    gl.uniform1i(this.u.uTex, 0);
    gl.uniform1i(this.u.uLut, 1);
    this.maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    this.estilo = null;
    this.fuente = null;
    this.gl = gl;
  }

  /** fuente: {el, w, h, espejo, fija}; vista: {zoom, cx, cy} con y hacia arriba. */
  dibujar(fuente, s, W, H, vista) {
    const gl = this.gl, u = this.u;
    if (!gl || !fuente.w) return false;
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
    gl.viewport(0, 0, W, H);
    if (this.estilo !== s) {
      gl.activeTexture(gl.TEXTURE1);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1024, 32, 0, gl.RGBA, gl.UNSIGNED_BYTE, hacerLut(s));
      this.estilo = s;
    }
    if (!fuente.fija || this.fuente !== fuente.el) {
      gl.activeTexture(gl.TEXTURE0);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fuente.el);
      this.fuente = fuente.el;
    }
    const asp = W / H, c = recorte(fuente.w / fuente.h, asp, vista.zoom);
    gl.uniform1f(u.uMirror, fuente.espejo ? 1 : 0);
    gl.uniform2f(u.uCrop, c[0], c[1]);
    gl.uniform2f(u.uCenter, vista.cx, vista.cy);
    gl.uniform1f(u.uAspect, asp);
    gl.uniform1f(u.uFish, s._fish);
    gl.uniform1f(u.uGrain, s._grain);
    gl.uniform1f(u.uVig, s._vignette);
    gl.uniform1f(u.uLeak, s._leak);
    gl.uniform1f(u.uAberr, s._aberr);
    gl.uniform1f(u.uSeed, Math.random() * 200 | 0);
    gl.uniform1f(u.uSoft, s._soft);
    gl.uniform1f(u.uHal, s._halation);
    gl.uniform1f(u.uFlash, s._flash);
    gl.uniform1f(u.uDust, s._dust);
    gl.uniform2f(u.uGrainScale, 720, 720 / asp);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return true;
  }

  soltarFuente() { this.fuente = null; }
}
