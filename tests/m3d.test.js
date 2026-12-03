/* Sjekker at 3D-formene er lukkede skall med normaler ut (fortegnet volum stemmer med fasit).
   Kjør: node tests/m3d.test.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { window: { EV: {} }, Math, Array, Object, performance: { now: () => 0 } };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/m3d.js'), 'utf8'), ctx);
const { S } = ctx.window.EV.m3d;
let fail = 0;
function near(name, faces, want, tol) {
  const v = S.volume(faces), ok = Math.abs(v - want) <= (tol || 0.03) * Math.abs(want);
  if (!ok) fail++;
  console.log((ok ? 'ok   ' : 'FEIL ') + name + ': volum ' + v.toFixed(4) + ' (ventet ' + want.toFixed(4) + ')');
}
const PI = Math.PI, seg = 48, poly = n => 0.5 * n * Math.sin(2 * PI / n); // areal av n-kant med r = 1
near('boks', S.box(1, 2, 3, 2, 3, 4), 24, 1e-9);
for (const ax of ['x', 'y', 'z']) near('sylinder ' + ax, S.cyl(0.5, -1, 1, { axis: ax, seg }), 2 * 0.25 * poly(seg));
near('rør', S.tube(0.5, 1, 0, 2, { axis: 'x', seg }), 2 * (1 - 0.25) * poly(seg));
near('rørsektor', S.tube(0.5, 1, 0, 1, { axis: 'y', seg, a0: 0.3, a1: 1.3 }), 1 * (1 - 0.25) / 2 * seg * Math.sin(1 / seg) * 1, 0.01);
near('E-profil (konkav)', S.prism([[0, 0], [3, 0], [3, 3], [2, 3], [2, 1], [1, 1], [1, 3], [0, 3]], 0, 1, { axis: 'z' }), 7);
near('E-profil med klokka', S.prism([[0, 0], [0, 3], [1, 3], [1, 1], [2, 1], [2, 3], [3, 3], [3, 0]], 0, 2, { axis: 'y' }), 14);
near('torus', S.torus(1, 0.1, { seg: 64, sides: 16 }), 2 * PI * 1 * PI * 0.01, 0.05);
const h = S.helix({ axis: 'x', R: 0.5, r: 0.05, turns: 6, w0: -1, w1: 1, steps: 24, sides: 12 });
const L = Math.hypot(2 * PI * 0.5 * 6, 2);
near('skrue (12-kant tverrsnitt)', h, L * 0.0025 * 0.5 * 12 * Math.sin(PI / 6), 0.04);
console.log(fail ? fail + ' feil' : 'Alle 3D-tester ok');
process.exit(fail ? 1 : 0);
