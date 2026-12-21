// Entrada: stick táctil flotante, cinco botones que cambian según ataques o defiendas, teclado y mando.
export const BOT = [
  { k: 'pase', at: 'Pase', de: 'Presión', x: 122, y: 20, s: 72 },
  { k: 'tiro', at: 'Tiro', de: 'Entrada', x: 26, y: 58, s: 80 },
  { k: 'hueco', at: 'Hueco', de: 'Portero', x: 112, y: 106, s: 66 },
  { k: 'centro', at: 'Centro', de: 'Ayuda', x: 206, y: 42, s: 62 },
  { k: 'regate', at: 'Regate', de: 'Cambio', x: 28, y: 152, s: 58 },
];
const DUR = { pase: 0.55, tiro: 0.8, centro: 0.8, hueco: 0.65 };
const TEC = { KeyJ: 'pase', KeyK: 'tiro', KeyL: 'centro', KeyI: 'hueco', Space: 'regate' };

export class Mandos {
  constructor(raiz, app) {
    this.app = app; this.raiz = raiz; this.pal = null; this.v = { x: 0, y: 0, m: 0, spr: false }; this.bt = {}; this.tec = new Set(); this.pad = {}; this.tactil = matchMedia('(pointer:coarse)').matches; this.at = true; this.esc = 1;
    raiz.innerHTML = `<div class="palanca"><i></i><b></b></div>` + BOT.map((b) => `<button class="bot b-${b.k}" data-k="${b.k}" aria-label="${b.at}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><circle class="car" cx="50" cy="50" r="46" pathLength="100"/></svg><span>${b.at}</span><em></em></button>`).join('');
    this.dp = raiz.querySelector('.palanca'); this.db = {}; raiz.querySelectorAll('.bot').forEach((e) => (this.db[e.dataset.k] = e)); this.colocar();
    raiz.addEventListener('pointerdown', (e) => this.baja(e)); raiz.addEventListener('pointermove', (e) => this.mueve(e)); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) raiz.addEventListener(t, (e) => this.sube(e)); raiz.addEventListener('contextmenu', (e) => e.preventDefault());
    for (const t of ['touchstart', 'touchmove']) raiz.addEventListener(t, (e) => e.cancelable && e.preventDefault(), { passive: false });
    addEventListener('keydown', (e) => { if (!app.jugando() || e.repeat) return; if (TEC[e.code] || /^Arrow|^Key[WASD]$|Shift/.test(e.code)) { e.preventDefault(); this.vio(false); } if (TEC[e.code]) this.pulsa(TEC[e.code]); else this.tec.add(e.code); });
    addEventListener('keyup', (e) => { if (TEC[e.code]) this.suelta(TEC[e.code]); else this.tec.delete(e.code); }); addEventListener('blur', () => this.limpiar());
  }
  colocar() { const e = (this.esc = this.app.aj.tam || 1); for (const b of BOT) { const d = this.db[b.k].style; d.width = d.height = `calc(var(--u) * ${b.s * e})`; d.right = `calc(var(--u) * ${b.x * e} + var(--sr))`; d.bottom = `calc(var(--u) * ${b.y * e} + var(--sb))`; } }
  vio(t) { if (this.tactil !== t) { this.tactil = t; this.app.entrada?.(t); } }
  limpiar() { this.pal = null; this.v = { x: 0, y: 0, m: 0, spr: false }; this.bt = {}; this.tec.clear(); this.dp.classList.remove('on'); for (const k in this.db) { this.db[k].classList.remove('on'); this.db[k].style.setProperty('--p', 0); } }
  baja(e) {
    if (!this.app.jugando()) { this.app.toque?.(); return; } if (e.pointerType !== 'mouse') this.vio(true); this.app.toque?.(); const [x, y] = this.app.punto(e), b = e.target.closest?.('.bot') || this.cerca(x, y); try { this.raiz.setPointerCapture(e.pointerId); } catch {}
    if (b) { const k = b.dataset.k; if (this.bt[k]) return; this.pulsa(k, e.pointerId, x, y); } else if (x < this.app.W * 0.52 && !this.pal) { const u = this.app.u; const m = 62 * u; this.pal = { id: e.pointerId, x: Math.max(m, x), y: Math.min(this.app.H - m * 0.8, y) }; this.dp.style.transform = `translate(${this.pal.x}px,${this.pal.y}px)`; this.dp.classList.add('on'); this.mueve(e); }
  }
  cerca(x, y) { let m = null, mv = 1.32; for (const b of BOT) { const r = this.db[b.k], u = this.app.u * this.esc, cx = this.app.W - (b.x + b.s / 2) * u - this.app.sr, cy = this.app.H - (b.y + b.s / 2) * u - this.app.sb, d = Math.hypot(x - cx, y - cy) / ((b.s / 2) * u); if (d < mv) { mv = d; m = r; } } return m; }
  mueve(e) {
    const [x, y] = this.app.punto(e); if (this.pal && this.pal.id === e.pointerId) { const p = this.pal, R = 50 * this.app.u; let dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d > R * 1.75) { const k = d - R * 1.75; p.x += (dx / d) * k; p.y += (dy / d) * k; dx = x - p.x; dy = y - p.y; d = R * 1.75; this.dp.style.transform = `translate(${p.x}px,${p.y}px)`; } const m = Math.min(1, d / R); this.v = { x: d ? dx / d : 0, y: d ? dy / d : 0, m: m < 0.16 ? 0 : m, spr: d > R * 1.22 }; const q = Math.min(d, R * 1.35) / (d || 1); this.dp.lastElementChild.style.transform = `translate(${dx * q}px,${dy * q}px)`; this.dp.classList.toggle('spr', this.v.spr); return; }
    for (const k in this.bt) { const b = this.bt[k]; if (b.id === e.pointerId) { const dy = y - b.y, u = this.app.u; b.mod = b.at && k !== 'pase' && k !== 'regate' && k !== 'centro' ? (dy < -30 * u ? 'alto' : dy > 26 * u && k === 'tiro' ? 'colocado' : '') : ''; this.db[k].lastElementChild.textContent = b.mod === 'alto' ? (k === 'tiro' ? 'Vaselina' : 'Por alto') : b.mod ? 'Colocado' : ''; } }
  }
  sube(e) { if (this.pal && this.pal.id === e.pointerId) { this.pal = null; this.v = { x: 0, y: 0, m: 0, spr: false }; this.dp.classList.remove('on', 'spr'); this.dp.lastElementChild.style.transform = ''; } for (const k in this.bt) if (this.bt[k].id === e.pointerId) this.suelta(k); }
  pulsa(k, id = 'k', x = 0, y = 0) { if (this.bt[k]) return; const at = this.at; this.bt[k] = { id, x, y, t: performance.now(), at, mod: '' }; this.db[k].classList.add('on'); this.app.vibra(6); if (!at) { if (k === 'tiro') this.app.cmd({ t: 'entrada' }); if (k === 'regate') this.app.cmd({ t: 'cambio' }); } else if (k === 'regate') { const v = this.leer(); this.app.cmd({ t: 'regate', x: v.x, z: v.z }); } }
  suelta(k, tope) { const b = this.bt[k]; if (!b) return; if (!tope) delete this.bt[k]; this.db[k].classList.remove('on'); this.db[k].style.setProperty('--p', 0); this.db[k].lastElementChild.textContent = ''; if (b.at && DUR[k] && !b.ya) { const p = tope ? 1 : this.pot(k, b), v = this.leer(); let mod = b.mod; if (b.id !== 'k' ? false : this.tec.has('KeyU') || this.pad.lb) mod = 'alto'; this.app.cmd({ t: k, p, m: mod, x: v.x, z: v.z }); b.ya = true; this.app.vibra(p > 0.6 ? 18 : 9); } }
  pot(k, b) { return Math.min(1, Math.max(0.14, (performance.now() - b.t) / 1000 / DUR[k])); }
  // Lee el stick en coordenadas de campo según la cámara
  leer() { const v = this.v, y = this.app.yaw(); if (!v.m) return { x: 0, z: 0, m: 0, spr: false }; const f = -v.y, r = v.x; return { x: Math.cos(y) * f - Math.sin(y) * r, z: Math.sin(y) * f + Math.cos(y) * r, m: v.m, spr: v.spr }; }
  paso(at) {
    if (this.at !== at) { this.at = at; this.raiz.classList.toggle('def', !at); for (const b of BOT) this.db[b.k].querySelector('span').textContent = at ? b.at : b.de; } this.mando();
    if (!this.pal) { const t = this.tec; let x = (t.has('ArrowRight') || t.has('KeyD') ? 1 : 0) - (t.has('ArrowLeft') || t.has('KeyA') ? 1 : 0), y = (t.has('ArrowDown') || t.has('KeyS') ? 1 : 0) - (t.has('ArrowUp') || t.has('KeyW') ? 1 : 0); let m = Math.hypot(x, y), s = t.has('ShiftLeft') || t.has('ShiftRight'); if (!m && this.pad.m) { x = this.pad.x; y = this.pad.y; m = Math.hypot(x, y); s = this.pad.rb; } this.v = m ? { x: x / m, y: y / m, m: Math.min(1, m), spr: s } : { x: 0, y: 0, m: 0, spr: false }; }
    let car = 0, ck = ''; for (const k in this.bt) { const b = this.bt[k]; if (b.at && DUR[k] && !b.ya) { const p = this.pot(k, b); this.db[k].style.setProperty('--p', p * 100); car = p; ck = k; if (p >= 1 && k !== 'pase' && k !== 'hueco') this.suelta(k, true); } } this.carga = car; this.ck = ck;
    const v = this.leer(), h = (k) => this.bt[k] && !this.bt[k].at; return { ...v, presion: !!h('pase'), ayuda: !!h('centro'), portero: !!h('hueco') };
  }
  mando() { // Gamepad estándar
    const g = navigator.getGamepads?.()[0]; if (!g) { this.pad = {}; return; } const a = this.pad, B = (i) => g.buttons[i]?.pressed, n = { x: g.axes[0], y: g.axes[1], rb: B(5) || B(7), lb: B(4) }; n.m = Math.hypot(n.x, n.y) > 0.22; for (const [i, k] of [[0, 'pase'], [2, 'tiro'], [1, 'centro'], [3, 'hueco'], [6, 'regate']]) { n[k] = B(i); if (n[k] && !a[k]) { this.vio(false); this.pulsa(k); } if (!n[k] && a[k]) this.suelta(k); } n.st = B(9); if (n.st && !a.st) this.app.pausar(); this.pad = n; }
}
