// Equipos, jugadores, formaciones y calendario. Todo es inventado.

export function azar(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const lim = (v, a, b) => (v < a ? a : v > b ? b : v);
export const mez = (a, b, t) => a + (b - a) * t;

// x: 0 defensa … 1 delantera · z: -1 izquierda … 1 derecha (mirando a portería rival)
const F = (txt) => txt.trim().split(/\s+/).map((s) => {
  const [r, x, z] = s.split(':');
  return { r, x: +x, z: +z };
});
export const FORMACIONES = {
  '4-4-2': F('POR:0:0 LD:.06:.82 DFC:0:.27 DFC:0:-.27 LI:.06:-.82 MD:.52:.85 MC:.42:.25 MC:.42:-.25 MI:.52:-.85 DC:1:.2 SD:.9:-.22'),
  '4-3-3': F('POR:0:0 LD:.06:.82 DFC:0:.27 DFC:0:-.27 LI:.06:-.82 MC:.5:.42 MCD:.3:0 MC:.5:-.42 ED:.93:.8 DC:1:0 EI:.93:-.8'),
  '4-2-3-1': F('POR:0:0 LD:.06:.82 DFC:0:.27 DFC:0:-.27 LI:.06:-.82 MCD:.3:.25 MCD:.3:-.25 MD:.7:.82 MP:.68:0 MI:.7:-.82 DC:1:0'),
  '4-5-1': F('POR:0:0 LD:.05:.82 DFC:0:.27 DFC:0:-.27 LI:.05:-.82 MD:.55:.85 MC:.42:.35 MCD:.26:0 MC:.42:-.35 MI:.55:-.85 DC:1:0'),
  '3-5-2': F('POR:0:0 DFC:.02:.5 DFC:0:0 DFC:.02:-.5 MD:.45:.95 MC:.42:.32 MCD:.26:0 MC:.42:-.32 MI:.45:-.95 DC:1:.2 SD:.92:-.22'),
  '3-4-3': F('POR:0:0 DFC:.02:.5 DFC:0:0 DFC:.02:-.5 MD:.45:.92 MC:.38:.25 MC:.38:-.25 MI:.45:-.92 ED:.94:.7 DC:1:0 EI:.94:-.7'),
  '5-3-2': F('POR:0:0 LD:.12:.92 DFC:.02:.45 DFC:0:0 DFC:.02:-.45 LI:.12:-.92 MC:.48:.45 MCD:.34:0 MC:.48:-.45 DC:1:.2 SD:.92:-.22'),
};
export const LINEA = { POR: 0, LD: 1, LI: 1, DFC: 1, MCD: 2, MC: 2, MD: 2, MI: 2, MP: 2, ED: 3, EI: 3, SD: 3, DC: 3 };

// Atributos de juego
export const ATR = ['ata', 'def', 'fis', 'res', 'vel', 'ace', 'reg', 'pas', 'lar', 'tir', 'pot', 'efe', 'cab', 'sal', 'tec', 'por'];
export const ATR_NOMBRE = { ata: 'Ataque', def: 'Defensa', fis: 'Choque', res: 'Resistencia', vel: 'Velocidad', ace: 'Aceleración', reg: 'Regate', pas: 'Pase raso', lar: 'Pase largo', tir: 'Puntería', pot: 'Potencia', efe: 'Efecto', cab: 'Cabeza', sal: 'Salto', tec: 'Técnica', por: 'Portero' };
const BASE = {
  //     ata def fis res vel ace reg pas lar tir pot efe cab sal tec por
  POR: [-30, 0, 4, -2, -8, -6, -18, -8, 0, -25, 4, -14, -10, 8, -10, 6],
  DFC: [-20, 10, 9, 1, -3, -4, -12, -5, -2, -18, 5, -10, 9, 7, -8, -40],
  LD: [-6, 5, 0, 8, 7, 6, 1, 1, 5, -11, 2, 3, -5, 0, -1, -40],
  MCD: [-8, 8, 5, 9, 0, 0, -3, 5, 5, -7, 4, -2, 2, 1, 1, -40],
  MC: [0, 0, 0, 8, 1, 2, 3, 8, 7, 0, 3, 4, -4, -2, 6, -40],
  MD: [3, -6, -3, 6, 7, 7, 7, 3, 5, 0, 1, 6, -7, -2, 5, -40],
  MP: [6, -13, -3, 1, 3, 5, 9, 9, 6, 5, 3, 9, -7, -3, 10, -40],
  ED: [8, -15, -4, 2, 9, 9, 9, 1, 3, 5, 3, 7, -5, 0, 7, -40],
  SD: [8, -15, 0, 1, 5, 6, 7, 4, 1, 7, 4, 5, 0, 1, 7, -40],
  DC: [10, -18, 6, 0, 4, 4, 3, -4, -5, 9, 8, 1, 7, 6, 3, -40],
};
BASE.LI = BASE.LD; BASE.MI = BASE.MD; BASE.EI = BASE.ED;

export const RASGOS = {
  tacto: { n: 'Imán', d: 'El balón se le separa menos al conducir' },
  hueco: { n: 'Visión', d: 'Pases al hueco más precisos' },
  lejano: { n: 'Cañón', d: 'Dispara mejor desde fuera del área' },
  cielo: { n: 'Azotea', d: 'Gana los balones por alto' },
  muro: { n: 'Muro', d: 'Entra al corte con más acierto' },
  rosca: { n: 'Rosca', d: 'Faltas y centros con más efecto' },
  motor: { n: 'Motor', d: 'Se cansa mucho menos' },
  frio: { n: 'Hielo', d: 'No falla en el mano a mano ni en penaltis' },
  gato: { n: 'Gato', d: 'Reflejos de portero fuera de lo común' },
};
const RASGO_ROL = {
  POR: ['gato'], DFC: ['muro', 'cielo'], LD: ['motor', 'rosca'], LI: ['motor', 'rosca'], MCD: ['muro', 'motor', 'lejano'],
  MC: ['hueco', 'motor', 'lejano'], MD: ['tacto', 'rosca'], MI: ['tacto', 'rosca'], MP: ['hueco', 'tacto', 'rosca'],
  ED: ['tacto', 'frio'], EI: ['tacto', 'frio'], SD: ['frio', 'hueco', 'lejano'], DC: ['frio', 'cielo', 'lejano'],
};

const AP = `Barcia Quiroga Zubiaur Solana Montejo Cabrales Urrea Fontán Belloso Taboada Garzaran Oteiza Lizarra Peñalba Cascante Revuelta Ansorena Trillo Maside Corvera Abellán Zarandona Escarpín Tormo Valdehita Bermejil Carracedo Olmedilla Pradales Sotomán Arrechea Guadaño Mirambel Tejera Villarán Ibarrondo Campaña Lorza Regueiro Mazuelas
Okonda Diabara Mensou Sakouba Adeyin Kouamet Traolé Bassongo Ndiolo Fofira Kamaré Yebda Obikwe Tchamo Sissara Zoungo
Varnik Lindqvar Stokmar Hvidt Brannoch Kessling Mertenau Dorvak Pavlinec Zelnik Hradil Ostrowin Kaldur Vesterby Rügmann Janković-Lár
Tessaro Morvane Bellucin Carrazo Fagioli-Nero Delvaux-Roc Sarmenta Quintaes Bragal Teixal Ferreirim Maldoni Rinaudi Castellier Brunasse Lorenzal
Yamashiro Kirishita Sung-Dae Hoshida Nakagiri Baek-Min Tanekawa Arimoto`.trim().split(/\s+/);
const NOM = 'ABCDEFGHIJKLMNOPRSTVY';
const PIELES = ['#f1c9a5', '#e5b48c', '#d49a6e', '#b97a50', '#8a5535', '#5c3823'];
const PELOS = ['#17120f', '#2a1c14', '#4a2f1b', '#7a5230', '#b98a4a', '#8f3d1d', '#d9c089'];

function crearJugador(r, rol, nivel, apellido, extra = {}) {
  const b = BASE[rol];
  const j = { n: apellido, ini: NOM[(r() * NOM.length) | 0], rol, edad: extra.edad ?? 17 + ((r() * r() * 17 + r() * 4) | 0) };
  ATR.forEach((k, i) => { j[k] = Math.round(lim(nivel + b[i] + (r() - 0.5) * 15, 20, 97)); });
  if (rol === 'POR') j.por = Math.round(lim(nivel + 5 + (r() - 0.5) * 9, 40, 97));
  j.rasgos = [];
  const rs = RASGO_ROL[rol];
  if (r() < (nivel - 58) / 42) j.rasgos.push(rs[(r() * rs.length) | 0]);
  if (nivel > 78 && r() < 0.4) { const x = rs[(r() * rs.length) | 0]; if (!j.rasgos.includes(x)) j.rasgos.push(x); }
  if (j.rasgos.includes('tacto')) j.reg = lim(j.reg + 7, 0, 98);
  if (j.rasgos.includes('hueco')) j.pas = lim(j.pas + 6, 0, 98);
  if (j.rasgos.includes('lejano')) j.pot = lim(j.pot + 9, 0, 98);
  if (j.rasgos.includes('cielo')) { j.cab = lim(j.cab + 8, 0, 98); j.sal = lim(j.sal + 6, 0, 98); }
  if (j.rasgos.includes('muro')) j.def = lim(j.def + 6, 0, 98);
  if (j.rasgos.includes('motor')) j.res = lim(j.res + 12, 0, 99);
  if (j.rasgos.includes('rosca')) j.efe = lim(j.efe + 14, 0, 98);
  j.zurdo = rol === 'LI' || rol === 'EI' || rol === 'MI' ? r() < 0.7 : r() < 0.18;
  const alto = { POR: 1.88, DFC: 1.86, DC: 1.83 }[rol] ?? 1.77;
  j.alt = +(alto + (r() - 0.5) * 0.14).toFixed(2);
  j.piel = PIELES[(r() * PIELES.length) | 0];
  j.pelo = (r() * 7) | 0; // 0 rapado … 6 calvo
  const oscuro = PIELES.indexOf(j.piel) > 3;
  j.tinte = PELOS[(r() * (oscuro ? 2 : PELOS.length)) | 0];
  if (r() < 0.05) j.tinte = '#e8dcb2';
  j.barba = r() < 0.3;
  j.botas = ['#f4f4f0', '#141414', '#ff5a36', '#ffd60a', '#2f7bff', '#e63b8a'][(r() * 6) | 0];
  return j;
}

const PESO = {
  POR: { por: 8, sal: 1, fis: 1 }, DFC: { def: 6, fis: 3, cab: 2, vel: 1, sal: 1, pas: 1 },
  LD: { def: 4, vel: 3, res: 2, pas: 1, lar: 2, ace: 1 }, MCD: { def: 5, fis: 2, res: 2, pas: 3, tec: 1 },
  MC: { pas: 5, tec: 3, res: 2, reg: 1, lar: 2, def: 1 }, MD: { reg: 3, vel: 3, lar: 2, pas: 2, tec: 2, ata: 1 },
  MP: { pas: 4, tec: 4, reg: 3, ata: 2, tir: 1 }, ED: { vel: 3, reg: 4, ata: 2, tir: 2, tec: 1 },
  SD: { ata: 4, tir: 3, reg: 2, tec: 2, vel: 1 }, DC: { ata: 5, tir: 4, pot: 1, cab: 2, fis: 1, vel: 1 },
};
PESO.LI = PESO.LD; PESO.MI = PESO.MD; PESO.EI = PESO.ED;
export function media(j, rol = j.rol) {
  let s = 0, w = 0;
  for (const k in PESO[rol]) { s += j[k] * PESO[rol][k]; w += PESO[rol][k]; }
  return s / w;
}
export const valor = (j) => {
  const m = media(j), e = j.edad;
  const joven = e < 21 ? 1.45 : e < 25 ? 1.25 : e < 29 ? 1 : e < 32 ? 0.65 : 0.35;
  return Math.max(150, Math.round((Math.pow(Math.max(0, m - 48), 2.25) * 1.9 * joven + 120) / 10) * 10);
};

// id, nombre, corto, siglas, nivel, formación, estilo(-1 espera…1 presiona), [camiseta, segundo color, dibujo, pantalón, medias], alternativa
const EQ = [
  ['caldera', 'Atlético Caldera', 'Caldera', 'CAL', 84, '4-3-3', 1, ['#c8102e', '#1b1b1f', 'bandas', '#1b1b1f', '#c8102e'], ['#f3f3ee', '#c8102e', 'liso', '#f3f3ee', '#f3f3ee']],
  ['almena', 'Real Almena', 'Almena', 'ALM', 85, '4-2-3-1', 0, ['#f5f3ea', '#5b2a86', 'faja', '#f5f3ea', '#5b2a86'], ['#5b2a86', '#f5f3ea', 'liso', '#5b2a86', '#5b2a86']],
  ['bravo', 'Puerto Bravo', 'P. Bravo', 'PBR', 81, '4-4-2', 0, ['#0b5fa5', '#f2efe4', 'aros', '#f2efe4', '#0b5fa5'], ['#ff7a2f', '#1a1a1a', 'liso', '#1a1a1a', '#ff7a2f']],
  ['cierzo', 'Club Cierzo', 'Cierzo', 'CIE', 79, '3-5-2', 1, ['#6ec1e4', '#ffffff', 'mitades', '#ffffff', '#6ec1e4'], ['#22283a', '#6ec1e4', 'liso', '#22283a', '#22283a']],
  ['faro', 'Racing del Faro', 'R. Faro', 'FAR', 77, '4-4-2', -1, ['#ffcf1a', '#123a2a', 'faja', '#123a2a', '#ffcf1a'], ['#f3f3ee', '#123a2a', 'aros', '#123a2a', '#f3f3ee']],
  ['minas', 'Athletic Minas', 'Minas', 'MIN', 76, '4-5-1', -1, ['#26262b', '#e08a2c', 'bandas', '#26262b', '#26262b'], ['#e08a2c', '#26262b', 'liso', '#26262b', '#e08a2c']],
  ['volcan', 'Inter Volcán', 'I. Volcán', 'VOL', 82, '4-3-3', 1, ['#ff5a1f', '#ffffff', 'cuello', '#ffffff', '#ff5a1f'], ['#1d1d28', '#ff5a1f', 'aros', '#1d1d28', '#1d1d28']],
  ['serrana', 'Olimpia Serrana', 'Serrana', 'SER', 74, '4-4-2', 0, ['#0e7a4b', '#ffffff', 'bandas', '#ffffff', '#0e7a4b'], ['#ffffff', '#0e7a4b', 'faja', '#0e7a4b', '#ffffff']],
  ['tranvia', 'Dinamo Tranvía', 'Tranvía', 'TRA', 78, '3-4-3', 1, ['#8f1d3f', '#f0d9a8', 'mitades', '#f0d9a8', '#8f1d3f'], ['#f0d9a8', '#8f1d3f', 'liso', '#8f1d3f', '#f0d9a8']],
  ['niebla', 'Sporting Niebla', 'Niebla', 'NIE', 72, '5-3-2', -1, ['#c9ced6', '#3a4152', 'aros', '#3a4152', '#c9ced6'], ['#3a4152', '#c9ced6', 'liso', '#3a4152', '#3a4152']],
  ['naranjal', 'CD Naranjal', 'Naranjal', 'NAR', 73, '4-3-3', 0, ['#ffffff', '#f77f00', 'cuello', '#f77f00', '#ffffff'], ['#f77f00', '#ffffff', 'liso', '#f77f00', '#f77f00']],
  ['salitre', 'Unión Salitre', 'Salitre', 'SAL', 71, '4-4-2', 0, ['#00a3a1', '#0c2340', 'faja', '#0c2340', '#00a3a1'], ['#ffd9d0', '#0c2340', 'liso', '#0c2340', '#ffd9d0']],
  ['molino', 'Deportivo Molinar', 'Molinar', 'MOL', 70, '4-5-1', -1, ['#1e4fd6', '#ffffff', 'bandas', '#1e4fd6', '#ffffff'], ['#f2e14c', '#1e4fd6', 'liso', '#1e4fd6', '#f2e14c']],
  ['marea', 'Marea Alta', 'Marea', 'MAR', 75, '4-2-3-1', 1, ['#e94f7c', '#1c1c2b', 'aros', '#1c1c2b', '#e94f7c'], ['#f4f4f4', '#e94f7c', 'cuello', '#f4f4f4', '#f4f4f4']],
  ['ventisca', 'Ventisca FC', 'Ventisca', 'VEN', 69, '5-3-2', -1, ['#f7fafc', '#2b6cb0', 'mitades', '#2b6cb0', '#f7fafc'], ['#24304a', '#f7fafc', 'faja', '#24304a', '#24304a']],
  ['barrio', 'Estrella del Barrio', 'E. Barrio', 'BAR', 66, '4-4-2', 0, ['#7b3fe4', '#ffe14d', 'cuello', '#ffe14d', '#7b3fe4'], ['#ffe14d', '#7b3fe4', 'bandas', '#7b3fe4', '#ffe14d']],
];
const NUMS = { POR: [1, 13, 25], LD: [2, 22], LI: [3, 12], DFC: [4, 5, 15, 6], MCD: [6, 14, 16], MC: [8, 10, 18, 21], MD: [7, 17], MI: [11, 20], MP: [10, 21], ED: [7, 17], EI: [11, 20], SD: [10, 19, 9], DC: [9, 19, 23] };

function numerar(pl) {
  const u = new Set();
  for (const j of pl) {
    let n = (NUMS[j.rol] || []).find((x) => !u.has(x));
    if (!n) for (n = 2; u.has(n); n++);
    u.add(n); j.num = n;
  }
}
const kit = (k) => ({ a: k[0], b: k[1], dib: k[2], pan: k[3], med: k[4] });

export function crearEquipos() {
  const r0 = azar(77);
  const bolsa = AP.slice();
  for (let i = bolsa.length - 1; i > 0; i--) { const k = (r0() * (i + 1)) | 0; [bolsa[i], bolsa[k]] = [bolsa[k], bolsa[i]]; }
  let q = 0;
  return EQ.map((e, i) => {
    const r = azar(1000 + i * 37);
    const roles = FORMACIONES[e[5]].map((s) => s.r).concat(['POR', 'DFC', r() < 0.5 ? 'LD' : 'LI', 'MC', r() < 0.5 ? 'MD' : 'MI', 'SD', 'DC']);
    const usados = new Set();
    const pl = roles.map((rol, k) => {
      let ap; do { ap = bolsa[q++ % bolsa.length]; } while (usados.has(ap));
      usados.add(ap);
      const estrella = k < 11 && r() < 0.16 ? 6 : 0;
      return crearJugador(r, rol, e[4] - (k > 10 ? 11 : 6) + estrella, ap);
    });
    numerar(pl);
    pl.forEach((j, k) => (j.id = e[0] + k));
    const eq = { id: e[0], nombre: e[1], corto: e[2], sig: e[3], form: e[5], estilo: e[6], kits: [kit(e[7]), kit(e[8])], plantilla: pl, ment: 0 };
    eq.once = autoOnce(eq);
    return eq;
  });
}
// Mejor once para la formación: índices de plantilla por puesto
export function autoOnce(eq, form = eq.form, cond = null) {
  const sl = FORMACIONES[form], libres = new Set(eq.plantilla.keys()), once = Array(11);
  const orden = [...sl.keys()].sort((a, b) => (sl[a].r === 'POR' ? -1 : sl[b].r === 'POR' ? 1 : 0));
  for (const s of orden) {
    let mejor = -1, mv = -1;
    for (const k of libres) {
      const j = eq.plantilla[k];
      if (j.baja > 0) continue;
      if ((j.rol === 'POR') !== (sl[s].r === 'POR')) continue;
      let v = media(j, sl[s].r) + (cond ? (cond[k] || 0) * 1.6 : 0);
      if (j.rol === sl[s].r) v += 5; else if (LINEA[j.rol] === LINEA[sl[s].r]) v += 1; else v -= 5;
      if (v > mv) { mv = v; mejor = k; }
    }
    if (mejor < 0) mejor = [...libres][0];
    once[s] = mejor; libres.delete(mejor);
  }
  return once;
}
export function valoracion(eq) {
  const sl = FORMACIONES[eq.form], g = [[], [], [], []];
  eq.once.forEach((k, i) => g[LINEA[sl[i].r]].push(media(eq.plantilla[k], sl[i].r)));
  const m = g.map((x) => x.reduce((a, b) => a + b, 0) / (x.length || 1));
  const vel = eq.once.reduce((a, k) => a + eq.plantilla[k].vel, 0) / 11;
  return { por: m[0], def: m[1], med: m[2], ata: m[3], vel, tot: (m[0] + m[1] * 2.5 + m[2] * 3 + m[3] * 2.5) / 9 };
}
export const lum = (h) => { const n = parseInt(h.slice(1), 16); return (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255; };
const difCol = (a, b) => { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16); return Math.hypot((x >> 16) - (y >> 16), ((x >> 8) & 255) - ((y >> 8) & 255), (x & 255) - (y & 255)); };
export function elegirKits(l, v) {
  const a = l.kits[0];
  const d = (k) => difCol(a.a, k.a) + 0.5 * difCol(a.pan, k.pan);
  return [a, d(v.kits[0]) > 190 || d(v.kits[0]) >= d(v.kits[1]) ? v.kits[0] : v.kits[1]];
}
export function sortearForma(eq, r) { return eq.plantilla.map(() => { const x = r() + r() * 0.6; return x < 0.18 ? -2 : x < 0.45 ? -1 : x < 1.05 ? 0 : x < 1.35 ? 1 : 2; }); }

// ───── Modo club ─────
export function calendario(ids) {
  const n = ids.length, a = ids.slice(), js = [];
  for (let k = 0; k < n - 1; k++) {
    const j = [];
    for (let i = 0; i < n / 2; i++) { const x = a[i], y = a[n - 1 - i]; j.push((k + i) % 2 ? [y, x] : [x, y]); }
    js.push(j); a.splice(1, 0, a.pop());
  }
  return js.concat(js.map((j) => j.map(([x, y]) => [y, x])));
}
export function fichajeLibre(r, nivel, id) {
  const roles = ['POR', 'DFC', 'DFC', 'LD', 'LI', 'MCD', 'MC', 'MC', 'MD', 'MI', 'MP', 'ED', 'EI', 'SD', 'DC', 'DC'];
  const j = crearJugador(r, roles[(r() * roles.length) | 0], nivel, AP[(r() * AP.length) | 0]);
  j.id = id; return j;
}
// Resultado simulado entre dos equipos de la CPU
export function resultado(la, lb, r) {
  const po = (m) => { let L = Math.exp(-m), k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1; };
  const d = (la - lb) / 11;
  return [po(lim(1.45 + d, 0.25, 4.5)), po(lim(1.12 - d, 0.2, 4.2))];
}
