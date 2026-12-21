// Copa y modo club: estado en JSON plano, sin pantalla. Y el guardado.
import { azar, media, valor, valoracion, autoOnce, calendario, fichajeLibre, resultado, FORMACIONES, ATR, lim } from './datos.js';

// ───── Guardado: en este navegador y, si la página lo permite, en el espacio privado de cada persona ─────
const CLAVE = 'pase-al-hueco:1';
export const Guardado = {
  d: { t: 0 }, db: null, ref: null,
  leer() { try { this.d = JSON.parse(localStorage.getItem(CLAVE)) || { t: 0 }; } catch { this.d = { t: 0 }; } return this.d; },
  async nube(alCambiar) {
    try {
      if (!self.claude?.use) return; const [db, us] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !us) return; const id = await us.id(); if (!id) return;
      this.ref = db.collection('data/users/' + id).doc('partida'); const s = await this.ref.get(); if (s.exists) { const r = JSON.parse(s.data().json || '{}'); if ((r.t || 0) > (this.d.t || 0)) { this.d = r; this.local(); alCambiar(); } } else if (!s.metadata?.fromCache && this.d.t) this.subir();
    } catch { this.ref = null; }
  },
  local() { try { localStorage.setItem(CLAVE, JSON.stringify(this.d)); } catch {} },
  poner(k, v) { this.d[k] = v; this.d.t = Date.now(); this.local(); clearTimeout(this.tm); this.tm = setTimeout(() => this.subir(), 1500); },
  async subir() { if (!this.ref || this.ocup) { this.pend = !!this.ref; return; } this.ocup = true; try { await this.ref.set({ json: JSON.stringify(this.d) }); } catch {} this.ocup = false; if (this.pend) { this.pend = false; this.subir(); } },
};

// ───── Copa ─────
export const RONDAS = ['Octavos', 'Cuartos', 'Semifinal', 'Final'];
export function nuevaCopa(id, ids) { const r = azar(Date.now()), o = ids.filter((x) => x !== id); for (let i = o.length - 1; i > 0; i--) { const k = (r() * (i + 1)) | 0; [o[i], o[k]] = [o[k], o[i]]; } const t = [id, ...o]; const c = []; for (let i = 0; i < 16; i += 2) c.push({ a: t[i], b: t[i + 1] }); return { id, r: 0, rondas: [c], fin: null }; }
export const cruceMio = (c) => c.rondas[c.r]?.find((x) => x.a === c.id || x.b === c.id);
export function cerrarRonda(c, res, niv) { // res: {ga,gb,pa?,pb?} de mi cruce
  const r = azar(Date.now()); for (const x of c.rondas[c.r]) { if (x.a === c.id || x.b === c.id) Object.assign(x, res); else { [x.ga, x.gb] = resultado(niv(x.a), niv(x.b), r); if (x.ga === x.gb) { x.pa = 3 + ((r() * 3) | 0); x.pb = x.pa + (r() < 0.5 ? -1 : 1); } } x.g = x.ga > x.gb || (x.ga === x.gb && x.pa > x.pb) ? x.a : x.b; }
  const g = c.rondas[c.r].map((x) => x.g); const sigo = g.includes(c.id); if (g.length === 1) { c.fin = g[0]; return sigo; } const n = []; for (let i = 0; i < g.length; i += 2) n.push({ a: g[i], b: g[i + 1] }); c.rondas.push(n); c.r++; if (!sigo) { while (!c.fin) { const y = { ...c, id: '_' }; cerrarRonda(y, {}, niv); c.r = y.r; c.fin = y.fin; } } return sigo; }

// ───── Modo club ─────
const fila = () => ({ pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0 });
export const puntos = (f) => f.g * 3 + f.e;
export function nuevoClub(id, eqs) {
  const r = azar(Date.now()), or = eqs.filter((e) => e.id !== id).sort((a, b) => valoracion(b).tot - valoracion(a).tot).map((e) => e.id), base = eqs.find((e) => e.id === id);
  const c = { v: 1, id, temp: 1, div: 2, divs: { 1: or.slice(0, 8), 2: [id, ...or.slice(8)] }, din: 3000, form: '4-4-2', ment: 0, estilo: base.estilo, sem: 1, hist: [], pl: [] };
  const roles = FORMACIONES['4-4-2'].map((s) => s.r).concat(['POR', 'DFC', 'LD', 'MC', 'MI', 'MP', 'DC']); let k = 0; for (const rol of roles) { let j; do j = fichajeLibre(r, 63, 'c' + k); while (j.rol !== rol || c.pl.some((q) => q.n === j.n)); k++; c.pl.push(j); } c.sem = k + 1; dorsales(c.pl); c.once = autoOnce({ plantilla: c.pl, form: c.form }); temporada(c); mercado(c); return c;
}
export function dorsales(pl) { const u = new Set(pl.map((j) => j.num).filter(Boolean)); for (const j of pl) if (!j.num) { const p = { POR: 1, LD: 2, LI: 3, DFC: 4, MCD: 6, MC: 8, MD: 7, MI: 11, MP: 10, ED: 7, EI: 11, SD: 10, DC: 9 }[j.rol]; let n = u.has(p) ? 12 : p; while (u.has(n)) n++; u.add(n); j.num = n; } }
function temporada(c) { c.jor = 0; c.eqs = c.divs[c.div].slice(); const r = azar(c.temp * 97 + c.sem); for (let i = c.eqs.length - 1; i > 0; i--) { const k = (r() * (i + 1)) | 0; [c.eqs[i], c.eqs[k]] = [c.eqs[k], c.eqs[i]]; } c.cal = calendario(c.eqs); c.tabla = Object.fromEntries(c.eqs.map((e) => [e, fila()])); }
export function mercado(c) { const r = azar(c.temp * 1000 + c.jor * 31 + c.sem); c.mer = Array.from({ length: 9 }, (_, i) => { const j = fichajeLibre(r, (c.div === 1 ? 73 : 66) + r() * r() * 20 - 2, 'm' + c.temp + '_' + c.jor + '_' + i); return j; }).sort((a, b) => media(b) - media(a)); }
export const equipoClub = (c, eqs) => { const b = eqs.find((e) => e.id === c.id); return { ...b, plantilla: c.pl, once: c.once, form: c.form, ment: c.ment, estilo: c.estilo }; };
export const partidoClub = (c) => c.cal[c.jor]?.find((x) => x.includes(c.id));
export const clasif = (c) => c.eqs.slice().sort((a, b) => { const x = c.tabla[a], y = c.tabla[b]; return puntos(y) - puntos(x) || y.gf - y.gc - (x.gf - x.gc) || y.gf - x.gf; });
const apunta = (t, a, b, x, y) => { const f = t[a], g = t[b]; f.pj++; g.pj++; f.gf += x; f.gc += y; g.gf += y; g.gc += x; if (x > y) { f.g++; g.p++; } else if (x < y) { g.g++; f.p++; } else { f.e++; g.e++; } };
export function cerrarJornada(c, ga, gb, jugaron, rojas, niv, dif) {
  const r = azar(Date.now()), res = []; for (const [a, b] of c.cal[c.jor]) { let x, y; if (a === c.id || b === c.id) [x, y] = [ga, gb]; else [x, y] = resultado(niv(a), niv(b), r); apunta(c.tabla, a, b, x, y); res.push([a, b, x, y]); } c.ult = res;
  const casa = partidoClub(c)[0] === c.id, mg = casa ? ga : gb, su = casa ? gb : ga, m = 0.7 + dif * 0.15, pr = Math.round(((mg > su ? 900 : mg === su ? 420 : 180) + mg * 70 + (c.div === 1 ? 350 : 0)) * m / 10) * 10; c.din += pr; const mej = [];
  for (const j of c.pl) { if (j.baja > 0) j.baja--; if (jugaron.has(j.id) && j.edad < 30) { const n = j.edad < 22 ? 3 : j.edad < 26 ? 2 : 1; for (let i = 0; i < n; i++) if (r() < 0.4) { const k = ATR[(r() * ATR.length) | 0]; if (k !== 'por' || j.rol === 'POR') { j[k] = lim(j[k] + 1 + ((r() * 2) | 0), 0, 97); if (!mej.includes(j.n)) mej.push(j.n); } } } if (rojas.has(j.id)) j.baja = 1; }
  c.jor++; if (c.jor % 1 === 0) mercado(c); c.once = arreglaOnce(c); const inf = { pr, mej, fin: null }; if (c.jor >= c.cal.length) inf.fin = finTemporada(c, niv, r); return inf;
}
export function arreglaOnce(c) { const ok = c.once.every((k) => c.pl[k] && !(c.pl[k].baja > 0)) && new Set(c.once).size === 11; return ok ? c.once : autoOnce({ plantilla: c.pl, form: c.form }); }
function finTemporada(c, niv, r) {
  const cl = clasif(c), pos = cl.indexOf(c.id) + 1, d = c.div, otra = c.divs[3 - d].slice().sort((a, b) => niv(b) + r() * 8 - niv(a) - r() * 8); const suben = d === 2 ? cl.slice(0, 2) : otra.slice(0, 2), bajan = d === 1 ? cl.slice(-2) : otra.slice(-2); const D1 = (d === 1 ? cl : otra).filter((x) => !bajan.includes(x)).concat(suben), D2 = (d === 2 ? cl : otra).filter((x) => !suben.includes(x)).concat(bajan); c.divs = { 1: D1, 2: D2 }; const premio = [6000, 4000, 2800, 2000, 1500, 1000, 700, 500][pos - 1] * (d === 1 ? 1.8 : 1); c.din += premio; const tit = pos === 1; c.hist.push({ t: c.temp, d, pos }); c.div = D1.includes(c.id) ? 1 : 2;
  for (const j of c.pl) { j.edad++; if (j.edad > 31) for (const k of ['vel', 'ace', 'res', 'sal']) j[k] = Math.max(35, j[k] - 1 - ((r() * 3) | 0)); } c.temp++; temporada(c); mercado(c); return { pos, premio, tit, sube: d === 2 && c.div === 1, baja: d === 1 && c.div === 2, d };
}
export function fichar(c, i) { const j = c.mer[i], v = valor(j); if (!j || c.din < v || c.pl.length >= 26) return false; c.din -= v; c.mer.splice(i, 1); j.num = 0; c.pl.push(j); dorsales(c.pl); return true; }
export function vender(c, k) { const j = c.pl[k]; if (!j || c.pl.length <= 16 || c.once.includes(k) || (j.rol === 'POR' && c.pl.filter((q) => q.rol === 'POR').length < 2)) return false; c.din += Math.round(valor(j) * 0.7 / 10) * 10; c.pl.splice(k, 1); c.once = c.once.map((x) => (x > k ? x - 1 : x)); return true; }
