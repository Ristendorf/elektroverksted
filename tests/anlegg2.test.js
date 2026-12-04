/* Typiske feil i de nye anleggene (motorstart, trafikklys, transportbånd, blandetank, stjerne–trekant) skal fanges
   av kravene eller av skapsjekken. Kjør: node tests/anlegg2.test.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const EV = { el() {}, svg() {}, clear() {}, sym: { text() {} }, store: { get: (k, d) => d, set() {} }, num: v => String(v) };
const ctx = { window: { EV }, performance: { now: () => 0 }, setTimeout, clearTimeout, Proxy };
for (const f of ['pls-kjerne.js', 'pls-skap.js', 'pls-anlegg.js', 'pls-anlegg2.js']) vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), ctx);
const P = EV.PLS, N = P.N, K = P.skap;
let fail = 0;
const ok = (name, c, info) => { if (c) console.log('ok  ', name); else { fail++; console.log('FEIL:', name, info === undefined ? '' : JSON.stringify(info, null, 1)); } };
const sc = id => P.scenarios.find(s => s.id === id);
const res = (id, nets, syms) => P.runTests(sc(id), { symbols: syms || sc(id).solution().symbols, networks: nets }).map(r => r.ok);
const swapNet = (id, i, net) => { const s = sc(id).solution(); s.networks[i] = net; return P.runTests(sc(id), s).map(r => r.ok); };
const dropNet = (id, i) => { const s = sc(id).solution(); s.networks.splice(i, 1); return P.runTests(sc(id), s).map(r => r.ok); };
const without = (w, a, b) => w.filter(x => !((x[0] === a && x[1] === b) || (x[0] === b && x[1] === a)));
const swapW = (w, a, b, a2, b2) => w.map(x => (x[0] === a && x[1] === b ? [a2, b2, x[2]] : x));

ok('rekkefølge på oversiden', P.scenarios.map(s => s.id).join() === 'lampe,motorstart,garasje,trafikklys,transportband,blandetank,stjernetrekant', P.scenarios.map(s => s.id));

/* Motorstart */
let r = swapNet('motorstart', 0, N('', [{ c: ['no:S1_Start', 'no:S0_Stopp'], o: 'coil:K1_Motor' }, { c: ['no:K1_Motor'] }], [[0, 1]]));
ok('motorstart: uten motorvern i serie stryker vern-kravet', r[0] && !r[3], r);
r = swapNet('motorstart', 0, N('', [{ c: ['no:S1_Start', 'no:S0_Stopp', 'no:F1_Motorvern'], o: 'coil:K1_Motor' }]));
ok('motorstart: uten selvhold stryker første krav', !r[0], r);
r = swapNet('motorstart', 0, N('', [{ c: ['no:S1_Start'], o: 'coil:K1_Motor' }, { c: ['no:K1_Motor', 'no:S0_Stopp', 'no:F1_Motorvern'] }], [[0, 1]]));
ok('motorstart: stopp bare i selvholdsgrenen stryker prioritet', !r[2], r);
const ms = sc('motorstart');
let c = K.check(ms, without(ms.skap.fasit, 'Q1.96', 'A1.I0.2'), 'all');
ok('motorstart skap: 95–96 ikke koblet fanges', !c.ok && c.items.some(i => !i.ok && /I0\.2/.test(i.text)), c.items.filter(i => !i.ok));

/* Trafikklys */
r = swapNet('trafikklys', 5, N('', [{ c: ['no:Syklus'], o: 'ton:T_Gaa:6' }]));
ok('trafikklys: fotgjengergrønt samtidig med bilrødt stryker', !r[2], r);

/* Transportbånd */
r = res('transportband', [N('', [{ c: ['no:S1_Start', 'no:S0_Stopp', 'nc:C_Pakker'], o: 'coil:K1_Baand' }, { c: ['no:K1_Baand'] }], [[0, 1]]), N('', [{ c: ['no:B1_Pakke'], o: 'ctu:C_Pakker:10' }]),
  N('', [{ c: ['no:S2_Ny_kasse'], o: 'reset:C_Pakker' }, { c: ['nc:S0_Stopp'] }], [[0, 1]]), N('', [{ c: ['no:C_Pakker'], o: 'coil:H1_Kasse_full' }])]);
ok('transportbånd: stopp som nullstiller telleren stryker', !r[5] && r[2], r);
r = swapNet('transportband', 1, N('', [{ c: ['no:B1_Pakke'], o: 'ctu:C_Pakker:11' }]));
ok('transportbånd: PV 11 gir overfylt kasse', !r[2], r);

/* Blandetank */
r = dropNet('blandetank', 3);
ok('blandetank: uten timer stryker omrøringen', !r[1], r);
r = dropNet('blandetank', 8);
ok('blandetank: stopp som ikke stopper omrøreren stryker', !r[3], r);

/* Stjerne–trekant */
r = swapNet('stjernetrekant', 3, N('', [{ c: ['no:T_Stjerne'], o: 'ton:T_Pause:0' }]));
ok('stjerne–trekant: uten pause stryker', !r[2] || !r[1], r);
r = swapNet('stjernetrekant', 1, N('', [{ c: ['no:K1_Nett'], o: 'tof:T_Stjerne:5' }]));
ok('stjerne–trekant: feil timertype stryker', r.some(x => !x), r);
const st = sc('stjernetrekant'), sf = st.skap.fasit;
c = K.check(st, sf, 'all');
ok('stjerne–trekant skap: fasit godkjent med stjerne og trekant', c.ok && c.items.some(i => /stjerne/.test(i.text)) && c.items.some(i => /trekant/.test(i.text)), c.items.filter(i => !i.ok));
c = K.check(st, swapW(swapW(sf, 'A1.Q0.1', 'K3.21', 'A1.Q0.1', 'K2.A1'), 'A1.Q0.2', 'K2.21', 'A1.Q0.2', 'K3.A1'), 'all');
ok('stjerne–trekant skap: uten forrigling i hardware fanges', !c.ok && c.items.some(i => !i.ok && /21–22/.test(i.text)), c.items.filter(i => !i.ok));
c = K.check(st, without(sf, 'K2.4', 'K2.6'), 'all');
ok('stjerne–trekant skap: ufullstendig stjernepunkt fanges', !c.ok && c.items.some(i => !i.ok && /stjerne|brummer|spenning/.test(i.text)), c.items.filter(i => !i.ok));
c = K.check(st, swapW(sf, 'K3.2', 'M1.W2', 'K3.2', 'M1.U2'), 'all');
ok('stjerne–trekant skap: feil trekantkobling fanges', !c.ok, c.items.filter(i => !i.ok));
const ev = K.evalSkap(st.skap, sf, {}, {}, { force: { K1: true, K2: true, K3: true } }, false);
ok('stjerne–trekant skap: K2 og K3 samtidig gir kortslutning', /Kortslutning/.test(ev.fault || ''), ev.fault);
ok('stjerne–trekant skap: vikling måler 6 Ω', /^6/.test(K.resistance(st.skap, sf, {}, {}, 'M1.U1', 'M1.U2')), K.resistance(st.skap, sf, {}, {}, 'M1.U1', 'M1.U2'));
/* Uten strøm til PLS-en står alt */
r = P.runTests(ms, ms.solution(), { wires: without(ms.skap.fasit, 'G1.+', 'A1.L+') });
ok('PLS uten L+ gjør ingenting', r.every(x => !x.ok), r);

console.log(fail ? fail + ' feil' : 'Alle tester for de nye anleggene ok');
process.exit(fail ? 1 : 0);
