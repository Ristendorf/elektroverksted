/* Sjekker feilsøkingsfeilene: hver feil gir et målbart avvik fra det feilfrie skapet, og motorfeilene gir riktig symptom.
   Kjør: node tests/feil.test.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const EV = { el() {}, svg() {}, clear() {}, sym: { text() {} }, store: { get: (k, d) => d, set() {} }, rnd: { pick: a => a[0] }, num: v => String(+(+v).toPrecision(3)).replace('.', ',') };
const ctx = { window: { EV }, performance: { now: () => 0 }, setTimeout, clearTimeout, Proxy, requestAnimationFrame() {} };
for (const f of ['pls-kjerne.js', 'pls-skap.js', 'pls-anlegg.js', 'pls-anlegg2.js', 'pls-feil.js']) vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), ctx);
const P = EV.PLS, K = P.skap, F = P.feil;
let fail = 0;
const ok = (name, c, info) => { if (c) console.log('ok  ', name); else { fail++; console.log('FEIL:', name, info === undefined ? '' : info); } };

/* PLS-anleggene: feilen gjør at minst ett krav stryker (unntatt der symptomet bare er i lyset eller to faser) */
for (const s of P.scenarios) {
  for (const f of P.faults[s.id] || []) {
    const fx = F.applyFault(s.skap, s.skap.fasit, f);
    const sF = Object.assign({}, s, { skap: fx.sk });
    if (f.id === 'H1' || f.id === '3L+') {
      const lampOn = (sk, wires) => { const b = s.plant({}); const w = P.wire(Object.assign({}, s, { skap: sk }), wires, b); const q = { 'Q0.0': true, 'Q0.2': true }; for (let i = 0; i < 3; i++) w.step(0.01, q); return b.lamp; };
      ok(s.id + '/' + f.id + ': lampa lyser ikke, men gjør det uten feilen', !lampOn(fx.sk, fx.wires) && lampOn(s.skap, s.skap.fasit));
    } else {
      const res = P.runTests(sF, s.solution(), { wires: fx.wires });
      ok(s.id + '/' + f.id + ': minst ett krav stryker', res.some(r => !r.ok), res.map(r => r.ok));
    }
    ok(s.id + '/' + f.id + ': feilen finnes i diagnoselista', P.faults[s.id].filter(x => x.id === f.id).length === 1);
  }
}

/* Motorstart */
const phys = (sk, btn) => K.physOf(sk, { btn: Object.assign({ S0: false, S1: false }, btn) });
function run(f, btn, force) {
  const fx = f ? F.applyFault(F.MOTOR_SK, F.MOTOR_WIRES, f) : { sk: F.MOTOR_SK, wires: F.MOTOR_WIRES };
  const st = { cont: {}, photo: {}, trip: Object.assign({}, fx.sk.trip || {}), force };
  let ev;
  for (let i = 0; i < 4; i++) ev = K.evalSkap(fx.sk, fx.wires, phys(fx.sk, btn), {}, st, true);
  return { ev, st, fx };
}
const byId = id => F.MOTOR_FAULTS.find(f => f.id === id);
const ok0 = run(null, { S1: true });
ok('motor feilfri: Start trekker K1, motor med klokka', ok0.ev.cont.K1 && ok0.ev.motor === 1, ok0.ev);
const fx0 = F.applyFault(F.MOTOR_SK, F.MOTOR_WIRES, {}), st0 = ok0.st;
for (let i = 0; i < 3; i++) ok0.ev = K.evalSkap(fx0.sk, fx0.wires, phys(fx0.sk, {}), {}, st0, true);
ok('motor feilfri: selvhold etter slipp', ok0.ev.cont.K1 && ok0.ev.motor === 1);
ok('motor feilfri: 400 V Q1.1–Q1.3', K.voltage(fx0.sk, ok0.ev, 'Q1.1', 'Q1.3') === '400 V', K.voltage(fx0.sk, ok0.ev, 'Q1.1', 'Q1.3'));
ok('motor feilfri: 230 V Q1.1–PE', K.voltage(fx0.sk, ok0.ev, 'Q1.1', 'L.PE') === '230 V', K.voltage(fx0.sk, ok0.ev, 'Q1.1', 'L.PE'));
ok('motor feilfri: 230 V over spolen', /230 V/.test(K.voltage(fx0.sk, ok0.ev, 'K1.A1', 'K1.A2')), K.voltage(fx0.sk, ok0.ev, 'K1.A1', 'K1.A2'));
ok('motor feilfri: spole med lampe parallelt 461 Ω', /^461/.test(K.resistance(fx0.sk, fx0.wires, phys(fx0.sk, {}), {}, 'K1.A1', 'K1.A2')), K.resistance(fx0.sk, fx0.wires, phys(fx0.sk, {}), {}, 'K1.A1', 'K1.A2'));
ok('motor feilfri: PE gjennomgang', /0,1/.test(K.resistance(fx0.sk, fx0.wires, phys(fx0.sk, {}), {}, 'L.PE', 'M1.PE')));

for (const id of ['L3', 'K1-34', 'vikling']) { const r = run(byId(id), { S1: true }); ok('motor ' + id + ': to faser', r.ev.twoPh && !r.ev.motor, r.ev); }
{ const r = run(byId('selvhold'), { S1: true }); const e = K.evalSkap(r.fx.sk, r.fx.wires, phys(r.fx.sk, {}), {}, r.st, true); ok('motor selvhold: K1 faller ved slipp', r.ev.cont.K1 && !e.cont.K1); }
{ const r = run(byId('spole'), { S1: true }); ok('motor spole: K1 trekker ikke, lampa lyser', !r.ev.cont.K1 && r.ev.lamps.H1, r.ev); ok('motor spole: bare lampa (2,6 kΩ) over spolen', /^2600/.test(K.resistance(r.fx.sk, r.fx.wires, phys(r.fx.sk, {}), {}, 'K1.A1', 'K1.A2'))); }
{ const r = run(byId('stopp'), { S1: true }); ok('motor stopp: K1 trekker ikke', !r.ev.cont.K1); ok('motor stopp: 0 V på S0.12', !/230/.test(K.voltage(r.fx.sk, r.ev, 'S0.12', 'G1.-'))); }
{ const r = run(byId('mv'), { S1: true }); ok('motor mv: K1 trekker ikke', !r.ev.cont.K1); ok('motor mv: 230 V på 95, ikke på 96', /230/.test(K.voltage(r.fx.sk, r.ev, 'Q1.95', 'G1.-')) && !/230/.test(K.voltage(r.fx.sk, r.ev, 'Q1.96', 'G1.-'))); }
{ const r = run(byId('faser'), { S1: true }); ok('motor faser: går mot klokka', r.ev.motor === -1, r.ev.motor); }
{ const r = run(byId('PE'), { S1: true }); ok('motor PE: går normalt', r.ev.motor === 1); ok('motor PE: OL mellom PE og motor', /OL/.test(K.resistance(r.fx.sk, r.fx.wires, phys(r.fx.sk, {}), {}, 'L.PE', 'M1.PE'))); }
{ const r = run(byId('vikling'), {}); const R = (a, b) => K.resistance(r.fx.sk, r.fx.wires, phys(r.fx.sk, {}), {}, a, b); ok('motor vikling: V–W 12 Ω, U–V OL', /12/.test(R('M1.V', 'M1.W')) && /OL/.test(R('M1.U', 'M1.V')), [R('M1.V', 'M1.W'), R('M1.U', 'M1.V')]); }

console.log(fail ? fail + ' feil' : 'Alle feilsøkingstester ok');
process.exit(fail ? 1 : 0);
