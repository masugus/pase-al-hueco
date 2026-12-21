import { crearEquipos } from '../js/datos.js';
import { Partido } from '../js/sim.js';
const eq = crearEquipos(), N = +process.argv[2] || 12, tot = { g: 0, ti: 0, pu: 0, pa: 0, bu: 0, fa: 0, co: 0, fj: 0, am: 0, ro: 0, par: 0 };
const ev = {}, ds = {}; let quieto = 0; const t0 = Date.now(); let pasos = 0;
for (let k = 0; k < N; k++) {
  const a = eq[k % 16], b = eq[(k * 7 + 3) % 16]; if (a === b) continue;
  const m = new Partido({ equipos: [a, b], minutos: 10, semilla: 100 + k, humano: -1, dif: +(process.env.DIF || 4), clima: ['despejado', 'lluvia', 'nieve'][k % 5 === 1 ? 1 : k % 5 === 3 ? 2 : 0], elim: process.argv[3] === 'e' });
  let n = 0, lx = 0, lz = 0, lt = 0, fases = {};
  while (m.fase !== 'fin' && n < 60 * 60 * 30) {
    m.step(1 / 60); n++; m.pasoTanda(1 / 60); fases[m.fase] = (fases[m.fase] || 0) + 1;
    for (const e of m.ev) { ev[e.t] = (ev[e.t] || 0) + 1; if (e.t === 'tiro') { const h = 'd' + (Math.floor(e.D / 5) * 5) + (e.cab ? 'c' : ''); ds[h] = (ds[h] || 0) + 1; } if (e.t === 'pase') ds[e.k] = (ds[e.k] || 0) + 1; } m.ev.length = 0;
    if (m.fase === 'gol' && m.ft < 0) m.trasGol(); if (m.fase === 'descanso') m.siguiente();
    if (n % 600 === 0) { m.cpuBanquillo(0); m.cpuBanquillo(1); }
    for (const p of m.todos()) if (!isFinite(p.x + p.z + p.vx + p.h)) { console.log('NaN jugador', p.st, p.d.n, n); process.exit(1); }
    if (!isFinite(m.b.x + m.b.y + m.b.z)) { console.log('NaN balon', n); process.exit(1); }
    if (Math.hypot(m.b.x - lx, m.b.z - lz) > 1.5) { lx = m.b.x; lz = m.b.z; lt = n; } if (n - lt > 60 * 14) { quieto++; console.log('ATASCO', k, m.fase, m.sp?.k, 'due', m.b.due?.d.n, m.b.due?.st, 'mano', m.b.mano?.st, m.b.x.toFixed(1), m.b.z.toFixed(1), m.b.y.toFixed(2)); lt = n; }
  }
  pasos += n; const [x, y] = m.eq; for (const s of [x.st, y.st]) { tot.ti += s.tiros; tot.pu += s.puerta; tot.pa += s.pases; tot.bu += s.buenos; tot.fa += s.faltas; tot.co += s.corner; tot.fj += s.fj; tot.am += s.am; tot.ro += s.ro; tot.par += s.paradas; } tot.g += x.gol + y.gol;
  if (process.argv[4]) console.log(`${x.d.corto} ${x.gol}-${y.gol} ${y.d.corto} tiros ${x.st.tiros}/${y.st.tiros} puerta ${x.st.puerta}/${y.st.puerta} pases ${x.st.buenos}/${x.st.pases} ${y.st.buenos}/${y.st.pases} juego ${(fases.juego / n * 100).toFixed(0)}% cansancio ${(x.jug.reduce((q, p) => q + p.sta, 0) / x.jug.length).toFixed(2)}${m.tanda ? ' pen ' + m.tanda.m.map((q) => q.filter(Boolean).length).join('-') : ''}`);
}
console.log('\nPor partido:', Object.fromEntries(Object.entries(tot).map(([k, v]) => [k, +(v / N).toFixed(1)])), 'acierto', (tot.bu / tot.pa * 100).toFixed(0) + '%', 'conversión puerta', (tot.g / tot.pu * 100).toFixed(0) + '%', 'atascos', quieto, 'us/paso', ((Date.now() - t0) * 1000 / pasos).toFixed(0));
console.log(JSON.stringify(ev)); console.log(JSON.stringify(ds));
