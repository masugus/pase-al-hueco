// Menús, vestuario y marcador (HTML). La lógica del partido vive en sim.js y el flujo en main.js.
import { FORMACIONES, LINEA, RASGOS, ATR_NOMBRE, media, valor, valoracion, autoOnce, lum, elegirKits } from './datos.js';
import { DIF } from './sim.js';
import { CLIMAS } from './fisica.js';
import { HORAS } from './escena.js';
import * as M from './modos.js';

const $ = (s, r = document) => r.querySelector(s);
export const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const mil = (n) => Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' });
let uid = 0;
export function camisa(k, n = '') {
  const i = 'c' + uid++, p = 'M34 8 L12 17 L2 42 L17 48 L22 38 L22 94 L78 94 L78 38 L83 48 L98 42 L88 17 L66 8 Q50 20 34 8Z', t = lum(k.a) > 0.55 ? '#14241b' : '#fff';
  const d = { bandas: [28, 44, 60].map((x) => `<rect x="${x}" width="8" height="100" fill="${k.b}"/>`).join(''), aros: [26, 46, 66, 86].map((y) => `<rect y="${y}" width="100" height="10" fill="${k.b}"/>`).join(''), faja: `<path d="M20 26 L80 78 L80 92 L20 40Z" fill="${k.b}"/>`, mitades: `<rect x="50" width="50" height="100" fill="${k.b}"/>`, cuello: `<path d="M0 0H100V24Q50 34 0 24Z" fill="${k.b}"/>` }[k.dib] || '';
  return `<svg class="camisa" viewBox="0 0 100 100" aria-hidden="true"><clipPath id="${i}"><path d="${p}"/></clipPath><g clip-path="url(#${i})"><rect width="100" height="100" fill="${k.a}"/>${d}<path d="M22 38V94H30V30Z" fill="#000" opacity=".12"/></g><path d="M34 8Q50 20 66 8" fill="none" stroke="${k.b}" stroke-width="5"/>${n !== '' ? `<text x="50" y="70" fill="${t}" stroke="${k.a}" stroke-width="6" paint-order="stroke">${n}</text>` : ''}</svg>`;
}
const forma = (f) => `<span class="forma f${f + 2}" title="Forma"><i></i><i></i><i></i><i></i><i></i></span>`;
const barra = (n, v, c = '') => `<div class="barra ${c}"><span>${n}</span><i><b style="width:${Math.max(4, (v - 40) * 1.72)}%"></b></i><em>${Math.round(v)}</em></div>`;
export const MENT = ['Muy atrás', 'Defensivo', 'Equilibrado', 'Ofensivo', 'Todos arriba'];
const MIN = [4, 6, 10, 16];

export class UI {
  constructor(app) { this.app = app; this.el = $('#menu'); this.pila = []; this.sel = null; this.el.addEventListener('click', (e) => this.clic(e)); this.el.addEventListener('input', (e) => this.cambia(e)); this.op = { a: 0, b: 6, lado: 0 }; }
  ver(p, d) { this.p = p; this.d = d; const h = this['v_' + p](d); this.el.innerHTML = h; this.el.className = 'v-' + p; this.el.hidden = false; const f = this.el.querySelector('[data-foco]'); if (f && !this.app.m.tactil) f.focus({ preventScroll: true }); }
  re() { const s = this.el.querySelector('.rol')?.scrollTop; this.ver(this.p, this.d); if (s) { const r = this.el.querySelector('.rol'); if (r) r.scrollTop = s; } }
  cerrar() { this.el.hidden = true; this.el.innerHTML = ''; this.p = null; }
  cambia(e) { const t = e.target; if (t.dataset.aj) { this.app.ajusta(t.dataset.aj, t.type === 'checkbox' ? t.checked : +t.value); } }
  clic(e) { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const [a, ...r] = b.dataset.a.split(':'); this.app.son.activar(); this.app.son.clic(a === 'volver'); const f = this['a_' + a]; if (f) f.call(this, ...r); }
  eq(i) { return this.app.eqs[i]; }

  // ───── Inicio ─────
  v_inicio() {
    const g = this.app.g, op = [['nav:partido', 'Partido rápido'], ['copa', g.copa ? 'Seguir la copa' : 'Copa'], ['club', g.club ? 'Seguir en mi club' : 'Modo club'], ['nav:entreno', 'Entrenamiento'], ['nav:ajustes', 'Ajustes y controles']];
    return `<section class="losa portada"><h1>Pase al<br>hueco</h1><nav>${op.map(([a, t], i) => `<button data-a="${a}" ${i ? '' : 'data-foco'}>${t}</button>`).join('')}</nav></section>${this.app.fsOk ? `<button class="suelto" data-a="pantalla">Pantalla completa</button>` : ''}<claude-share class="comparte"></claude-share><p class="fondo">${esc(this.app.demoTxt || '')}</p>`;
  }
  a_nav(p) { this.ver(p); }
  a_volver() { this.app.volverMenu(); }
  a_pantalla() { this.app.completa(true); }

  // ───── Elegir equipos ─────
  v_partido() {
    const o = this.op, aj = this.app.aj, A = this.eq(o.a), B = this.eq(o.b), ks = elegirKits(A, B); const lado = (e, k, q, n) => { const v = valoracion(e), osc = lum(k.a) > 0.55; return `<div class="lado ${osc ? 'cl' : 'os'}" style="--k:${k.a};--k2:${k.b}"><div class="elige"><button data-a="eq:${n}:-1" aria-label="Equipo anterior">‹</button>${camisa(k, 10)}<button data-a="eq:${n}:1" aria-label="Equipo siguiente">›</button></div><h2>${esc(e.nombre)}</h2><div class="nota">${barra('Ataque', v.ata)}${barra('Medio', v.med)}${barra('Defensa', v.def)}${barra('Portero', v.por)}${barra('Velocidad', v.vel)}</div><button class="tuyo ${o.lado === q ? 'on' : ''}" data-a="lado:${q}">${o.lado === q ? 'Tu equipo' : 'Llevar este'}</button></div>`; };
    const cic = (k, t, v) => `<button data-a="cic:${k}"><small>${t}</small>${v}</button>`;
    return `<div class="duelo">${lado(A, ks[0], 0, 'a')}<div class="medio"><button class="atras" data-a="volver">Volver</button><b>contra</b><div class="ops">${cic('dif', 'Rival', DIF[aj.dif].n)}${cic('min', 'Duración', aj.min + ' min')}${cic('clima', 'Tiempo', CLIMAS[aj.clima].n)}${cic('hora', 'Hora', HORAS[aj.hora].n)}</div><button class="tarjeta" data-a="vestuario" data-foco>Jugar</button></div>${lado(B, ks[1], 1, 'b')}</div>`;
  }
  a_eq(n, d) { const N = this.app.eqs.length, o = this.op; do o[n] = (o[n] + +d + N) % N; while (o.a === o.b); this.re(); }
  a_lado(q) { this.op.lado = +q; this.re(); }
  a_cic(k) { const aj = this.app.aj, L = { dif: [1, 2, 3, 4, 5], min: MIN, clima: Object.keys(CLIMAS), hora: Object.keys(HORAS) }[k]; this.app.ajusta(k, L[(L.indexOf(aj[k]) + 1) % L.length]); this.re(); }
  a_vestuario() { const o = this.op; this.app.completa(); this.app.preparar({ a: this.eq(o.a), b: this.eq(o.b), humano: o.lado, tipo: 'rapido' }); }

  // ───── Vestuario ─────
  v_tactica(d) { // d: {eq, formas, m?, i, fin, txt}
    const e = d.eq, sl = FORMACIONES[e.form], k = d.kit, vivo = d.m, en = vivo ? vivo.eq[d.i] : null; const jug = (n) => e.plantilla[n]; const enc = vivo ? en.jug.map((p) => ({ k: p.pk, s: p.sl, sta: p.sta, am: p.am })) : e.once.map((n, i) => ({ k: n, s: sl[i] }));
    const campo = enc.map((q) => { const j = jug(q.k), x = 6 + (q.s.r === 'POR' ? 0 : 0.17 + q.s.x * 0.8) * 88, y = 50 + q.s.z * 40; return `<button class="ficha ${this.sel === q.k ? 'on' : ''} ${q.am ? 'am' : ''}" style="left:${x}%;top:${y}%" data-a="ficha:${q.k}"><b style="--k:${j.rol === 'POR' ? '#d6f04a' : k.a};--t:${j.rol === 'POR' ? '#14241b' : lum(k.a) > 0.55 ? '#14241b' : '#fff'}">${j.num}</b><span>${esc(j.n)}</span>${forma(d.formas[q.k])}${q.sta != null ? `<i class="sta" style="width:${q.sta * 100}%"></i>` : ''}</button>`; }).join('');
    const den = new Set(enc.map((q) => q.k)), banca = e.plantilla.map((j, n) => [j, n]).filter(([, n]) => !den.has(n)); const s = this.sel != null ? jug(this.sel) : null, us = vivo ? vivo.usados[d.i] : null;
    const lista = banca.map(([j, n]) => { const no = (us && (us.has(n) || en.camb >= 5)) || j.baja > 0; return `<button class="fila ${this.sel === n ? 'on' : ''}" data-a="ficha:${n}" ${no ? 'disabled' : ''}><b>${j.num}</b><span>${esc(j.n)}</span><small>${j.rol}</small>${forma(d.formas[n])}<em>${Math.round(media(j))}</em></button>`; }).join('');
    const det = s ? `<div class="detalle"><h3>${esc(s.n)}<small>${s.rol} · ${s.edad} años · ${s.alt.toFixed(2).replace('.', ',')} m</small></h3><div class="cols">${(s.rol === 'POR' ? ['por', 'sal', 'lar', 'fis'] : ['ata', 'def', 'vel', 'reg', 'pas', 'tir', 'pot', 'cab', 'fis', 'res']).map((a) => barra(ATR_NOMBRE[a], s[a])).join('')}</div>${s.rasgos.map((r) => `<p class="rasgo"><b>${RASGOS[r].n}</b> ${RASGOS[r].d}</p>`).join('')}</div>` : '';
    return `<div class="vest"><div class="pizarra"><div class="cesped">${campo}</div></div><section class="losa der"><header><button class="atras" data-a="tacVolver">Volver</button><h2>${esc(e.corto)}</h2><button class="tarjeta" data-a="tacOk" data-foco>${d.txt || 'Al campo'}</button></header><div class="ops"><button data-a="form"><small>Sistema</small>${e.form}</button><button data-a="ment"><small>Actitud</small>${MENT[(vivo ? en.ment : e.ment) + 2]}</button>${vivo ? `<div class="dato"><small>Cambios</small>${5 - en.camb}</div>` : `<button data-a="auto"><small>Once</small>El mejor</button>`}</div>${det || `<p class="ayuda">Toca a dos jugadores para intercambiarlos. Las cinco rayas marcan su forma de hoy: a más rayas, mejor rinde.</p>`}<div class="rol">${lista}</div></section></div>`;
  }
  a_ficha(n) {
    n = +n; const d = this.d, e = d.eq; if (this.sel == null || this.sel === n) { this.sel = this.sel === n ? null : n; return this.re(); } const a = this.sel; this.sel = null;
    if (d.m) { const en = d.m.eq[d.i], A = en.jug.find((p) => p.pk === a), B = en.jug.find((p) => p.pk === n); if (A && B) { if (!A.gk && !B.gk) { const s = A.sl; A.sl = B.sl; B.sl = s; A.off = B.off = null; } } else if (A || B) { const s = A || B, nu = A ? n : a; if ((e.plantilla[nu].rol === 'POR') === s.gk) d.m.sustituir(d.i, s.pk, nu); else { this.sel = n; } } else this.sel = n; }
    else { const i = e.once.indexOf(a), k = e.once.indexOf(n), po = (x) => e.plantilla[x].rol === 'POR'; if (i < 0 && k < 0) this.sel = n; else if (po(a) !== po(n)) this.sel = n; else { if (i >= 0) e.once[i] = n; if (k >= 0) e.once[k] = a; } } this.re();
  }
  a_form() { const d = this.d, L = Object.keys(FORMACIONES), f = L[(L.indexOf(d.eq.form) + 1) % L.length]; if (d.m) { d.eq.form = f; d.m.formar(d.i, f); } else { const js = d.eq.once.slice(); d.eq.form = f; const sub = { plantilla: d.eq.plantilla.map((j, k) => (js.includes(k) ? j : { ...j, baja: 9 })), form: f }; d.eq.once = autoOnce(sub, f); } this.re(); }
  a_ment() { const d = this.d, t = d.m ? d.m.eq[d.i] : d.eq; t.ment = t.ment >= 2 ? -2 : t.ment + 1; this.re(); }
  a_auto() { const d = this.d; d.eq.once = autoOnce(d.eq, d.eq.form, d.formas); this.re(); }
  a_tacOk() { this.sel = null; this.d.fin(true); }
  a_tacVolver() { this.sel = null; this.d.fin(false); }

  // ───── Pausa, descanso y final ─────
  v_pausa() { const a = this.app; return `<section class="losa portada chica"><h2>Pausa</h2><nav><button data-a="seguir" data-foco>Seguir jugando</button>${a.par?.modo === 'partido' ? '<button data-a="enTactica">Táctica y cambios</button>' : ''}<button data-a="camara">Cámara: ${{ tele: 'televisión', cerca: 'cercana', lejos: 'lejana', vertical: 'vertical' }[a.aj.vista]}</button><button data-a="sonidos">Sonido: ${a.aj.vol ? 'sí' : 'no'}</button><button data-a="narra">Narrador: ${a.aj.voz ? 'sí' : 'no'}</button><button data-a="dejar">Abandonar</button></nav></section><div class="lateral">${a.par?.modo === 'partido' ? this.datos(a.par) : this.ctrls()}</div>`; }
  a_seguir() { this.app.seguir(); }
  a_enTactica() { const a = this.app; this.ver('tactica', { eq: a.par.eq[a.par.hum].d, formas: a.par.eq[a.par.hum].formas, kit: a.kits[a.par.hum], m: a.par, i: a.par.hum, txt: 'Listo', fin: () => this.ver(a.par.fase === 'descanso' ? 'descanso' : 'pausa') }); }
  a_camara() { const L = ['tele', 'cerca', 'lejos', 'vertical']; this.app.ajusta('vista', L[(L.indexOf(this.app.aj.vista) + 1) % 4]); this.re(); }
  a_sonidos() { this.app.ajusta('vol', this.app.aj.vol ? 0 : 0.7); this.re(); }
  a_narra() { this.app.ajusta('voz', !this.app.aj.voz); this.re(); }
  a_dejar() { if (this.p !== 'dejar' && this.app.par?.modo === 'partido') this.ver('dejar'); else this.app.abandonar(); }
  v_dejar() { return `<section class="losa portada chica"><h2>¿Abandonar el partido?</h2><p>${this.app.enc?.tipo === 'rapido' ? 'Se perderá el resultado.' : 'Contará como derrota por 0-3.'}</p><nav><button data-a="nav:pausa" data-foco>Volver al partido</button><button data-a="dejar">Sí, abandonar</button></nav></section>`; }
  datos(m) {
    const [a, b] = m.eq, tp = a.st.pos + b.st.pos || 1, F = [['Posesión', Math.round((a.st.pos / tp) * 100), Math.round((b.st.pos / tp) * 100), '%'], ['Tiros', a.st.tiros, b.st.tiros], ['A puerta', a.st.puerta, b.st.puerta], ['Pases buenos', a.st.buenos, b.st.buenos], ['Córners', a.st.corner, b.st.corner], ['Faltas', a.st.faltas, b.st.faltas], ['Tarjetas', a.st.am + a.st.ro, b.st.am + b.st.ro]];
    const go = (e) => e.goles.map((g) => `<li>${g.min}' ${esc(g.p?.d.n || '')}${g.pp ? ' (pp)' : g.pen ? ' (p)' : ''}</li>`).join(''); return `<div class="acta"><header><span style="--k:${this.app.kits[0].a}">${esc(a.d.corto)}</span><b>${a.gol}<i></i>${b.gol}</b><span style="--k:${this.app.kits[1].a}">${esc(b.d.corto)}</span></header>${m.tanda ? `<p class="pen">Penaltis ${m.tanda.m.map((t) => t.filter(Boolean).length).join(' a ')}</p>` : ''}<div class="goles"><ul>${go(a)}</ul><ul>${go(b)}</ul></div>${F.map(([t, x, y, u = '']) => `<div class="cmp"><em>${x}${u}</em><i><b style="width:${(x / (x + y || 1)) * 100}%;background:${this.app.kits[0].a}"></b><b style="width:${(y / (x + y || 1)) * 100}%;background:${this.app.kits[1].a}"></b></i><em>${y}${u}</em><span>${t}</span></div>`).join('')}</div>`;
  }
  v_descanso() { const m = this.app.par, t = { 1: ['Descanso', 'Segunda parte'], 2: ['Prórroga', 'Jugar la prórroga'], 3: ['Descanso', 'Seguir'], 4: ['Penaltis', 'Ir a la tanda'] }[m.mitad]; return `<section class="losa portada chica"><h2>${t[0]}</h2><nav><button data-a="sigueMitad" data-foco>${t[1]}</button><button data-a="enTactica">Táctica y cambios</button></nav></section><div class="lateral">${this.datos(m)}</div>`; }
  a_sigueMitad() { this.app.otraMitad(); }
  v_final() { const m = this.app.par, js = m.eq.flatMap((e) => e.jug.concat(e.exp)).sort((a, b) => b.nota - a.nota)[0], h = m.hum, mio = m.eq[h], su = m.eq[1 - h], g = m.tanda ? m.tanda.gana === h : mio.gol > su.gol, em = !m.tanda && mio.gol === su.gol; return `<section class="losa portada chica"><h2>${em ? 'Empate' : g ? 'Victoria' : 'Derrota'}</h2><p class="mvp">El mejor: <b>${esc(js.d.n)}</b>, ${esc(m.eq[js.eq].d.corto)}, con un ${Math.min(10, js.nota).toFixed(1).replace('.', ',')}</p><nav><button data-a="continuar" data-foco>Continuar</button>${this.app.enc.tipo === 'rapido' ? '<button data-a="revancha">Revancha</button>' : ''}</nav></section><div class="lateral">${this.datos(m)}</div>`; }
  a_continuar() { this.app.terminar(); }
  a_revancha() { this.app.preparar(this.app.enc, true); }

  // ───── Copa ─────
  a_copa() { const g = this.app.g; g.copa ? this.ver('copa') : this.ver('elegir', { t: 'Elige equipo para la copa', f: (id) => { M.Guardado.poner('copa', M.nuevaCopa(id, this.app.eqs.map((e) => e.id))); this.ver('copa'); } }); }
  v_elegir() { return `<section class="losa total"><header><button class="atras" data-a="volver">Volver</button><h2>${this.d.t}</h2></header><div class="rol rejilla">${this.app.eqs.map((e) => `<button data-a="elige:${e.id}">${camisa(e.kits[0])}<span>${esc(e.corto)}</span></button>`).join('')}</div></section>`; }
  a_elige(id) { this.d.f(id); }
  v_copa() { const c = this.app.g.copa, x = M.cruceMio(c), vivo = !c.fin && x, no = (i) => esc(this.app.por(i).corto); const col = M.RONDAS.map((r, i) => `<div class="ronda"><h3>${r}</h3><div>${(c.rondas[i] || Array(8 >> i).fill(null)).map((q) => q ? `<div class="cruce ${q.a === c.id || q.b === c.id ? 'mio' : ''}">${['a', 'b'].map((s) => `<span class="${q.g && q.g !== q[s] ? 'fuera' : ''}">${no(q[s])}<em>${q.g ? q['g' + s] + (q.pa != null ? `<sup>${q['p' + s]}</sup>` : '') : ''}</em></span>`).join('')}</div>` : '<div class="cruce vacio"><span>·</span><span>·</span></div>').join('')}</div></div>`).join('');
    return `<section class="losa total"><header><button class="atras" data-a="volver">Volver</button><h2>${c.fin ? (c.fin === c.id ? '¡Campeones!' : `Gana la copa ${no(c.fin)}`) : `Copa: ${M.RONDAS[c.r].toLowerCase()}`}</h2>${vivo ? '<button class="tarjeta" data-a="jugarCopa" data-foco>Jugar</button>' : '<button class="tarjeta" data-a="otraCopa" data-foco>Nueva copa</button>'}</header><div class="cuadro">${col}</div></section>`; }
  a_otraCopa() { M.Guardado.poner('copa', null); this.a_copa(); }
  a_jugarCopa() { const c = this.app.g.copa, x = M.cruceMio(c), A = this.app.por(x.a), B = this.app.por(x.b); this.app.completa(); this.app.preparar({ a: A, b: B, humano: x.a === c.id ? 0 : 1, tipo: 'copa', elim: true }); }

  // ───── Club ─────
  a_club() { const g = this.app.g; g.club ? this.ver('club') : this.ver('elegir', { t: 'Elige los colores de tu club', f: (id) => { M.Guardado.poner('club', M.nuevoClub(id, this.app.eqs)); this.ver('club'); } }); }
  v_club() {
    const c = this.app.g.club, e = this.app.por(c.id), x = M.partidoClub(c), ri = this.app.por(x[0] === c.id ? x[1] : x[0]), cl = M.clasif(c), inf = this.inf; this.inf = null; const tb = cl.map((i, n) => { const f = c.tabla[i]; return `<tr class="${i === c.id ? 'mio' : ''} ${c.div === 2 && n < 2 ? 'sube' : c.div === 1 && n > 5 ? 'baja' : ''}"><td>${n + 1}</td><th>${esc(this.app.por(i).corto)}</th><td>${f.pj}</td><td>${f.gf - f.gc > 0 ? '+' : ''}${f.gf - f.gc}</td><td><b>${M.puntos(f)}</b></td></tr>`; }).join('');
    const av = inf ? `<p class="aviso">${inf.fin ? `${inf.fin.tit ? '¡Campeones! ' : `Temporada cerrada en el puesto ${inf.fin.pos}. `}${inf.fin.sube ? 'Subís a Primera. ' : inf.fin.baja ? 'Bajáis a Segunda. ' : ''}Premio: ${mil(inf.fin.premio)}.` : `Ingresas ${mil(inf.pr)} monedas.${inf.mej.length ? ` Mejoran: ${inf.mej.slice(0, 4).map(esc).join(', ')}.` : ''}`}</p>` : c.jor === 0 && c.temp === 1 ? `<p class="aviso">Empiezas en Segunda con chavales de la cantera. Gana partidos, cobra y ficha. Suben los dos primeros.</p>` : '';
    return `<section class="losa total"><header><button class="atras" data-a="volver">Volver</button><h2>${esc(e.nombre)}</h2><span class="monedas">${mil(c.din)} monedas</span></header><div class="club"><div class="prox">${av}<h3>Jornada ${c.jor + 1} de ${c.cal.length}, ${c.div === 1 ? 'Primera' : 'Segunda'}, temporada ${c.temp}</h3><div class="vs">${camisa(e.kits[0])}<b>${x[0] === c.id ? 'En casa' : 'Fuera'}<br>contra ${esc(ri.corto)}</b>${camisa(ri.kits[0])}</div><div class="ops"><button class="tarjeta" data-a="jugarClub" data-foco>Jugar</button><button data-a="nav:plantilla">Plantilla</button><button data-a="nav:mercado">Fichajes</button></div></div><div class="rol"><table><thead><tr><td></td><th>Equipo</th><td>PJ</td><td>Dif.</td><td>Pts</td></tr></thead>${tb}</table></div></div></section>`; }
  a_jugarClub() { const c = this.app.g.club, x = M.partidoClub(c), A = this.app.por(x[0]), B = this.app.por(x[1]), Y = M.equipoClub(c, this.app.eqs), h = x[0] === c.id ? 0 : 1; this.app.completa(); this.app.preparar({ a: h ? A : Y, b: h ? Y : B, humano: h, tipo: 'club' }); }
  filaJ(j, a, t, no, ex = '') { return `<div class="jug"><b>${j.num || ''}</b><span>${esc(j.n)}<small>${j.rol}, ${j.edad} años${j.rasgos.length ? ', ' + j.rasgos.map((r) => RASGOS[r].n).join(' y ') : ''}${ex}</small></span><i>${[['Ata', j.ata], ['Def', j.def], ['Vel', j.vel], ['Pas', j.pas], ['Tir', j.tir]].map(([n, v]) => (j.rol === 'POR' ? '' : `<u>${n} <b>${v}</b></u>`)).join('')}${j.rol === 'POR' ? `<u>Portero <b>${j.por}</b></u><u>Salto <b>${j.sal}</b></u>` : ''}</i><em>${Math.round(media(j))}</em><button data-a="${a}" ${no ? 'disabled' : ''}>${t}</button></div>`; }
  v_mercado() { const c = this.app.g.club; return `<section class="losa total"><header><button class="atras" data-a="nav:club">Volver</button><h2>Fichajes</h2><span class="monedas">${mil(c.din)} monedas</span></header><div class="rol">${c.mer.map((j, i) => this.filaJ(j, 'ficharJ:' + i, mil(valor(j)), c.din < valor(j) || c.pl.length > 25)).join('') || '<p class="ayuda">No quedan jugadores. El mercado se renueva cada jornada.</p>'}</div></section>`; }
  a_ficharJ(i) { const c = this.app.g.club; if (M.fichar(c, +i)) { M.Guardado.poner('club', c); this.re(); } }
  v_plantilla() { const c = this.app.g.club; return `<section class="losa total"><header><button class="atras" data-a="nav:club">Volver</button><h2>Plantilla (${c.pl.length})</h2><span class="monedas">${mil(c.din)} monedas</span></header><div class="rol">${c.pl.map((j, k) => [j, k]).sort((a, b) => LINEA[a[0].rol] - LINEA[b[0].rol] || media(b[0]) - media(a[0])).map(([j, k]) => { const ti = c.once.includes(k); return this.filaJ(j, 'venderJ:' + k, ti ? 'Titular' : 'Vender ' + mil(valor(j) * 0.7), ti || c.pl.length <= 16, j.baja > 0 ? ', sancionado' : ''); }).join('')}</div></section>`; }
  a_venderJ(k) { const c = this.app.g.club; if (M.vender(c, +k)) { M.Guardado.poner('club', c); this.re(); } }

  // ───── Entrenamiento y ajustes ─────
  v_entreno() { return `<section class="losa portada chica"><h2>Entrenamiento</h2><nav><button data-a="ejer:libre" data-foco>Juego libre</button><button data-a="ejer:falta">Faltas al borde del área</button><button data-a="ejer:penalti">Penaltis</button><button data-a="ejer:corner">Córners</button><button data-a="volver">Volver</button></nav></section><div class="lateral">${this.ctrls()}</div>`; }
  a_ejer(q) { const o = this.op; this.app.completa(); this.app.entrenar(q, this.eq(o.a), this.eq(o.b)); }
  ctrls() { const t = this.app.m.tactil, f = t ? [['Moverse', 'Arrastra en la mitad izquierda'], ['Esprintar', 'Empuja el stick más allá del aro'], ['Fuerza', 'Mantén el botón y suelta'], ['Vaselina', 'Tiro, deslizando hacia arriba'], ['Tiro colocado', 'Tiro, deslizando hacia abajo'], ['Hueco por alto', 'Hueco, deslizando hacia arriba'], ['Regates', 'Quieto: amago. Al lado: recorte. Atrás: ruleta. Lanzado: autopase'], ['Al primer toque', 'Pulsa antes de que llegue el balón']] : [['Moverse', 'Flechas o WASD'], ['Esprintar', 'Mayúsculas'], ['Pase / Presión', 'J'], ['Tiro / Entrada', 'K'], ['Centro / Ayuda', 'L'], ['Hueco / Portero', 'I'], ['Regate / Cambio', 'Espacio'], ['Vaselina o por alto', 'Mantén U al soltar'], ['Pausa', 'Escape o P'], ['Mando', 'Funciona al conectarlo']]; return `<div class="acta ctrls">${f.map(([a, b]) => `<p><b>${a}</b><span>${b}</span></p>`).join('')}</div>`; }
  v_ajustes() { const a = this.app.aj, sw = (k, t) => `<label class="sw"><span>${t}</span><input type="checkbox" id="aj-${k}" data-aj="${k}" ${a[k] ? 'checked' : ''}><i></i></label>`, ra = (k, t, x, y, p) => `<label class="ra"><span>${t}</span><input type="range" id="aj-${k}" data-aj="${k}" min="${x}" max="${y}" step="${p}" value="${a[k]}"></label>`; return `<section class="losa portada chica aj"><header><button class="atras" data-a="volver">Volver</button><h2>Ajustes</h2></header><div class="rol">${ra('vol', 'Volumen', 0, 1, 0.05)}${ra('tam', 'Tamaño de los botones', 0.8, 1.3, 0.05)}${sw('mus', 'Música en los menús')}${sw('voz', 'Narrador con la voz del dispositivo')}${sw('vib', 'Vibración')}${sw('fino', 'Más detalle (gasta más batería)')}</div></section><div class="lateral">${this.ctrls()}</div>`; }
  v_ayuda() { return `<section class="losa total ini"><header><h2>Antes de saltar al campo</h2><button class="tarjeta" data-a="visto" data-foco>Entendido</button></header>${this.ctrls()}</section>`; }
  a_visto() { this.app.ajusta('visto', true); this.d.fin(); }
}
