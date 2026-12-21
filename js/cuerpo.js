// Futbolistas: una sola malla articulada dibujada con instancias (una llamada para los 25), y las poses.
import * as THREE from 'three';
import { lum } from './datos.js';
const { sin, cos, max, min, abs, PI, exp, hypot } = Math;
const lim = (v, a, b) => (v < a ? a : v > b ? b : v), mez = (a, b, t) => a + (b - a) * t;

// Huesos: padre y posición en reposo (mira hacia +x, derecha = +z)
const H = { cad: 0, tor: 1, cab: 2, hiz: 3, hde: 4, aiz: 5, ade: 6, miz: 7, mde: 8, tiz: 9, tde: 10, piz: 11, pde: 12 };
const PAD = [-1, 0, 1, 1, 1, 3, 4, 0, 0, 7, 8, 9, 10];
const BIND = [[0, 0.94, 0], [0, 1.0, 0], [0, 1.5, 0], [0, 1.41, -0.185], [0, 1.41, 0.185], [0, 1.14, -0.215], [0, 1.14, 0.215], [0, 0.9, -0.092], [0, 0.9, 0.092], [0, 0.49, -0.098], [0, 0.49, 0.098], [0, 0.085, -0.1], [0, 0.085, 0.1]];
const NH = 13;
// Partes: 0 piel 1 camiseta 2 manga 3 pantalón 4 media 5 bota 6 cabeza 7 pelo 8 mano
function malla(q = 1) { // q<1: versión con menos caras, para las sombras
  const P = [], N = [], B = [], W = [], K = [], I = [];
  const tubo = (an, seg, op = {}) => { // an: [x,y,z,rx,rz,parte,hueso,hueso2?,peso2?]
    seg = Math.max(4, Math.round(seg * q)); const base = P.length / 3, eje = op.eje || 'y';
    const nr = an.map((a, i) => { const p = an[max(0, i - 1)], q = an[min(an.length - 1, i + 1)], ds = (eje === 'y' ? q[1] - p[1] : q[0] - p[0]) || 1e-3, dr = (q[3] + q[4] - p[3] - p[4]) / 2; return -dr / abs(ds) * Math.sign(ds); });
    for (let i = 0; i < an.length - 1; i++) for (let e = 0; e < 2; e++) { const a = an[i + e]; for (let s = 0; s <= seg; s++) {
      const t = (s / seg) * 2 * PI, c = cos(t), n = sin(t), sq = op.cuad || 1, cc = Math.sign(c) * Math.pow(abs(c), sq), ss = Math.sign(n) * Math.pow(abs(n), sq);
      if (eje === 'y') { P.push(a[0] + cc * a[3], a[1], a[2] + ss * a[4]); const l = hypot(c / (a[3] || 0.01), n / (a[4] || 0.01)), sl = lim(nr[i + e], -3, 3), q = hypot(1, sl); N.push(c / (a[3] || 0.01) / l / q, sl / q, n / (a[4] || 0.01) / l / q); }
      else { P.push(a[0], a[1] + ss * a[3], a[2] + cc * a[4]); const sl = lim(nr[i + e], -3, 3), q = hypot(1, sl); N.push(sl / q, n / q, c / q); }
      const w2 = a[8] || 0; B.push(a[6], a[7] ?? a[6]); W.push(1 - w2, w2); K.push(an[i][5], op.pelo ?? -1); } }
    const f = seg + 1; for (let i = 0; i < an.length - 1; i++) for (let s = 0; s < seg; s++) { const a = base + i * 2 * f + s, b = a + f; if (eje === 'y') I.push(a, b, a + 1, a + 1, b, b + 1); else I.push(a, a + 1, b, a + 1, b + 1, b); }
  };
  const { cad, tor, cab } = H;
  // tronco: pantalón y camiseta
  tubo([[0, 0.83, 0, 0.01, 0.02, 3, cad], [0, 0.835, 0, 0.1, 0.13, 3, cad], [0, 0.9, 0, 0.125, 0.168, 3, cad], [0, 0.99, 0, 0.115, 0.155, 3, cad]], 12);
  tubo([[0, 0.885, 0, 0.133, 0.175, 1, cad], [0, 0.96, 0, 0.13, 0.17, 1, cad, tor, 0.35], [0, 1.06, 0, 0.122, 0.162, 1, tor, cad, 0.35], [0.005, 1.18, 0, 0.13, 0.172, 1, tor], [0.008, 1.3, 0, 0.138, 0.188, 1, tor], [0.004, 1.38, 0, 0.13, 0.192, 1, tor], [-0.004, 1.44, 0, 0.105, 0.165, 1, tor], [-0.008, 1.485, 0, 0.072, 0.098, 1, tor], [-0.006, 1.505, 0, 0.06, 0.066, 0, tor], [-0.004, 1.53, 0, 0.052, 0.055, 0, tor, cab, 0.5], [0, 1.58, 0, 0.05, 0.052, 0, cab]], 14);
  // cabeza
  const cb = (y, x, rx, rz, p = 6) => [x, y, 0, rx, rz, p, cab];
  tubo([cb(1.548, 0.03, 0.012, 0.012), cb(1.553, 0.027, 0.045, 0.036), cb(1.575, 0.018, 0.074, 0.056), cb(1.61, 0.008, 0.09, 0.068), cb(1.655, 0.002, 0.097, 0.075), cb(1.7, -0.002, 0.1, 0.078), cb(1.745, -0.006, 0.094, 0.074), cb(1.78, -0.01, 0.07, 0.056), cb(1.797, -0.012, 0.035, 0.028), cb(1.8, -0.012, 0.002, 0.002)], 16);
  tubo([[0.09, 1.632, 0, 0.012, 0.016, 6, cab], [0.112, 1.634, 0, 0.011, 0.011, 6, cab], [0.118, 1.638, 0, 0.003, 0.003, 6, cab]], 6, { eje: 'x' });
  for (const s of [-1, 1]) tubo([[-0.004, 1.625, s * 0.075, 0.006, 0.004, 6, cab], [-0.006, 1.65, s * 0.081, 0.017, 0.009, 6, cab], [-0.006, 1.672, s * 0.08, 0.004, 0.003, 6, cab]], 6);
  // peinados
  const pe = (y, x, rx, rz) => [x, y, 0, rx, rz, 7, cab];
  tubo([pe(1.7, -0.03, 0.078, 0.083), pe(1.735, -0.016, 0.092, 0.083), pe(1.775, -0.012, 0.085, 0.069), pe(1.806, -0.01, 0.052, 0.043), pe(1.816, -0.01, 0.002, 0.002)], 12, { pelo: 1 });
  tubo([pe(1.615, -0.05, 0.05, 0.062), pe(1.68, -0.034, 0.085, 0.09), pe(1.74, -0.008, 0.108, 0.094), pe(1.8, 0.0, 0.1, 0.075), pe(1.835, 0.004, 0.055, 0.042), pe(1.842, 0.004, 0.002, 0.002)], 12, { pelo: 2 });
  tubo([pe(1.655, -0.05, 0.05, 0.075), pe(1.7, -0.03, 0.11, 0.118), pe(1.77, -0.015, 0.138, 0.135), pe(1.84, -0.012, 0.11, 0.108), pe(1.878, -0.01, 0.05, 0.05), pe(1.886, -0.01, 0.002, 0.002)], 12, { pelo: 3 });
  tubo([pe(1.47, -0.085, 0.022, 0.05), pe(1.56, -0.07, 0.042, 0.082), pe(1.66, -0.04, 0.078, 0.092), pe(1.735, -0.014, 0.1, 0.09), pe(1.79, -0.01, 0.082, 0.068), pe(1.818, -0.01, 0.002, 0.002)], 12, { pelo: 4 });
  tubo([pe(1.7, -0.03, 0.08, 0.082), pe(1.74, -0.014, 0.092, 0.08), pe(1.785, -0.012, 0.074, 0.058), pe(1.808, -0.01, 0.002, 0.002)], 12, { pelo: 5 });
  tubo([[-0.105, 1.735, 0, 0.004, 0.004, 7, cab], [-0.115, 1.76, 0, 0.032, 0.032, 7, cab], [-0.12, 1.795, 0, 0.03, 0.03, 7, cab], [-0.12, 1.815, 0, 0.002, 0.002, 7, cab]], 8, { pelo: 5 });
  for (const s of [-1, 1]) {
    const d = s > 0, ho = d ? H.hde : H.hiz, an = d ? H.ade : H.aiz, mu = d ? H.mde : H.miz, ti = d ? H.tde : H.tiz, pi = d ? H.pde : H.piz;
    // brazo
    tubo([[0, 1.468, s * 0.15, 0.03, 0.035, 2, ho, tor, 0.6], [0, 1.45, s * 0.178, 0.064, 0.056, 2, ho, tor, 0.45], [0, 1.4, s * 0.2, 0.068, 0.055, 2, ho, tor, 0.15], [0, 1.31, s * 0.208, 0.064, 0.054, 2, ho], [0, 1.215, s * 0.213, 0.06, 0.053, 2, ho], [0, 1.214, s * 0.213, 0.042, 0.04, 0, ho], [0, 1.16, s * 0.215, 0.039, 0.037, 0, ho, an, 0.35], [0, 1.12, s * 0.215, 0.038, 0.036, 0, an, ho, 0.35], [0, 1.05, s * 0.216, 0.04, 0.036, 0, an], [0, 0.93, s * 0.216, 0.027, 0.024, 0, an], [0, 0.895, s * 0.216, 0.026, 0.021, 8, an], [0.004, 0.86, s * 0.216, 0.042, 0.021, 8, an], [0.006, 0.8, s * 0.214, 0.037, 0.019, 8, an], [0.008, 0.76, s * 0.212, 0.018, 0.012, 8, an], [0.008, 0.755, s * 0.212, 0.002, 0.002, 8, an]], 9);
    // pierna
    tubo([[0, 0.94, s * 0.075, 0.09, 0.075, 3, mu, cad, 0.75], [0, 0.86, s * 0.092, 0.114, 0.09, 3, mu, cad, 0.35], [0, 0.76, s * 0.098, 0.112, 0.09, 3, mu], [0, 0.63, s * 0.102, 0.108, 0.091, 3, mu], [0, 0.628, s * 0.1, 0.072, 0.066, 0, mu], [0, 0.55, s * 0.099, 0.064, 0.058, 0, mu, ti, 0.15], [0.004, 0.49, s * 0.098, 0.058, 0.052, 0, ti, mu, 0.5], [0, 0.445, s * 0.098, 0.055, 0.05, 4, ti, mu, 0.12], [-0.012, 0.36, s * 0.099, 0.064, 0.054, 4, ti], [-0.008, 0.25, s * 0.1, 0.052, 0.045, 4, ti], [0, 0.14, s * 0.1, 0.038, 0.034, 4, ti], [0, 0.085, s * 0.1, 0.042, 0.036, 5, pi, ti, 0.4], [0, 0.05, s * 0.1, 0.045, 0.036, 5, pi]], 10);
    tubo([[-0.07, 0.045, s * 0.1, 0.012, 0.02, 5, pi], [-0.062, 0.046, s * 0.1, 0.038, 0.034, 5, pi], [0, 0.048, s * 0.1, 0.044, 0.038, 5, pi], [0.09, 0.038, s * 0.103, 0.032, 0.045, 5, pi], [0.155, 0.03, s * 0.102, 0.024, 0.038, 5, pi], [0.19, 0.026, s * 0.1, 0.008, 0.014, 5, pi]], 8, { eje: 'x' });
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('aH', new THREE.Float32BufferAttribute(B, 2)); g.setAttribute('aW', new THREE.Float32BufferAttribute(W, 2)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 2)); g.setIndex(I);
  return g;
}

// ───── Poses ─────
const J = ['px', 'py', 'pz', 'rx', 'ry', 'rz', 'sp', 'sy', 'sx', 'cp', 'cy', 'hL', 'hR', 'aL', 'aR', 'kL', 'kR', 'fL', 'fR', 'sL', 'sR', 'oL', 'oR', 'eL', 'eR'];
const nueva = () => Object.fromEntries(J.map((k) => [k, 0]));
const T = nueva();
const tramos = (t, ...k) => { for (let i = 0; i < k.length - 2; i += 2) if (t < k[i + 2]) return mez(k[i + 1], k[i + 3], lim((t - k[i]) / (k[i + 2] - k[i]), 0, 1)); return k[k.length - 1]; };

// p: estado del jugador (o de la repetición). b: balón. Devuelve la rapidez con la que se mezcla.
function pose(p, b, tie) {
  for (const k of J) T[k] = 0;
  const v = hypot(p.vx, p.vz), rel = v > 0.3 ? Math.atan2(p.vz, p.vx) - p.h : 0, fw = cos(rel), la = sin(rel), A = lim(v / 8, 0, 1), f = p.ph;
  const an = lim(v / 1.6, 0, 1), s = sin(f), c = cos(f);
  // locomoción de base
  const sw = (0.22 + 0.72 * A) * an, kn = (0.45 + 1.25 * A) * an;
  T.hL = sw * s * fw + 0.1 * A; T.hR = -sw * s * fw + 0.1 * A; T.kL = 0.12 + kn * max(0, c * fw + 0.15) * 0.95; T.kR = 0.12 + kn * max(0, -c * fw + 0.15) * 0.95;
  T.aL = 0.05 + la * s * 0.32 * an; T.aR = 0.05 + la * s * 0.32 * an; if (la * an) { T.aL += abs(la) * 0.08; T.aR += abs(la) * 0.08; }
  T.sL = -(0.15 + 0.75 * A) * s * fw * an; T.sR = (0.15 + 0.75 * A) * s * fw * an; T.eL = 0.25 + 1.15 * A * an; T.eR = T.eL; T.oL = 0.16 + 0.12 * A; T.oR = T.oL;
  T.sp = 0.05 + 0.2 * A * max(0, fw); T.sy = -0.16 * s * an * fw; T.py = -0.02 - 0.035 * an + abs(c) * 0.05 * an; T.sx = -la * 0.1 * an; T.cp = -0.05;
  T.fL = -0.25 * max(0, c) * an; T.fR = -0.25 * max(0, -c) * an;
  if (v < 0.6) { const q = sin(tie * 1.7 + p.ph0); T.sp += 0.015 * q; T.oL += 0.02 * q; T.oR += 0.02 * q; T.hL = 0.06; T.hR = -0.03; T.aL = 0.09; T.aR = 0.09; T.kL = 0.14; T.kR = 0.09; }
  // mirar el balón
  let gi = Math.atan2(b.z - p.z, b.x - p.x) - p.h; while (gi > PI) gi -= 2 * PI; while (gi < -PI) gi += 2 * PI; const db = hypot(b.x - p.x, b.z - p.z);
  if (p.st === 'run') { T.cy = lim(gi, -1, 1) * 0.7; T.cp = db < 2 && b.y < 0.6 ? 0.35 : -lim((b.y - 1.6) / max(2, db), -0.2, 0.7); }
  let ra = 17; const t = p.t, R = p.pie > 0, u = p.dur ? lim(t / p.dur, 0, 1) : 0;
  const pat = (h, k, hp, kp) => { if (R) { T.hR = h; T.kR = k; T.hL = hp; T.kL = kp; } else { T.hL = h; T.kL = k; T.hR = hp; T.kR = kp; } };
  switch (p.st) {
    case 'run': if (p.gk && db < 32 && !p.duenno) { T.hL += 0.35; T.hR += 0.35; T.kL += 0.55; T.kR += 0.55; T.py -= 0.07; T.sp += 0.22; T.oL = T.oR = 0.55; T.eL = T.eR = 0.75; T.sL += 0.35; T.sR += 0.35; T.aL += 0.1; T.aR += 0.1; T.cp -= 0.2; } break;
    case 'kick': {
      const tw = p.tw || 0.12, corto = p.sk === 'pase' || p.sk === 'hueco', am = corto ? 0.62 : 1; if (t < tw && p.corre) { break; } ra = 32; const q = t < tw ? t / tw : 1 + (t - tw) / max(0.12, p.dur - tw);
      pat(tramos(q, 0, -0.3, 0.55, -1.0 * am, 1, 0.35, 1.45, 1.35 * am, 2, 0.5), tramos(q, 0, 0.8, 0.55, 1.6 * am, 1, 0.2, 1.4, 0.15, 2, 0.6), tramos(q, 0, 0.35, 1, 0.05, 2, -0.35), tramos(q, 0, 0.3, 1, 0.32, 2, 0.2));
      const lado = R ? 1 : -1; T.sp = corto ? 0.12 : p.sk === 'centro' ? -0.18 : 0.06; T.sy = lado * tramos(q, 0, 0.35, 1, 0, 2, -0.45) * am; T.sx = lado * -0.16 * am; T.py = -0.04; T.cp = 0.3;
      if (R) { T.oL = 1.15 * am; T.sL = tramos(q, 0, -0.3, 1, 0.2, 2, 0.6); T.eL = 0.4; T.oR = 0.5; T.sR = -0.4 * am; T.aR = 0.18; } else { T.oR = 1.15 * am; T.sR = tramos(q, 0, -0.3, 1, 0.2, 2, 0.6); T.eR = 0.4; T.oL = 0.5; T.sL = -0.4 * am; T.aL = 0.18; } break; }
    case 'entrada': ra = 26; pat(tramos(u, 0, 0.2, 0.35, 1.0, 0.7, 0.8, 1, 0.1), tramos(u, 0, 0.6, 0.35, 0.12, 1, 0.3), -0.25, 0.75); T.py = -0.16; T.sp = 0.28; T.oL = T.oR = 0.7; T.eL = T.eR = 0.5; break;
    case 'barrida': { ra = 20; const k = tramos(u, 0, 0, 0.14, 1, 0.72, 1, 1, 0.1); T.rz = 1.12 * k; T.py = -0.72 * k; T.px = -0.15 * k; pat(0.55 * k, 0.05, 0.35 * k, 1.75 * k); T.aR = R ? 0.12 : 0.4 * k; T.aL = R ? 0.4 * k : 0.12; T.sp = 0.55 * k; T.sL = -0.9 * k; T.sR = -0.3 * k; T.oL = 0.9 * k; T.oR = 0.8 * k; T.eL = 0.3; T.eR = 0.6; T.cp = 0.3 * k; break; }
    case 'caida': { ra = 14; const k = lim(t / 0.3, 0, 1); T.rz = -1.42 * k; T.py = -0.78 * k; T.hL = 0.3 * k; T.hR = -0.1; T.kL = 0.9 * k; T.kR = 0.35 * k; T.sL = 2.1 * k; T.sR = 1.6 * k; T.eL = 0.9; T.eR = 1.2; T.oL = T.oR = 0.5; T.rx = sin(t * 3) * 0.3 * k; break; }
    case 'levanta': { ra = 11; const k = 1 - u; T.py = -0.38 * k; T.hL = 1.3 * k; T.kL = 1.7 * k; T.hR = 0.2 * k; T.kR = 1.6 * k; T.sp = 0.55 * k; T.sL = T.sR = 0.6 * k; T.eL = T.eR = 0.5; break; }
    case 'tropiezo': ra = 20; T.rz = -0.35 * sin(PI * u); T.sp = 0.5 * sin(PI * u); T.oL = T.oR = 0.9; T.sL = 0.7; T.sR = 0.5; T.py = -0.12; T.kL += 0.3; break;
    case 'salto': { ra = 22; const k = tramos(u, 0, 0, 0.4, 1, 0.6, -0.4, 1, 0); T.sp = -0.32 * k + (k < 0 ? 0.35 : 0); T.cp = -0.3 * k + (k < 0 ? 0.35 : 0); T.hL = -0.2; T.hR = 0.35; T.kL = 1.15 * sin(PI * u) + 0.1; T.kR = 0.85 * sin(PI * u) + 0.1; T.oL = T.oR = 0.95; T.sL = T.sR = 0.35; T.eL = T.eR = 1.05; break; }
    case 'estirada': { ra = 24; const L = p.lado || 1, bajo = lim(1.3 - p.hy, 0, 1), k = lim(t / max(0.12, p.dt0 || 0.3), 0, 1), g = p.t > (p.dt0 || 0.3) * 1.3 ? 1 : 0; T.rx = L * mez(0.75, 1.42, max(bajo, g)) * k; T.py = mez(0, -0.62, max(bajo, g) * k) - 0.05; T.sL = T.sR = 2.75 * k; T.oL = 0.12; T.oR = 0.12; T.eL = T.eR = 0.12; const ar = L > 0; T.hL = ar ? 0.5 : -0.1; T.hR = ar ? -0.1 : 0.5; T.kL = ar ? 1.1 : 0.2; T.kR = ar ? 0.2 : 1.1; T.aL = T.aR = 0.15; T.sx = -L * 0.2 * k; break; }
    case 'mano': T.sL = T.sR = 0.75; T.oL = T.oR = -0.05; T.eL = T.eR = 1.35; T.cp = 0.05; break;
    case 'saque': { ra = 26; if (p.sk === 'banda') { const k = tramos(u, 0, 3.0, 0.4, 3.5, 0.62, 2.1, 1, 0.8); T.sL = T.sR = k; T.eL = T.eR = tramos(u, 0, 0.9, 0.4, 1.4, 0.62, 0.25, 1, 0.4); T.sp = tramos(u, 0, 0, 0.4, -0.3, 0.62, 0.3, 1, 0.1); } else { T.sR = tramos(u, 0, -0.6, 0.4, -1.4, 0.65, 0.9, 1, 1.3); T.eR = 0.2; T.sp = 0.4; T.sL = 0.7; T.hL = 0.6; T.kL = 0.5; T.hR = -0.4; } break; }
    case 'finta': { ra = 24; const w = sin(u * PI), L = p.lado || 1; if (p.sk === 'bici') { const a = u * 4 * PI; T.hR = 0.5 * sin(a) + 0.3; T.aR = 0.3 * cos(a) + 0.15; T.hL = 0.5 * sin(a + PI) + 0.3; T.aL = 0.3 * cos(a + PI) + 0.15; T.kL = T.kR = 0.5; T.sp = 0.25; T.oL = T.oR = 0.6; } else if (p.sk === 'amago') { pat(tramos(u, 0, -0.8, 0.45, -0.9, 0.7, 0.1, 1, 0.1), tramos(u, 0, 1.2, 0.45, 1.3, 1, 0.2), 0.2, 0.4); T.sy = 0.4 * w; T.oL = 0.9 * w; T.py = -0.08; } else if (p.sk === 'ruleta') { T.hR = 0.5 * sin(u * 2 * PI) + 0.2; T.hL = -0.4 * sin(u * 2 * PI) + 0.2; T.kL = T.kR = 0.55; T.oL = T.oR = 0.85; T.py = -0.09; } else { T.sx = -L * 0.32 * w; T.rx = -L * 0.16 * w; T.aL = L < 0 ? 0.45 * w : 0.1; T.aR = L > 0 ? 0.45 * w : 0.1; T.kL = T.kR = 0.6; T.py = -0.13 * w; T.oL = T.oR = 0.75 * w; } break; }
    case 'gana': { ra = 9; const q = p.sk; if (q === 0) { const j = abs(sin(tie * 6 + p.ph0)); T.sL = T.sR = 2.8 + 0.2 * sin(tie * 12); T.oL = T.oR = 0.3; T.py = j * 0.22 - 0.03; T.kL = T.kR = 0.2 + 0.3 * (1 - j); T.sp = -0.12; T.cp = -0.25; } else if (q === 1) { T.oL = T.oR = 1.5; T.sp = -0.15; T.cp = -0.3; T.sx = 0.12 * sin(tie * 3); } else { T.sR = 2.2 + 0.7 * sin(tie * 11); T.eR = 1.3; T.sL = 0.3; T.eL = 1.6; T.sp = 0.1; T.kL = 0.4; T.hL = 0.4; } break; }
    case 'arbitro': T.sR = 2.9; T.eR = 0.1; break;
    case 'bandera': T.sR = 3.0; T.oR = 0.1; T.eR = 0; break;
  }
  if (p.manoB && p.st === 'run') { T.sL = T.sR = 2.9; T.eL = T.eR = 0.9; T.oL = T.oR = 0.05; }
  return ra;
}

// Matrices 3x4 en fila: M = padre * T(pos) * R
const M = Array.from({ length: NH }, () => new Float32Array(12)), Q = new Float32Array(9);
function rotar(rx, ry, rz) { const a = cos(rx), b = sin(rx), c = cos(ry), d = sin(ry), e = cos(rz), f = sin(rz); Q[0] = c * e; Q[1] = -c * f; Q[2] = d; Q[3] = a * f + b * e * d; Q[4] = a * e - b * f * d; Q[5] = -b * c; Q[6] = b * f - a * e * d; Q[7] = b * e + a * f * d; Q[8] = a * c; }
function compon(o, p, x, y, z) { // o = p * [Q|xyz]
  for (let r = 0; r < 3; r++) { const i = r * 4, a = p[i], b = p[i + 1], c = p[i + 2]; o[i] = a * Q[0] + b * Q[3] + c * Q[6]; o[i + 1] = a * Q[1] + b * Q[4] + c * Q[7]; o[i + 2] = a * Q[2] + b * Q[5] + c * Q[8]; o[i + 3] = a * x + b * y + c * z + p[i + 3]; } }
const RAIZ = new Float32Array(12);
const LOC = BIND.map((b, i) => (PAD[i] < 0 ? b : b.map((v, k) => v - BIND[PAD[i]][k])));

const COMUN = `precision highp float; precision highp sampler2D;
uniform sampler2D tH, tF; in vec2 aH, aW, aK;
vec4 fi(int k){return texelFetch(tF,ivec2(k,gl_InstanceID),0);}
mat4 hue(int i){int y=gl_InstanceID;vec4 a=texelFetch(tH,ivec2(i*3,y),0),b=texelFetch(tH,ivec2(i*3+1,y),0),c=texelFetch(tH,ivec2(i*3+2,y),0);return transpose(mat4(a,b,c,vec4(0,0,0,1)));}
mat4 piel(){return hue(int(aH.x+.5))*aW.x+hue(int(aH.y+.5))*aW.y;}
vec3 ajusta(){vec3 p=position;float pe=fi(3).w;if(aK.y>.5&&abs(aK.y-pe)>.5)p=vec3(0.,1.7,0.);return p;}`;
const LUZ = `uniform vec3 uCielo,uSuelo,uSol,uDir;uniform float uNoche,uSomb;
float sombra(vec3 w){return smoothstep(uSomb-.8,uSomb+.8,w.z);}
vec3 luz(vec3 n,vec3 w){vec3 a=mix(uSuelo,uCielo,n.y*.5+.5);if(uNoche>.5){float s=0.;s+=max(0.,dot(n,normalize(vec3(.62,.6,.5))));s+=max(0.,dot(n,normalize(vec3(-.62,.6,.5))));s+=max(0.,dot(n,normalize(vec3(.62,.6,-.5))));s+=max(0.,dot(n,normalize(vec3(-.62,.6,-.5))));return a+uSol*s*.42;}return a+uSol*max(0.,dot(n,uDir))*(1.-sombra(w)*.85);}`;
export { LUZ };

function cifras() {
  const c = document.createElement('canvas'); c.width = 640; c.height = 96; const x = c.getContext('2d'); x.font = '900 88px "Sofia Sans Extra Condensed","Arial Narrow",Impact,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let i = 0; i < 10; i++) { x.save(); x.translate(i * 64 + 32, 50); x.scale(1.15, 1); x.lineWidth = 9; x.lineJoin = 'round'; x.strokeStyle = '#0f0'; x.strokeText(i, 0, 0); x.fillStyle = '#ff0'; x.fillText(i, 0, 0); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const DIB = { liso: 0, bandas: 1, aros: 2, faja: 3, mitades: 4, cuello: 5 };

export class Plantel {
  constructor(luces, N = 25) {
    this.N = N; this.g = malla(); const gs = malla(0.45); this.g.instanceCount = gs.instanceCount = N; this.dH = new Float32Array(NH * 3 * 4 * N); this.dF = new Float32Array(8 * 4 * N);
    const tx = (d, w) => { const t = new THREE.DataTexture(d, w, N, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
    this.tH = tx(this.dH, NH * 3); this.tF = tx(this.dF, 8); this.cur = Array.from({ length: N }, () => ({ ...nueva(), ini: false }));
    const U = { tH: { value: this.tH }, tF: { value: this.tF }, tN: { value: cifras() }, ...luces };
    const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: U,
      vertexShader: COMUN + `flat out vec4 c0,c1,c2,c3,c4,c5,c6,c7;flat out float vK;out vec3 vP,vN,vW;
        void main(){c0=fi(0);c1=fi(1);c2=fi(2);c3=fi(3);c4=fi(4);c5=fi(5);c6=fi(6);c7=fi(7);vK=aK.x;vP=position;mat4 m=piel();vec4 w=m*vec4(ajusta(),1.);vN=mat3(m)*normal;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;if(c7.w<.5)gl_Position=vec4(2.,2.,2.,1.);}`,
      fragmentShader: `precision highp float;` + LUZ + `uniform sampler2D tN;flat in vec4 c0,c1,c2,c3,c4,c5,c6,c7;flat in float vK;in vec3 vP,vN,vW;out vec4 o;
        float rui(vec3 p){return sin(p.x*31.+p.y*17.)*sin(p.y*23.-p.z*29.)*.5+.5;}
        void main(){vec3 c;int k=int(vK+.5);vec3 p=vP;float br=0.;
        if(k==0)c=c4.rgb;
        else if(k==1||k==2){float d=c0.w;c=c0.rgb;
          if(k==1){if(d>.5&&d<1.5)c=mix(c0.rgb,c1.rgb,step(.5,fract(p.z*8.2+.25)));else if(d<2.5&&d>1.5)c=mix(c0.rgb,c1.rgb,step(.5,fract(p.y*8.)));else if(d<3.5&&d>2.5)c=mix(c0.rgb,c1.rgb,step(abs(p.y-1.2+p.z*1.15),.062)*step(0.,p.x));else if(d<4.5&&d>3.5)c=mix(c0.rgb,c1.rgb,step(0.,p.z));else if(d>4.5)c=mix(c0.rgb,c1.rgb,step(1.37,p.y));
            if(p.y>1.47)c=c1.rgb;
            float pl=step(abs(p.z),.125)*step(1.1,p.y)*step(p.y,1.37)*step(p.x,0.);if(pl>.5&&d>.5&&d<2.5)c=c0.rgb;
            if(p.x<0.&&p.y>1.115&&p.y<1.355&&abs(p.z)<.12){float u=(p.z+.12)/.24,te=c1.w,un=c2.w;vec2 q;q.y=(p.y-1.115)/.24;if(te>.5){float i=u<.5?te:un;q.x=(i+clamp(fract(u*2.),.02,.98))/10.;}else q.x=(un+clamp((u-.25)*2.,.02,.98))/10.;if(te>.5||abs(u-.5)<.25){vec4 t=texture(tN,q);c=mix(c,vec3(1.)-step(.5,c7.r)*.9,t.g*.55*(1.-t.r));c=mix(c,c7.rgb,smoothstep(.35,.65,t.r));}}
          }else{if(d>4.5)c=c1.rgb;if(p.y<1.235)c=c1.rgb;if(d<4.5&&d>3.5&&p.z>0.)c=c1.rgb;}
          c*=.9+.14*rui(p*1.3+vW*.1);}
        else if(k==3){c=c2.rgb;if(abs(p.x)<.018&&abs(p.z)>.1)c=c0.rgb;c*=.92+.1*rui(p);}
        else if(k==4){c=c3.rgb;if(p.y>.405&&p.y<.44)c=c1.rgb;}
        else if(k==5){c=c6.rgb;if(p.y<.02)c*=.35;else if(p.x>.02&&p.x<.09&&p.y>.055)c*=.75;}
        else if(k==8){c=c5.w>.5?vec3(.93,.95,.3):c4.rgb;}
        else if(k==7){c=c5.rgb*(.82+.35*rui(p*2.6));br=.25;}
        else{c=c4.rgb;float pe=c3.w;
          float ln=1.705+.018*cos(p.z*30.)-max(0.,-p.x-.0)*1.25;if(p.x<.03)ln=min(ln,1.69-(.03-p.x)*1.1);if(pe<5.5&&p.y>ln&&p.y>1.585)c=mix(c5.rgb,c4.rgb,pe<.5?.42:.08);
          if(p.x>.03){float az=abs(p.z);vec2 e=vec2((az-.032)/.0135,(p.y-1.668)/.0075);float q=dot(e,e);if(q<1.)c=q<.0?c:mix(vec3(.93),vec3(.12,.08,.06),step(dot(vec2((az-.031)/.0065,(p.y-1.668)/.0075),vec2((az-.031)/.0065,(p.y-1.668)/.0075)),1.));
            if(abs(p.y-1.69-.12*(.03-abs(az-.03)))<.0042&&az>.014&&az<.05)c=mix(c4.rgb,c5.rgb,.85);
            if(abs(p.y-1.597)<.0045&&az<.024)c=c4.rgb*.55;
            if(c4.w>.5&&p.y<1.625&&!(abs(p.y-1.6)<.011&&az<.027)&&p.x>.02&&(p.y<1.585||az>.026||(p.y>1.608&&p.y<1.62&&az<.03)))c=mix(c,c5.rgb,.62);}
          c*=1.-.22*smoothstep(1.6,1.55,p.y);}
        vec3 n=normalize(vN);vec3 l=luz(n,vW);vec3 v=normalize(cameraPosition-vW);float rim=pow(1.-max(0.,dot(n,v)),3.);
        o=vec4(c*l+uSol*rim*(.16+br*.2)*(uNoche>.5?1.2:.7),1.);}` });
    this.malla = new THREE.Mesh(this.g, mat); this.malla.frustumCulled = false; this.grupo = new THREE.Group(); this.grupo.add(this.malla);
    this.sombras = [0, 1, 2, 3].map((i) => { const m = new THREE.Mesh(gs, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, stencilWrite: true, stencilRef: i + 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp, uniforms: { tH: U.tH, tF: U.tF, uL: { value: new THREE.Vector3() }, uA: { value: 0.3 }, uY: { value: 0.012 + i * 0.004 }, uSomb: luces.uSomb },
      vertexShader: COMUN + `uniform vec3 uL;uniform float uY;out float vZ,vA;void main(){vec3 w=(piel()*vec4(ajusta(),1.)).xyz;float h=max(0.,w.y);w.xz-=uL.xz/uL.y*h;w.y=uY;vZ=w.z;vA=1.-clamp(h*.28,0.,.6);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);if(fi(7).w<.5)gl_Position=vec4(2.,2.,2.,1.);}`,
      fragmentShader: `precision highp float;uniform float uA,uSomb;in float vZ,vA;out vec4 o;void main(){float a=uA*vA*(1.-smoothstep(uSomb-.8,uSomb+.8,vZ));if(a<.01)discard;o=vec4(.01,.03,.05,a);}` })); m.frustumCulled = false; m.renderOrder = 2 + i; this.grupo.add(m); return m; });
  }
  // Uniforme y rasgos de cada uno
  vestir(i, j, k, gk, num) {
    const f = this.dF, o = i * 32, put = (n, c, w) => { f[o + n * 4] = c[0]; f[o + n * 4 + 1] = c[1]; f[o + n * 4 + 2] = c[2]; f[o + n * 4 + 3] = w; };
    put(0, rgb(k.a), DIB[k.dib] || 0); put(1, rgb(k.b), Math.floor(num / 10)); put(2, rgb(k.pan), num % 10); put(3, rgb(k.med), j.pelo); put(4, rgb(j.piel), j.barba ? 1 : 0); put(5, rgb(j.tinte), gk ? 1 : 0); put(6, rgb(j.botas), 1); put(7, rgb(k.num || (lum(k.a) > 0.55 ? '#14161c' : '#ffffff')), 1); this.tF.needsUpdate = true; this.cur[i].alt = j.alt / 1.8; this.cur[i].ini = false;
  }
  ocultar(i, si) { const o = i * 32 + 31, v = si ? 0 : 1; if (this.dF[o] !== v) { this.dF[o] = v; this.tF.needsUpdate = true; } }
  poner(i, p, b, dt, tie) {
    const c = this.cur[i], ra = pose(p, b, tie), k = c.ini && dt < 0.2 ? 1 - exp(-dt * ra) : 1; for (const j of J) c[j] += (T[j] - c[j]) * k; c.ini = true;
    const e = c.alt || 1, h = -p.h, ch = cos(h) * e, sh = sin(h) * e;
    RAIZ[0] = ch; RAIZ[1] = 0; RAIZ[2] = sh; RAIZ[3] = p.x; RAIZ[4] = 0; RAIZ[5] = e; RAIZ[6] = 0; RAIZ[7] = p.y; RAIZ[8] = -sh; RAIZ[9] = 0; RAIZ[10] = ch; RAIZ[11] = p.z;
    const hu = (n, rx, ry, rz, x = 0, y = 0, z = 0) => { rotar(rx, ry, rz); const l = LOC[n]; compon(M[n], PAD[n] < 0 ? RAIZ : M[PAD[n]], l[0] + x, l[1] + y, l[2] + z); };
    // agacharse: la cadera baja lo que recogen las piernas
    hu(0, c.rx, c.ry, c.rz, c.px, c.py, c.pz); hu(1, c.sx, -c.sy, -c.sp); hu(2, -c.sx * 0.6, -c.cy + c.sy, -c.cp + c.sp * 0.7);
    hu(3, c.oL, 0, c.sL); hu(4, -c.oR, 0, c.sR); hu(5, 0, 0, c.eL); hu(6, 0, 0, c.eR); hu(7, c.aL, 0, c.hL); hu(8, -c.aR, 0, c.hR); hu(9, 0, 0, -c.kL); hu(10, 0, 0, -c.kR); hu(11, 0, 0, c.fL + (c.kL - c.hL) * 0.35); hu(12, 0, 0, c.fR + (c.kR - c.hR) * 0.35);
    const d = this.dH, o = i * NH * 12; for (let n = 0; n < NH; n++) { const m = M[n], q = o + n * 12, z = BIND[n]; for (let r = 0; r < 3; r++) { const a = r * 4; d[q + a] = m[a]; d[q + a + 1] = m[a + 1]; d[q + a + 2] = m[a + 2]; d[q + a + 3] = m[a + 3] - m[a] * z[0] - m[a + 1] * z[1] - m[a + 2] * z[2]; } }
  }
  subir() { this.tH.needsUpdate = true; }
}
