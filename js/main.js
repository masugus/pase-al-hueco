// Arranque, bucle, pantalla y flujo entre menús y partidos.
import { crearEquipos, elegirKits, sortearForma, valoracion, azar, lim, mez, autoOnce, lum } from './datos.js';
import { Partido } from './sim.js';
import { Escena } from './escena.js';
import { Mandos } from './mandos.js';
import { Sonido } from './sonido.js';
import { UI, esc, camisa, MENT } from './ui.js';
import * as M from './modos.js';

const $ = (s) => document.querySelector(s), el = {};
for (const k of ['app', 'lienzo', 'hud', 'mandos', 'cartel', 'repe', 'telon', 'texto', 'radar', 'tanda', 'm-a', 'm-b', 'm-g', 'm-t', 'ch-yo', 'ch-el', 't-ment', 'b-pausa', 'b-ment']) el[k] = $('#' + k);
const pon = (e, t) => { if (e._t !== t) { e._t = t; e.textContent = t; } };

class App {
  constructor() {
    this.g = M.Guardado.leer(); this.aj = { dif: 2, min: 6, clima: 'despejado', hora: 'noche', vista: 'tele', vol: 0.7, mus: true, voz: true, vib: true, fino: !matchMedia('(pointer:coarse)').matches, tam: 1, visto: false, ...(this.g.aj || {}) };
    this.eqs = crearEquipos(); this.por = (id) => this.eqs.find((e) => e.id === id); this.estado = 'menu'; this.dpr = Math.min(devicePixelRatio || 1, this.aj.fino ? 2 : 1.6); this.fsOk = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen) && document.fullscreenEnabled !== false;
    this.son = new Sonido(this.aj); this.m = new Mandos(el.mandos, this); this.es = new Escena(el.lienzo, this.aj.fino ? 1 : 0.8); this.ui = new UI(this); this.medir(); this.buf = []; this.acu = 0; this.ult = 0; this.lento = 0;
    addEventListener('resize', () => this.medir()); addEventListener('orientationchange', () => setTimeout(() => this.medir(), 250)); document.addEventListener('fullscreenchange', () => setTimeout(() => this.medir(), 60)); visualViewport?.addEventListener('resize', () => this.medir());
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (this.estado === 'partido') this.pausar(); this.son.x?.suspend?.(); } else if (this.son.x) this.son.x.resume().catch(() => {}); });
    addEventListener('pointerdown', () => { this.son.activar(); if (this.estado === 'menu') this.son.musica(true); }, { capture: true }); addEventListener('keydown', (e) => { this.son.activar(); if (e.code === 'Escape' || e.code === 'KeyP') { if (this.estado === 'partido') this.pausar(); else if (this.estado === 'pausa' && this.ui.p === 'pausa') this.seguir(); } else if (this.estado === 'repe') this.finRepe(); });
    for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault()); el['b-pausa'].onclick = () => this.pausar(); el['b-ment'].onclick = () => { const e = this.par?.eq[this.par.hum]; if (e) { e.ment = e.ment >= 2 ? -2 : e.ment + 1; pon(el['t-ment'], MENT[e.ment + 2]); this.son.clic(); } }; el.repe.onclick = () => this.finRepe();
    this.entrada(this.m.tactil); document.fonts?.load?.('900 40px "Sofia Sans Extra Condensed"').then(() => { this.es.pintaVallas(); }).catch(() => {}); this.demo(); this.ui.ver('inicio'); M.Guardado.nube(() => { this.g = M.Guardado.d; Object.assign(this.aj, this.g.aj || {}); if (this.ui.p === 'inicio') this.ui.re(); }); requestAnimationFrame((t) => this.bucle(t));
  }
  // ───── Pantalla ─────
  medir() {
    const w = innerWidth, h = innerHeight, tac = matchMedia('(pointer:coarse)').matches; this.gira = tac && h > w * 1.05; this.W = this.gira ? h : w; this.H = this.gira ? w : h; const s = getComputedStyle(document.documentElement), a = el.app.style; a.width = this.W + 'px'; a.height = this.H + 'px'; a.transform = this.gira ? `translateX(${w}px) rotate(90deg)` : 'none'; this.u = lim(Math.min(this.W / 800, this.H / 375), 0.62, 2.2); if (this.W / this.H < 1.3) this.u = lim(this.W / 800, 0.55, 1.6);
    const e = this.sonda || (this.sonda = document.body.appendChild(Object.assign(document.createElement('div'), { style: 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)' }))), c = getComputedStyle(e), [t, r, b, l] = ['Top', 'Right', 'Bottom', 'Left'].map((k) => parseFloat(c['padding' + k]) || 0); const q = this.gira ? { sl: t, st: r, sr: b, sb: l } : { sl: l, st: t, sr: r, sb: b }; this.sr = q.sr; this.sb = q.sb; for (const k in q) a.setProperty('--' + k, q[k] + 'px'); a.setProperty('--u', this.u + 'px'); a.setProperty('--h', this.H + 'px'); this.es.tam(this.W, this.H, this.dpr); this.m.limpiar();
  }
  punto(e) { return this.gira ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY]; }
  completa(tog) { const d = document, r = d.documentElement; try { if (d.fullscreenElement || d.webkitFullscreenElement) { if (tog) (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; } if (!tog && !this.m.tactil) return; const p = (r.requestFullscreen || r.webkitRequestFullscreen)?.call(r, { navigationUI: 'hide' }); p?.then?.(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {}); } catch {} }
  entrada(t) { document.body.classList.toggle('teclas', !t); }
  vibra(n) { if (this.aj.vib) try { navigator.vibrate?.(n); } catch {} }
  yaw() { return this.es.yaw(); }
  jugando() { return this.estado === 'partido'; }
  toque() {}
  cmd(c) { if (this.estado === 'partido') this.par.cmd(c); }
  ajusta(k, v) { this.aj[k] = v; M.Guardado.poner('aj', this.aj); if (k === 'vol') this.son.vol(); if (k === 'mus') this.son.musica(this.estado === 'menu'); if (k === 'tam') this.m.colocar(); if (k === 'vista') this.es.vista = v; if (k === 'fino') { this.dpr = Math.min(devicePixelRatio || 1, v ? 2 : 1.4); this.medir(); } if (k === 'voz' && !v) try { speechSynthesis.cancel(); } catch {} }

  // ───── Flujo ─────
  demo() { const r = azar(Date.now()), a = this.eqs[(r() * 8) | 0], b = this.eqs[8 + ((r() * 8) | 0)]; this.montar({ equipos: [a, b], minutos: 14, dif: 4, clima: 'despejado', humano: -1, modo: 'partido' }, ['noche', 'tarde', 'dia'][(r() * 3) | 0]); this.es.modo = 'demo'; this.demoTxt = `En el campo: ${a.nombre} y ${b.nombre}`; for (let i = 0; i < 420; i++) { this.par.step(1 / 60); this.par.ev.length = 0; } }
  montar(o, hora) { this.par = new Partido(o); this.kits = elegirKits(...o.equipos); this.es.vista = this.aj.vista; this.es.ambiente(hora || this.aj.hora, o.clima); this.es.equipos(this.par, this.kits); this.buf = []; this.acu = 0; this.emo = 0.15; this.relato = 0; this.es.trasSaque = 0; this.es.camara(this.par, 0.016, true); }
  volverMenu() { if (this.par?.hum >= 0) { this.enc = null; this.demo(); } this.estado = 'menu'; this.ver(false); this.son.musica(true); this.son.grada(true, 0.02); this.ui.ver('inicio'); }
  ver(j) { el.hud.hidden = el.mandos.hidden = !j; if (!j) { el.cartel.hidden = el.repe.hidden = true; this.m.limpiar(); } }
  preparar(enc, dir) { // vestuario antes de jugar
    this.enc = enc; const r = azar(Date.now()), eq = [enc.a, enc.b].map((e, i) => (i === enc.humano && enc.tipo !== 'club' ? { ...e, once: (e.once || autoOnce(e)).slice() } : e)); if (dir && enc.eqs) eq.splice(0, 2, ...enc.eqs); enc.eqs = eq; enc.formas = eq.map((e) => sortearForma(e, r)); const riv = 1 - enc.humano; if (!(enc.tipo === 'club' && riv === enc.humano)) eq[riv] = { ...eq[riv], once: autoOnce(eq[riv], eq[riv].form, enc.formas[riv]) }; const kits = elegirKits(...eq), mio = eq[enc.humano];
    this.ui.sel = null; this.ui.ver('tactica', { eq: mio, formas: enc.formas[enc.humano], kit: kits[enc.humano], fin: (ok) => { if (enc.tipo === 'club') { const c = this.g.club; c.once = mio.once; c.form = mio.form; c.ment = mio.ment; M.Guardado.poner('club', c); } else { const o = this.eqs.find((e) => e.id === mio.id); o.once = mio.once.slice(); o.form = mio.form; o.ment = mio.ment; } if (!ok) return enc.tipo === 'rapido' ? this.ui.ver('partido') : this.ui.ver(enc.tipo); if (!this.aj.visto) return this.ui.ver('ayuda', { fin: () => this.arrancar() }); this.arrancar(); } });
  }
  arrancar() {
    const e = this.enc, r = azar(Date.now()), clima = e.tipo === 'rapido' ? this.aj.clima : ['despejado', 'despejado', 'despejado', 'lluvia', 'nieve'][(r() * 5) | 0], hora = e.tipo === 'rapido' ? this.aj.hora : ['noche', 'tarde', 'dia'][(r() * 3) | 0]; this.telon(() => { this.montar({ equipos: e.eqs, formas: e.formas, minutos: this.aj.min, dif: this.aj.dif, clima, humano: e.humano, elim: !!e.elim, modo: 'partido' }, hora); this.es.modo = 'partido'; this.ui.cerrar(); this.jugar(); this.cartel(`<div class="previa"><div>${camisa(this.kits[0])}</div><div><h2>${esc(e.eqs[0].nombre)}</h2><p>contra</p><h2>${esc(e.eqs[1].nombre)}</h2></div><div>${camisa(this.kits[1])}</div></div>`, 2.4); this.son.decir(`${e.eqs[0].nombre} contra ${e.eqs[1].nombre}. ¡Que ruede el balón!`, true); }); }
  entrenar(q, a, b) { this.enc = { tipo: 'entreno', q, a, b }; this.telon(() => { this.montar({ equipos: [a, b], minutos: 90, dif: this.aj.dif, clima: this.aj.clima, humano: 0, modo: 'practica', ejercicio: q }); this.es.modo = 'partido'; this.ui.cerrar(); this.jugar(); this.decir(q === 'penalti' ? 'Stick a un lado y mantén Tiro' : q === 'falta' ? 'El stick mueve la mira; mantén Tiro' : 'Toca pausa para salir'); }); }
  jugar() { this.estado = 'partido'; this.ver(true); this.son.musica(false); const m = this.par; [0, 1].forEach((i) => { const e = el[i ? 'm-b' : 'm-a']; e.textContent = m.eq[i].d.sig; e.style.setProperty('--k', this.kits[i].a); e.style.setProperty('--k2', this.kits[i].b); }); pon(el['t-ment'], MENT[m.eq[m.hum].ment + 2]); el['b-ment'].hidden = el['m-t'].hidden = m.modo !== 'partido'; el['m-t'].hidden ||= !!m.tanda; this.ult = 0; }
  pausar() { if (this.estado !== 'partido') return; this.estado = 'pausa'; this.ver(false); this.son.grada(true, 0.02); this.ui.ver('pausa'); }
  seguir() { this.ui.cerrar(); this.jugar(); }
  otraMitad() { this.ui.cerrar(); this.telon(() => { this.par.siguiente(); this.jugar(); this.es.camara(this.par, 0.016, true); }); }
  abandonar() { const t = this.enc.tipo; if (t === 'rapido') return this.volverMenu(); if (t === 'entreno') { this.volverMenu(); return this.ui.ver('entreno'); } const m = this.par, h = m.hum; m.eq[h].gol = 0; m.eq[1 - h].gol = 3; m.tanda = null; this.terminar(); }
  terminar() {
    const m = this.par, e = this.enc, a = m.eq[0].gol, b = m.eq[1].gol, niv = (id) => valoracion(this.eqs.find((q) => q.id === id)).tot; const t = m.tanda?.m.map((x) => x.filter(Boolean).length);
    if (e.tipo === 'copa') { const c = this.g.copa; M.cerrarRonda(c, { ga: a, gb: b, ...(t ? { pa: t[0], pb: t[1] } : {}) }, niv); M.Guardado.poner('copa', c); this.volverMenu(); this.ui.ver('copa'); } else if (e.tipo === 'club') { const c = this.g.club, y = m.eq[m.hum], js = new Set(y.jug.concat(y.exp).map((p) => p.d.id)), ro = new Set(y.exp.filter((p) => !p.salio).map((p) => p.d.id)); this.ui.inf = M.cerrarJornada(c, a, b, js, ro, niv, this.aj.dif); M.Guardado.poner('club', c); this.volverMenu(); this.ui.ver('club'); } else this.volverMenu(); }
  telon(f) { el.telon.classList.add('on'); setTimeout(() => { f(); setTimeout(() => el.telon.classList.remove('on'), 90); }, 190); }

  // ───── Mensajes ─────
  cartel(h, s) { el.cartel.innerHTML = h; el.cartel.hidden = false; clearTimeout(this.tc); this.tc = setTimeout(() => (el.cartel.hidden = true), s * 1000); }
  decir(t, s = 2.4) { pon(el.texto, t); el.texto.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => el.texto.classList.remove('on'), s * 1000); }
  sucesos(m, mudo) {
    const s = this.son, az = (...x) => x[(Math.random() * x.length) | 0], N = (p) => p?.d.n || '';
    for (const e of m.ev) {
      if (mudo) continue; switch (e.t) {
        case 'pase': case 'cabeza': s.golpe(e.v || 9); break; case 'toque': if (e.v > 4) s.golpe(e.v * 0.6); break; case 'bote': s.bote(e.v); break; case 'red': s.red(); break; case 'entrada': case 'barrida': s.soplo(500, 0.7, 0.18, 0.2); break;
        case 'palo': s.palo(); s.uy(); this.emo = 0.9; this.es.sac = 0.15; this.decir(az('¡Al palo!', '¡La madera!')); s.decir(az('¡Al palo!', '¡Se estrella en la madera!'), true); break;
        case 'tiro': s.golpe(e.v); this.emo = Math.max(this.emo, 0.75); if (e.p.eq === m.hum) this.vibra(22); if (e.D < 28) s.decir(az(`¡Tira ${N(e.p)}!`, `¡Dispara ${N(e.p)}!`)); break;
        case 'uy': s.uy(); this.emo = 0.7; this.decir(az(`¡Qué cerca, ${N(e.p)}!`, 'Se marcha fuera por poco')); s.decir(az('¡Uy, por qué poco!', '¡Se va lamiendo el palo!'), true); break;
        case 'parada': s.golpe(12); if (e.tiro) { this.emo = 0.65; s.uy(); this.decir(az(`¡Para ${N(e.p)}!`, `Vuela ${N(e.p)}`)); s.decir(az(`¡Paradón de ${N(e.p)}!`, `¡La saca ${N(e.p)}!`), true); } break;
        case 'silbato': s.silbato(e.v); break; case 'robo': if (e.p.eq === m.hum) this.vibra(14); break; case 'regate': this.emo = Math.min(1, this.emo + 0.12); break;
        case 'corner': this.decir('Córner para ' + m.eq[e.eq].d.corto); break; case 'fj': this.decir('Fuera de juego de ' + N(e.p)); s.decir('Fuera de juego.'); break; case 'falta': this.decir('Falta de ' + N(e.p)); if (e.p.eq === m.hum) s.pitos(); break; case 'penalti': this.emo = 1; this.decir('¡Penalti!', 3); s.decir('¡Penalti! ¡Ha pitado penalti!', true); break;
        case 'tarjeta': this.cartel(`<div class="amonesta" style="--c:${e.c === 'a' ? 'var(--amar)' : 'var(--roja)'}"><i></i><p><b>${esc(N(e.p))}</b>${e.c === 'a' ? 'Amonestado' : e.c === 'aa' ? 'Segunda amarilla, a la calle' : 'Roja directa'}</p></div>`, 2.2); s.decir(e.c === 'a' ? `Amarilla para ${N(e.p)}.` : `¡Roja! Se va ${N(e.p)}.`, e.c !== 'a'); break;
        case 'anadido': this.decir(`Se añaden ${e.v} min`); break; case 'sustitucion': { this.es.revestir(m.eq[e.entra.eq], e.sale, e.entra); this.decir(`Cambio: entra ${N(e.entra)} por ${N(e.sale)}`); break; }
        case 'gol': this.gol(m, e); break; case 'penGol': s.rugido(0.7); this.decir('¡Dentro!'); this.verTanda(m); break; case 'penFallo': s.uy(); this.decir('¡Falla!'); this.verTanda(m); break; case 'tanda': this.verTanda(m); this.decir('Tanda de penaltis', 3); break;
        case 'corte': this.es.trasSaque = 0; this.es.camara(m, 0.016, true); this.telT = 0; el.telon.classList.remove('on'); break;
        case 'listo': if (e.k === 'penalti' && m.modo === 'partido') this.decir(e.eq === m.hum ? 'Stick a un lado y mantén Tiro' : 'Stick a un lado para tirarte', 3); break;
        case 'descanso': setTimeout(() => { if (this.par === m && this.estado === 'partido') { this.estado = 'pausa'; this.ver(false); this.son.grada(true, 0.02); this.ui.ver('descanso'); } }, 1300); break;
        case 'fin': s.decir('¡Final del partido!', true); setTimeout(() => { if (this.par === m && this.estado === 'partido') { this.estado = 'pausa'; this.ver(false); this.son.grada(true, 0.02); this.ui.ver('final'); el.tanda.hidden = true; } }, 1700); break;
      }
    } m.ev.length = 0;
  }
  verTanda(m) { el.tanda.hidden = false; el.tanda.innerHTML = m.tanda.m.map((q, i) => `<div><span>${esc(m.eq[i].d.corto)}</span>${Array.from({ length: Math.max(5, q.length) }, (_, k) => `<i class="${q[k] == null ? '' : q[k] ? 'si' : 'no'}"></i>`).join('')}</div>`).join(''); }
  gol(m, e) { const mio = e.eq === m.hum, k = this.kits[e.eq].a, n = e.p?.d.n || ''; this.son.rugido(mio || m.hum < 0 ? 1 : 0.75); this.emo = 1; this.es.sac = 0.3; this.vibra(mio ? [40, 60, 40, 60, 120] : 60); this.cartel(`<div class="golazo" style="--k:${k}"><h2>${e.pp ? 'Gol en propia' : '¡Gol!'}</h2><p>${esc(n)}, minuto ${e.min}${e.as ? `. Asistencia de ${esc(e.as.d.n)}` : ''}</p></div>`, 2.6); this.son.decir(e.pp ? `¡Gol en propia puerta de ${n}!` : `¡Gol! ¡Gol! ¡Gooool de ${n}! ¡Marca el ${m.eq[e.eq].d.corto}!`, true); this.tGol = 3.0; this.pick = this.buf.length; }

  // ───── Repetición ─────
  repetir() { const b = this.buf; if (b.length < 60) return this.par.trasGol(); this.estado = 'repe'; el.repe.hidden = false; el.hud.hidden = el.mandos.hidden = true; el.cartel.hidden = true; this.m.limpiar(); const f = Math.min(b.length - 1, this.pick + 32); this.rp = { d: b.slice(Math.max(0, f - 140), f), k: 0, i: 0, lado: Math.sign(b[Math.min(this.pick, b.length - 1)].b[0]) || 1 }; this.es.kR = -1; }
  finRepe() { if (this.estado !== 'repe') return; this.estado = 'partido'; el.repe.hidden = true; this.telon(() => { this.par.trasGol(); this.ver(true); }); this.congela = 0.3; }
  pasoRepe(dt) { const r = this.rp, n = r.d.length, cerca = r.i > n - 75; r.i += dt * 30 * (r.k ? 0.42 : cerca ? 0.55 : 1); if (r.i >= n - 1) { if (r.k) return this.finRepe(); r.k = 1; r.i = Math.max(0, n - 78); this.es.kR = -1; } const a = r.d[Math.floor(r.i)], b = r.d[Math.min(n - 1, Math.floor(r.i) + 1)], u = r.i % 1, f = { b: a.b.map((v, i) => (i < 3 ? mez(v, b.b[i], u) : v)), a: a.a, j: a.j.map((p, i) => { const q = b.j[i]; return q && q.i === p.i && Math.hypot(q.x - p.x, q.z - p.z) < 1 ? { ...p, x: mez(p.x, q.x, u), y: mez(p.y, q.y, u), z: mez(p.z, q.z, u) } : p; }) }; this.es.dibujar(f, dt * 0.6, this.par); this.es.camRepe(f, r.k, lim(r.i / n, 0, 1), r.lado); }

  // ───── Bucle ─────
  bucle(t) {
    requestAnimationFrame((q) => this.bucle(q)); this.cuadro(t); }
  cuadro(t) {
    let dt = this.ult ? (t - this.ult) / 1000 : 0.016; this.ult = t; if (dt > 0.25) dt = 0.016; this.rendimiento(dt); dt = Math.min(dt, 0.066); const m = this.par, es = this.es;
    if (this.estado === 'repe') { this.pasoRepe(dt); es.animo.value = 0.8; this.son.grada(true, 0.6); if (this.estado === 'repe') { es.indicadores(m, dt, false); es.ap.visible = false; es.pinta(dt); return; } }
    if (this.estado === 'pausa') { es.pinta(dt * 0.4); return; }
    const vivo = this.estado === 'partido'; if (vivo) { const at = m.ataca(m.hum); Object.assign(m.inp, this.m.paso(at)); }
    if (this.congela > 0) this.congela -= dt; else { this.acu += dt; while (this.acu >= 1 / 60) { this.acu -= 1 / 60; m.step(1 / 60); m.pasoTanda(1 / 60); this.nf = (this.nf || 0) + 1; es.arbitros(m, 1 / 60); if (vivo && this.nf % 2 === 0) { const f = es.foto(m); f.a = [es.arb, ...es.lin].map((p) => ({ ...p })); this.buf.push(f); if (this.buf.length > 260) { this.buf.shift(); this.pick--; } } if (m.ev.length) this.sucesos(m, !vivo); if (this.estado !== 'partido' && vivo) break; } }
    if (!vivo) { if (m.fase === 'gol' && m.ft < 1) m.trasGol(); if (m.fase === 'descanso' || m.fase === 'fin') { if (m.fase === 'fin') this.demo(); else m.siguiente(); } if (this.par.fase === 'juego') m.mitad = 1; }
    else { this.emocion(m, dt); const go = m.fase === 'gol' || m.fase === 'fin' || m.fase === 'descanso'; if (go !== this.ocM) { this.ocM = go; el.mandos.classList.toggle('fuera', go); } const fi = es.camS || (m.fase === 'listo' && (m.sp.k === 'penalti' || (m.sp.k === 'falta' && m.sp.cerca))); if (fi !== this.ocF) { this.ocF = fi; el.hud.classList.toggle('fijo', !!fi); } if (m.fase === 'gol') { this.tGol -= dt; if (this.tGol <= 0) { this.tGol = 99; if (m.modo === 'partido') this.repetir(); else this.telon(() => m.trasGol()); } } if (m.fase === 'parado' && !m.sp?.suave && m.ft < 0.2 && m.ft > 0 && !m.tanda) el.telon.classList.add('on'); this.tBan = (this.tBan ?? 20) - dt; if (this.tBan < 0 && m.fase !== 'juego') { this.tBan = 18; m.cpuBanquillo(1 - m.hum); } this.tMar = (this.tMar || 0) - dt; if (this.tMar <= 0) { this.tMar = 0.08; this.marcador(m); } this.chapas(m); }
    es.dibujar(es.foto(this.par), dt, this.par); es.camara(this.par, dt); es.indicadores(this.par, dt, vivo); if (vivo) es.apunta(m, m.inp); else es.ap.visible = false; es.pinta(dt);
  }
  emocion(m, dt) { const b = m.b, a = Math.abs(b.x) / 52, ob = m.fase === 'gol' ? 1 : 0.1 + Math.max(0, a - 0.45) * 0.75 + (m.minuto > 80 ? 0.08 : 0); this.emo += (ob - this.emo) * (1 - Math.exp(-dt * (this.emo > ob ? 0.55 : 1.6))); this.es.animo.value = this.emo; this.son.grada(true, this.emo); this.tCan = (this.tCan ?? 9) - dt; if (this.tCan < 0) { this.tCan = 15 + Math.random() * 16; this.son.cantico(); } const o = b.due; if (o && o !== this.uo && m.fase === 'juego') { this.uo = o; this.nr = (this.nr || 0) + 1; if (this.nr % 5 === 0 && Math.abs(b.x) > 22) this.son.decir(o.d.n); } }
  rendimiento(dt) { this.ml = mez(this.ml || 0.016, dt, 0.03); this.nl = (this.nl || 0) + 1; if (this.nl > 150 && this.ml > 0.0215 && this.dpr > 0.8) { this.nl = 0; this.dpr = Math.max(0.8, this.dpr * 0.84); this.es.tam(this.W, this.H, this.dpr); if (this.dpr < 1.05) this.es.publico.geometry.instanceCount = Math.floor(this.es.publico.geometry.instanceCount * 0.8); } }

  marcador(m) {
    pon(el['m-g'], `${m.eq[0].gol} - ${m.eq[1].gol}`); const li = [0, 45, 90, 105, 120][m.mitad], mi = m.minuto, se = Math.floor(m.seg % 60); pon(el['m-t'], m.anad && mi >= li ? `${li}+${mi - li + 1}` : `${mi}:${String(se).padStart(2, '0')}`);
    const r = el.radar, x = r.getContext('2d'), W = r.width, H = r.height, X = (v) => W / 2 + (v / 55) * (W / 2 - 4), Z = (v) => H / 2 + (v / 36) * (H / 2 - 4); x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(38,84,36,.62)'; x.fillRect(X(-52.5), Z(-34), X(52.5) - X(-52.5), Z(34) - Z(-34)); x.strokeStyle = 'rgba(255,255,255,.65)'; x.lineWidth = 2; x.strokeRect(X(-52.5), Z(-34), X(52.5) - X(-52.5), Z(34) - Z(-34)); x.beginPath(); x.moveTo(X(0), Z(-34)); x.lineTo(X(0), Z(34)); x.stroke(); for (const s of [-1, 1]) x.strokeRect(s < 0 ? X(-52.5) : X(36), Z(-20), X(16.5) - X(0), Z(20) - Z(-20)); m.eq.forEach((e, i) => { for (const p of e.jug) { x.fillStyle = this.kits[i].a; x.strokeStyle = p === m.ctrl ? '#ffd21f' : lum(this.kits[i].a) > 0.5 ? '#14241b' : '#fff'; x.lineWidth = p === m.ctrl ? 4 : 1.5; x.beginPath(); i ? x.rect(X(p.x) - 4.5, Z(p.z) - 4.5, 9, 9) : x.arc(X(p.x), Z(p.z), 5.4, 0, 7); x.fill(); x.stroke(); } }); x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.lineWidth = 1.5; x.beginPath(); x.arc(X(m.b.x), Z(m.b.z), 4.5, 0, 7); x.fill(); x.stroke();
  }
  chapas(m) { const c = m.ctrl, y = el['ch-yo'], [sp, i, u] = y.children; if (c) { pon(sp, `${c.d.num} ${c.d.n}`); i.firstElementChild.style.width = c.sta * 100 + '%'; const k = this.m.carga || 0; u.firstElementChild.style.width = k * 100 + '%'; u.classList.toggle('alta', k > 0.84 && this.m.ck === 'tiro'); } const o = m.b.due?.eq === 1 - m.hum ? m.b.due : null; if (o) this.riv = o; pon(el['ch-el'].firstElementChild, this.riv && m.eq[1 - m.hum].jug.includes(this.riv) ? `${this.riv.d.num} ${this.riv.d.n}` : ''); }
}
try { window.juego = new App(); } catch (e) { console.error(e); const c = document.querySelector('#carga'); if (c) c.textContent = 'Este dispositivo no puede abrir gráficos 3D en el navegador. Prueba con Chrome o Safari actualizados.'; }
