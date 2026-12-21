// Simulación del partido. No toca pantalla ni sonido: avanza a 60 pasos por segundo y deja sucesos en `ev`.
// Coordenadas de mundo: x a lo largo, z a lo ancho, y arriba. "A" y "Z" son las mismas vistas por un equipo que ataca hacia +A.
import { C, CLIMAS, pasoBalon, predecir, velRaso, tiempoRaso, globo, disparo } from './fisica.js';
import { FORMACIONES, LINEA, ATR, lim, mez, azar } from './datos.js';

const hyp = Math.hypot, PI = Math.PI;
const giro = (a, b) => { let d = b - a; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; return d; };
export const DIF = [null,
  { n: 'Aficionado', dec: 0.75, err: 1.9, vel: 0.9, gk: 0.13, ent: 0.35, vis: 0.34, fin: 0.1, pres: 0.4 },
  { n: 'Regional', dec: 0.58, err: 1.5, vel: 0.94, gk: 0.08, ent: 0.55, vis: 0.26, fin: 0.25, pres: 0.6 },
  { n: 'Profesional', dec: 0.36, err: 1.1, vel: 0.985, gk: 0.02, ent: 0.92, vis: 0.15, fin: 0.5, pres: 0.9 },
  { n: 'Estrella', dec: 0.29, err: 0.95, vel: 1.01, gk: 0, ent: 1.05, vis: 0.12, fin: 0.7, pres: 1 },
  { n: 'Leyenda', dec: 0.25, err: 0.85, vel: 1.03, gk: -0.02, ent: 1.3, vis: 0.08, fin: 1, pres: 1.15 },
];

class Jug {
  constructor(d, eq, sl, forma) {
    Object.assign(this, { d, eq, forma, x: 0, y: 0, z: 0, vx: 0, vz: 0, h: 0, st: 'run', t: 0, dur: 0, ph: Math.random() * 6, dx: 0, dz: 0, vel: 0, spr: false,
      cool: 0, tent: 0, entC: 0, toque: 0, dt: 9, sta: 1, am: 0, fj: false, tb: 9, ix: 0, iz: 0, iy: 0, ox: 0, oz: 0, dec: 0, cond: 0, buf: null, k: null, torpe: 0, car: null, off: null,
      marca: null, pie: 1, lado: 0, hy: 1, hz: 0, sk: '', goles: 0, asis: 0, nota: 6, mano: false, tn: 0, inm: 0, pensa: Math.random() * 0.15 });
    this.sl = sl;
    this.s = {};
    const f = 1 + forma * 0.032;
    for (const k of ATR) this.s[k] = lim(d[k] * f, 10, 99);
    this.ras = new Set(d.rasgos);
  }
  get gk() { return this.sl.r === 'POR'; }
  tiene(r) { return this.ras.has(r); }
}

export class Partido {
  constructor(o) {
    this.o = o;
    this.r = azar(o.semilla ?? (Math.random() * 1e9) | 0);
    this.env = CLIMAS[o.clima || 'despejado'];
    this.hum = o.humano ?? -1;
    this.dif = DIF[o.dif ?? 3];
    this.modo = o.modo || 'partido';
    this.dir = [1, -1];
    this.mitad = 1; this.seg = 0; this.anad = 0;
    this.durM = ((o.minutos || 6) * 60) / 2;
    this.tick = 0; this.T = 0;
    this.ev = [];
    this.b = { x: 0, y: C.BR, z: 0, vx: 0, vy: 0, vz: 0, sy: 0, st: 0, freno: 0, red: false, pp: -1, due: null, ult: null, kick: 0, mano: null };
    this.eq = [0, 1].map((i) => {
      const d = o.equipos[i], fr = o.formas?.[i] || d.plantilla.map(() => 0), sl = FORMACIONES[d.form];
      const e = { i, d, form: d.form, ment: d.ment || 0, est: d.estilo || 0, camb: 0, exp: [], formas: fr, once: d.once.slice(), jug: [], gol: 0, goles: [],
        st: { tiros: 0, puerta: 0, pases: 0, buenos: 0, faltas: 0, corner: 0, fj: 0, am: 0, ro: 0, pos: 0, paradas: 0 } };
      e.jug = e.once.map((k, n) => { const p = new Jug(d.plantilla[k], i, sl[n], fr[k]); p.pk = k; return p; });
      return e;
    });
    this.usados = [new Set(this.eq[0].once), new Set(this.eq[1].once)];
    this.pos = 0; this.pase = null; this.path = null; this.ctrl = null; this.tCtrl = 0;
    this.inp = { x: 0, z: 0, m: 0, spr: false, presion: false, ayuda: false, portero: false };
    this.saca0 = this.r() < 0.5 ? 0 : 1;
    this.amen = null; this.tanda = null; this.gkC = [0, 0];
    this.golpe = (k, v) => this.e(k, { v });
    this.fase = 'parado'; this.sp = { k: 'inicio', eq: this.saca0, x: 0, z: 0 }; this.ft = 0.01;
    if (this.modo !== 'partido') this.sp.eq = 0;
    this.colocar();
  }
  e(t, d = {}) { this.ev.push({ t, ...d }); }
  n(s = 1) { return (this.r() + this.r() + this.r() - 1.5) * 1.15 * s; }
  *todos() { yield* this.eq[0].jug; yield* this.eq[1].jug; }
  esCpu(p) { return p.eq !== this.hum; }
  vmax(p) { return (6.35 + p.s.vel * 0.0235) * (0.86 + 0.14 * p.sta) * (this.hum >= 0 && this.esCpu(p) ? this.dif.vel : 1); }
  gkDe(i) { return this.eq[i].jug.find((p) => p.gk); }
  get minuto() { const b = [0, 0, 45, 90, 105][this.mitad]; return b + Math.floor(this.seg / 60); }

  // ───── Reloj ─────
  reloj(dt) {
    if (this.modo !== 'partido' || this.tanda || this.fase === 'gol' || this.fase === 'descanso' || this.fase === 'fin') return;
    const largo = this.mitad > 2 ? 15 : 45;
    this.seg += (dt * 45 * 60) / this.durM;
    if (this.fase === 'juego') this.eq[this.pos].st.pos += dt;
    const lim1 = largo * 60;
    if (this.seg > lim1 && !this.anad) { this.anad = 1 + ((this.r() * 3) | 0); this.e('anadido', { v: this.anad }); }
    if (this.anad && this.seg > lim1 + this.anad * 60) {
      const b = this.b, peligro = this.fase === 'juego' && Math.abs(b.x) > 28 && this.seg < lim1 + this.anad * 60 + 90;
      const saque = this.fase !== 'juego' && this.sp && (this.sp.k === 'penalti' || (this.sp.k === 'falta' && this.sp.cerca)) ;
      if (!peligro && !saque) this.finMitad();
    }
  }
  finMitad() {
    this.e('silbato', { v: 3 });
    const [a, b] = this.eq;
    const empate = a.gol === b.gol;
    if (this.mitad === 1 || this.mitad === 3 || (this.mitad === 2 && empate && this.o.elim)) { this.fase = 'descanso'; this.e('descanso', { m: this.mitad }); }
    else if (this.mitad === 4 && empate) { this.fase = 'descanso'; this.e('descanso', { m: 5 }); }
    else { this.fase = 'fin'; this.e('fin'); }
  }
  siguiente() { // desde el descanso
    if (this.mitad === 4) return this.empezarTanda();
    this.mitad++; this.seg = 0; this.anad = 0;
    this.dir = this.dir.map((d) => -d);
    for (const p of this.todos()) p.sta = Math.min(1, p.sta + 0.12);
    this.sp = { k: 'inicio', eq: this.mitad % 2 ? this.saca0 : 1 - this.saca0, x: 0, z: 0 };
    this.colocar();
  }

  // ───── Paso ─────
  step(dt) {
    this.tick++; this.T += dt;
    this.reloj(dt);
    if (this.fase === 'descanso' || this.fase === 'fin') { for (const p of this.todos()) { p.vel = 0; this.mover(p, dt); } this.balon(dt); return; }
    if (this.fase === 'parado' || this.fase === 'gol') {
      this.ft -= dt;
      if (this.fase === 'parado' && this.ft <= 0) this.colocar();
    }
    this.percibir();
    if (this.fase === 'listo') this.espera(dt);
    this.humano(dt);
    for (const p of this.todos()) this.pensar(p, dt);
    for (const p of this.todos()) this.mover(p, dt);
    this.choques();
    if (this.fase !== 'listo') { this.contacto(dt); this.balon(dt); if (this.fase === 'juego') this.reglas(dt); }
    else this.balonQuieto();
  }
  balon(dt) { const b = this.b; if (b.mano) return this.enMano(); pasoBalon(b, dt, this.env, this.golpe); }
  enMano() {
    const b = this.b, p = b.mano, alto = p.st === 'saque' ? 2.05 : 1.12;
    const f = p.st === 'saque' ? 0.1 : 0.32;
    b.x = p.x + Math.cos(p.h) * f; b.z = p.z + Math.sin(p.h) * f; b.y = p.y + alto; b.vx = p.vx; b.vz = p.vz; b.vy = 0;
  }
  balonQuieto() { const b = this.b; if (b.mano) this.enMano(); else { b.vx = b.vy = b.vz = b.sy = b.st = 0; } }

  percibir() {
    const b = this.b, o = b.due;
    this.pr = 9;
    for (const e of this.eq) { // línea de fuera de juego que marca este equipo (vista por el rival)
      const d = -this.dir[e.i]; let a1 = -99, a2 = -99;
      for (const p of e.jug) { const a = p.x * d; if (a > a1) { a2 = a1; a1 = a; } else if (a > a2) a2 = a; }
      this['lin' + (1 - e.i)] = Math.max(0, a2, b.x * d);
    }
    if (o) for (const q of this.eq[1 - o.eq].jug) this.pr = Math.min(this.pr, hyp(q.x - o.x, q.z - o.z));
    if (this.tick % 3 && !b.nuevo) return;
    b.nuevo = false;
    if (o || b.mano) {
      const q = o || b.mano; this.path = [];
      for (let i = 0; i <= 12; i++) this.path.push({ x: b.x + q.vx * i * 0.1, y: C.BR, z: b.z + q.vz * i * 0.1, t: i * 0.1 });
    } else this.path = predecir(b, this.env);
    for (const p of this.todos()) {
      const v = this.vmax(p) * 0.93, area = p.gk && this.enArea(b.x, b.z, p.eq), alto = p.gk ? 2.5 : 2.3;
      const vv = hyp(p.vx, p.vz);
      p.tb = 9;
      for (const s of this.path) {
        if (s.y > alto) continue;
        if (!o && Math.abs(s.x) > C.L + 0.6) break;
        const dx = s.x - p.x, dz = s.z - p.z, D = hyp(dx, dz);
        const al = vv > 0.5 && D > 0.5 ? (p.vx * dx + p.vz * dz) / (vv * D) : 0;
        const tn = Math.max(0, D - (area ? 0.9 : 0.65)) / v + (D > 1 ? 0.3 * (1 - lim((al * vv) / v, 0, 1)) : 0) + (p.st !== 'run' ? Math.max(0, p.dur - p.t) : 0);
        if (tn <= s.t + 0.03) { p.tb = s.t; p.ix = s.x; p.iz = s.z; p.iy = s.y; break; }
      }
      if (p.tb === 9) { const s = this.path[this.path.length - 1]; p.ix = lim(s.x, -C.L, C.L); p.iz = lim(s.z, -C.W, C.W); p.iy = s.y; p.tb = 4 + hyp(p.ix - p.x, p.iz - p.z) / v; }
    }
  }
  enArea(x, z, eq) { return -x * this.dir[eq] > C.L - C.AX && Math.abs(x) <= C.L + 0.3 && Math.abs(z) < C.AZ; }

  // ───── Mando del jugador humano ─────
  humano(dt) {
    if (this.hum < 0) return;
    const b = this.b, e = this.eq[this.hum], i = this.inp;
    this.tCtrl += dt;
    let c = this.ctrl;
    if (c && !e.jug.includes(c)) c = null;
    if (this.fase === 'listo') { if (this.sp.eq === this.hum) c = this.sp.saca; else if (this.sp.k === 'penalti') c = this.gkDe(this.hum); }
    else if (b.due?.eq === this.hum) c = b.due;
    else if (b.mano?.eq === this.hum) c = b.mano;
    else if (this.pase && this.pase.eq === this.hum && !b.due) c = this.pase.a && this.pase.a.tb < 5 ? this.pase.a : this.mejor(e, c);
    else if (!b.due && !b.mano) { const m = this.mejor(e, c); if (!c || c.gk || (m !== c && m.tb < c.tb - 0.3 && this.tCtrl > 0.5)) c = m; }
    else if (!c || c.gk || (this.tCtrl > 1.1 && !i.presion && hyp(c.x - b.x, c.z - b.z) > 15)) { const m = this.mejor(e, c); if (!c || c.gk || m.tb < c.tb - 0.7) c = m; }
    if (c !== this.ctrl) { this.ctrl = c; this.tCtrl = 0; }
    for (const p of e.jug) if (p.buf && (p.buf.t -= dt) <= 0) p.buf = null;
  }
  mejor(e, menos) {
    let m = null, mv = 99;
    for (const p of e.jug) { if (p.gk || p.fj) continue; const v = p.tb + (p.st === 'run' ? 0 : 0.8) + (p === menos ? -0.05 : 0); if (v < mv) { mv = v; m = p; } }
    return m || e.jug[1];
  }
  cambiar() {
    const e = this.eq[this.hum], b = this.b; if (b.due?.eq === this.hum || this.fase === 'listo') return;
    const d = this.dir[this.hum]; let m = null, mv = 99;
    for (const p of e.jug) {
      if (p.gk || p === this.ctrl) continue;
      const detras = (p.x - b.x) * d < 0 ? 0 : 0.6; // mejor quien esté entre balón y portería
      const v = p.tb + detras + (p === this.prev && this.T - this.tPrev < 1.4 ? 1.2 : 0);
      if (v < mv) { mv = v; m = p; }
    }
    if (m) { this.prev = this.ctrl; this.tPrev = this.T; this.ctrl = m; this.tCtrl = 0; this.e('cambio'); }
  }
  ataca(i) { const b = this.b; return b.due ? b.due.eq === i : b.mano ? b.mano.eq === i : this.fase === 'listo' ? this.sp.eq === i : this.pase ? this.pase.eq === i : this.pos === i && this.mejor(this.eq[i]).tb < this.mejor(this.eq[1 - i]).tb; }
  // c: {t:'pase'|'tiro'|'centro'|'hueco'|'regate'|'entrada'|'cambio', p:0..1, m:''|'alto'|'colocado', x,z}
  cmd(c) {
    const p = this.ctrl, b = this.b; if (!p) return;
    if (c.t === 'cambio') return this.cambiar();
    if (this.fase === 'listo') { if (this.sp.eq === this.hum && c.t !== 'regate' && c.t !== 'entrada' && this.sp.t > 0.15) this.sacar(p, c); else if (this.sp.k === 'penalti') this.sp.guia = c; return; }
    if (this.fase !== 'juego') return;
    if (c.t === 'entrada') return this.barrer(p);
    if (c.t === 'regate') { if (b.due === p) this.regate(p, c.x, c.z); else if (p.st === 'run') this.cambiar(); return; }
    if (b.mano === p) return this.soltar(p, c);
    if (b.due === p && p.st !== 'kick') { if (p.st === 'run' || p.st === 'finta') this.patear(p, c); }
    else if (!b.due || b.due.eq !== this.hum) { if (!b.mano) { p.buf = { c, t: 1.3 }; } }
  }

  // ───── Decidir ─────
  ir(p, x, z, v, freno = 1.2) {
    const dx = x - p.x, dz = z - p.z, D = hyp(dx, dz);
    if (D < 0.12) { p.vel = 0; return D; }
    p.dx = dx / D; p.dz = dz / D; const m = this.vmax(p);
    p.vel = Math.min(v ?? m, m, D < freno * 2.2 ? 0.6 + D * 2.6 : 99); p.spr = p.vel > 5.4; return D;
  }
  pensar(p, dt) {
    p.cool -= dt; p.tent -= dt; p.entC -= dt; p.torpe -= dt; p.inm -= dt; p.dt += dt; p.toque -= dt;
    const b = this.b, h = p === this.ctrl;
    if (p.st !== 'run') return;
    if (this.fase === 'gol') return this.festejo(p, dt);
    if (this.fase === 'parado') { p.vel = Math.min(p.vel, 2.2); p.spr = false; if (this.sp?.suave && p === this.sp.saca) this.ir(p, this.sp.sx, this.sp.sz); else if (this.ft < 1 && this.sp?.suave) this.posicional(p, dt); return; }
    if (this.fase === 'listo') return this.pensarSaque(p, dt);
    if (p.gk && !(b.due === p)) return this.portero(p, dt);
    if (b.due === p) return h ? this.conMando(p) : this.conBalon(p, dt);
    if (h) return this.sinBalonHumano(p, dt);
    this.sinBalon(p, dt);
  }
  conMando(p) {
    const i = this.inp;
    if (i.m < 0.14) { p.vel = 0; p.spr = false; return; }
    p.dx = i.x; p.dz = i.z; p.spr = i.spr && p.sta > 0.08;
    p.vel = p.spr ? this.vmax(p) * this.vBal(p) : mez(1.5, 4.9, lim(i.m * 1.15, 0, 1));
  }
  vBal(p) { return 0.82 + (p.s.reg * 0.6 + p.s.tec * 0.4) * 0.0013; }
  sinBalonHumano(p, dt) {
    const i = this.inp, b = this.b, o = b.due;
    const libre = !o && !b.mano;
    if (libre && (this.pase?.a === p || p.tb < 3)) { // va solo al balón; el stick lo corrige
      const mejorSuyo = this.mejor(this.eq[p.eq]) === p || this.pase?.a === p;
      if (mejorSuyo && (i.m < 0.2 || this.pase?.a === p || i.presion)) {
        this.alBalon(p);
        if (i.m > 0.3 && p.tb > 0.25) { const w = this.pase?.a === p ? 0.28 : 0.5; let x = p.dx * (1 - w) + i.x * w, z = p.dz * (1 - w) + i.z * w; const q = hyp(x, z); if (q > 0.35) { p.dx = x / q; p.dz = z / q; } }
        this.saltar(p); return;
      }
    }
    if (o && o.eq !== p.eq && i.presion) { this.presionar(p, dt, 1.25, true); if (i.m > 0.3) { let x = p.dx * 0.75 + i.x * 0.25, z = p.dz * 0.75 + i.z * 0.25; const q = hyp(x, z) || 1; p.dx = x / q; p.dz = z / q; } return; }
    this.saltar(p);
    if (i.m < 0.14) { if (o || b.mano) { this.posicional(p, dt); p.vel = Math.min(p.vel, 3.2); p.spr = false; } else this.alBalon(p); return; }
    p.dx = i.x; p.dz = i.z; p.spr = i.spr; p.vel = p.spr ? this.vmax(p) : mez(1.6, 5.3, lim(i.m * 1.15, 0, 1));
  }
  alBalon(p) {
    const D = hyp(p.ix - p.x, p.iz - p.z), v = p.tb < 3.9 && p.tb > 0.2 ? lim((D / Math.max(0.12, p.tb - 0.12)) * 1.05, 2, 99) : undefined;
    this.ir(p, p.ix, p.iz, v, 0.3);
    if (D < 1.4) { const b = this.b; this.ir(p, mez(p.ix, b.x, 0.35), mez(p.iz, b.z, 0.35), undefined, 0.25); }
  }
  saltar(p) { // cabezazo: despega a tiempo
    const b = this.b;
    if (b.due || b.mano || p.st !== 'run' || b.vy > 3) return;
    const t = 0.27, y = b.y + b.vy * t - 4.9 * t * t, D = hyp(b.x + b.vx * t - p.x - p.vx * t * 0.8, b.z + b.vz * t - p.z - p.vz * t * 0.8);
    if (y > 1.72 && y < 2.12 + p.d.alt * 0.28 + p.s.sal * 0.0035 && D < 0.85 && b.y > 1.5) { p.st = 'salto'; p.t = 0; p.dur = 0.62; p.hecho = false; p.hy = y; }
  }
  sinBalon(p, dt) {
    const b = this.b, e = this.eq[p.eq], o = b.due;
    if (!o && !b.mano) {
      const meta = this.pase?.eq === p.eq && this.pase.a?.st === 'run' && this.pase.a.tb < 5 ? this.pase.a : this.primero(e);
      if (p === meta && !(p.fj && this.pase?.a !== p)) { this.alBalon(p); this.saltar(p); return; }
      if (this.pase?.eq !== p.eq && p === this.segundo(e) && p.tb < 1.6 && hyp(p.x - b.x, p.z - b.z) < 9) { this.alBalon(p); this.saltar(p); return; }
      if (b.y > 1.6 && hyp(p.x - b.x, p.z - b.z) < 3) this.saltar(p);
    } else if (o && o.eq !== p.eq) {
      const hum = p.eq === this.hum, ctl = hum ? this.ctrl : null;
      const pri = this.primero(e, ctl);
      const toca = hum ? (this.inp.ayuda && p === pri) || (p === pri && ctl && ctl.tb > 1.9 && p.tb < ctl.tb) : p === this.primero(e);
      if (toca) return this.presionar(p, dt, hum ? 0.9 : 1, this.inp.ayuda && hum);
      if (p === (hum ? pri : this.segundo(e)) && p.tb < 3.5) { // cobertura
        const g = this.gol(p.eq), D = hyp(g.x - b.x, g.z - b.z) || 1, q = 5.5;
        this.posicional(p, dt); this.ir(p, mez(p.ox, b.x + ((g.x - b.x) / D) * q, 0.6), mez(p.oz, b.z + ((g.z - b.z) / D) * q, 0.6)); return;
      }
    }
    this.posicional(p, dt);
  }
  primero(e, no) { let m = null; for (const p of e.jug) if (!p.gk && p !== no && !p.fj && p.st !== 'caida' && (!m || p.tb < m.tb || (p.tb === m.tb && hyp(p.x - this.b.x, p.z - this.b.z) < hyp(m.x - this.b.x, m.z - this.b.z)))) m = p; return m; }
  segundo(e) { return this.primero(e, this.primero(e)); }
  gol(eq) { return { x: -this.dir[eq] * C.L, z: 0 }; } // portería propia
  presionar(p, dt, ag, duro) {
    const b = this.b, o = b.due, g = this.gol(p.eq), D = hyp(p.x - b.x, p.z - b.z);
    const gx = g.x - b.x, gz = g.z - b.z, G = hyp(gx, gz) || 1;
    const cont = duro ? 0.1 : G < 24 ? 0.7 : 1.5;
    const ad = lim(D * 0.13, 0, 0.8);
    this.ir(p, b.x + o.vx * ad + (gx / G) * cont, b.z + o.vz * ad + (gz / G) * cont, undefined, 0.5);
    if (D < 3 && !duro) p.vel = Math.min(p.vel, Math.max(3.4, hyp(o.vx, o.vz) + 0.9));
    if (D < 1.35 && p.entC <= 0 && b.y < 0.5) {
      const hueco = hyp(o.x - b.x, o.z - b.z) > 0.75 ? 2.2 : 1, f = this.esCpu(p) && this.hum >= 0 ? this.dif.ent : 1;
      if (this.r() < dt * (duro ? 3.4 : 2.1) * ag * hueco * f) this.entrar(p);
    }
  }
  entrar(p) { const b = this.b; p.st = 'entrada'; p.t = 0; p.dur = 0.46; p.hecho = false; const a = Math.atan2(b.z - p.z, b.x - p.x); p.h += lim(giro(p.h, a), -0.9, 0.9); p.vx += Math.cos(p.h) * 1.6; p.vz += Math.sin(p.h) * 1.6; p.pie = this.r() < 0.5 ? 1 : -1; p.entC = 0.75; }
  barrer(p) {
    if (p.st !== 'run' || p.entC > 0.2) return;
    const b = this.b, i = this.inp; let a = i.m > 0.3 && p === this.ctrl ? Math.atan2(i.z, i.x) : p.h;
    const ab = Math.atan2(b.z - p.z, b.x - p.x); if (Math.abs(giro(a, ab)) < 0.9) a = ab;
    p.h = a; p.st = 'barrida'; p.t = 0; p.dur = 1.05; p.hecho = false; p.falto = false; p.tBal = -9; const v = Math.max(6.4, hyp(p.vx, p.vz) + 1.4); p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; p.entC = 1.6; this.e('barrida', { x: p.x, z: p.z });
  }

  // Colocación por formación
  posicional(p, dt) {
    p.pensa -= dt;
    if (p.pensa <= 0) { p.pensa = 0.13 + this.r() * 0.06; this.puesto(p); }
    const D = hyp(p.ox - p.x, p.oz - p.z), m = this.vmax(p), corre = p.car ? 1 : 0;
    const urg = this.pos !== p.eq && (p.x - this.b.x) * this.dir[p.eq] > -2; // repliegue
    const v = corre ? m : D > 12 || (urg && D > 5) ? m * 0.92 : D > 5 ? 5.2 : D > 1.5 ? 3.6 : 1.6;
    if (D < 0.7) { p.vel = 0; p.spr = false; } else this.ir(p, p.ox, p.oz, v, 1.4);
  }
  puesto(p) {
    const b = this.b, e = this.eq[p.eq], d = this.dir[p.eq], bA = b.x * d, bZ = b.z * d, sl = p.sl, L = LINEA[sl.r];
    const lin = this['lin' + p.eq];
    let A, Z;
    if (this.pos === p.eq) {
      const li = lim(bA - 25 + e.ment * 3, -37, 4 + e.ment * 2), largo = lim(43 - Math.max(0, bA) * 0.12, 34, 46);
      A = li + sl.x * largo; Z = sl.z * 27 + bZ * 0.16;
      if (L === 1 && sl.r !== 'DFC') { const mio = bZ * sl.z > -4; if (mio && bA > -10 && e.ment > -2) A += 9 + e.ment * 4; }
      if (L === 2 && Math.abs(sl.z) > 0.7 && bA > 10) A += 6;
      if (L === 3) { A = Math.max(A, Math.min(bA + 12, lin - 1)); if (bA > 26 && Math.abs(sl.z) < 0.5) Z = sl.z * 14 + (bZ > 0 ? -1 : 1) * 2.5; else if (bA > 30 && Math.abs(bZ) > 12 && sl.z * bZ < 0) Z = sl.z * 9; }
      if (L === 2 && bA > 32 && Math.abs(bZ) > 13 && Math.abs(sl.z) < 0.5) A = Math.max(A, 34);
      const D = hyp(b.x - p.x, b.z - p.z);
      if (this.b.due && D < 30 && L > 1) { // busca línea de pase
        if (!p.off || this.T > p.off.t) {
          let bo = null, bv = -9;
          for (let k = 0; k < 7; k++) {
            const a = k ? (k * PI) / 3 : 0, q = k ? 5.5 : 0, oa = Math.cos(a) * q, oz = Math.sin(a) * q;
            const X = (A + oa) * d, Zz = (Z + oz) * d; let mo = 9; for (const o of this.eq[1 - p.eq].jug) mo = Math.min(mo, hyp(o.x - X, o.z - Zz));
            const v = mo * 0.55 + this.linea(b, X, Zz, 13, 1 - p.eq) * 5 - q * 0.25; if (v > bv) { bv = v; bo = [oa, oz]; }
          }
          p.off = { a: bo[0], z: bo[1], t: this.T + 0.5 + this.r() * 0.4 };
        }
        A += p.off.a; Z += p.off.z;
      }
      // desmarque a la espalda
      if (p.car && (this.T > p.car.t || !this.b.due)) p.car = null;
      const du = this.b.due;
      if (!p.car && du && du !== p && (L === 3 || sl.r === 'MP' || (L === 2 && Math.abs(sl.z) > 0.7)) && bA > -22 && this.pr > 1.6 && D < 42 && p.x * d > lin - 9 && this.r() < 0.07 + 0.02 * e.ment)
        p.car = { a: lin + 15, z: mez(p.z * d, 0, 0.35) + this.n(5), t: this.T + 1.7, err: this.n(0.55) };
      if (p.car) { A = p.car.a; Z = p.car.z; }
      if (L === 3 || p.car) A = Math.min(A, Math.max(bA, lin) - 0.35 + (p.car?.err || 0));
      A = Math.min(A, C.L - 5);
      p.marca = null;
    } else {
      let li = lim(bA - 17 + e.ment * 2.5 + e.est * 2.5, -41, -3 + e.ment * 2); if (bA < -24) li = Math.max(-46.5, Math.min(li, bA - 5));
      const largo = lim(31 + (bA > 15 ? 4 : 0), 26, 36);
      A = li + sl.x * largo; Z = sl.z * 19.5 + bZ * 0.42;
      if (L === 1) Z = lim(Z, bZ - 24, bZ + 24);
      if (L < 3) {
        if (!p.off || this.T > p.off.t) { p.off = { a: 0, z: 0, t: this.T + 0.3 + this.r() * 0.2 }; p.marca = null; let mv = L === 1 ? 10 : 8;
          for (const q of this.eq[1 - p.eq].jug) { if (q === b.due || q.gk) continue; const D = hyp(q.x * d - A, q.z * d - Z); if (D < mv && !e.jug.some((k) => k !== p && k.marca === q && k.off?.t > this.T)) { mv = D; p.marca = q; } } }
        if (p.marca) {
          const q = p.marca, g = this.gol(p.eq), dx = g.x - q.x, dz = g.z - q.z, G = hyp(dx, dz) || 1, w = bA < -15 ? 0.8 : L === 1 ? 0.5 : 0.55, sep = bA < -25 ? 1 : 2;
          const qa = (q.x + (dx / G) * sep) * d, qz = (q.z + (dz / G) * sep) * d + lim(bZ - q.z * d, -1, 1);
          if (L > 1 || qa > li - 3 || bA < -20) { A = mez(A, qa, w); Z = mez(Z, qz, w); }
        }
      }
      p.car = null;
    }
    p.ox = lim(A, -C.L + 2, C.L - 2) * d; p.oz = lim(Z, -C.W + 1.5, C.W - 1.5) * d;
  }
  // 0..1: qué limpia está la línea de pase
  linea(b, tx, tz, v, rival, salvo) {
    const dx = tx - b.x, dz = tz - b.z, D = hyp(dx, dz) || 1, ux = dx / D, uz = dz / D; let m = 9;
    for (const o of this.eq[rival].jug) {
      if (o === salvo) continue;
      const s = lim((o.x - b.x) * ux + (o.z - b.z) * uz, 0, D); if (s < 0.6) continue;
      const pe = hyp(b.x + ux * s - o.x, b.z + uz * s - o.z), t = s / v; m = Math.min(m, pe - 0.75 - Math.max(0, t - 0.22) * 5);
    }
    return lim(0.5 + m / 3.6, 0, 1);
  }

  // ───── CPU con balón ─────
  conBalon(p, dt) {
    const b = this.b, d = this.dir[p.eq], A = p.x * d, Z = p.z * d, df = this.hum < 0 || this.esCpu(p) ? this.dif : DIF[4], e = this.eq[p.eq], riv = this.eq[1 - p.eq];
    p.dec -= dt; if (this.pr < 2.3 && p.dec > 0.1) p.dec -= dt * (1.4 - df.dec);
    const sprint = (v) => { p.dx = Math.cos(p.cond); p.dz = Math.sin(p.cond); p.vel = v; p.spr = v > 5.2; };
    const lib = (a, max = 11) => { let m = max; const cx = Math.cos(a), cz = Math.sin(a); for (const o of riv.jug) { const x = o.x - p.x, z = o.z - p.z, s = x * cx + z * cz; if (s < -0.5 || s > max + 3) continue; const q = Math.abs(-x * cz + z * cx); if (q < 1.1 + s * 0.38) m = Math.min(m, Math.max(0, s - 0.6)); } return m; };
    if (p.dec > 0) { const s = lib(p.cond, 8); sprint(s > 5 ? this.vmax(p) * this.vBal(p) : 4.5); if (s < 2.1 && this.r() < dt * 2.2 * df.fin) this.regate(p, 0, 0, true); return; }
    p.dec = df.dec * (0.7 + this.r() * 0.6);
    if (p.gk) { p.dec = 0.3; }
    const pres = lim(1 - (this.pr - 0.7) / 3, 0, 1), dg = hyp(C.L - A, Z), op = [];
    // tirar
    if (A > 14 && !p.gk) {
      const ang = Math.abs(Math.atan2(C.GW - Z, C.L - A) - Math.atan2(-C.GW - Z, C.L - A)); let bl = 0;
      for (const o of riv.jug) { if (o.gk) continue; const oa = o.x * d - A, oz = o.z * d - Z; if (oa > 0.3 && oa < 9) { const t = oa / (C.L - A); if (Math.abs(oz - -Z * t) < 0.55 + C.GW * t * 0.6) bl++; } }
      const v = (ang * 1.75 + (dg < 27 ? 0.13 : 0)) * (1 - 0.22 * bl) * (0.55 + p.s.tir / 160) + (p.tiene('lejano') && dg < 31 && dg > 18 ? 0.13 : 0) + pres * 0.06 - (dg > 28 ? 0.3 : 0);
      op.push([v + this.n(df.vis * 0.5), 'tiro']);
    }
    // pasar
    let mejorP = null, mp = -1, mejorS = 0;
    for (const m of e.jug) {
      if (m === p || m.fj || m.st === 'caida') continue; const ma = m.x * d, mz = m.z * d, D = hyp(m.x - p.x, m.z - p.z); if (D < 4.5 || D > 46) continue;
      if (m.gk && (A > -18 || pres < 0.5)) continue;
      if (ma > this['lin' + p.eq] + 0.3 && ma > A) continue;
      const tx = m.x + m.vx * 0.5, tz = m.z + m.vz * 0.5; let ab = 9; for (const o of riv.jug) ab = Math.min(ab, hyp(o.x - tx, o.z - tz));
      const raso = this.linea(b, tx, tz, 13, 1 - p.eq), prog = ma - A;
      const mang = ma > 26 ? lim(1 - hyp(C.L - ma, mz) / 30, 0, 1) * 0.42 : 0;
      const seg = A < -20 ? 1.9 : 1.35;
      let v = Math.pow(raso, seg) * (0.33 + lim(prog, -15, 25) * 0.0145 + lim(ab / 8, 0, 1) * 0.17 + mang) - (D > 28 ? 0.14 : 0) - (m.gk ? 0.15 : 0); let t = 'pase';
      if (raso < 0.45 && D > 18 && ab > 3) { v = 0.14 + prog * 0.004 + ab * 0.012; t = 'centro'; }
      mejorS = Math.max(mejorS, raso);
      if (prog > 6 && raso > 0.7) v += 0.07; v += this.n(df.vis); if (v > mp) { mp = v; mejorP = [v, t, m]; }
      if (LINEA[m.sl.r] >= 2 && ma > this['lin' + p.eq] - 11 && A > -30 && pres < 0.75 && ma < C.L - 12) { // al hueco
        const l = lim(9 + this.r() * 6, 0, C.L - 6 - ma), gx = m.x + d * l, gz = m.z * 0.86; const s = this.linea(b, gx, gz, 13.5, 1 - p.eq); let tr = 9; for (const o of riv.jug) tr = Math.min(tr, hyp(o.x - gx, o.z - gz) / 7.4);
        const v2 = s * (0.82 + lim((tr - l / 8) * 0.35, -0.4, 0.35)) + (m.car ? 0.2 : 0) + this.n(df.vis); if (v2 > mp) { mp = v2; mejorP = [v2, 'hueco', m, gx, gz]; }
      }
    }
    if (mejorP) op.push(mejorP);
    if (A > 27 && Math.abs(Z) > 13 && !p.gk) { let n = 0; for (const m of e.jug) if (m !== p && m.x * d > 34 && Math.abs(m.z) < 15) n++; if (n) op.push([0.3 + n * 0.09 + (A > 38 ? 0.1 : 0) + this.n(df.vis), 'area']); }
    // conducir
    let ma = 0, mv = -9; const obj = A > 25 ? Math.atan2(-Z * 0.8, C.L - A) : Math.atan2(-Z * 0.05, 1);
    for (let k = -4; k <= 4; k++) {
      const al = obj + k * 0.42, w = d > 0 ? al : al + PI, s = lib(w); let v = Math.cos(k * 0.42) * 0.34 + s * 0.052; const fx = A + Math.cos(al) * 6, fz = Z + Math.sin(al) * 6; if (Math.abs(fz) > C.W - 2) v -= 0.5; if (fx > C.L - 2) v -= 0.6; v -= Math.abs(giro(p.h, w)) * 0.05; if (v > mv) { mv = v; ma = w; }
    }
    const valC = mv * 0.7 + (p.s.reg - 70) * 0.002 - pres * 0.24 - (p.gk ? 0.5 : 0) - (A < -28 ? 0.12 : 0) + (A > 5 ? 0.05 : 0) - Math.min(0.2, p.dt2 || 0);
    op.push([valC, 'conducir']);
    if (A < -26 && pres > 0.35 && mejorS < 0.72) op.push([0.3 + pres * 0.3, 'despejar']);
    op.sort((a, c) => c[0] - a[0]);
    const x = op[0]; let u = x[1];
    if (u === 'tiro' && x[0] < 0.36) { const y = op.find((q) => q[1] !== 'tiro'); if (y) return this.aplica(p, y, ma, sprint, lib, d); }
    this.aplica(p, x, ma, sprint, lib, d);
  }
  aplica(p, x, ma, sprint, lib, d) {
    const u = x[1], m = x[2], r = this.r;
    if (u === 'conducir') { p.cond = ma; p.cpuT = (p.cpuT || 0) + 1; sprint(lib(ma) > 5 ? this.vmax(p) * this.vBal(p) : 4.6); return; }
    if (u === 'tiro') { const g = this.gkDe(1 - p.eq), lz = g ? (g.z - p.z * 0.25 > 0 ? -1 : 1) : 1, dg = hyp(d * C.L - p.x, p.z); const fuera = g && Math.abs(g.x) < C.L - 6 && dg > 14 && r() < 0.3; return this.patear(p, { t: 'tiro', p: 0.3 + r() * 0.38 + (dg > 20 ? 0.1 : 0), m: fuera ? 'alto' : dg < 17 && r() < 0.45 ? 'colocado' : '', az: lz * (1.9 + r() * 1.35) }); }
    if (u === 'pase') return this.patear(p, { t: 'pase', a: m, p: 0.4 });
    if (u === 'hueco') return this.patear(p, { t: 'hueco', a: m, p: 0.5, gx: x[3], gz: x[4] });
    if (u === 'centro') return this.patear(p, { t: 'centro', a: m, p: 0.5 });
    if (u === 'area') return this.patear(p, { t: 'centro', p: 0.25 + r() * 0.65, area: true });
    if (u === 'despejar') return this.patear(p, { t: 'centro', gx: p.x + d * (30 + r() * 14), gz: lim(p.z * 1.5 + this.n(12), -30, 30), p: 1 });
  }

  // ───── Golpeos ─────
  patear(p, c) {
    if (p.st === 'kick') return;
    const largo = c.t === 'tiro' || c.t === 'centro';
    p.st = 'kick'; p.t = 0; p.k = { c, tw: c.t === 'tiro' ? 0.2 : largo ? 0.17 : 0.09, hecho: false }; p.dur = p.k.tw + (largo ? 0.34 : 0.24); p.sk = c.t;
    const z = p.d.zurdo ? -1 : 1; p.pie = z;
    const a = this.rumbo(p, c); if (a != null) p.kh = a; else p.kh = p.h;
    if (Math.abs(giro(p.h, p.kh)) > 1.2 && this.b.due === p) p.k.tw += 0.05;
  }
  rumbo(p, c) { const d = this.dir[p.eq]; if (c.t === 'tiro') return Math.atan2((c.az || 0) - p.z, d * C.L - p.x); if (c.gx != null) return Math.atan2(c.gz - p.z, c.gx - p.x); if (c.a) return Math.atan2(c.a.z - p.z, c.a.x - p.x); if (c.x || c.z) return Math.atan2(c.z, c.x); return null; }
  destino(p, c, larg) { // compañero al que apunta el stick
    const h = c.x || c.z ? Math.atan2(c.z, c.x) : p.h, des = larg ? mez(20, 48, c.p) : mez(7, 34, c.p); let m = null, mv = 9;
    const d = this.dir[p.eq], lin = this['lin' + p.eq];
    for (const q of this.eq[p.eq].jug) {
      if (q === p) continue; const x = q.x + q.vx * 0.4 - p.x, z = q.z + q.vz * 0.4 - p.z, D = hyp(x, z), an = Math.abs(giro(h, Math.atan2(z, x))); if (an > 1.15 || D < 2.5 || D > 60) continue;
      let v = an * 1.7 + Math.abs(D - des) * (c.p > 0.25 ? 0.022 : 0.03) + (1 - this.linea(this.b, q.x, q.z, 14, 1 - p.eq)) * (larg ? 0.05 : 0.3);
      if (q.x * d > lin + 0.2 && q.x * d > p.x * d) v += c.t === 'hueco' ? 0.7 : 0.35;
      if (c.t === 'hueco') v += ((p.x - q.x) * d > 2 ? 0.7 : 0) + (q.gk ? 3 : 0) - (q.car ? 0.15 : 0);
      if (v < mv) { mv = v; m = q; }
    }
    return m;
  }
  err(p, h, prim) { // factor de error según presión, cuerpo y cansancio
    let pr = 9; for (const o of this.eq[1 - p.eq].jug) pr = Math.min(pr, hyp(o.x - p.x, o.z - p.z));
    const an = Math.abs(giro(p.h, h)), f = this.hum >= 0 && this.esCpu(p) ? this.dif.err : 1;
    return (1 + lim(1.6 - pr, 0, 1) * 0.6) * (1 + an * 0.3) * (prim ? 1.3 : 1) * (1.15 - 0.15 * p.sta) * f;
  }
  golpear(p, v, sy = 0, st = 0) {
    const b = this.b; b.vx = v.vx; b.vy = v.vy; b.vz = v.vz; b.sy = sy; b.st = st; b.freno = 0; b.due = null; b.mano = null; p.mano = false; b.ult = p; b.kick++; b.nuevo = true; p.cool = 0.38; this.pos = p.eq; this.amen = null;
    if (this.fase === 'listo') { this.fase = 'juego'; this.sp = { ...this.sp, hecho: true }; }
    this.saqueLibre = false;
  }
  fueras(p, libre) { const d = this.dir[p.eq], lin = this['lin' + p.eq]; for (const q of this.todos()) q.fj = false; if (libre) return; for (const q of this.eq[p.eq].jug) if (q !== p && q.x * d > Math.max(lin, this.b.x * d) + 0.18) q.fj = true; }
  ejecutar(p, c, prim) {
    const b = this.b, d = this.dir[p.eq], s = p.s, e = this.eq[p.eq], env = this.env, saque = this.fase === 'listo' ? this.sp.k : '';
    const libre = saque === 'corner' || saque === 'banda' || saque === 'meta';
    if (b.y < C.BR) b.y = C.BR;
    b.red = false;
    if (c.t === 'tiro') return this.tirar(p, c, prim, saque);
    this.percibir0();
    e.st.pases++;
    if (c.t === 'hueco') {
      const m = c.a || this.destino(p, c); if (m) {
        let gx = c.gx, gz = c.gz;
        if (gx == null) { const l = 6 + c.p * 17, h = c.x || c.z ? Math.atan2(c.z, c.x) : Math.atan2(0, d); let hx = d * 0.75 + Math.cos(h) * 0.5 + m.vx * 0.05, hz = Math.sin(h) * 0.55 + m.vz * 0.05 - m.z * 0.008; const q = hyp(hx, hz) || 1; gx = lim(m.x + (hx / q) * l, -C.L + 3, C.L - 3); gz = lim(m.z + (hz / q) * l, -C.W + 2, C.W - 2); }
        const h = Math.atan2(gz - b.z, gx - b.x), f = this.err(p, h, prim) * (p.tiene('hueco') ? 0.6 : 1), D = hyp(gx - b.x, gz - b.z);
        const tr = Math.max(0, hyp(gx - m.x, gz - m.z) - 0.5) / (this.vmax(m) * 0.94) + 0.3; let v;
        if (c.m === 'alto' || (D > 16 && this.linea(b, gx, gz, 14, 1 - p.eq) < 0.3 && c.gx == null && c.p > 0.55)) v = globo(b, gx + this.n(D * 0.05 * f), 0.2, gz + this.n(D * 0.05 * f), 0.62);
        else { let va = 5.2, v0 = velRaso(D, va, env); while (va > 1.5 && tiempoRaso(D, v0, env) < tr) { va -= 0.6; v0 = velRaso(D, va, env); } v0 = Math.min(v0, 21) * (1 + this.n(0.05 * f)); const a = h + this.n(0.05 - s.pas * 0.0004) * f; v = { vx: Math.cos(a) * v0, vz: Math.sin(a) * v0, vy: 0.5 }; }
        this.fueras(p, libre); this.golpear(p, v); this.pase = { eq: p.eq, de: p, a: m, t: this.T, k: 'hueco' }; return this.e('pase', { v: hyp(v.vx, v.vz), k: 'hueco' });
      }
    }
    if (c.t === 'centro') {
      const A = p.x * d, banda = Math.abs(p.z) > 12 && A > 24; let gx, gz, gy = 0.4, a = null, ang = 0.62;
      if (c.area || ((saque === 'corner' || banda || (saque === 'falta' && A > 12)) && !c.a && c.gx == null)) { // al área
        const lado = Math.sign(b.z) || 1; gz = lado * mez(4.6, -5.5, c.p); gx = d * (C.L - mez(5.5, 9.5, 0.4 + this.n(0.4))); gy = 1.95; ang = saque ? 0.5 : 0.48;
        let mv = 13; for (const q of e.jug) { if (q === p || q.gk || (!libre && q.x * d > this['lin' + p.eq] + 0.2)) continue; const D = hyp(q.x + q.vx * 0.8 - gx, q.z + q.vz * 0.8 - gz) - (q.s.cab - 70) * 0.05; if (D < mv) { mv = D; a = q; } }
        if (a) { gx = mez(gx, a.x + a.vx * 0.7 + d * 0.8, 0.55); gz = mez(gz, a.z + a.vz * 0.7, 0.55); }
      } else if (c.gx != null) { gx = c.gx; gz = c.gz; ang = 0.72; }
      else { a = c.a || this.destino(p, c, true); if (a) { const D = hyp(a.x - b.x, a.z - b.z), t = 0.7 + D * 0.03; gx = a.x + a.vx * t * 0.85; gz = a.z + a.vz * t * 0.85; ang = D < 16 ? 0.8 : 0.6; } else { const h = c.x || c.z ? Math.atan2(c.z, c.x) : p.h, D = mez(16, 46, c.p); gx = b.x + Math.cos(h) * D; gz = b.z + Math.sin(h) * D; } }
      gx = lim(gx, -C.L + 1, C.L - 1.5); gz = lim(gz, -C.W + 1, C.W - 1);
      const D = hyp(gx - b.x, gz - b.z), h = Math.atan2(gz - b.z, gx - b.x), f = this.err(p, h, prim) * (saque ? 0.7 : 1), sg = D * (0.095 - s.lar * 0.00078) * f; const sy = gy > 1 ? (s.efe / 100) * 0.16 * -Math.sign(b.z) * d * (p.tiene('rosca') ? 1.4 : 1) * (saque === 'corner' ? 1 : 0.6) : 0;
      const v = globo(b, gx + this.n(sg), gy, gz + this.n(sg), ang, sy); this.fueras(p, libre); this.golpear(p, v, sy); this.pase = { eq: p.eq, de: p, a, t: this.T, k: 'centro' }; return this.e('pase', { v: hyp(v.vx, v.vz, v.vy), k: 'centro' });
    }
    // raso
    const m = c.a || this.destino(p, c); let gx, gz;
    if (m) { let t = 0.5; for (let k = 0; k < 2; k++) { gx = m.x + m.vx * t * 0.9; gz = m.z + m.vz * t * 0.9; t = tiempoRaso(hyp(gx - b.x, gz - b.z), velRaso(hyp(gx - b.x, gz - b.z), 7, env), env); } gx = lim(gx, -C.L + 1, C.L - 1); gz = lim(gz, -C.W + 0.8, C.W - 0.8); }
    else { const h = c.x || c.z ? Math.atan2(c.z, c.x) : p.h, D = mez(7, 26, c.p); gx = b.x + Math.cos(h) * D; gz = b.z + Math.sin(h) * D; }
    const D = hyp(gx - b.x, gz - b.z), h = Math.atan2(gz - b.z, gx - b.x), f = this.err(p, h, prim), a = h + this.n(0.062 - s.pas * 0.00054) * f, v0 = Math.min(23, velRaso(D, m ? 6.6 : 2, env)) * (1 + this.n(0.05 * f));
    this.fueras(p, libre);
    if (saque === 'banda') { const v = globo(b, gx + this.n(0.6), 0.5, gz + this.n(0.6), D > 12 ? 0.55 : 0.25); this.golpear(p, v); } else this.golpear(p, { vx: Math.cos(a) * v0, vz: Math.sin(a) * v0, vy: v0 > 14 ? 0.8 : 0.25 });
    this.pase = { eq: p.eq, de: p, a: m, t: this.T, k: 'pase' }; this.e('pase', { v: v0, k: 'pase' });
  }
  percibir0() { const b = this.b; for (const e of this.eq) { const d = -this.dir[e.i]; let a1 = -99, a2 = -99; for (const p of e.jug) { const a = p.x * d; if (a > a1) { a2 = a1; a1 = a; } else if (a > a2) a2 = a; } this['lin' + (1 - e.i)] = Math.max(0, a2, b.x * d); } }
  tirar(p, c, prim, saque) {
    const b = this.b, d = this.dir[p.eq], s = p.s, e = this.eq[p.eq], gk = this.gkDe(1 - p.eq), gx = d * C.L, D = hyp(gx - b.x, b.z), h = Math.atan2(-b.z, gx - b.x);
    let az = c.az; if (az == null) az = Math.abs(c.z || 0) > 0.22 ? c.z * 3.35 : gk ? (gk.z > b.z * 0.2 ? -1.5 : 1.5) : 0;
    let f = this.err(p, h, prim) * (saque ? 0.75 : 1); if (p.tiene('lejano') && D > 18) f *= 0.72; if (p.tiene('frio') && (saque === 'penalti' || D < 14)) f *= 0.6; if (p.spr && !saque) f *= 1.12;
    let v = 15 + c.p * (9 + s.pot * 0.1), y = 0.22 + Math.pow(c.p, 1.5) * 2.75, sy = 0, st = 0, k = 0.212 - s.tir * 0.0015, sol;
    if (c.m === 'colocado') { v = 14.5 + c.p * (6 + s.pot * 0.05); f *= 0.62; y *= 0.8; }
    const cur = (s.efe / 100) * (p.tiene('rosca') ? 1.35 : 1);
    sy = -Math.sign(az - b.z * (1 - 0.9)) * d * cur * (c.m === 'colocado' ? 0.24 : saque === 'falta' ? 0.22 : 0.06);
    if (saque === 'falta') { st = 0.16 * cur; v = 19 + c.p * (4 + s.pot * 0.055); y = 0.5 + c.p * 2.6; f *= 0.85; }
    if (saque === 'penalti') { v = 17 + c.p * (5 + s.pot * 0.06); f *= 0.8; }
    const sg = Math.max(4, D) * k * f, tz = az + this.n(sg), ty = Math.max(0.12, y + this.n(sg * 0.55));
    if (c.m === 'alto' && saque !== 'penalti') sol = globo(b, gx - d * 0.3, 1.2 + this.n(0.5 * f), az * 0.6 + this.n(sg), D < 14 ? 0.85 : 0.72);
    else sol = disparo(b, gx, ty, tz, v, sy, st);
    this.percibir0(); this.fueras(p, false);
    this.golpear(p, sol, sy, st); this.pase = null; e.st.tiros++; b.tiro = { p, T: this.T, k: b.kick, D, xz: tz, xy: ty }; const dentro = Math.abs(tz) < C.GW && ty < C.GH; if (dentro) e.st.puerta++; b.tiro.dentro = dentro; p.nota += dentro ? 0.12 : 0.02; this.e('tiro', { v, D, p });
  }
  cabecear(p) {
    const b = this.b, d = this.dir[p.eq], A = p.x * d, D = hyp(C.L - A, p.z), hum = p.eq === this.hum, c = p.buf?.c; p.buf = null; const f = this.err(p, p.h, false);
    const tiro = c ? c.t === 'tiro' : !hum || p !== this.ctrl ? D < 14 && A > 34 : D < 11;
    b.ult = p;
    if (tiro && A > 25) {
      const gk = this.gkDe(1 - p.eq), az = c && Math.abs(c.z) > 0.22 ? c.z * 3.2 : gk && gk.z > 0 ? -2.4 : 2.4, v = 11.5 + p.s.cab * 0.075, sg = D * (0.24 - p.s.cab * 0.0016) * f, tz = az + this.n(sg), ty = Math.max(0.2, 0.9 + this.n(sg * 0.8)); const s = disparo(b, d * C.L, ty, tz, v);
      this.percibir0(); this.fueras(p); this.golpear(p, s); this.pase = null; const e = this.eq[p.eq]; e.st.tiros++; const dentro = Math.abs(tz) < C.GW && ty < C.GH; if (dentro) e.st.puerta++; b.tiro = { p, T: this.T, k: b.kick, D, dentro, cab: true }; this.e('tiro', { v, D, p, cab: true });
    } else {
      const m = c && c.t !== 'tiro' ? this.destino(p, { ...c, p: 0.25 }) : A > -22 ? this.destino(p, { t: 'pase', x: d, z: 0, p: 0.2 }) : null; let gx = p.x + d * 15, gz = p.z + this.n(9); if (A < -30) gz = p.z + Math.sign(p.z || 1) * 9; if (m) { gx = m.x + m.vx * 0.6; gz = m.z + m.vz * 0.6; }
      const D2 = hyp(gx - b.x, gz - b.z), v = globo(b, gx + this.n(1.5), 0.3, gz + this.n(1.5), A < -30 ? 0.6 : D2 < 12 ? -0.02 : 0.25); const q = hyp(v.vx, v.vz); if (q > 14) { v.vx *= 14 / q; v.vz *= 14 / q; }
      this.percibir0(); this.fueras(p); this.golpear(p, v); this.pase = m ? { eq: p.eq, de: p, a: m, t: this.T, k: 'cabeza' } : null; this.e('cabeza');
    }
  }

  // ───── Regates ─────
  regate(p, sx, sz, cpu) {
    if (p.st !== 'run' || this.b.due !== p || p.inm > -0.35) return;
    let rel = 0, m = hyp(sx, sz);
    if (cpu) { m = 1; const k = this.r(); rel = k < 0.4 ? (this.r() < 0.5 ? 1.5 : -1.5) : k < 0.65 ? 0.1 : k < 0.8 ? 3 : 0; if (k >= 0.8) m = 0; if (rel === 0.1 && this.pr < 2) rel = 1.4; } else if (m > 0.25) rel = giro(p.h, Math.atan2(sz, sx));
    const b = this.b, ar = Math.abs(rel); p.t = 0; p.lado = rel > 0 ? 1 : -1;
    if (m < 0.25) { p.sk = 'amago'; p.dur = 0.42; }
    else if (ar < 0.6) { // autopase o bicicleta
      const v = hyp(p.vx, p.vz); if (v > 5) { const a = p.h + rel, k = this.vmax(p) + 3.4; this.golpear(p, { vx: Math.cos(a) * k, vz: Math.sin(a) * k, vy: 0.3 }); p.cool = 0.25; for (const q of this.todos()) q.fj = false; this.pase = { eq: p.eq, de: p, a: p, t: this.T, k: 'auto' }; this.enganar(p, 0.75); this.e('toque', { v: 9 }); return; }
      p.sk = 'bici'; p.dur = 0.5;
    } else if (ar < 2.3) { p.sk = 'recorte'; p.dur = 0.34; p.fh = p.h + rel; }
    else { p.sk = 'ruleta'; p.dur = 0.62; p.fh = p.h; p.lado = this.r() < 0.5 ? 1 : -1; }
    p.st = 'finta'; p.fh0 = p.h; p.inm = p.dur + 0.08; this.enganar(p, p.sk === 'ruleta' ? 1.1 : 1); this.e('regate', { k: p.sk });
  }
  enganar(p, f) { for (const o of this.eq[1 - p.eq].jug) { const D = hyp(o.x - p.x, o.z - p.z); if (D < 3 && this.r() < (0.42 + (p.s.reg - o.s.def) * 0.008) * f) { o.torpe = 0.55; if (D < 1.6 && this.r() < 0.3 && o.st === 'run') { o.st = 'tropiezo'; o.t = 0; o.dur = 0.45; } } } }

  // ───── Movimiento ─────
  mover(p, dt) {
    const env = this.env, b = this.b, v = hyp(p.vx, p.vz); p.t += dt;
    let tx = p.dx * p.vel, tz = p.dz * p.vel, acc = (9.5 + p.s.ace * 0.06) * env.agarre * (p.spr ? 0.8 : 1) * (p.torpe > 0 ? 0.3 : 1), rot = mez(13, 6.5, lim(v / 8, 0, 1)), mira = null;
    switch (p.st) {
      case 'run':
        if (b.due === p) { // con balón: antes de frenar o girar hay que llegar al siguiente toque
          const x = b.x - p.x, z = b.z - p.z, D = hyp(x, z), vb = hyp(b.vx, b.vz);
          if (D > 0.7) {
            const w = p.vel < 0.5 ? 1 : lim((D - 0.55) * 1.15, 0, 0.94), al = (b.vx * x + b.vz * z) / D, sig = Math.max(p.vel, Math.min(this.vmax(p), al + (D - 0.45) * 2.6));
            let ax = p.dx * (1 - w) + (x / D) * w, az = p.dz * (1 - w) + (z / D) * w; const q = hyp(ax, az) || 1; tx = (ax / q) * sig; tz = (az / q) * sig; if (vb > 0.5) acc *= 1.25;
          }
        }
        if (v < 3.4 && b.due !== p) mira = Math.atan2(b.z - p.z, b.x - p.x);
        break;
      case 'kick': {
        const k = p.k; tx *= 0.45; tz *= 0.45; mira = p.kh; rot = 15;
        if (k.run && p.t < k.tw) { const u = p.t / k.tw; p.x = mez(k.run.x, k.run.tx, u); p.z = mez(k.run.z, k.run.tz, u); p.vx = (k.run.tx - k.run.x) / k.tw; p.vz = (k.run.tz - k.run.z) / k.tw; p.ph += dt * 9; p.h = p.kh; return this.fin(p); }
        if (!k.hecho && p.t >= k.tw) { k.hecho = true; const D = hyp(b.x - p.x, b.z - p.z); if (k.prim || this.fase === 'listo' || ((b.due === p || !b.due) && D < 1.25 && b.y < 1.3)) this.ejecutar(p, k.c, k.prim); else if (b.due === p) b.due = null; }
        break;
      }
      case 'finta': {
        const u = p.t / p.dur; acc = 30;
        if (p.sk === 'recorte') { const h = p.fh0 + giro(p.fh0, p.fh) * lim(u * 1.6, 0, 1); p.h = h; const s = 5.6; tx = Math.cos(p.fh) * s * lim(u * 1.5, 0.15, 1); tz = Math.sin(p.fh) * s * lim(u * 1.5, 0.15, 1); }
        else if (p.sk === 'ruleta') { p.h = p.fh0 + p.lado * PI * 2 * u; tx = Math.cos(p.fh) * 3.8; tz = Math.sin(p.fh) * 3.8; }
        else if (p.sk === 'amago') { tx *= 0.15; tz *= 0.15; }
        else { tx = Math.cos(p.fh0) * 3; tz = Math.sin(p.fh0) * 3; }
        mira = p.sk === 'recorte' || p.sk === 'ruleta' ? p.h : null; break;
      }
      case 'entrada': tx = tz = 0; acc = p.t < 0.2 ? 2 : 9; mira = p.h; break;
      case 'barrida': tx = tz = 0; acc = 6.5 / env.agarre * (env.agarre < 1 ? 0.6 : 1); mira = p.h; break;
      case 'caida': case 'tropiezo': case 'levanta': tx = tz = 0; acc = p.st === 'tropiezo' ? 6 : 8; mira = p.h; break;
      case 'salto': acc = 1.5; { const u = p.t / p.dur; p.y = Math.sin(PI * lim(u, 0, 1)) * (0.38 + p.s.sal * 0.0042); } break;
      case 'estirada': { const k = p.dv, u = lim(p.t / k.t, 0, 1); p.z = mez(k.z0, k.z1, 1 - (1 - u) * (1 - u)); p.y = Math.sin(PI * lim(p.t / (k.t * 1.7), 0, 1)) * Math.max(0, k.y - 0.75) * 0.8; p.vx *= 0.9; p.vz = 0; return this.fin(p); }
      case 'saque': tx = tz = 0; acc = 20; mira = p.kh; if (!p.hecho && p.t > p.dur * 0.6) { p.hecho = true; b.mano = null; p.mano = false; b.y = 2; this.ejecutar(p, p.k.c); } break;
      case 'mano': if (p !== this.ctrl) { tx = tz = 0; } mira = p.vel > 0.5 ? null : p.kh; break;
      case 'gana': tx = p.dx * p.vel; tz = p.dz * p.vel; break;
    }
    const ex = tx - p.vx, ez = tz - p.vz, q = hyp(ex, ez), mx = acc * dt * (p.vel < v - 1 ? 1.25 : 1); if (q > mx) { p.vx += (ex / q) * mx; p.vz += (ez / q) * mx; } else { p.vx = tx; p.vz = tz; }
    p.x += p.vx * dt; p.z += p.vz * dt; p.x = lim(p.x, -C.L - 4, C.L + 4); p.z = lim(p.z, -C.W - 3.5, C.W + 3.5);
    const w = hyp(p.vx, p.vz); const g = mira ?? (w > 0.7 ? Math.atan2(p.vz, p.vx) : p.h); p.h += lim(giro(p.h, g), -rot * dt, rot * dt);
    p.ph += (dt * 2 * PI * w) / (0.9 + 0.4 * w);
    if (this.fase === 'juego') { const mo = p.tiene('motor') ? 0.5 : 1, k = (45 * 60) / this.durM / 60; if (w > 5) p.sta -= dt * k * 0.03 * mo * (1.6 - p.s.res / 100); else if (w > 3) p.sta -= dt * k * 0.0035 * mo; else p.sta += dt * k * 0.0025; p.sta = lim(p.sta, 0.05, 1); }
    this.fin(p);
  }
  fin(p) {
    if (p.st === 'run' || p.t < p.dur) return;
    p.y = 0;
    if (p.st === 'mano') return;
    if (p.st === 'caida') { p.st = 'levanta'; p.t = 0; p.dur = 0.5; return; }
    if (p.st === 'estirada') { p.st = 'levanta'; p.t = 0; p.dur = 0.55; if (this.b.mano === p) { p.st = 'mano'; p.dur = 99; p.tn = 0; p.kh = this.dir[p.eq] > 0 ? 0 : PI; } return; }
    if (p.st === 'finta' && this.b.due === p) { p.dec = 0.18; p.cond = p.h; }
    p.st = 'run'; p.t = 0; p.k = null;
  }
  choques() {
    const js = [...this.todos()], b = this.b;
    for (let i = 0; i < js.length; i++) for (let k = i + 1; k < js.length; k++) {
      const p = js[i], q = js[k], x = q.x - p.x, z = q.z - p.z, D = hyp(x, z); if (D > 0.72 || D < 1e-4 || p.st === 'barrida' || q.st === 'barrida' || p.st === 'caida' || q.st === 'caida' || p.st === 'estirada' || q.st === 'estirada') continue;
      const f = p.s.fis / (p.s.fis + q.s.fis), m = 0.72 - D, nx = x / D, nz = z / D; p.x -= nx * m * (1 - f); p.z -= nz * m * (1 - f); q.x += nx * m * f; q.z += nz * m * f;
      if (p.eq === q.eq) continue;
      const rv = (p.vx - q.vx) * nx + (p.vz - q.vz) * nz; if (rv > 0) { const j = rv * 0.35; p.vx -= nx * j * (1 - f); p.vz -= nz * j * (1 - f); q.vx += nx * j * f; q.vz += nz * j * f; }
      const o = b.due === p ? p : b.due === q ? q : null; if (o && rv > 2.2 && this.fase === 'juego' && o.inm <= 0) { const u = o === p ? q : p; if (this.r() < 0.03 + (u.s.fis - o.s.fis) * 0.0015) { o.st = 'tropiezo'; o.t = 0; o.dur = 0.35; b.due = null; b.vx += this.n(2); b.vz += this.n(2); } }
    }
  }

  // ───── Contacto con el balón ─────
  contacto(dt) {
    const b = this.b, o = b.due; if (b.mano || this.fase === 'gol') return;
    if (o) {
      const D = hyp(o.x - b.x, o.z - b.z); if (D > 2.6 || b.y > 1.1 || o.st === 'caida' || o.st === 'tropiezo' || o.st === 'barrida') { b.due = null; b.freno = 0; } else this.conducir(o, dt, D);
    }
    let cand = null, cv = 9;
    for (const p of this.todos()) {
      if (p === b.due || p.cool > 0) continue;
      const D = hyp(p.x - b.x, p.z - b.z);
      if (p.st === 'entrada') { if (p.t > 0.07 && p.t < 0.3 && !p.hecho) this.corte(p); continue; }
      if (p.st === 'barrida') { this.barrido(p); continue; }
      if (p.st === 'salto') { if (!p.hecho && D < 0.8 && Math.abs(b.y - (p.d.alt + p.y + 0.05)) < 0.42) { const v = -(p.s.cab * 0.6 + p.s.sal * 0.4) - (p.tiene('cielo') ? 14 : 0) + D * 20 - this.r() * 26; if (!cand || !cand.sal || v < cv) { cand = { p, sal: true }; cv = v; } } continue; }
      if (p.gk && this.manos(p, D)) return;
      if (p.st !== 'run' || p.tent > 0) continue;
      if (b.due) {
        if (b.due.eq === p.eq || b.due.inm > 0) continue;
        const Do = hyp(b.due.x - b.x, b.due.z - b.z); if (D < 0.62 && b.y < 0.7 && D < Do + 0.05) { const f = this.esCpu(p) && this.hum >= 0 ? this.dif.ent : 1; if (this.r() < dt * (Do > 0.8 ? 11 : 1.6) * (0.5 + p.s.def / 140) * f) { this.robo(p, b.due); return; } }
        continue;
      }
      if (D < 0.78 && b.y < 1.75 && !(cand && cand.sal) && D < cv) { cand = { p, D }; cv = D; }
    }
    if (cand) cand.sal ? this.ganaSalto(cand.p) : this.recibir(cand.p);
  }
  ganaSalto(p) { p.hecho = true; if (p.fj) return this.fj(p); this.toca(p); this.cabecear(p); p.nota += 0.03; }
  toca(p) { // alguien juega el balón
    const pa = this.pase; if (pa) { if (pa.eq === p.eq && pa.de !== p) { if (pa.k !== 'cabeza' && pa.k !== 'auto') this.eq[pa.eq].st.buenos++; pa.de.nota += 0.025; p.asisDe = pa.de; p.tAs = this.T; } else if (pa.eq !== p.eq) { pa.de.nota -= 0.03; p.nota += 0.05; } }
    this.pase = null; for (const q of this.todos()) q.fj = false;
    if (this.unico && p.gk) this.unico.t = Math.min(this.unico.t, 0.7);
  }
  recibir(p) {
    const b = this.b; if (p.fj) return this.fj(p);
    const rel = hyp(b.vx - p.vx, b.vz - p.vz), mio = this.pase?.eq === p.eq, tec = p.s.tec;
    if (!mio && rel > 9) { // interceptar un balón fuerte
      p.tent = 0.4; const pr = lim(1.12 - rel / 30 + (p.s.def - 60) * 0.006, 0.1, 0.92) * (b.tiro && b.tiro.k === b.kick ? 0.75 : 1);
      if (this.r() > pr) { if (this.r() < 0.35) { b.vx = b.vx * 0.55 + this.n(4); b.vz = b.vz * 0.55 + this.n(4); b.vy += this.r() * 2.5; b.ult = p; b.nuevo = true; this.toca(p); this.e('toque', { v: 8 }); } return; }
      if (rel > 17) { b.vx = b.vx * -0.18 + this.n(3); b.vz = b.vz * -0.18 + this.n(3); b.vy = 1 + this.r() * 2; b.ult = p; b.nuevo = true; p.cool = 0.15; this.toca(p); this.e('toque', { v: rel }); return; }
    }
    const c = p.buf?.c; this.toca(p); b.ult = p; this.pos = p.eq;
    if (c && b.y < 1.35) { p.buf = null; p.st = 'kick'; p.t = 0; p.k = { c, tw: 0.035, prim: true, hecho: false }; p.dur = 0.36; p.sk = c.t; p.pie = p.d.zurdo ? -1 : 1; p.kh = this.rumbo(p, c) ?? p.h; b.vx *= 0.3; b.vz *= 0.3; b.vy = Math.min(1, b.vy * 0.3); b.due = p; b.y = Math.min(b.y, 0.7); return; }
    if (p !== this.ctrl || p.eq !== this.hum) if (b.y > 0.5 && p.x * this.dir[p.eq] > C.L - 13 && Math.abs(p.z) < 11 && b.y < 1.3) { b.due = p; const g = this.gkDe(1 - p.eq); this.ejecutar(p, { t: 'tiro', p: 0.25 + this.r() * 0.3, az: (g && g.z > 0 ? -1 : 1) * 2.3 }, true); p.st = 'kick'; p.t = 0.03; p.k = { hecho: true, tw: 0 }; p.dur = 0.34; p.sk = 'tiro'; p.kh = p.h; return; }
    b.due = p; b.freno = 0; p.toque = 0; p.dt = 9; p.dec = 0.1 + this.r() * 0.22 * (this.hum >= 0 && this.esCpu(p) ? this.dif.dec * 2.4 : 1); p.cond = Math.atan2(0, this.dir[p.eq]); b.nuevo = true;
    // calidad del control
    const dif = lim((rel - 6) / 20, 0, 1) + (b.y > 0.6 ? 0.18 : 0), mal = lim(dif * (1.25 - tec / 100) * 1.6, 0, 0.8);
    if (this.r() < mal * 0.5) { const a = Math.atan2(b.vz, b.vx) + this.n(0.9), v = 2.4 + rel * 0.17; b.due = null; b.vx = Math.cos(a) * v; b.vz = Math.sin(a) * v; b.vy = 0.8; p.cool = 0.22; this.e('toque', { v: 6 }); }
    else { b.vx = p.vx + (b.vx - p.vx) * 0.1; b.vz = p.vz + (b.vz - p.vz) * 0.1; b.vy *= 0.1; if (b.y > 0.5) b.vy = -1; this.e('toque', { v: Math.min(9, rel) }); }
  }
  robo(p, o) { const b = this.b; b.due = null; this.pase = null; b.ult = p; if (this.r() < 0.6) { b.due = p; this.pos = p.eq; p.toque = 0; p.dec = 0.15; p.cond = p.h; b.vx = p.vx; b.vz = p.vz; } else { b.vx = p.vx * 0.7 + this.n(4); b.vz = p.vz * 0.7 + this.n(4); } o.cool = 0.35; o.tent = 0.3; p.nota += 0.09; b.nuevo = true; this.e('robo', { p }); }
  corte(p) {
    const b = this.b, o = b.due, fx = p.x + Math.cos(p.h) * 0.75, fz = p.z + Math.sin(p.h) * 0.75; if (hyp(fx - b.x, fz - b.z) > 0.62 || b.y > 0.6) return;
    p.hecho = true;
    if (!o) { b.ult = p; b.due = p; this.pos = p.eq; this.pase = null; b.vx = p.vx; b.vz = p.vz; return; } if (o.eq === p.eq) return;
    const Do = hyp(o.x - b.x, o.z - b.z), det = ((p.x - o.x) * Math.cos(o.h) + (p.z - o.z) * Math.sin(o.h)) < -0.25;
    const P = 0.52 + (p.s.def - o.s.reg) * 0.007 + (Do - 0.55) * 0.45 - (det ? 0.25 : 0) - (o.inm > 0 ? 0.42 : 0) + (p.tiene('muro') ? 0.1 : 0) - (p.torpe > 0 ? 0.25 : 0);
    if (this.r() < lim(P, 0.06, 0.93)) { this.robo(p, o); if (this.r() < 0.5) { o.st = 'tropiezo'; o.t = 0; o.dur = 0.4; } this.e('entrada'); }
    else { p.torpe = 0.3; if (this.r() < (det ? 0.42 : 0.16)) this.falta(p, o, det ? 0.2 : 0.1); }
  }
  barrido(p) {
    if (p.t > 0.62) return; const b = this.b, o = b.due, fx = p.x + Math.cos(p.h) * 0.95, fz = p.z + Math.sin(p.h) * 0.95;
    if (!p.hecho && hyp(fx - b.x, fz - b.z) < 0.78 && b.y < 0.6) { p.hecho = true; p.tBal = p.t; b.due = null; this.pase = null; b.ult = p; const a = p.h + this.n(0.6); b.vx = Math.cos(a) * 8.5; b.vz = Math.sin(a) * 8.5; b.vy = this.r() * 2; b.nuevo = true; p.nota += 0.08; this.e('entrada', { v: 1 }); if (o && o.eq !== p.eq) o.cool = 0.4; }
    if (!p.falto) for (const q of this.eq[1 - p.eq].jug) if (hyp(p.x + Math.cos(p.h) * 0.6 - q.x, p.z + Math.sin(p.h) * 0.6 - q.z) < 0.68 && q.st !== 'caida' && q.st !== 'salto') {
      p.falto = true; const limpio = p.tBal > -1, det = Math.abs(giro(p.h, q.h)) < 0.9; if (this.r() < (limpio ? 0.1 : 0.82)) this.falta(p, q, det ? 0.62 : 0.3, true); else { q.st = 'tropiezo'; q.t = 0; q.dur = 0.5; } }
  }
  conducir(p, dt, D) {
    const b = this.b, v = hyp(p.vx, p.vz), ctl = (p.s.reg * 0.6 + p.s.tec * 0.4) / 100; b.ult = p; this.pos = p.eq;
    const pega = p.st === 'kick' || (p.st === 'finta' && p.sk !== 'recorte') || (p.vel < 0.5 && v < 2);
    if (pega) { const a = p.st === 'kick' ? p.kh : p.h, tx = p.x + Math.cos(a) * 0.45 + (p.sk === 'ruleta' && p.st === 'finta' ? Math.cos(p.fh) * 0.2 : 0), tz = p.z + Math.sin(a) * 0.45, k = p.st === 'kick' ? 9 : 11; b.vx = p.vx + lim((tx - b.x) * k, -7, 7); b.vz = p.vz + lim((tz - b.z) * k, -7, 7); b.freno = 0; if (b.y > 0.3) b.vy = Math.min(b.vy, -1); return; }
    const run = lim((v - 3) / 4.4, 0, 1), vb = hyp(b.vx, b.vz), gi = vb > 0.6 && p.vel > 0.5 ? Math.abs(giro(Math.atan2(b.vz, b.vx), Math.atan2(p.dz, p.dx))) : 0;
    if (b.y < 0.55 && D < 0.72 + 0.4 * run && (p.toque <= 0 || (gi > 0.3 && p.dt > 0.17))) {
      const h = p.st === 'finta' ? p.fh : Math.atan2(p.dz, p.dx), cx = Math.cos(h), cz = Math.sin(h), va = Math.max(0, p.vx * cx + p.vz * cz); // lo que ya corre hacia donde quiere ir
      const s = p.st === 'finta' ? Math.min(4.6, va + 2.4) : lim(p.vel, 0, va + 1.5), ru = lim((va - 3) / 4.4, 0, 1), k = mez(0.35, 3.1, ru) * (1.42 - ctl * 0.62) * (p.tiene('tacto') ? 0.72 : 1) * (this.env.agarre < 1 ? 1.1 : 1), a = mez(3.4, 6.2, ru);
      b.vx = cx * (s + k) + lim((p.x + cx * 0.5 - b.x) / 0.34, -3.5, 3.5); b.vz = cz * (s + k) + lim((p.z + cz * 0.5 - b.z) / 0.34, -3.5, 3.5); b.vy = 0; b.freno = a - this.env.rod; p.toque = Math.max(0.12, (1.7 * k) / a); p.dt = 0; if (run > 0.3) this.e('toque', { v: 2.5 });
    }
  }

  // ───── Portero ─────
  portero(p, dt) {
    const b = this.b, d = this.dir[p.eq], o = b.due, bA = b.x * d, bZ = b.z * d, A = p.x * d;
    if (b.mano === p) return;
    // amenaza
    if (!o && !b.mano && bA < 25 && hyp(b.vx, b.vz) > 7 && b.vx * d < 0) {
      if (!this.amen || this.amen.k !== b.kick || this.amen.g !== p.eq || (this.tick % 6 === 0 && !this.amen.listo)) {
        const px = p.x, c = predecir(b, this.env, 24, 0.06); let h = null, pre = null, en = null;
        for (const s of c) { if (pre) { if (!h && (pre.x - px) * d > 0 && (s.x - px) * d <= 0) { const u = (pre.x - px) / (pre.x - s.x || 1); h = { t: mez(pre.t, s.t, u), y: mez(pre.y, s.y, u), z: mez(pre.z, s.z, u) }; } if (!en && s.x * d < -C.L && pre.x * d >= -C.L) en = { z: mez(pre.z, s.z, 0.5), y: mez(pre.y, s.y, 0.5), t: s.t }; } pre = s; }
        const va = en && Math.abs(en.z) < C.GW + 0.7 && en.y < C.GH + 0.5, viejo = this.amen?.k === b.kick && this.amen.g === p.eq ? this.amen : null; const df = this.hum >= 0 && this.esCpu(p) ? this.dif.gk : 0;
        if (va && h) { const sg = viejo ? 0 : 0.16 + (95 - p.s.por) * 0.0105; this.amen = { k: b.kick, g: p.eq, T: this.T + h.t, y: h.y, z: h.z, nz: viejo?.nz ?? this.n(sg), ny: viejo?.ny ?? this.n(sg * 0.7), r: viejo?.r ?? this.T + 0.3 - p.s.por * 0.0012 - (p.tiene('gato') ? 0.05 : 0) + df + (b.tiro?.D < 12 ? 0.02 : 0) }; } else this.amen = viejo;
      }
    } else if (o) this.amen = null;
    const am = this.amen;
    if (am && am.g === p.eq && am.T > this.T - 0.1) {
      if (this.T < am.r) { p.vel *= 0.8; return; }
      const z = am.z + am.nz, y = am.y + am.ny, dz = z - p.z, tl = am.T - this.T, ad = Math.abs(dz), td = 0.14 + ad * 0.17;
      if (ad < 0.5 && y < 2.15) { p.vel = 0; return; }
      if (tl > td + 0.16 && ad > 0.5) { p.dx = 0; p.dz = Math.sign(dz); p.vel = 4.2; p.spr = false; return; }
      am.listo = true; const al = lim(1.62 + (p.s.por - 60) * 0.011 + (p.d.alt - 1.85) * 2, 1.5, 2.45); p.st = 'estirada'; p.t = 0; p.hecho = false; const t = Math.max(0.2, Math.min(td, tl + 0.06)); p.dv = { z0: p.z, z1: p.z + Math.sign(dz) * Math.min(Math.max(0, ad - 0.75), al - 0.2), t, y: lim(y, 0.2, 2.5), mz: p.z + Math.sign(dz) * Math.min(ad, al + 0.62) }; p.dur = t + 0.4; p.lado = Math.sign(dz) * d; p.hy = lim(y, 0.2, 2.5); p.h = d > 0 ? 0 : PI; return;
    }
    const area = this.enArea(b.x, b.z, p.eq), riv = this.primero(this.eq[1 - p.eq]);
    // balón suelto o alto en el área
    if (!o && this.enArea(p.ix, p.iz, p.eq) && p.tb < 1.8 && (p.tb < riv.tb - 0.12 || (p.iy > 1.5 && p.tb < riv.tb + 0.1)) && !(this.pase?.eq === p.eq && this.primero(this.eq[p.eq]).tb < p.tb)) { this.ir(p, p.ix, p.iz, undefined, 0.2); return; }
    // mano a mano
    const salir = p.eq === this.hum && this.inp.portero;
    if (o && o.eq !== p.eq) {
      let sol = true; for (const q of this.eq[p.eq].jug) if (q !== p && q.x * d < bA - 0.3 && Math.abs(q.z * d - bZ * 0.8) < 4) { sol = false; break; }
      const D = hyp(b.x - p.x, b.z - p.z);
      if (salir || (sol && bA < -C.L + 19 && D < 15)) { this.ir(p, b.x + o.vx * 0.18, b.z + o.vz * 0.18, this.vmax(p) * (D < 4 ? 0.75 : 0.92), 0.4); if (D < 1.9 && area && p.entC <= 0 && hyp(o.x - b.x, o.z - b.z) > 0.55) { p.entC = 0.9; const dz = b.z - p.z; p.st = 'estirada'; p.t = 0; p.dur = 0.62; p.dv = { z0: p.z, z1: p.z + dz * 0.6, t: 0.24, y: 0.25, mz: b.z + o.vz * 0.15 }; p.hy = 0.25; p.lado = Math.sign(dz || 1) * d; p.vx = Math.sign(b.x - p.x) * 3; } return; }
    }
    // colocación: bisectriz
    const gx = -C.L, dx = bA - gx, D = hyp(dx, bZ), r = lim(D * 0.11, 0.7, D > 45 ? 11 : 4.6); const px = lim(gx + (dx / D) * r, gx + 0.4, gx + 13), pz = lim((bZ / D) * r * 1.05, -3.2, 3.2);
    const E = this.ir(p, px * d, pz * d, D < 30 ? 4.4 : 3, 0.8); if (E < 0.25) p.vel = 0; p.spr = false;
  }
  manos(p, D) {
    const b = this.b; if (b.mano || !this.enArea(b.x, b.z, p.eq) || p.st === 'levanta' || p.st === 'caida') return false;
    if (b.due && b.due.eq === p.eq) return false;
    let toca = false, lejos = 0; const v = hyp(b.vx, b.vy, b.vz);
    if (p.st === 'estirada') { const k = p.dv, u = lim(p.t / k.t, 0, 1), hz = mez(p.dv.z0, k.mz, 1 - (1 - u) * (1 - u)), hy = mez(1, k.y, u); if (Math.abs(b.x - p.x) < 0.75) { // segmento cuerpo-manos
        const ax = p.z, ay = Math.max(0.35, p.y + 0.5), ex = hz - ax, ey = hy - ay, L2 = ex * ex + ey * ey || 1, t = lim(((b.z - ax) * ex + (b.y - ay) * ey) / L2, 0, 1), q = hyp(b.z - ax - ex * t, b.y - ay - ey * t); toca = q < 0.37; lejos = t; } }
    else if (D < 0.85 && b.y < (this.saltoGk(p) ? 2.75 : 2.35)) { if (hyp(b.vx, b.vz) > 6 && Math.abs(b.x - p.x) > 0.5) return false; toca = true; lejos = lim((D - 0.35) * 1.3, 0, 1); }
    if (!toca || p.hecho && p.st === 'estirada') return false;
    if (this.pase && this.pase.eq === p.eq && this.pase.k === 'pase' && v < 14) return false; // cesión: con los pies
    if (b.due) { const o = b.due; if (o.inm > 0 && this.r() < 0.6) return false; o.cool = 0.5; b.due = null; }
    p.hecho = true; const tiro = b.tiro && b.tiro.k === b.kick;
    const falla = tiro ? lim(0.02 + (v - 20) * 0.012 + (75 - p.s.por) * 0.004 + lejos * 0.05, 0, 0.3) : 0; if (this.r() < falla) { b.vx *= 0.75; b.vz *= 0.85; p.cool = 0.4; b.ult = p; this.e('toque', { v: 10 }); return true; }
    if (tiro) { this.eq[p.eq].st.paradas++; p.nota += 0.28; if (!b.tiro.dentro) { b.tiro.dentro = true; this.eq[1 - p.eq].st.puerta++; } }
    this.toca(p); b.ult = p; b.kick++; b.nuevo = true; this.amen = null;
    const blo = lim(1.25 - v / 30 + (p.s.por - 75) * 0.008 - lejos * 0.38, 0.08, 0.98);
    if (this.r() < blo) { this.agarra(p); this.e('parada', { v, blo: true, p, tiro }); }
    else { const d = this.dir[p.eq], a = p.st === 'estirada' ? Math.sign(p.dv.mz - p.dv.z0 || 1) : Math.sign(b.z || this.r() - 0.5); const s = v * 0.42; if (this.r() < 0.6) { b.vz = a * (s * 0.8 + 2.5); b.vx = -d * Math.abs(s * (0.5 - (Math.abs(b.z) > 1.8 ? 0 : 0.9))) ; } else { b.vx = d * (s * 0.6 + 2); b.vz = a * s * 0.7; } b.vy = 1.5 + this.r() * 3.5; b.sy = 0; p.cool = 0.5; this.e('parada', { v, p, tiro }); }
    return true;
  }
  saltoGk(p) { return this.b.y > 2 && p.vel > 1; }
  agarra(p) { const b = this.b; b.mano = p; p.mano = true; b.due = null; b.sy = b.st = 0; this.pos = p.eq; this.pase = null; if (p.st !== 'estirada') { p.st = 'mano'; p.t = 0; p.dur = 99; } p.tn = this.T; p.kh = this.dir[p.eq] > 0 ? 0 : PI; if (this.unico) this.unico.t = Math.min(this.unico.t, 0.6); this.tMano = this.T; }
  soltar(p, c) {
    if (p.st !== 'mano') return; p.k = { c }; p.dur = 0.45; p.t = 0; p.hecho = false; const d = this.dir[p.eq];
    if (c.t === 'pase' || c.t === 'hueco') { p.st = 'saque'; p.sk = 'mano'; p.kh = this.rumbo(p, c) ?? p.kh; p.k.c = { ...c, t: 'pase' }; if (hyp(c.x || 0, c.z || 0) < 0.2 && !c.a) { p.k.c.x = d; p.k.c.z = 0; } }
    else { p.st = 'kick'; this.b.mano = null; p.mano = false; const b = this.b; b.x = p.x + d * 0.5; b.z = p.z; b.y = 0.6; b.vx = p.vx = 0; b.vz = 0; b.vy = 0; b.due = p; p.kh = d > 0 ? 0 : PI; const h = Math.atan2(c.z || 0, c.x || d); p.k = { c: { t: 'centro', p: c.p, gx: p.x + d * (36 + c.p * 18), gz: lim(p.z + Math.sin(h) * 24 + this.n(6), -30, 30) }, tw: 0.05, prim: true, hecho: false }; p.sk = 'centro'; p.dur = 0.5; }
  }

  // ───── Reglamento ─────
  parar(k, eq, x, z, t = 1.3, ex = {}) {
    if (this.fase !== 'juego') return;
    this.fase = 'parado'; this.ft = t; this.sp = { k, eq, x, z, ...ex }; this.b.due = null; this.pase = null; this.amen = null; for (const p of this.todos()) { p.fj = false; p.buf = null; p.car = null; }
    if (this.unico) { return this.finPenal(false); }
    const e = this.eq[eq], suave = k === 'banda' || k === 'meta' || (k === 'falta' && !ex.cerca); this.sp.suave = suave;
    if (suave) { let m = null, mv = 999; if (k === 'meta') m = this.gkDe(eq); else for (const p of e.jug) { if (p.gk || p.st === 'caida') continue; const D = hyp(p.x - x, p.z - z) + (p.sl.r === 'DFC' ? 9 : 0) + (p.sl.r === 'DC' ? 9 : 0); if (D < mv) { mv = D; m = p; } }
      this.sp.saca = m; const d = this.dir[eq]; if (k === 'banda') { this.sp.sx = x; this.sp.sz = z + Math.sign(z) * 0.35; } else { this.sp.sx = x - d * 1.4; this.sp.sz = z; } this.ft = lim(hyp(m.x - this.sp.sx, m.z - this.sp.sz) / 7.5, t, 2.6); }
  }
  reglas(dt) {
    const b = this.b, L = C.L + C.BR, W = C.W + C.BR;
    if (this.unico) { this.unico.t -= dt; if (this.unico.t <= 0) return this.finPenal(false); }
    if (b.red || (Math.abs(b.x) > L && Math.abs(b.z) < C.GW && b.y < C.GH)) return this.golazo();
    if (b.mano) { const p = b.mano; if (!p.gk) return; const q = this.T - this.tMano; if (p.eq === this.hum) { if (q > 7) this.soltar(p, { t: 'pase', p: 0.3 }); } else if (q > 1.1 + p.d.edad % 3 * 0.3 && p.st === 'mano') { const l = this.mejorSaque(p); this.soltar(p, l ? { t: 'pase', a: l, p: 0.4 } : { t: 'centro', p: this.r() }); } return; }
    if (Math.abs(b.x) > L) {
      const s = Math.sign(b.x), def = this.dir[0] * s < 0 ? 0 : 1, u = b.ult?.eq ?? 1 - def, ti = b.tiro && b.tiro.k === b.kick;
      if (ti && Math.abs(b.z) < C.GW + 2.2 && b.y < C.GH + 1.8) this.e('uy', { p: b.tiro.p }); this.e('silbato', { v: 1 });
      if (u === def) { this.eq[1 - def].st.corner++; this.parar('corner', 1 - def, s * (C.L - 0.3), Math.sign(b.z || 1) * (C.W - 0.3), 1.5); this.e('corner', { eq: 1 - def }); } else this.parar('meta', def, s * (C.L - 5.5), Math.sign(b.z || 1) * 5.5, 1.5);
    } else if (Math.abs(b.z) > W) { this.e('silbato', { v: 1 }); this.parar('banda', 1 - (b.ult?.eq ?? 0), lim(b.x, -C.L + 1, C.L - 1), Math.sign(b.z) * C.W, 0.9); }
  }
  mejorSaque(p) { const d = this.dir[p.eq]; let m = null, mv = 0.6; for (const q of this.eq[p.eq].jug) { if (q === p) continue; const D = hyp(q.x - p.x, q.z - p.z); if (D < 8 || D > 32) continue; let ab = 9; for (const o of this.eq[1 - p.eq].jug) ab = Math.min(ab, hyp(o.x - q.x, o.z - q.z)); const v = this.linea(p, q.x, q.z, 12, 1 - p.eq) * lim(ab / 7, 0, 1) + this.n(0.1); if (v > mv) { mv = v; m = q; } } return this.r() < 0.75 ? m : null; }
  fj(p) { this.eq[p.eq].st.fj++; this.e('silbato', { v: 2 }); this.e('fj', { p }); const x = p.x, z = p.z; this.toca(p); this.parar('falta', 1 - p.eq, x, z, 1.4); }
  falta(p, o, dura, barr) {
    if (this.fase !== 'juego') return; const e = this.eq[p.eq], b = this.b; e.st.faltas++; o.st = 'caida'; o.t = 0; o.dur = barr ? 1.3 : 0.8; p.nota -= 0.12;
    const x = o.x, z = o.z, pen = this.enArea(x, z, p.eq), d = this.dir[o.eq], D = hyp(C.L - x * d, z); this.e('silbato', { v: 2 }); this.e(pen ? 'penalti' : 'falta', { p, o });
    const u = this.r(); if (u < dura * 0.1 && barr) this.tarjeta(p, 'r'); else if (u < dura) this.tarjeta(p, 'a');
    if (pen) this.parar('penalti', o.eq, d * (C.L - C.PEN), 0, 2.2, { cerca: true }); else this.parar('falta', o.eq, x, lim(z, -C.W + 0.5, C.W - 0.5), 1.8, { cerca: D < 33 && x * d > 12, D });
  }
  tarjeta(p, c) {
    const e = this.eq[p.eq]; if (c === 'a') { p.am++; e.st.am++; if (p.am > 1) c = 'aa'; } p.nota -= c === 'a' ? 0.3 : 1.5; this.e('tarjeta', { p, c });
    if (c !== 'a' && e.jug.length > 7 && !p.gk) { e.st.ro++; e.jug = e.jug.filter((q) => q !== p); e.exp.push(p); if (this.ctrl === p) this.ctrl = null; if (this.sp?.saca === p) this.sp.saca = null; } }
  golazo() {
    const b = this.b, s = Math.sign(b.x), g = this.dir[0] * s > 0 ? 0 : 1, e = this.eq[g]; if (this.unico) { b.red = true; return this.finPenal(true); }
    let a = b.tiro && this.T - b.tiro.T < 5 && b.tiro.p.eq === g ? b.tiro.p : b.ult, pp = false; if (a && a.eq !== g) { pp = true; } b.red = true; e.gol++; let as = null;
    if (a && !pp) { a.goles++; a.nota += 1; if (a.asisDe && this.T - a.tAs < 12 && a.asisDe !== a && a.asisDe.eq === g) { as = a.asisDe; as.asis++; as.nota += 0.6; } } const gk = this.gkDe(1 - g); if (gk) gk.nota -= 0.25;
    if (b.tiro && b.tiro.p === a && !b.tiro.dentro) { e.st.puerta++; b.tiro.dentro = true; }
    const reg = { p: a, min: this.minuto + 1, pp, as, pen: this.sp?.k === 'penalti' && this.T - (this.sp.Tk || -9) < 4 }; e.goles.push(reg); this.fase = 'gol'; this.ft = 6; this.golDe = { eq: g, p: a, pp }; b.due = null; this.pase = null; this.fest = { eq: pp ? null : g, p: a, x: s * (C.L - 6), z: Math.sign(b.z || this.r() - 0.5) * (C.W - 5) }; for (const p of this.todos()) { p.fj = false; p.buf = null; if (p.st === 'kick') p.st = 'run'; }
    this.e('silbato', { v: 2 }); this.e('gol', { eq: g, ...reg });
  }
  festejo(p, dt) { const f = this.fest; if (f.eq === p.eq && !p.gk) { if (p === f.p) { if (hyp(p.x - f.x, p.z - f.z) > 2) this.ir(p, f.x, f.z, 6.2); else { p.st = 'gana'; p.t = 0; p.dur = 3.5; p.vel = 0; p.sk = (p.d.edad + p.d.num) % 3; } } else { const D = hyp(p.x - f.p.x, p.z - f.p.z); if (D > 2.2 + (p.d.num % 4) * 0.4) this.ir(p, f.p.x, f.p.z, 5.6); else { p.st = 'gana'; p.t = 0; p.dur = 2.5; p.sk = p.d.num % 3; p.vel = 0; } } } else { p.vel = Math.min(p.vel, 1.2); p.spr = false; } }
  trasGol() { if (this.fase !== 'gol') return; if (this.modo !== 'partido') { this.sp = { k: 'inicio', eq: 0 }; return this.colocar(); } this.sp = { k: 'inicio', eq: 1 - this.golDe.eq, x: 0, z: 0 }; this.colocar(); }

  // ───── Balón parado ─────
  colocar() {
    const s = this.sp, b = this.b, e = this.eq[s.eq], r = this.eq[1 - s.eq], d = this.dir[s.eq]; if (this.modo === 'practica' && !s.libre) return this.practica();
    for (const p of this.todos()) { p.fj = false; p.k = null; p.buf = null; p.car = null; p.off = null; p.marca = null; p.torpe = 0; p.cool = 0; p.mano = false; p.y = 0; p.inm = 0; if (!s.suave || p === s.saca) { p.st = 'run'; p.t = 0; p.vel = 0; p.vx = p.vz = 0; } }
    b.due = null; b.mano = null; b.red = false; b.vx = b.vy = b.vz = b.sy = b.st = b.freno = 0; b.y = C.BR; b.pp = -1; b.tiro = null; this.pase = null; this.amen = null; this.pos = s.eq; b.x = s.x || 0; b.z = s.z || 0; s.t = 0; s.hecho = false; s.guia = null; b.nuevo = true;
    const pon = (p, x, z, h) => { p.x = x; p.z = z; p.h = h ?? Math.atan2(b.z - z, b.x - x); p.st = 'run'; p.vel = 0; p.vx = p.vz = 0; p.ox = x; p.oz = z; p.pensa = 0.6; }, frente = d > 0 ? 0 : PI, mejorPor = (f) => e.jug.filter((p) => !p.gk).sort((a, c) => f(c) - f(a))[0];
    if (!s.suave) this.e('corte', { k: s.k });
    if (s.k === 'inicio') {
      for (const q of this.eq) for (const p of q.jug) { const k = this.dir[q.i], A = p.gk ? -C.L + 2 : mez(-34, q.i === s.eq ? -1.5 : -10.5, p.sl.x), Z = p.sl.z * 25; pon(p, A * k, Z * k, k > 0 ? 0 : PI); }
      const c = e.jug.filter((p) => !p.gk).sort((x, y) => y.sl.x - x.sl.x || Math.abs(x.sl.z) - Math.abs(y.sl.z)); s.saca = c[0]; pon(c[0], -0.55 * d, 0.1, frente); if (c[1]) pon(c[1], -2.5 * d, 6 * (Math.sign(c[1].sl.z) || 1) * d);
      for (const p of r.jug) if (hyp(p.x, p.z) < C.R + 0.3) p.x = -this.dir[r.i] * (C.R + 0.6);
    } else if (s.k === 'banda') { const p = s.saca || this.primero(e); s.saca = p; pon(p, s.x, s.z + Math.sign(s.z) * 0.3, s.z > 0 ? -PI / 2 : PI / 2); b.mano = p; p.mano = true; p.kh = p.h; p.st = 'run'; }
    else if (s.k === 'meta') { const p = s.saca = this.gkDe(s.eq) || e.jug[0]; pon(p, s.x - d * 1.5, s.z, frente); }
    else if (s.k === 'corner') {
      s.saca = mejorPor((p) => p.s.efe + p.s.lar + (p.tiene('rosca') ? 25 : 0) - (p.sl.r === 'DC' ? 50 : 0) - (p.sl.r === 'DFC' ? 60 : 0)); const q = Math.sign(s.z), gx = d * C.L; pon(s.saca, s.x + d * 0.75, s.z + q * 0.95);
      const at = e.jug.filter((p) => p !== s.saca && !p.gk).sort((a, c) => c.s.cab + c.d.alt * 60 - a.s.cab - a.d.alt * 60), pa = [[6, 3], [8.5, -2], [11, 5], [10, -6], [13.5, 0.5], [17.5, 7], [19, -6], [36, 6], [42, -8]]; at.forEach((p, i) => { const k = pa[i] || [44, 0]; pon(p, gx - d * (k[0] + this.n(0.8)), q * k[1] + this.n(0.8)); });
      const de = r.jug.filter((p) => !p.gk).sort((a, c) => c.s.def - a.s.def), pd = [[4, 3.6], [6.5, 0.5], [7, -1.4], [9.6, 4.4], [8.8, -5], [12.4, 1.2], [16, 6], [5, -4], [18.5, -3], [36, 2]]; de.forEach((p, i) => { const k = pd[i]; pon(p, gx - d * k[0], q * k[1]); }); const g = this.gkDe(r.i); if (g) pon(g, gx - d * 0.9, q * -0.4);
    } else if (s.k === 'penalti') {
      s.saca = s.tira || mejorPor((p) => p.s.tir + p.s.tec * 0.4 + (p.tiene('frio') ? 20 : 0)); s.Tk = this.T; const gx = d * C.L; b.x = s.x = gx - d * C.PEN; b.z = s.z = 0; pon(s.saca, b.x - d * 3, d * (s.saca.d.zurdo ? -0.9 : 0.9) * 1);
      let i = 0; for (const q of [e, r]) for (const p of q.jug) { if (p === s.saca || (p.gk && q === r)) continue; if (s.tanda) pon(p, (q === e ? -1 : 1) * (1 + (i++ % 11) * 0.8) * 1, this.n(0.3), d > 0 ? 0 : PI); else if (p.gk) pon(p, -gx + d * 6, 0); else { const a = -0.95 + ((i++ % 20) / 19) * 1.9; pon(p, gx - d * (C.PEN + Math.cos(a) * 10.6), Math.sin(a) * 13 + this.n(0.4)); } }
      const g = this.gkDe(r.i); pon(g, gx - d * 0.15, 0, d > 0 ? PI : 0);
    } else if (s.k === 'falta') {
      const gx = d * C.L, D = hyp(gx - s.x, s.z);
      if (s.cerca) {
        s.saca = mejorPor((p) => p.s.efe + p.s.tir + (p.tiene('rosca') ? 26 : 0) + (p.tiene('lejano') ? 8 : 0)); const a = Math.atan2(-s.z, gx - s.x); pon(s.saca, s.x - Math.cos(a) * 2.6 - Math.sin(a) * (s.saca.d.zurdo ? -1 : 1) * -0.9, s.z - Math.sin(a) * 2.6 + Math.cos(a) * (s.saca.d.zurdo ? -1 : 1) * -0.9, a);
        const nb = D < 24 ? 4 : 3, palo = Math.sign(s.z || 1) * 1.9, aw = Math.atan2(palo - s.z, gx - s.x), de = r.jug.filter((p) => !p.gk).sort((x, y) => y.d.alt - x.d.alt); de.slice(0, nb).forEach((p, i) => { const w = (i - (nb - 1) / 2) * 0.62; pon(p, s.x + Math.cos(aw) * C.R - Math.sin(aw) * w, s.z + Math.sin(aw) * C.R + Math.cos(aw) * w); p.barrera = true; });
        const at = e.jug.filter((p) => p !== s.saca && !p.gk).sort((x, y) => y.s.cab - x.s.cab), lx = Math.min(C.L - 9, Math.max(C.L - 18, s.x * d + 4)); at.forEach((p, i) => { if (i < 6) pon(p, d * (lx - 0.6 - this.r() * 1.5), -7 + i * 3.1 + (s.z > 0 ? -2 : 2)); else pon(p, d * (s.x * d - 12 - i), (i - 7.5) * 14); }); de.slice(nb).forEach((p, i) => pon(p, d * (lx + 0.5), -8 + i * 3.1 + (s.z > 0 ? -2 : 2))); const g = this.gkDe(r.i); if (g) pon(g, gx - d * 0.8, -Math.sign(s.z || 1) * 0.9);
      } else { const p = s.saca || this.primero(e); s.saca = p; pon(p, s.x - d * 1.3, s.z, frente); }
    }
    for (const p of r.jug) if (s.k !== 'penalti' && s.k !== 'inicio' && !p.gk) { const D = hyp(p.x - b.x, p.z - b.z), m = s.k === 'banda' ? 2 : 9.2; if (D < m && !p.barrera) { const g = this.gol(p.eq), a = Math.atan2(g.z - b.z, g.x - b.x); if (s.k === 'corner') continue; p.x = b.x + Math.cos(a) * m; p.z = b.z + Math.sin(a) * m; } }
    for (const p of this.todos()) p.barrera = p.barrera && s.k === 'falta';
    this.fase = 'listo'; s.esp = { inicio: 0.7, banda: 0.5, meta: 0.9, corner: 1.1, falta: s.cerca ? 1.4 : 0.6, penalti: 1.5 }[s.k] + this.r() * 0.6; this.e('listo', { k: s.k, eq: s.eq });
  }
  espera(dt) {
    const s = this.sp, p = s.saca; s.t += dt; if (!p) return this.colocar(); if (p.st === 'kick' || p.st === 'saque') return;
    const hum = s.eq === this.hum && this.modo !== 'demo'; if (hum && s.t < (s.k === 'inicio' ? 12 : 15)) return; if (s.t < s.esp) return;
    const r = this.r, d = this.dir[s.eq], e = this.eq[s.eq]; let c;
    const corto = () => { let m = null, mv = -9; for (const q of e.jug) { if (q === p || q.gk) continue; const D = hyp(q.x - this.b.x, q.z - this.b.z); if (D < 3 || D > 28) continue; let ab = 9; for (const o of this.eq[1 - s.eq].jug) ab = Math.min(ab, hyp(o.x - q.x, o.z - q.z)); const v = this.linea(this.b, q.x, q.z, 12, 1 - s.eq) * 3 + ab * 0.25 + (q.x - p.x) * d * 0.03 + this.n(0.5) - D * 0.03; if (v > mv) { mv = v; m = q; } } return m; };
    if (s.k === 'penalti') c = { t: 'tiro', p: 0.3 + r() * 0.35, az: (r() < 0.5 ? -1 : 1) * (1.6 + r() * 1.6), m: '' }; else if (s.k === 'corner') c = { t: 'centro', p: 0.2 + r() * 0.7, area: true, m: '' };
    else if (s.k === 'falta' && s.cerca) { const D = hyp(d * C.L - s.x, s.z); c = D < 30 && Math.abs(s.z) < 17 ? { t: 'tiro', p: 0.42 + r() * 0.26, az: Math.sign(s.z || 1) * (r() < 0.65 ? 1 : -1) * (2 + r()), m: '' } : { t: 'centro', p: 0.3 + r() * 0.6, area: true, m: '' }; }
    else if (s.k === 'meta') { const m = r() < 0.45 ? corto() : null; c = m ? { t: 'pase', a: m, p: 0.4 } : { t: 'centro', p: 0.8, gx: s.x + d * (38 + r() * 16), gz: this.n(22) }; } else { const m = corto() || e.jug.find((q) => q !== p); c = { t: 'pase', a: m, p: 0.3 }; }
    this.sacar(p, c);
  }
  sacar(p, c) {
    const s = this.sp, b = this.b, d = this.dir[p.eq]; if (p.st === 'kick' || p.st === 'saque') return;
    if (s.k === 'banda') { const m = c.a || (c.x || c.z ? this.destino(p, { ...c, p: c.p * 0.6 }) : null); p.st = 'saque'; p.sk = 'banda'; p.t = 0; p.dur = 0.55; p.hecho = false; p.k = { c: { ...c, t: 'pase', a: m || c.a } }; p.kh = m ? Math.atan2(m.z - p.z, m.x - p.x) : p.h; return; }
    if (c.t === 'tiro' && (s.k === 'inicio' || s.k === 'meta')) c = { ...c, t: 'centro' }; if (s.k === 'penalti') c = { ...c, t: 'tiro' }; if (s.k === 'corner' && (c.t === 'tiro' || c.t === 'hueco')) c = { ...c, t: 'centro' };
    if (s.k === 'penalti') { const hum = p.eq === this.hum; if (hum && c.az == null) c.az = Math.abs(c.z || 0) > 0.15 ? c.z * 3.3 : 0; }
    const a = this.rumbo(p, c) ?? p.h, tw = s.k === 'inicio' ? 0.12 : s.k === 'penalti' ? 0.62 : 0.4; p.st = 'kick'; p.t = 0; p.sk = c.t; p.pie = p.d.zurdo ? -1 : 1; p.kh = a; p.k = { c, tw, hecho: false, run: { x: p.x, z: p.z, tx: b.x - Math.cos(a) * 0.5, tz: b.z - Math.sin(a) * 0.5 } }; p.dur = tw + 0.4; s.Tk = this.T;
    if (s.k === 'penalti') this.penalGk(c, tw);
  }
  penalGk(c, tw) { // el portero elige lado
    const g = this.gkDe(1 - this.sp.eq); if (!g) return; const hum = g.eq === this.hum && this.modo !== 'demo'; let l; if (hum) this.sp.elige = true; else { const lee = 0.36 + (g.s.por - 70) * 0.006 + (g.tiene('gato') ? 0.1 : 0); l = this.r() < lee ? Math.sign(c.az || 0) : this.r() < 0.18 ? 0 : -Math.sign(c.az || 1); } this.sp.lado = l; this.sp.tG = tw - 0.02;
  }
  pensarSaque(p, dt) {
    const s = this.sp, b = this.b; if (p === s.saca) { p.vel = 0; return; }
    if (s.k === 'penalti') { p.vel = 0; if (p.gk && p.eq !== s.eq && s.saca.st === 'kick') { s.tG -= dt; if (s.tG <= 0) { let l = s.lado; if (s.elige) { const i = this.inp; l = i.m > 0.3 && Math.abs(i.z) > 0.3 ? Math.sign(i.z) : 0; } if (l) { const y = 0.5 + this.r() * 1.1; p.st = 'estirada'; p.t = 0; p.hecho = false; p.dur = 0.85; const al = 2.0 + (p.s.por - 70) * 0.012; p.dv = { z0: p.z, z1: p.z + l * (al - 0.35), t: 0.44, y, mz: p.z + l * (al + 0.55) }; p.hy = y; p.lado = l * this.dir[p.eq]; } else { p.st = 'levanta'; p.t = 0.2; p.dur = 0.8; } s.tG = 9; } } return; }
    if (s.k === 'corner' || (s.k === 'falta' && s.cerca)) { if (p.barrera || p.gk) { p.vel = 0; return; } if (s.t > 0.8 && this.r() < dt * 0.7) { p.ox += this.n(1.6); p.oz += this.n(1.6); } this.ir(p, p.ox, p.oz, 2.6, 1); if (hyp(p.ox - p.x, p.oz - p.z) < 0.4) p.vel = 0; return; }
    if (s.k === 'inicio') { p.vel = 0; return; } if (p.gk) return this.portero(p, dt); this.posicional(p, dt); if (p.eq !== s.eq) { const m = s.k === 'banda' ? 2.5 : 9.3, D = hyp(p.x - b.x, p.z - b.z); if (D < m) { p.dx = (p.x - b.x) / D; p.dz = (p.z - b.z) / D; p.vel = 3; } else if (hyp(p.x + p.dx * 0.6 - b.x, p.z + p.dz * 0.6 - b.z) < m) p.vel = 0; if (s.k === 'meta' && this.enArea(p.x, p.z, s.eq)) { p.dx = this.dir[s.eq]; p.dz = 0; p.vel = 4; } }
  }

  // ───── Tanda ─────
  empezarTanda() { this.tanda = { m: [[], []], tur: this.r() < 0.5 ? 0 : 1, ord: this.eq.map((e) => e.jug.filter((p) => !p.gk).sort((a, b) => b.s.tir + (b.tiene('frio') ? 20 : 0) - a.s.tir - (a.tiene('frio') ? 20 : 0))) }; this.tanda.ini = this.tanda.tur; this.e('tanda'); this.sigPenal(); }
  sigPenal() { const t = this.tanda, i = t.tur; this.dir = i === 0 ? [1, -1] : [-1, 1]; const o = t.ord[i]; this.sp = { k: 'penalti', eq: i, x: 0, z: 0, tanda: true, tira: o[t.m[i].length % o.length] }; this.unico = null; this.colocar(); this.unico = { t: 4 }; }
  finPenal(g) {
    const t = this.tanda, u = this.unico; if (!u || u.fin) return; u.fin = true; const i = t.tur; t.m[i].push(g); this.e(g ? 'penGol' : 'penFallo', { eq: i, p: this.sp.saca }); const [a, b] = t.m.map((m) => m.filter(Boolean).length), [na, nb] = t.m.map((m) => m.length); let fin = false; if (na <= 5 && nb <= 5) { if (a > b + (5 - nb) || b > a + (5 - na)) fin = true; } else if (na === nb && a !== b) fin = true; if (na === 5 && nb === 5 && a !== b) fin = true; this.fase = 'parado'; this.ft = 99; t.tur = 1 - i; this.pTanda = { t: 2.1, fin }; }
  pasoTanda(dt) { const q = this.pTanda; if (!q) return; q.t -= dt; if (q.t > 0) return; this.pTanda = null; if (q.fin) { const [a, b] = this.tanda.m.map((m) => m.filter(Boolean).length); this.tanda.gana = a > b ? 0 : 1; this.fase = 'fin'; this.unico = null; this.e('fin'); } else this.sigPenal(); }

  // ───── Entrenamiento ─────
  practica() {
    const q = this.o.ejercicio || 'libre'; this.usoPr = (this.usoPr || 0) + 1; this.dir = [1, -1]; this.unico = null;
    if (q === 'falta') { const a = this.n(1.1), D = 19 + this.r() * 9; this.sp = { k: 'falta', eq: 0, x: C.L - Math.cos(a) * D, z: lim(Math.sin(a) * D, -20, 20), cerca: true, libre: true }; } else if (q === 'penalti') this.sp = { k: 'penalti', eq: 0, x: 0, z: 0, cerca: true, libre: true }; else if (q === 'corner') this.sp = { k: 'corner', eq: 0, x: C.L - 0.3, z: (this.r() < 0.5 ? -1 : 1) * (C.W - 0.3), libre: true }; else { this.sp = { k: 'falta', eq: 0, x: 8 + this.r() * 10, z: this.n(16), libre: true }; }
    this.colocar();
  }
  // Cambios y táctica
  sustituir(i, dentro, k) { const e = this.eq[i], p = e.jug.find((q) => q.pk === dentro); if (!p || e.camb >= 5 || this.usados[i].has(k)) return false; const q = new Jug(e.d.plantilla[k], i, p.sl, e.formas[k]); q.pk = k; for (const a of ['x', 'z', 'h', 'ox', 'oz']) q[a] = p[a]; e.jug[e.jug.indexOf(p)] = q; e.exp.push(p); p.salio = true; e.camb++; this.usados[i].add(k); const b = this.b; if (b.due === p) b.due = q; if (b.mano === p) { b.mano = q; q.st = 'mano'; q.dur = 99; q.mano = true; } if (this.sp?.saca === p) this.sp.saca = q; if (this.ctrl === p) this.ctrl = q; if (this.pase?.a === p) this.pase.a = q; if (b.ult === p) b.ult = q; this.e('sustitucion', { sale: p, entra: q }); return true; }
  formar(i, f) { const e = this.eq[i], sl = FORMACIONES[f], js = e.jug.slice(), li = sl.map((s, n) => n); e.form = f; const orden = (a) => LINEA[a.r] * 10 + a.x; const gk = js.find((p) => p.gk); if (gk) gk.sl = sl[0]; const c = js.filter((p) => p !== gk), hs = li.slice(1).sort((a, b) => orden(sl[a]) - orden(sl[b])); // reparte por afinidad
    const libres = new Set(hs); for (const p of c.sort((a, b) => LINEA[a.d.rol] - LINEA[b.d.rol])) { let m = -1, mv = 99; for (const s of libres) { const v = (sl[s].r === p.d.rol ? 0 : 1) + Math.abs(LINEA[sl[s].r] - LINEA[p.d.rol]) * 3 + Math.abs(sl[s].z - p.sl.z); if (v < mv) { mv = v; m = s; } } p.sl = sl[m]; libres.delete(m); p.off = null; p.car = null; } }
  cpuBanquillo(i) { const e = this.eq[i]; if (e.camb >= 5 || this.modo !== 'partido') return; const can = e.jug.filter((p) => !p.gk && p.sta < 0.4).sort((a, b) => a.sta - b.sta)[0]; if (can) { let m = -1, mv = -1; e.d.plantilla.forEach((j, k) => { if (this.usados[i].has(k) || j.baja > 0 || (j.rol === 'POR')) return; const v = 10 - Math.abs(LINEA[j.rol] - LINEA[can.sl.r]) * 4 + (j.rol === can.sl.r ? 3 : 0); if (v > mv) { mv = v; m = k; } }); if (m >= 0) this.sustituir(i, can.pk, m); } const df = e.gol - this.eq[1 - i].gol, mi = this.minuto; e.ment = lim((e.d.ment || 0) + (mi > 70 ? (df < 0 ? 2 : df > 0 ? -1 : 0) : mi > 50 && df < 0 ? 1 : 0), -2, 2); }
}
