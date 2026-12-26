// Estilos de Rollo: mismas recetas que Styles.java de la app Android.
class Style {
  constructor(name, a, b) {
    Object.assign(this, { name, colorA: a, colorB: b, _desc: "", _ev: 0, _contrast: 1, _sat: 1, _fade: 0, _white: 1, _temp: 0, _tint: 0, _reds: 0,
      _sh: [0, 0, 0], _hi: [0, 0, 0], _bw: false, _dark: null, _light: null,
      _grain: 0.05, _vignette: 0.2, _leak: 0, _fish: 0, _aberr: 0, _soft: 0, _halation: 0, _flash: 0, _dust: 0, _frame: false, _date: false });
  }
  shadows(r, g, b) { this._sh = [r, g, b]; return this; }
  highs(r, g, b) { this._hi = [r, g, b]; return this; }
  bw() { this._bw = true; return this; }
  duo(d, l) { const f = c => [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255]; this._bw = true; this._dark = f(d); this._light = f(l); return this; }
  frame() { this._frame = true; return this; }
  date() { this._date = true; return this; }
}
for (const k of ["desc", "ev", "contrast", "sat", "fade", "white", "temp", "tint", "reds", "grain", "vignette", "leak", "fish", "aberr", "soft", "halation", "flash", "dust"])
  Style.prototype[k] = function (v) { this["_" + k] = v; return this; };
export const ESTILOS = [
            new Style("Medianoche", 0x0F2A1C, 0x3C4A3A).desc("oscuro, verde y con grano")
                    .ev(-0.45).contrast(1.25).sat(0.82).fade(0.025).white(0.94).temp(-0.05).tint(0.12)
                    .shadows(-0.02, 0.025, 0.01).highs(0.02, 0.01, -0.02)
                    .grain(0.09).vignette(0.42).frame(),

            // ---------- cámaras y rollos antiguos ----------
            new Style("Instantánea 600", 0xF3D9DC, 0x7FA79C).desc("foto instantánea de los 80: luces rosadas, sombras verdes")
                    .ev(0.05).contrast(0.78).sat(0.84).fade(0.09).white(0.91).temp(0.04)
                    .shadows(-0.035, 0.03, 0.015).highs(0.045, -0.012, 0.02)
                    .grain(0.04).vignette(0.32).frame(),
            new Style("Integral 70", 0xE8C9A0, 0x9C7B66).desc("instantánea de los 70: suave, ámbar y como sueño")
                    .ev(0.08).contrast(0.82).sat(0.7).fade(0.12).white(0.92).temp(0.18)
                    .shadows(0.01, 0.0, 0.03).highs(0.05, 0.03, -0.045)
                    .grain(0.05).vignette(0.38).soft(0.45).frame(),
            new Style("Retrato 400", 0xF2D3B3, 0x8EA3B5).desc("rollo de retrato: piel cálida, poco contraste")
                    .ev(0.06).contrast(0.9).sat(0.9).fade(0.035).white(0.97).temp(0.09)
                    .shadows(-0.02, 0.0, 0.035).highs(0.035, 0.022, -0.03)
                    .grain(0.06).vignette(0.15),
            new Style("Vivo 100", 0xE63946, 0x1D70A2).desc("rollo de grano fino con colores intensos")
                    .ev(0).contrast(1.15).sat(1.3).temp(0.04).reds(0.12)
                    .shadows(0, 0, 0.02).highs(0.02, 0.01, -0.01)
                    .grain(0.03).vignette(0.12),
            new Style("Diapositiva 50", 0x1B998B, 0x2E3192).desc("diapositiva de paisaje: sombras profundas, verdes y azules")
                    .ev(-0.12).contrast(1.38).sat(1.45).tint(0.05)
                    .shadows(-0.02, 0.0, 0.035).highs(0.01, 0.01, -0.01)
                    .grain(0.02).vignette(0.18),
            new Style("Rojo 64", 0xB22222, 0x1F4E79).desc("diapositiva clásica: rojos profundos y sombras densas")
                    .ev(-0.08).contrast(1.3).sat(1.18).temp(0.06).reds(0.25)
                    .shadows(0.0, -0.005, 0.03).highs(0.025, 0.01, -0.02)
                    .grain(0.04).vignette(0.2),
            new Style("Verde 400", 0x5B8C5A, 0xD4A5C0).desc("rollo de farmacia: sombras verdes, luces magenta")
                    .ev(0.02).contrast(1.08).sat(1.05).fade(0.03).tint(0.1)
                    .shadows(-0.03, 0.035, 0.02).highs(0.025, -0.012, 0.02)
                    .grain(0.09).vignette(0.2),
            new Style("Tungsteno 800", 0x0B3C5D, 0xE4572E).desc("cine de noche: frío, brillo rojo alrededor de las luces")
                    .ev(0).contrast(1.12).sat(1.05).temp(-0.32).tint(-0.03)
                    .shadows(-0.02, 0.01, 0.05).highs(0.02, 0.0, -0.01)
                    .grain(0.1).vignette(0.25).halation(0.9),
            new Style("Desechable", 0xFFE066, 0x2A9D8F).desc("cámara de un solo uso con flash")
                    .ev(0.15).contrast(1.25).sat(1.15).tint(0.05)
                    .shadows(-0.02, 0.03, 0.0).highs(0.03, 0.02, -0.02)
                    .grain(0.12).vignette(0.45).flash(0.6).soft(0.15).date(),
            new Style("Plástica 120", 0x3D405B, 0xF2CC8F).desc("cámara de juguete de plástico: orillas borrosas y fugas")
                    .ev(0.02).contrast(1.2).sat(1.1).temp(0.06)
                    .shadows(0.0, 0.0, 0.03)
                    .grain(0.08).vignette(0.85).soft(0.75).leak(0.35).frame(),
            new Style("Soviética", 0x6A040F, 0x023E8A).desc("compacta rusa: viñeta fuerte y colores saturados")
                    .ev(-0.02).contrast(1.35).sat(1.4).reds(0.08)
                    .shadows(0.0, 0.0, 0.06)
                    .grain(0.07).vignette(0.72).aberr(0.002),
            new Style("Cruzado", 0xC9E265, 0x1F6FB2).desc("rollo revelado al revés: luces amarillo-verde, sombras azules")
                    .ev(0.05).contrast(1.4).sat(1.25)
                    .shadows(-0.04, 0.0, 0.09).highs(0.03, 0.06, -0.08)
                    .grain(0.07).vignette(0.3),
            new Style("Granulado 400", 0x111111, 0xBDBDBD).desc("blanco y negro de reportero, mucho grano")
                    .bw().ev(0).contrast(1.35).white(0.98)
                    .grain(0.18).vignette(0.25),
            new Style("Súper 8", 0xD9A05B, 0x5C4033).desc("película casera de los 70")
                    .ev(0.05).contrast(1.1).sat(0.9).fade(0.08).white(0.95).temp(0.25)
                    .highs(0.03, 0.015, -0.03)
                    .grain(0.14).vignette(0.5).soft(0.2).dust(0.4).leak(0.15),
            new Style("Sepia 1920", 0x704214, 0xE8D3B0).desc("foto de cajón de los abuelos")
                    .duo(0x2B1A0E, 0xEADBC0).ev(0.02).contrast(1.12).fade(0.04).white(0.95)
                    .grain(0.12).vignette(0.55).soft(0.3).dust(0.8),
            new Style("Cianotipo", 0x0B2A5B, 0xDDE8EE).desc("impresión azul antigua")
                    .duo(0x0C2D63, 0xDCE7EC).ev(0.05).contrast(1.15)
                    .grain(0.06).vignette(0.35).dust(0.3),

            // ---------- estilos de Rollo ----------
            new Style("Instante", 0xE9D8C4, 0x8FB3B0).desc("suave y pastel")
                    .ev(0.12).contrast(0.88).sat(0.86).fade(0.075).white(0.96).temp(0.08)
                    .shadows(-0.03, 0.01, 0.04).highs(0.04, 0.015, -0.03)
                    .grain(0.05).vignette(0.28).frame(),
            new Style("Dorado 200", 0xF2B33D, 0xB5552B).desc("rollo económico dorado")
                    .ev(0.05).contrast(1.12).sat(1.14).fade(0.04).white(0.97).temp(0.32).tint(-0.03)
                    .shadows(0.02, 0.0, -0.03).highs(0.04, 0.02, -0.05)
                    .grain(0.1).vignette(0.22),
            new Style("Bosque", 0x2F6B4F, 0xC9D6C1).desc("verdes fríos")
                    .ev(0).contrast(1.06).sat(0.95).fade(0.03).temp(-0.12).tint(0.08)
                    .shadows(-0.02, 0.03, 0.02).highs(0.03, -0.01, 0.02)
                    .grain(0.07).vignette(0.2),
            new Style("Cine", 0x1E5D6E, 0xE08A4A).desc("sombras azules, luces naranjas")
                    .ev(-0.05).contrast(1.22).sat(1.05).fade(0.02)
                    .shadows(-0.05, 0.02, 0.07).highs(0.07, 0.025, -0.06)
                    .grain(0.04).vignette(0.32),
            new Style("Noir", 0x0D0D0D, 0xD9D9D9).desc("blanco y negro dramático")
                    .bw().ev(-0.1).contrast(1.45).white(0.98)
                    .grain(0.14).vignette(0.45),
            new Style("Plata", 0x6E6A66, 0xEDE9E3).desc("blanco y negro suave")
                    .bw().ev(0.05).contrast(0.95).fade(0.1).white(0.95)
                    .shadows(-0.01, 0, 0.015).highs(0.015, 0.008, -0.01)
                    .grain(0.08).vignette(0.25),
            new Style("Verano 98", 0xFFC879, 0xFF6F61).desc("sobreexpuesta con fuga de luz")
                    .ev(0.32).contrast(0.96).sat(1.1).fade(0.06).white(0.97).temp(0.2)
                    .highs(0.03, 0.0, -0.02)
                    .grain(0.07).vignette(0.18).leak(0.55).date(),
            new Style("Ojo de Pez", 0x3A86FF, 0xFF006E).desc("lente redondo y curvo")
                    .contrast(1.15).sat(1.22)
                    .grain(0.05).vignette(0.2).fish(1).aberr(0.004),
            new Style("Juguete", 0xFFD60A, 0x6A0DAD).desc("colores fuertes, bordes oscuros")
                    .contrast(1.35).sat(1.35).temp(0.05)
                    .shadows(0.0, -0.01, 0.04)
                    .grain(0.08).vignette(0.75).leak(0.2).aberr(0.003),
];

const clamp = x => x < 0 ? 0 : x > 1 ? 1 : x;
function curva(x, k) {
  x = clamp(x);
  return x < 0.5 ? 0.5 * Math.pow(2 * x, k) : 1 - 0.5 * Math.pow(2 - 2 * x, k);
}
function gradar(s, r, g, b) {
  const e = Math.pow(2, s._ev);
  r *= e; g *= e; b *= e;
  r += s._temp * 0.08; b -= s._temp * 0.08; g += s._tint * 0.05;
  r = curva(r, s._contrast); g = curva(g, s._contrast); b = curva(b, s._contrast);
  let l = 0.299 * r + 0.587 * g + 0.114 * b;
  if (s._bw) {
    const m = clamp(0.32 * r + 0.6 * g + 0.08 * b);
    if (s._dark) [r, g, b] = s._dark.map((d, i) => d + (s._light[i] - d) * m);
    else r = g = b = m;
  } else {
    r = l + (r - l) * s._sat; g = l + (g - l) * s._sat; b = l + (b - l) * s._sat;
    if (s._reds > 0) {
      const rojo = clamp(r - Math.max(g, b));
      r += rojo * s._reds; g -= rojo * s._reds * 0.25; b -= rojo * s._reds * 0.25;
    }
  }
  l = clamp(0.299 * r + 0.587 * g + 0.114 * b);
  const ws = (1 - l) * (1 - l), wh = l * l;
  const fin = (v, i) => clamp(s._fade + clamp(v + s._sh[i] * ws + s._hi[i] * wh) * (s._white - s._fade));
  return [fin(r, 0), fin(g, 1), fin(b, 2)];
}
/** Tabla de color 32x32x32 en tira de 1024x32: x = r + b*32, y = g. */
export function hacerLut(s) {
  if (s.lut) return s.lut;
  const px = new Uint8Array(1024 * 32 * 4);
  for (let b = 0; b < 32; b++) for (let g = 0; g < 32; g++) for (let r = 0; r < 32; r++) {
    const c = gradar(s, r / 31, g / 31, b / 31), i = (g * 1024 + b * 32 + r) * 4;
    px[i] = Math.round(c[0] * 255); px[i + 1] = Math.round(c[1] * 255); px[i + 2] = Math.round(c[2] * 255); px[i + 3] = 255;
  }
  return s.lut = px;
}