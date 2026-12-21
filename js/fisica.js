// Balón: vuelo con rozamiento y efecto, bote, rodadura, postes y red.
export const C = { L: 52.5, W: 34, GW: 3.66, GH: 2.44, AX: 16.5, AZ: 20.16, PX: 5.5, PZ: 9.16, PEN: 11, R: 9.15, BR: 0.11, FONDO: 2.1 };
export const CLIMAS = {
  despejado: { n: 'Despejado', rod: 2.5, bote: 0.58, res: 0.84, agarre: 1 },
  lluvia: { n: 'Lluvia', rod: 1.75, bote: 0.5, res: 0.94, agarre: 0.84 },
  nieve: { n: 'Nieve', rod: 3.9, bote: 0.4, res: 0.7, agarre: 0.87 },
};
const G = 9.81, K = 0.0105;

function rebote2(b, ex, ey, r, a, v, e) { // choque del balón contra un círculo en el plano (a,b)
  const dx = b[a[0]] - ex, dy = b[a[1]] - ey, d = Math.hypot(dx, dy);
  if (d >= r || d < 1e-6) return false;
  const nx = dx / d, ny = dy / d, vn = b[v[0]] * nx + b[v[1]] * ny;
  b[a[0]] = ex + nx * r; b[a[1]] = ey + ny * r;
  if (vn < 0) { b[v[0]] -= (1 + e) * vn * nx; b[v[1]] -= (1 + e) * vn * ny; }
  return -vn > 1.5;
}
const XZ = ['x', 'z'], VXZ = ['vx', 'vz'], XY = ['x', 'y'], VXY = ['vx', 'vy'];

export function pasoBalon(b, dt, env, golpe) {
  const v = Math.hypot(b.vx, b.vy, b.vz), n = Math.min(6, Math.ceil((v * dt) / 0.12) || 1), h = dt / n;
  for (let i = 0; i < n; i++) {
    const s = Math.hypot(b.vx, b.vy, b.vz), k = K * s;
    b.vx += (-k * b.vx + b.sy * b.vz) * h;
    b.vz += (-k * b.vz - b.sy * b.vx) * h;
    b.vy += (-k * b.vy - G - b.st * Math.hypot(b.vx, b.vz)) * h;
    b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h;
    if (b.y <= C.BR) {
      b.y = C.BR;
      if (b.vy < -0.9) {
        if (golpe && b.vy < -3) golpe('bote', -b.vy);
        b.vy *= -env.bote; b.vx *= env.res; b.vz *= env.res; b.sy *= 0.5; b.st *= 0.3;
      } else {
        b.vy = 0; b.sy *= 1 - 3 * h; b.st = 0;
        const g = Math.hypot(b.vx, b.vz), f = Math.max(0, g - (env.rod + (b.freno || 0)) * h);
        if (g > 0) { b.vx *= f / g; b.vz *= f / g; }
      }
    }
    const ax = Math.abs(b.x);
    if (ax > C.L - 1 && ax < C.L + 4) {
      const lx = Math.sign(b.x) * C.L, rp = C.BR + 0.06;
      let t = false;
      if (b.y < C.GH + 0.1) t = rebote2(b, lx, C.GW + 0.06, rp, XZ, VXZ, 0.62) || rebote2(b, lx, -C.GW - 0.06, rp, XZ, VXZ, 0.62);
      if (Math.abs(b.z) < C.GW + 0.1) t = rebote2(b, lx, C.GH + 0.06, rp, XY, VXY, 0.62) || t;
      if (t) { b.sy = 0; if (golpe) golpe('palo', s); }
      red(b, lx, golpe);
    }
    // vallas
    if (b.y < 1) {
      if (Math.abs(b.z) > C.W + 4.4) { b.z = Math.sign(b.z) * (C.W + 4.4); b.vz *= -0.4; b.vx *= 0.7; }
      if (Math.abs(b.x) > C.L + 5.6) { b.x = Math.sign(b.x) * (C.L + 5.6); b.vx *= -0.4; b.vz *= 0.7; }
    }
  }
  b.sy *= 1 - 0.25 * dt;
}
function red(b, lx, golpe) {
  const s = Math.sign(lx), p = (b.x - lx) * s; // profundidad tras la línea
  const dentro = Math.abs(b.z) < C.GW && b.y < C.GH;
  if (b.red) {
    const fondo = C.FONDO - 0.9 * (b.y / C.GH);
    if (p > fondo) { b.x = lx + s * fondo; if (b.vx * s > 0) { if (golpe && b.vx * s > 3) golpe('red', b.vx * s); b.vx *= -0.08; b.vz *= 0.45; b.vy *= 0.5; } }
    if (Math.abs(b.z) > C.GW - C.BR) { b.z = Math.sign(b.z) * (C.GW - C.BR); b.vz *= -0.12; b.vx *= 0.6; }
    if (b.y > C.GH - C.BR) { b.y = C.GH - C.BR; b.vy *= -0.1; }
  } else if (dentro && p > 0) {
    if (p < 0.75 && b.pp <= 0) b.red = true;
    else { // por fuera de la red
      if (C.GW - Math.abs(b.z) < 0.6) { b.z = Math.sign(b.z) * (C.GW + 0.02); b.vz *= -0.2; b.vx *= 0.5; }
      else if (C.GH - b.y < 0.5) { b.y = C.GH + 0.02; b.vy = Math.abs(b.vy) * 0.2; }
      else if (p > 1) { b.x = lx + s * (C.FONDO + 0.1); b.vx *= -0.2; }
    }
  }
  b.pp = p;
}

const COP = {};
export function copia(b) { COP.x = b.x; COP.y = b.y; COP.z = b.z; COP.vx = b.vx; COP.vy = b.vy; COP.vz = b.vz; COP.sy = b.sy; COP.st = b.st; COP.freno = 0; COP.red = false; COP.pp = (Math.abs(b.x) - C.L); return COP; }
export function predecir(b, env, N = 38, paso = 0.1) {
  const c = copia(b), r = [];
  for (let i = 0; i <= N; i++) { r.push({ x: c.x, y: c.y, z: c.z, t: i * paso }); for (let k = 0; k < 3; k++) pasoBalon(c, paso / 3, env); }
  return r;
}
// Velocidad inicial para rodar D metros y llegar a va
export function velRaso(D, va, env) { const a = env.rod, q = a / K; return Math.sqrt((va * va + q) * Math.exp(2 * K * D) - q); }
export function tiempoRaso(D, v0, env) { let x = 0, t = 0, v = v0; while (x < D && v > 0.5 && t < 6) { v -= (env.rod + K * v * v) * 0.03; x += v * 0.03; t += 0.03; } return t; }

// Globo: velocidad para caer en (tx,ty,tz) con un ángulo dado
export function globo(b, tx, ty, tz, ang, sy = 0) {
  const D = Math.hypot(tx - b.x, tz - b.z) || 0.1;
  let v = Math.sqrt((G * D) / Math.max(0.2, Math.sin(2 * ang))) * 1.05, dir = Math.atan2(tz - b.z, tx - b.x), T = 1;
  for (let it = 0; it < 7; it++) {
    const c = { x: b.x, y: Math.max(b.y, 0.12), z: b.z, vx: Math.cos(dir) * Math.cos(ang) * v, vy: Math.sin(ang) * v, vz: Math.sin(dir) * Math.cos(ang) * v };
    let t = 0;
    while (t < 5) {
      const s = Math.hypot(c.vx, c.vy, c.vz), k = K * s, h = 0.025;
      c.vx += (-k * c.vx + sy * c.vz) * h; c.vz += (-k * c.vz - sy * c.vx) * h; c.vy += (-k * c.vy - G) * h;
      c.x += c.vx * h; c.y += c.vy * h; c.z += c.vz * h; t += h;
      if (c.vy < 0 && c.y <= ty) break;
    }
    T = t;
    const d = Math.hypot(c.x - b.x, c.z - b.z);
    v *= Math.sqrt(D / Math.max(0.5, d));
    dir += Math.atan2(tz - b.z, tx - b.x) - Math.atan2(c.z - b.z, c.x - b.x);
  }
  return { vx: Math.cos(dir) * Math.cos(ang) * v, vy: Math.sin(ang) * v, vz: Math.sin(dir) * Math.cos(ang) * v, t: T };
}
// Disparo: velocidad de módulo v que cruza x=gx a la altura y, lateral z
export function disparo(b, gx, y, z, v, sy = 0, st = 0) {
  let dir = Math.atan2(z - b.z, gx - b.x), el = 0.05, t = 0;
  const s = Math.sign(gx - b.x) || 1;
  for (let it = 0; it < 7; it++) {
    const c = { x: b.x, y: b.y, z: b.z, vx: Math.cos(dir) * Math.cos(el) * v, vy: Math.sin(el) * v, vz: Math.sin(dir) * Math.cos(el) * v };
    t = 0;
    while (t < 3.5 && (gx - c.x) * s > 0) {
      const q = Math.hypot(c.vx, c.vy, c.vz), k = K * q, h = 0.016;
      c.vx += (-k * c.vx + sy * c.vz) * h; c.vz += (-k * c.vz - sy * c.vx) * h; c.vy += (-k * c.vy - G - st * Math.hypot(c.vx, c.vz)) * h;
      c.x += c.vx * h; c.y += c.vy * h; c.z += c.vz * h; t += h;
      if (c.y < 0.11 && c.vy < 0) { c.y = 0.11; c.vy *= -0.3; }
    }
    const D = Math.max(3, Math.hypot(gx - b.x, z - b.z));
    el = Math.min(0.9, Math.max(-0.35, el + (y - c.y) / D)); dir += ((z - c.z) / D) * s;
  }
  return { vx: Math.cos(dir) * Math.cos(el) * v, vy: Math.sin(el) * v, vz: Math.sin(dir) * Math.cos(el) * v, t };
}
