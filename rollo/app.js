import { ESTILOS } from './estilos.js';
import { Motor, recorte } from './motor.js';
import { medidas, dibujarTarjeta, componer, ponerFecha } from './marco.js';
import * as carrete from './carrete.js';

const $ = id => document.getElementById(id);
const pausa = ms => new Promise(r => setTimeout(r, ms));
const memoria = {
  leer(k, d) { try { return JSON.parse(localStorage.getItem('rollo.' + k)) ?? d; } catch { return d; } },
  poner(k, v) { try { localStorage.setItem('rollo.' + k, JSON.stringify(v)); } catch { /* sin espacio o modo privado */ } },
};
const esIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// aspecto = ancho/alto del resultado; video = tamaño al grabar
const FORMATOS = [
  { id: 'marco', nombre: 'Marco', aspecto: 2 / 3, video: [1088, 1632] },
  { id: '3:4', nombre: '3:4', aspecto: 3 / 4, video: [1080, 1440] },
  { id: '1:1', nombre: '1:1', aspecto: 1, video: [1080, 1080] },
  { id: '4:5', nombre: '4:5', aspecto: 4 / 5, video: [1080, 1350] },
  { id: '9:16', nombre: '9:16', aspecto: 9 / 16, video: [1080, 1920] },
];

const est = {
  estilo: ESTILOS.find(s => s.name === memoria.leer('estilo')) || ESTILOS[1],
  formato: null, formatoElegido: false,
  fecha: false, modo: 'foto', frontal: false,
  vista: { zoom: 1, cx: .5, cy: .5 },
  fuente: null,          // {el, w, h, espejo, fija}
  edicion: null,         // {tipo, archivos, url}
  grabacion: null, ocupado: false,
};

const cam = $('camara');
const vivo = new Motor($('gl'));
let taller;              // segundo motor, para fotos y miniaturas
const motorTaller = () => taller ||= new Motor(document.createElement('canvas'));

// ---------- avisos ----------
let tTostada;
function tostada(t, ms = 2600) {
  $('tostada').textContent = t;
  $('tostada').classList.add('si');
  clearTimeout(tTostada);
  tTostada = setTimeout(() => $('tostada').classList.remove('si'), ms);
}
function aviso(t) {
  $('aviso').hidden = !t;
  if (t) $('aviso').firstElementChild.textContent = t;
}

// ---------- cámara ----------
let flujo, turnoCamara = 0;
function apagarCamara() {
  turnoCamara++;
  flujo?.getTracks().forEach(t => t.stop());
  flujo = null;
  cam.srcObject = null;
}
async function encenderCamara() {
  apagarCamara();
  const turno = turnoCamara;
  aviso('');
  if (!navigator.mediaDevices?.getUserMedia) {
    return aviso('Este navegador no deja usar la cámara.\nAbre el enlace en Safari, o usa «Convertir» con una foto guardada.');
  }
  const video = { facingMode: est.frontal ? 'user' : 'environment', width: { ideal: 1920 }, height: { ideal: 1440 }, frameRate: { ideal: 30 } };
  let f;
  try {
    const conAudio = est.modo === 'video';
    try {
      f = await navigator.mediaDevices.getUserMedia({ video, audio: conAudio });
    } catch (e) {
      if (!conAudio) throw e;
      f = await navigator.mediaDevices.getUserMedia({ video });
      tostada('Sin permiso de micrófono: el video va a salir sin sonido');
    }
  } catch (e) {
    if (turno !== turnoCamara) return;
    return aviso(e.name === 'NotAllowedError'
      ? 'Rollo necesita permiso para usar la cámara.\nTócalo de nuevo y elige «Permitir». Si no te pregunta, revisa Ajustes, Safari, Cámara.\nTambién puedes usar «Convertir» con una foto guardada.'
      : e.name === 'NotFoundError' ? 'No se encontró una cámara en este equipo.\nToca «Convertir» para usar una foto o video guardado.'
        : 'No se pudo abrir la cámara. Cierra otras apps que la estén usando e inténtalo de nuevo.');
  }
  if (turno !== turnoCamara) return f.getTracks().forEach(t => t.stop());
  flujo = f;
  cam.srcObject = f;
  cam.play().catch(() => {});
  const pista = f.getVideoTracks()[0];
  $('btnLuz').hidden = !pista.getCapabilities?.().torch;
  $('btnLuz').setAttribute('aria-pressed', false);
  est.fuente = { el: cam, get w() { return cam.videoWidth; }, get h() { return cam.videoHeight; }, espejo: est.frontal };
}
$('aviso').querySelector('button').onclick = encenderCamara;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (est.grabacion?.camara) pararGrabacion(); return; }
  if (est.edicion || !flujo) return;
  if (flujo.getVideoTracks()[0].readyState === 'ended') encenderCamara(); else cam.play().catch(() => {});
});

// ---------- visor ----------
const aspecto = () => est.formato.aspecto ?? est.fuente?.w / est.fuente?.h;
let caja = { w: 0, h: 0, hueco: null };
function acomodar() {
  const e = $('escena').getBoundingClientRect(), asp = aspecto() || .75;
  const w = Math.floor(Math.min(e.width - 16, e.height * asp)), h = Math.round(w / asp);
  if (w <= 0) return;
  $('visor').style.cssText = `width:${w}px;height:${h}px`;
  const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(w * dpr), H = Math.round(h * dpr);
  const enc = $('encima');
  enc.width = W;
  enc.height = H;
  const hueco = pintarEncima(enc.getContext('2d'), W, H);
  const g = $('gl').style;
  g.left = hueco.x / dpr + 'px'; g.top = hueco.y / dpr + 'px'; g.width = hueco.w / dpr + 'px'; g.height = hueco.h / dpr + 'px';
  caja = { w, h, hueco };
}
/** Marco y fecha sobre la imagen. Devuelve dónde va la imagen. */
function pintarEncima(c, W, H) {
  let r = { x: 0, y: 0, w: W, h: H };
  c.clearRect(0, 0, W, H);
  if (est.formato.id === 'marco') {
    const m = medidas(W, H);
    c.fillStyle = '#fff';
    c.fillRect(0, 0, W, H);
    dibujarTarjeta(c, m.izq, m.sup, m.u, null);
    r = { x: m.x, y: m.y, w: m.lado, h: m.lado };
  }
  if (est.fecha) ponerFecha(c, r.x, r.y, r.w, r.h);
  return r;
}
new ResizeObserver(acomodar).observe($('escena'));

let ultimo = 0, medidaAnterior = '';
function cuadro(t) {
  requestAnimationFrame(cuadro);
  const f = est.fuente, g = est.grabacion;
  if (!f || document.hidden || t - ultimo < 28) return;
  if (f.el.tagName === 'VIDEO' && f.el.readyState < 2) return;
  ultimo = t;
  if (medidaAnterior !== f.w + 'x' + f.h) { medidaAnterior = f.w + 'x' + f.h; acomodar(); }
  const r = g ? g.hueco : caja.hueco;
  if (!r) return;
  limitarVista();
  vivo.dibujar(f, est.estilo, r.w, r.h, est.vista);
  if (g) { armar(g); g.cadaCuadro?.(); }
}
function armar(g) {
  const r = g.hueco;
  g.ctx.drawImage($('gl'), r.x, r.y, r.w, r.h);
  g.ctx.drawImage(g.encima, 0, 0);
}
requestAnimationFrame(cuadro);

function limitarVista() {
  const v = est.vista, f = est.fuente, r = caja.hueco;
  const [x, y] = recorte(f.w / f.h, r.w / r.h, v.zoom);
  v.cx = Math.min(1 - x / 2, Math.max(x / 2, v.cx));
  v.cy = Math.min(1 - y / 2, Math.max(y / 2, v.cy));
}

// ---------- mover y acercar con los dedos ----------
const dedos = new Map();
let tZoom;
function acercar(z) {
  const v = est.vista;
  v.zoom = Math.min(5, Math.max(1, z));
  if (!est.edicion) v.cx = v.cy = .5;
  $('zoom').hidden = false;
  $('zoom').textContent = v.zoom.toFixed(1) + '×';
  clearTimeout(tZoom);
  tZoom = setTimeout(() => $('zoom').hidden = true, 900);
}
const esc = $('escena');
esc.addEventListener('pointerdown', e => {
  if (e.target.closest('button')) return;
  dedos.set(e.pointerId, [e.clientX, e.clientY]);
  esc.setPointerCapture(e.pointerId);
});
esc.addEventListener('pointermove', e => {
  const a = dedos.get(e.pointerId);
  if (!a || !est.fuente?.w) return;
  const b = [e.clientX, e.clientY];
  if (dedos.size === 2) {
    const otro = [...dedos].find(([k]) => k !== e.pointerId)[1];
    const d = p => Math.hypot(p[0] - otro[0], p[1] - otro[1]);
    if (d(a) > 10) acercar(est.vista.zoom * d(b) / d(a));
  } else if (est.edicion && !est.grabacion && caja.hueco) {
    const g = $('gl').getBoundingClientRect(), [x, y] = recorte(est.fuente.w / est.fuente.h, g.width / g.height, est.vista.zoom);
    est.vista.cx -= (b[0] - a[0]) / g.width * x;
    est.vista.cy += (b[1] - a[1]) / g.height * y;
    limitarVista();
  }
  dedos.set(e.pointerId, b);
});
for (const n of ['pointerup', 'pointercancel']) esc.addEventListener(n, e => dedos.delete(e.pointerId));
esc.addEventListener('wheel', e => { e.preventDefault(); if (est.fuente) acercar(est.vista.zoom * Math.exp(-e.deltaY / 500)); }, { passive: false });
document.addEventListener('gesturestart', e => e.preventDefault());

// ---------- estilos, formatos, fecha y modo ----------
const marcar = (cont, fn) => [...cont.children].forEach(b => b.setAttribute('aria-pressed', !!fn(b)));
function ponerFormato(id) {
  est.formato = FORMATOS.find(f => f.id === id) || { id: 'original', aspecto: null };
  marcar($('formatos'), b => b.dataset.id === est.formato.id);
  acomodar();
}
function ponerFecha_(si) {
  est.fecha = si;
  $('btnFecha').setAttribute('aria-pressed', si);
  acomodar();
}
function ponerEstilo(s, mover) {
  est.estilo = s;
  memoria.poner('estilo', s.name);
  $('nombre').firstElementChild.textContent = s.name;
  $('nombre').lastElementChild.textContent = s._desc;
  marcar($('tira'), b => b.estilo === s);
  if (mover) [...$('tira').children].find(b => b.estilo === s).scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  if (!est.formatoElegido) ponerFormato(s._frame ? 'marco' : est.edicion ? 'original' : '3:4');
  ponerFecha_(s._date);
}
function pintarFormatos() {
  const lista = est.edicion ? [...FORMATOS.filter(f => f.id !== '3:4'), { id: 'original', nombre: 'Original' }] : FORMATOS;
  $('formatos').replaceChildren(...lista.map(f => {
    const b = document.createElement('button');
    b.textContent = f.nombre;
    b.dataset.id = f.id;
    b.onclick = () => { if (!est.grabacion) { est.formatoElegido = true; ponerFormato(f.id); } };
    return b;
  }));
}
async function pintarTira() {
  $('tira').append(...ESTILOS.map(s => {
    const b = document.createElement('button'), c = document.createElement('canvas');
    b.estilo = s;
    b.setAttribute('aria-label', s.name);
    c.width = c.height = 124;
    b.append(c);
    b.onclick = () => ponerEstilo(s, true);
    return b;
  }));
  ponerEstilo(est.estilo, true);
  const img = new Image();
  img.src = 'muestra.jpg';
  await img.decode();
  const f = { el: img, w: img.naturalWidth, h: img.naturalHeight, fija: true };
  for (const b of $('tira').children) {
    const m = motorTaller();
    m.dibujar(f, b.estilo, 124, 124, { zoom: 1, cx: .5, cy: .5 });
    b.firstChild.getContext('2d').drawImage(m.canvas, 0, 0);
    await pausa(0);
  }
}
$('btnFecha').onclick = () => { if (!est.grabacion) ponerFecha_(!est.fecha); };
$('btnGirar').onclick = () => { est.frontal = !est.frontal; est.vista = { zoom: 1, cx: .5, cy: .5 }; encenderCamara(); };
$('btnLuz').onclick = async () => {
  const si = $('btnLuz').getAttribute('aria-pressed') !== 'true';
  try {
    await flujo.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: si }] });
    $('btnLuz').setAttribute('aria-pressed', si);
  } catch { tostada('No se pudo encender la luz'); }
};
$('modos').onclick = e => {
  const m = e.target.dataset.modo;
  if (!m || m === est.modo) return;
  est.modo = m;
  marcar($('modos'), b => b.dataset.modo === m);
  document.body.classList.toggle('video', m === 'video');
  $('disparo').setAttribute('aria-label', m === 'video' ? 'Grabar video' : 'Tomar foto');
  encenderCamara();
};

// ---------- fotos ----------
/** Procesa la fuente en buena calidad y devuelve el lienzo final. */
function revelar(fuente, vista) {
  const marco = est.formato.id === 'marco';
  const asp = marco ? 1 : est.formato.aspecto ?? fuente.w / fuente.h;
  const [cx, cy] = recorte(fuente.w / fuente.h, asp, vista.zoom);
  let w = Math.max(fuente.w * cx, asp <= 1 ? 1080 : 1080 * asp), h = w / asp;
  // Safari limita el área del lienzo a unos 16 millones de píxeles
  const tope = Math.min(1, marco ? 2160 / w : Math.sqrt(12e6 / (w * h)), 4096 / Math.max(w, h));
  w = Math.round(w * tope); h = marco ? w : Math.round(h * tope);
  const m = motorTaller();
  if (!m.dibujar(fuente, est.estilo, w, h, vista)) throw new Error('El motor gráfico no está listo');
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.drawImage(m.canvas, 0, 0);
  m.soltarFuente();
  if (est.fecha) ponerFecha(x, 0, 0, w, h);
  return marco ? componer(c) : c;
}
const aBlob = (c, q = .93) => new Promise((ok, mal) => c.toBlob(b => b ? ok(b) : mal(new Error('sin memoria')), 'image/jpeg', q));
function miniatura(el, w, h) {
  const c = document.createElement('canvas'), l = Math.min(w, h);
  c.width = c.height = 240;
  c.getContext('2d').drawImage(el, (w - l) / 2, (h - l) / 2, l, l, 0, 0, 240, 240);
  return c.toDataURL('image/jpeg', .75);
}
let fichas = [];
async function agregar(blob, mini, video) {
  const id = Date.now() + Math.random(), f = new Date(), d = n => String(n).padStart(2, '0');
  const ext = video ? (blob.type.includes('mp4') ? 'mp4' : 'webm') : 'jpg';
  const nombre = `Rollo_${f.getFullYear()}${d(f.getMonth() + 1)}${d(f.getDate())}_${d(f.getHours())}${d(f.getMinutes())}${d(f.getSeconds())}_${String(id % 1000 | 0).padStart(3, '0')}.${ext}`;
  const ficha = { id, nombre, tipo: blob.type.split(';')[0], mini, video };
  try { await carrete.guardar(ficha, blob); }
  catch { ficha.suelto = new File([blob], nombre, { type: ficha.tipo }); } // modo privado: queda en memoria
  fichas.unshift(ficha);
  pintarBotonCarrete();
  return ficha;
}
const archivoDe = async f => f.suelto || carrete.archivo(f);
function pintarBotonCarrete() {
  const f = fichas[0], b = $('btnCarrete');
  b.style.backgroundImage = f ? `url(${f.mini})` : '';
  b.classList.toggle('con', !!f);
}
async function tomarFoto() {
  if (est.ocupado || !est.fuente?.w || cam.readyState < 2) return;
  est.ocupado = true;
  const d = $('destello');
  d.classList.remove('ya'); void d.offsetWidth; d.classList.add('ya');
  try {
    const c = revelar(est.fuente, est.vista);
    await agregar(await aBlob(c), miniatura(c, c.width, c.height), false);
    if (!memoria.leer('pista', false)) { memoria.poner('pista', true); tostada('Toca la miniatura de abajo para guardarla en Fotos', 4500); }
  } catch (e) { console.error(e); tostada('No se pudo procesar la foto'); }
  est.ocupado = false;
}

// ---------- grabar video (cámara o conversión) ----------
function tipoVideo() {
  return ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm']
    .find(t => MediaRecorder.isTypeSupported(t));
}
function tamVideo() {
  if (est.formato.video) return est.formato.video;
  const f = est.fuente, k = Math.min(1, 1920 / Math.max(f.w, f.h)), par = n => Math.round(n * k / 2) * 2;
  return [par(f.w), par(f.h)];
}
let candado;
async function empezarGrabacion(pistasAudio, extra) {
  if (!window.MediaRecorder || !$('grabador').captureStream) throw new Error('Este navegador no puede grabar video');
  const [W, H] = tamVideo(), rec = $('grabador'), encima = document.createElement('canvas');
  rec.width = encima.width = W;
  rec.height = encima.height = H;
  const hueco = pintarEncima(encima.getContext('2d'), W, H), ctx = rec.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, H);
  // el primer cuadro se dibuja antes de grabar, para que el video no empiece en blanco
  vivo.dibujar(est.fuente, est.estilo, hueco.w, hueco.h, est.vista);
  armar({ ctx, encima, hueco });
  const pistas = rec.captureStream(30), partes = [];
  pistasAudio.forEach(t => pistas.addTrack(t));
  const mr = new MediaRecorder(pistas, { mimeType: tipoVideo(), videoBitsPerSecond: 8e6, audioBitsPerSecond: 128e3 });
  mr.ondataavailable = e => e.data.size && partes.push(e.data);
  const fin = new Promise(ok => mr.onstop = () => ok(new Blob(partes, { type: mr.mimeType || 'video/mp4' })));
  est.grabacion = { mr, ctx, encima, hueco, fin, ...extra };
  await extra.antes?.();
  mr.start(1000);
  document.body.classList.add('grabando');
  navigator.wakeLock?.request('screen').then(c => candado = c, () => {});
  return est.grabacion;
}
async function terminarGrabacion() {
  const g = est.grabacion;
  if (!g || g.cerrando) return null;
  g.cerrando = true;
  if (g.mr.state !== 'inactive') g.mr.stop();
  const blob = await g.fin, mini = miniatura($('grabador'), $('grabador').width, $('grabador').height);
  est.grabacion = null;
  document.body.classList.remove('grabando');
  candado?.release().catch(() => {});
  candado = null;
  return { blob, mini };
}
let tReloj;
async function alternarVideo() {
  if (est.ocupado) return;
  if (est.grabacion) return pararGrabacion();
  if (!est.fuente?.w) return;
  est.ocupado = true;
  try {
    await empezarGrabacion(flujo.getAudioTracks(), { camara: true });
    const t0 = Date.now(), pinta = () => { const s = (Date.now() - t0) / 1000 | 0; $('reloj').textContent = `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };
    pinta();
    $('reloj').hidden = false;
    tReloj = setInterval(pinta, 500);
  } catch (e) { console.error(e); est.grabacion = null; document.body.classList.remove('grabando'); tostada('No se pudo iniciar el video'); }
  est.ocupado = false;
}
async function pararGrabacion() {
  clearInterval(tReloj);
  $('reloj').hidden = true;
  const r = await terminarGrabacion();
  if (!r) return;
  if (!r.blob.size) return tostada('No se pudo crear el video');
  await agregar(r.blob, r.mini, true);
  tostada('Video listo: toca la miniatura para guardarlo');
}

// ---------- convertir fotos y videos guardados ----------
$('btnConvertir').onclick = $('btnInicioConvertir').onclick = () => $('archivos').click();
$('archivos').onchange = async e => {
  const todos = [...e.target.files];
  e.target.value = '';
  if (!todos.length) return;
  entrar();
  const video = todos.find(f => f.type.startsWith('video/')), fotos = todos.filter(f => !f.type.startsWith('video/')).slice(0, 20);
  try {
    await (fotos.length ? editarFotos(fotos) : editarVideo(video));
    if (fotos.length && video) tostada('Los videos se convierten de uno en uno. Primero van las fotos.', 4000);
    else if (!fotos.length && todos.length > 1) tostada('Los videos se convierten de uno en uno. Abrí el primero.', 4000);
  } catch (err) {
    console.error(err);
    if (est.edicion) salirEdicion(); else if (!flujo) encenderCamara();
    tostada('No se pudo abrir ese archivo');
  }
};
async function cargarFoto(archivo, lado) {
  const url = URL.createObjectURL(archivo), img = new Image();
  try {
    img.src = url;
    await img.decode();
    const w = img.naturalWidth, h = img.naturalHeight;
    const k = Math.min(1, Math.min(lado, vivo.maxTex) / Math.max(w, h), Math.sqrt(16e6 / (w * h)));
    const c = document.createElement('canvas');
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return { el: c, w: c.width, h: c.height, fija: true };
  } finally { URL.revokeObjectURL(url); }
}
function entrarEdicion(ed, fuente, texto) {
  if (est.edicion) limpiarEdicion();
  apagarCamara();
  aviso('');
  est.edicion = ed;
  est.fuente = fuente;
  est.vista = { zoom: 1, cx: .5, cy: .5 };
  document.body.classList.add('editar');
  document.body.classList.remove('video');
  $('btnCerrar').hidden = false;
  $('btnLuz').hidden = true;
  $('disparo').setAttribute('aria-label', 'Convertir');
  pintarFormatos();
  if (est.formato.id === '3:4') { est.formatoElegido = false; ponerFormato(est.estilo._frame ? 'marco' : 'original'); } else ponerFormato(est.formato.id);
  tostada(texto, 4000);
}
async function editarFotos(archivos) {
  const f = await cargarFoto(archivos[0], 1600);
  entrarEdicion({ tipo: 'foto', archivos }, f, archivos.length > 1
    ? `${archivos.length} fotos: elige el estilo y toca el botón naranja`
    : 'Elige el estilo, acomoda la foto y toca el botón naranja');
}
async function editarVideo(archivo) {
  const v = document.createElement('video'), url = URL.createObjectURL(archivo);
  Object.assign(v, { playsInline: true, muted: true, loop: true, preload: 'auto', src: url });
  v.setAttribute('playsinline', '');
  v.className = 'oculto';
  document.body.append(v);
  try {
    v.play().catch(() => {});
    await new Promise((ok, mal) => { v.onloadeddata = ok; v.onerror = mal; setTimeout(mal, 20000); });
  } catch (e) { v.remove(); URL.revokeObjectURL(url); throw e; }
  entrarEdicion({ tipo: 'video', v, url }, { el: v, get w() { return v.videoWidth; }, get h() { return v.videoHeight; } },
    'Elige el estilo, acomoda el video y toca el botón naranja');
}
function limpiarEdicion() {
  const e = est.edicion;
  if (e?.v) { e.v.pause(); e.v.removeAttribute('src'); e.v.load(); e.v.remove(); URL.revokeObjectURL(e.url); e.audio?.close(); }
  est.edicion = null;
  est.fuente = null;
}
function salirEdicion() {
  limpiarEdicion();
  document.body.classList.remove('editar');
  document.body.classList.toggle('video', est.modo === 'video');
  $('btnCerrar').hidden = true;
  $('disparo').setAttribute('aria-label', est.modo === 'video' ? 'Grabar video' : 'Tomar foto');
  est.vista = { zoom: 1, cx: .5, cy: .5 };
  pintarFormatos();
  if (est.formato.id === 'original') est.formatoElegido = false;
  ponerFormato(est.formatoElegido ? est.formato.id : est.estilo._frame ? 'marco' : '3:4');
  encenderCamara();
}
$('btnCerrar').onclick = () => { if (!est.ocupado) salirEdicion(); };

let cancelar = false;
const proc = $('proceso');
function progreso(texto, v, nota = '') {
  proc.hidden = texto == null;
  if (texto == null) return;
  proc.querySelector('p').textContent = texto;
  proc.querySelector('progress').value = v;
  proc.querySelector('small').textContent = nota;
}
proc.querySelector('button').onclick = () => cancelar = true;

async function convertirFotos() {
  const { archivos } = est.edicion, varias = archivos.length > 1;
  let hechas = 0, ultima;
  for (const a of archivos) {
    if (cancelar) break;
    progreso(varias ? `Convirtiendo foto ${hechas + 1} de ${archivos.length}` : 'Revelando la foto', hechas / archivos.length);
    await pausa(30);
    try {
      const f = await cargarFoto(a, 4096);
      const c = revelar(f, varias ? { zoom: 1, cx: .5, cy: .5 } : est.vista);
      ultima = await agregar(await aBlob(c), miniatura(c, c.width, c.height), false);
      hechas++;
    } catch (e) { console.error(e); }
  }
  progreso(null);
  if (!hechas) return tostada(cancelar ? 'Cancelado' : 'No se pudo convertir');
  if (varias) { tostada(`Listo: ${hechas} fotos convertidas`); abrirCarrete(); } else ver(ultima);
}
async function convertirVideo() {
  const ed = est.edicion, v = ed.v;
  // El audio se saca con WebAudio para que vaya al video nuevo sin sonar en el teléfono
  if (!ed.audio) {
    ed.audio = new (window.AudioContext || window.webkitAudioContext)();
    ed.salida = ed.audio.createMediaStreamDestination();
    ed.audio.createMediaElementSource(v).connect(ed.salida);
  }
  const reanudar = ed.audio.resume();
  v.loop = false;
  v.muted = false;
  v.play().catch(() => {}); // dentro del toque: Safari permite así el sonido después
  v.pause();
  try {
    await reanudar;
    v.currentTime = 0;
    await new Promise(ok => { v.onseeked = ok; setTimeout(ok, 1500); });
    let acabar;
    const fin = new Promise(ok => acabar = ok);
    v.onended = acabar;
    let visto = -1, quieto = Date.now();
    await empezarGrabacion(ed.salida.stream.getAudioTracks(), {
      cadaCuadro() {
        progreso('Creando tu video', v.currentTime / (v.duration || 1), 'Tarda lo mismo que dura el video. No cierres la app ni bloquees el teléfono.');
        if (v.currentTime !== visto) { visto = v.currentTime; quieto = Date.now(); }
        if (cancelar || Date.now() - quieto > 8000) acabar();
      },
      antes: () => v.play(),
    });
    await fin;
    v.pause();
    const completo = v.ended || v.currentTime > v.duration - .3;
    const r = await terminarGrabacion();
    progreso(null);
    if (cancelar) return tostada('Cancelado');
    if (!completo) return tostada('El video se detuvo antes de terminar. Inténtalo de nuevo.', 4500);
    if (!r?.blob.size) throw new Error('video vacío');
    ver(await agregar(r.blob, r.mini, true));
  } finally {
    if (est.grabacion) await terminarGrabacion();
    progreso(null);
    v.muted = true;
    v.loop = true;
    v.play().catch(() => {});
  }
}
$('disparo').onclick = async () => {
  if (!est.edicion) return est.modo === 'foto' ? tomarFoto() : alternarVideo();
  if (est.ocupado) return;
  est.ocupado = true;
  cancelar = false;
  try { await (est.edicion.tipo === 'foto' ? convertirFotos() : convertirVideo()); }
  catch (e) { console.error(e); progreso(null); tostada('No se pudo crear el video en este navegador', 4000); }
  est.ocupado = false;
};

// ---------- mis fotos ----------
let viendo, urlViendo, archivoViendo;
const elegidas = new Map();
function pintarRejilla() {
  $('vacio').hidden = fichas.length > 0;
  $('btnElegir').hidden = !fichas.length;
  $('rejilla').replaceChildren(...fichas.map(f => {
    const b = document.createElement('button');
    b.style.backgroundImage = `url(${f.mini})`;
    b.className = f.video ? 'v' : '';
    b.setAttribute('aria-label', f.nombre);
    if (eligiendo()) b.setAttribute('aria-pressed', elegidas.has(f.id));
    b.onclick = async () => {
      if (!eligiendo()) return ver(f);
      if (elegidas.has(f.id)) elegidas.delete(f.id);
      else elegidas.set(f.id, null);
      b.setAttribute('aria-pressed', elegidas.has(f.id));
      pintarElegir();
      // se cargan ya, para que Guardar responda dentro del mismo toque (lo exige Safari)
      if (elegidas.has(f.id)) { const a = await archivoDe(f); if (elegidas.has(f.id)) elegidas.set(f.id, a); pintarElegir(); }
    };
    return b;
  }));
}
const eligiendo = () => $('btnElegir').getAttribute('aria-pressed') === 'true';
function pintarElegir() {
  const n = elegidas.size, listas = [...elegidas.values()].every(Boolean);
  $('barraElegir').hidden = !eligiendo();
  $('btnGuardarVarias').disabled = !n || !listas;
  $('btnBorrarVarias').disabled = !n;
  $('btnGuardarVarias').textContent = n ? `Guardar ${n}` : 'Guardar';
}
function modoElegir(si) {
  $('btnElegir').setAttribute('aria-pressed', si);
  elegidas.clear();
  pintarElegir();
  pintarRejilla();
}
function abrirCarrete() { modoElegir(false); $('carrete').hidden = false; }
$('btnCarrete').onclick = abrirCarrete;
$('btnElegir').onclick = () => modoElegir(!eligiendo());
$('carrete').querySelector('.cerrar').onclick = () => $('carrete').hidden = true;

async function entregar(archivos) {
  if (navigator.canShare?.({ files: archivos })) {
    try { await navigator.share({ files: archivos }); }
    catch (e) { if (e.name !== 'AbortError') { console.error(e); tostada('No se pudo abrir el menú de compartir'); } }
    return;
  }
  for (const a of archivos) {
    const l = document.createElement('a'), u = URL.createObjectURL(a);
    l.href = u; l.download = a.name;
    document.body.append(l);
    l.click();
    l.remove();
    setTimeout(() => URL.revokeObjectURL(u), 30000);
    await pausa(200);
  }
  tostada(archivos.length > 1 ? 'Descargadas' : 'Descargado');
}
$('btnGuardarVarias').onclick = () => entregar([...elegidas.values()]);

/** Los botones de borrar piden un segundo toque para confirmar. */
function confirmar(boton, texto, hacer) {
  let t;
  boton.onclick = async () => {
    if (!boton.dataset.seguro) {
      const antes = boton.textContent;
      boton.dataset.seguro = 1;
      boton.textContent = texto;
      t = setTimeout(() => { delete boton.dataset.seguro; boton.textContent = antes; }, 3000);
      boton.dataset.antes = antes;
      return;
    }
    clearTimeout(t);
    delete boton.dataset.seguro;
    boton.textContent = boton.dataset.antes;
    await hacer();
  };
}
async function quitar(ids) {
  for (const id of ids) await carrete.borrar(id).catch(() => {});
  fichas = fichas.filter(f => !ids.includes(f.id));
  pintarBotonCarrete();
}
confirmar($('btnBorrarVarias'), '¿Borrar?', async () => { await quitar([...elegidas.keys()]); modoElegir(false); });
confirmar($('btnBorrar'), '¿Borrar?', async () => { const id = viendo.id; cerrarVer(); await quitar([id]); pintarRejilla(); });

async function ver(f) {
  viendo = f;
  archivoViendo = null;
  $('btnGuardar').disabled = true;
  $('ver').querySelector('strong').textContent = f.video ? 'Video' : 'Foto';
  $('notaGuardar').textContent = !esIOS ? '' : f.video ? 'Toca Guardar y elige «Guardar video» para que quede en Fotos.' : 'Toca Guardar y elige «Guardar imagen» para que quede en Fotos.';
  $('media').replaceChildren();
  $('ver').hidden = false;
  try {
    const a = await archivoDe(f);
    if (viendo !== f) return;
    archivoViendo = a;
    urlViendo = URL.createObjectURL(a);
    const m = document.createElement(f.video ? 'video' : 'img');
    if (f.video) { m.controls = true; m.loop = true; m.playsInline = true; m.setAttribute('playsinline', ''); } else m.alt = 'Foto hecha con Rollo';
    m.src = urlViendo + (f.video ? '#t=0.01' : ''); // Safari muestra así el primer cuadro
    $('media').replaceChildren(m);
    $('btnGuardar').disabled = false;
  } catch (e) { console.error(e); tostada('No se pudo abrir'); }
}
function cerrarVer() {
  $('ver').hidden = true;
  $('media').replaceChildren();
  URL.revokeObjectURL(urlViendo);
  viendo = null;
}
$('ver').querySelector('.cerrar').onclick = cerrarVer;
$('btnGuardar').onclick = () => entregar([archivoViendo]);

// ---------- inicio ----------
function entrar() {
  $('inicio').classList.add('sale');
  setTimeout(() => $('inicio').hidden = true, 400);
}
$('btnAbrir').onclick = () => { entrar(); encenderCamara(); };
$('instalar').hidden = !esIOS || navigator.standalone === true;

pintarFormatos();
pintarTira().catch(console.error);
carrete.listar().then(l => { fichas = l.sort((a, b) => b.id - a.id).concat(fichas.filter(f => !l.some(x => x.id === f.id))); pintarBotonCarrete(); }, () => {});
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
