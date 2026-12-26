// Marco de foto instantánea: mismas medidas que Instant.java (u = ancho de la foto / 746).
const FOTO = 746, LADO = 55, ARRIBA = 99, ABAJO = 179, RADIO = 12;
const TARJETA_W = FOTO + 2 * LADO, TARJETA_H = FOTO + ARRIBA + ABAJO;
export const LIENZO_W = 958, LIENZO_H = 1437;

let ruido;
function texturaPapel() {
  if (ruido) return ruido;
  const c = document.createElement('canvas');
  c.width = c.height = 192;
  const x = c.getContext('2d'), d = x.createImageData(192, 192);
  for (let i = 0; i < d.data.length; i += 4) {
    d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() < 0.5 ? 0 : 255;
    d.data[i + 3] = Math.random() * 9 | 0;
  }
  x.putImageData(d, 0, 0);
  return ruido = c;
}

function rectRedondo(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

// Safari no siempre tiene ctx.filter: la sombra se saca de una figura dibujada fuera del lienzo.
function sombra(c, x, y, w, h, r, radioBlur, alfa) {
  const LEJOS = 20000, m = c.getTransform();
  c.save();
  c.shadowColor = `rgba(0,0,0,${alfa / 255})`;
  c.shadowBlur = 2 * (0.57735 * radioBlur + 0.5);
  c.shadowOffsetX = m.a * LEJOS;
  c.shadowOffsetY = m.b * LEJOS;
  c.fillStyle = '#000';
  rectRedondo(c, x - LEJOS, y, w, h, r);
  c.fill();
  c.restore();
}

function degradado(c, x0, y0, x1, y1, paradas) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [p, col] of paradas) g.addColorStop(p, col);
  return g;
}
const n = a => `rgba(0,0,0,${a / 255})`, b = a => `rgba(255,255,255,${a / 255})`;

/** Lienzo 2:3 con el hueco de la foto en píxeles enteros. */
export function medidas(w, h) {
  const lado = Math.round(FOTO * w / LIENZO_W), u = lado / FOTO;
  const izq = (w - TARJETA_W * u) / 2, sup = h * 0.4757 - TARJETA_H * u / 2;
  const x = Math.round(izq + LADO * u), y = Math.round(sup + ARRIBA * u);
  return { x, y, lado, u, izq: x - LADO * u, sup: y - ARRIBA * u };
}

/** Sombras + tarjeta. Sin foto, el hueco queda transparente para ver la cámara por debajo. */
export function dibujarTarjeta(c, izq, sup, u, foto) {
  const k = { l: izq, t: sup, r: izq + TARJETA_W * u, b: sup + TARJETA_H * u };
  const p = { l: izq + LADO * u, t: sup + ARRIBA * u, r: izq + (LADO + FOTO) * u, b: sup + (ARRIBA + FOTO) * u };
  const W = k.r - k.l, H = k.b - k.t, r = RADIO * u;

  sombra(c, k.l + 1.5 * u, k.t + 3 * u, W, H, r, 9 * u, 34);
  sombra(c, k.l + 0.8 * u, k.t + u, W, H, r, 2.5 * u, 48);
  sombra(c, k.r - 2 * u, k.t + 20 * u, 5 * u, H - 30 * u, 0, 6 * u, 34);
  sombra(c, k.l + 6 * u, k.b - 4 * u, W - 12 * u, 16 * u, 0, 9 * u, 42);
  sombra(c, k.l + 14 * u, k.b - 5 * u, W - 28 * u, 10 * u, 0, 6 * u, 158);

  c.save();
  rectRedondo(c, k.l, k.t, W, H, r);
  c.fillStyle = degradado(c, 0, k.t, 0, k.b, [[0, '#F8F9FB'], [.08, '#F7F8FA'], [.35, '#F2F3F6'], [.65, '#F1F2F5'], [.83, '#F4F5F7'], [.95, '#F9FAFB'], [.985, '#FCFDFD'], [1, '#F2F2F3']]);
  c.fill();
  c.clip();
  const capa = (f, x = k.l, y = k.t, w = W, h = H) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
  capa(degradado(c, k.l, 0, k.r, 0, [[0, n(5)], [.15, n(0)], [.85, n(0)], [1, n(6)]]));
  capa(degradado(c, k.l, k.t, k.r, k.b, [[.1, b(0)], [.3, b(18)], [.5, b(0)], [.72, b(12)], [.9, b(0)]]));
  capa(c.createPattern(texturaPapel(), 'repeat'));
  capa(degradado(c, k.l, 0, k.l + 3.5 * u, 0, [[0, n(42)], [1, n(0)]]), k.l, k.t, 3.5 * u, H);
  capa(degradado(c, k.r - 4.5 * u, 0, k.r, 0, [[0, n(0)], [1, n(61)]]), k.r - 4.5 * u, k.t, 4.5 * u, H);
  capa(degradado(c, 0, k.t, 0, k.t + 3 * u, [[0, b(85)], [1, b(0)]]), k.l, k.t, W, 3 * u);
  capa(degradado(c, 0, k.b - 3.5 * u, 0, k.b, [[0, n(0)], [1, n(42)]]), k.l, k.b - 3.5 * u, W, 3.5 * u);
  c.restore();

  const pw = p.r - p.l, ph = p.b - p.t;
  if (foto) c.drawImage(foto, p.l, p.t, pw, ph);
  else c.clearRect(p.l, p.t, pw, ph);

  // foto hundida en el papel
  capa2(c, degradado(c, 0, p.t, 0, p.t + 5 * u, [[0, n(72)], [1, n(0)]]), p.l, p.t, pw, 5 * u);
  capa2(c, degradado(c, p.l, 0, p.l + 3 * u, 0, [[0, n(51)], [1, n(0)]]), p.l, p.t, 3 * u, ph);
  capa2(c, b(217), p.l, p.b + 0.6 * u, pw + 1.5 * u, 1.8 * u);
  capa2(c, b(153), p.r + 0.6 * u, p.t, 1.6 * u, ph + u);
  capa2(c, n(16), p.l, p.b + 2.4 * u, pw + 1.5 * u, 1.2 * u);
  c.strokeStyle = n(56);
  c.lineWidth = Math.max(1, u);
  c.strokeRect(p.l, p.t, pw, ph);
}
function capa2(c, f, x, y, w, h) { c.fillStyle = f; c.fillRect(x, y, w, h); }

/** Foto final: tarjeta apenas inclinada sobre fondo blanco. */
export function componer(foto) {
  const u = foto.width / FOTO, s = document.createElement('canvas');
  s.width = Math.round(LIENZO_W * u);
  s.height = Math.round(LIENZO_H * u);
  const c = s.getContext('2d'), W = TARJETA_W * u, H = TARJETA_H * u;
  const izq = (s.width - W) / 2, sup = s.height * 0.4757 - H / 2;
  c.fillStyle = '#fff';
  c.fillRect(0, 0, s.width, s.height);
  c.translate(izq + W / 2, sup + H / 2);
  c.rotate(-0.35 * Math.PI / 180);
  c.translate(-izq - W / 2, -sup - H / 2);
  dibujarTarjeta(c, izq, sup, u, foto);
  return s;
}

/** Fecha naranja de cámara de rollo, abajo a la derecha del rectángulo. */
export function ponerFecha(c, x, y, w, h) {
  const m = Math.min(w, h), t = m * 0.05, f = new Date();
  const txt = `'${String(f.getFullYear()).slice(2)}  ${f.getMonth() + 1}  ${f.getDate()}`;
  c.save();
  c.font = `bold ${t}px Menlo, Consolas, monospace`;
  c.textAlign = 'right';
  c.textBaseline = 'alphabetic';
  c.fillStyle = '#FFA347';
  c.shadowColor = 'rgba(255,90,31,.9)';
  c.shadowBlur = t * 0.45;
  c.fillText(txt, x + w - m * 0.06, y + h - m * 0.06);
  c.restore();
}
