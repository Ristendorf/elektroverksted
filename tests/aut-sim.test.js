/* Sjekker simuleringskjernen for reguleringssløyfer.
   Kjør: node tests/aut-sim.test.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const EV = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/aut-sim.js'), 'utf8'), { window: { EV } });
const S = EV.AUT.sim;
let fail = 0;
function expect(name, cond, extra) { if (!cond) { fail++; console.log('FEIL:', name, extra !== undefined ? JSON.stringify(extra) : ''); } else console.log('ok  ', name); }

// Transmitter og skalering
expect('4 mA = 0 %, 20 mA = 100 %', Math.abs(S.mA(0) - 4) < 1e-9 && Math.abs(S.mA(100) - 20) < 1e-9);
expect('12 mA = 50 %', Math.abs(S.mA(50) - 12) < 1e-9);
const m1 = S.measure(2, 0, 4);
expect('2 m i 0–4 m gir 12 mA', Math.abs(m1.ma - 12) < 1e-9, m1);
const m2 = S.measure(5, 0, 4);
expect('over området metter på 20,5 mA (NE 43)', Math.abs(m2.ma - 20.5) < 1e-9, m2);
const m3 = S.measure(-1, 0, 4);
expect('under området metter på 3,8 mA (NE 43)', Math.abs(m3.ma - 3.8) < 1e-9, m3);

// Riktig virkning ut fra prosessforsterkningen
expect('nivå med ventil på utløpet trenger direkte virkning', S.rightAction('nivaaUt') === 'direkte');
expect('nivå med ventil på innløpet trenger omvendt virkning', S.rightAction('nivaaInn') === 'omvendt');
expect('temperatur med dampventil trenger omvendt virkning', S.rightAction('temp') === 'omvendt');
expect('kjøling med kjølevannsventil trenger direkte virkning', S.rightAction('kjoling') === 'direkte');
expect('trykk med ventil på gassutløpet trenger direkte virkning', S.rightAction('trykk') === 'direkte');

// Alle modeller: riktig virkning og fornuftig innstilling er stabil, feil virkning løper løpsk
const CASES = {
  nivaaUt: { sp: 2, step: 2.8, dur: 900, kp: 4, ti: 120 },
  nivaaInn: { sp: 2, step: 2.8, dur: 900, kp: 4, ti: 120 },
  temp: { sp: 65, step: 80, dur: 600, kp: 2, ti: 40 },
  kjoling: { sp: 45, step: 35, dur: 400, kp: 2, ti: 30 },
  trykk: { sp: 5, step: 4, dur: 120, kp: 2, ti: 6 },
  stromning: { sp: 25, step: 35, dur: 30, kp: 1, ti: 1.5 },
  turtall: { sp: 735, step: 1200, dur: 20, kp: 0.5, ti: 1.2 }
};
for (const [id, c] of Object.entries(CASES)) {
  const act = S.rightAction(id);
  const scen = { dur: c.dur, events: [{ t: c.dur * 0.1, sp: c.step }] };
  const ok = S.run({ model: id, action: act, fail: 'FC', kp: c.kp, ti: c.ti, sp: c.sp, pv0: c.sp }, scen);
  expect(id + ': riktig virkning er stabil og når settpunktet', !ok.metrics.runaway && ok.metrics.sse < 1 && isFinite(ok.metrics.settle), ok.metrics);
  const bad = S.run({ model: id, action: act === 'direkte' ? 'omvendt' : 'direkte', fail: 'FC', kp: c.kp, ti: c.ti, sp: c.sp, pv0: c.sp }, scen);
  expect(id + ': feil virkning løper løpsk', bad.metrics.runaway, bad.metrics);
}

// For høy forsterkning gir svingninger
const osc = S.run({ model: 'trykk', action: 'direkte', fail: 'FC', kp: 10, ti: 3, sp: 5, pv0: 5 }, { dur: 120, events: [{ t: 12, sp: 4 }] });
expect('trykk: Kp = 10 gir vedvarende svingninger', osc.metrics.osc >= 5 && !isFinite(osc.metrics.settle), osc.metrics);
// For lang integraltid gir tregt innsving
const slow = S.run({ model: 'temp', action: 'omvendt', fail: 'FC', kp: 0.5, ti: 80, sp: 65, pv0: 65 }, { dur: 600, events: [{ t: 60, sp: 80 }] });
expect('temp: Kp 0,5 og Ti 80 s svinger ikke inn på 300 s', slow.metrics.settle > 300, slow.metrics);

// Luftbortfall: ventilen går til sikker stilling
const fc = S.run({ model: 'temp', action: 'omvendt', fail: 'FC', kp: 2, ti: 40, sp: 65, pv0: 65 }, { dur: 400, events: [{ t: 50, luft: false }] });
expect('FC-ventil lukker ved luftbortfall (posisjon 0 %)', fc.pos[fc.pos.length - 1] < 1, fc.pos[fc.pos.length - 1]);
expect('dampventil FC: temperaturen faller mot 20 °C', fc.pv[fc.pv.length - 1] < 25, fc.pv[fc.pv.length - 1]);
const fo = S.run({ model: 'kjoling', action: 'direkte', fail: 'FO', kp: 2, ti: 30, sp: 45, pv0: 45 }, { dur: 300, events: [{ t: 30, luft: false }] });
expect('FO-ventil åpner ved luftbortfall (posisjon 100 %)', fo.pos[fo.pos.length - 1] > 99, fo.pos[fo.pos.length - 1]);
expect('kjølevann FO: temperaturen faller (trygg side)', fo.pv[fo.pv.length - 1] < 25, fo.pv[fo.pv.length - 1]);

// Feil måleområde: regulatoren holder feil fysisk verdi
const wr = S.run({ model: 'nivaaUt', action: 'direkte', fail: 'FC', kp: 4, ti: 120, sp: 2, pv0: 2, lo: 0, hi: 8 }, { dur: 900, events: [] });
expect('måleområde 0–8 m i stedet for 0–4 m: sløyfa er fortsatt stabil', !wr.metrics.runaway, wr.metrics);

// Forstyrrelse: kriteriene fanger avviket
const d = S.run({ model: 'nivaaUt', action: 'direkte', fail: 'FC', kp: 4, ti: 120, sp: 2, pv0: 2 }, { dur: 900, events: [{ t: 90, dist: 0.3 }] });
expect('forstyrrelse 30 % mer innløp gir målbart avvik', d.metrics.distDev > 0.5 && d.metrics.distDev < 20, d.metrics);
const chk = S.check(d.metrics, { distDev: 10, sse: 1 });
expect('check() gir liste med kriterier', chk.length === 3 && chk.every(x => typeof x.ok === 'boolean'), chk);

console.log(fail ? '\n' + fail + ' FEIL' : '\nAlle tester bestått');
process.exit(fail ? 1 : 0);
