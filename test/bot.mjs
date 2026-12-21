// Un "humano" sencillo jugando con las mismas órdenes que dan los botones
import { crearEquipos } from '../js/datos.js'; import { Partido } from '../js/sim.js';
const eq = crearEquipos(), N = +process.argv[2] || 6; 
for (const dif of (process.argv[3] || '1,3,5').split(',').map(Number)) {
  const T = { gf: 0, gc: 0, v: 0, tf: 0, tc: 0, pas: 0, bu: 0, robos: 0, per: 0, pos: 0, posR: 0 }; let atas = 0;
  for (let k = 0; k < N; k++) {
    const hum = k % 2, m = new Partido({ equipos: [eq[(k * 3) % 16], eq[(k * 5 + 1) % 16]], minutos: 6, semilla: 50 + k, humano: hum, dif }); let n = 0, tp = 0, lx = 0, lz = 0, lt = 0, rx = Math.random;
    while (m.fase !== 'fin' && n < 60 * 60 * 20) {
      const c = m.ctrl, b = m.b, d = m.dir[hum], i = m.inp; Object.assign(i, { x: 0, z: 0, m: 0, spr: false, presion: false, ayuda: false, portero: false });
      if (c) {
        if (m.fase === 'listo' && m.sp.eq === hum && m.sp.t > 0.8) { const q = m.sp.k; m.cmd(q === 'penalti' || (q === 'falta' && m.sp.cerca && Math.abs(m.sp.z) < 14) ? { t: 'tiro', p: 0.5, m: '', x: 0, z: rx() < 0.5 ? 0.8 : -0.8 } : q === 'corner' ? { t: 'centro', p: rx(), m: '', x: 0, z: 0 } : { t: 'pase', p: 0.3, m: '', x: d * 0.6, z: rx() - 0.5 }); }
        else if (b.mano === c) { if (m.T - m.tMano > 1) m.cmd({ t: rx() < 0.5 ? 'pase' : 'centro', p: 0.5, x: d, z: rx() - 0.5, m: '' }); }
        else if (b.due === c) {
          const dg = Math.hypot(d * 52.5 - c.x, c.z), a = Math.atan2(-c.z * (dg < 28 ? 1 : 0.2), d * 52.5 - c.x); i.x = Math.cos(a); i.z = Math.sin(a); i.m = 1; i.spr = m.pr > 3.5; tp += 1 / 60;
          if (c.st === 'run') { if (dg < 19 && rx() < 0.12) m.cmd({ t: 'tiro', p: 0.35 + rx() * 0.35, m: '', x: i.x, z: rx() < 0.5 ? 0.8 : -0.8 }); else if ((m.pr < 2.4 && rx() < 0.09) || tp > 2.6) { tp = 0; const h = (rx() - 0.5) * 2.4; m.cmd({ t: rx() < 0.18 ? 'hueco' : 'pase', p: 0.2 + rx() * 0.3, m: '', x: Math.cos(h) * d, z: Math.sin(h) }); } else if (m.pr < 1.8 && rx() < 0.02) m.cmd({ t: 'regate', x: 0, z: rx() < 0.5 ? 1 : -1 }); }
        } else { tp = 0; if (b.due && b.due.eq !== hum) { i.presion = true; i.ayuda = rx() < 0.5; if (n % 90 === 0 && Math.hypot(c.x - b.x, c.z - b.z) > 9) m.cmd({ t: 'cambio' }); } }
      }
      m.step(1 / 60); m.pasoTanda(1 / 60); n++; m.ev.length = 0; if (m.fase === 'gol' && m.ft < 1) m.trasGol(); if (m.fase === 'descanso') m.siguiente();
      if (Math.hypot(b.x - lx, b.z - lz) > 1.5) { lx = b.x; lz = b.z; lt = n; } if (n - lt > 900) { atas++; console.log('ATASCO', m.fase, m.sp?.k, m.ctrl?.st, b.due?.st, b.mano?.st, b.x.toFixed(1), b.z.toFixed(1)); lt = n; }
    }
    const h = m.eq[hum], r = m.eq[1 - hum]; T.gf += h.gol; T.gc += r.gol; T.v += h.gol > r.gol ? 1 : 0; T.tf += h.st.tiros; T.tc += r.st.tiros; T.pas += h.st.pases; T.bu += h.st.buenos; T.pos += h.st.pos; T.posR += r.st.pos; T.fa = (T.fa || 0) + h.st.faltas;
  }
  console.log(`dif ${dif}: goles ${(T.gf / N).toFixed(1)}-${(T.gc / N).toFixed(1)} victorias ${T.v}/${N} tiros ${(T.tf / N).toFixed(1)}-${(T.tc / N).toFixed(1)} pases ${(T.bu / T.pas * 100).toFixed(0)}% de ${(T.pas / N).toFixed(0)} posesión ${(T.pos / (T.pos + T.posR) * 100).toFixed(0)}% faltas ${(T.fa / N).toFixed(1)} atascos ${atas}`);
}
