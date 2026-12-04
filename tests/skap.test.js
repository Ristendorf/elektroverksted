/* Sjekker PLS-oppkoblingen: løsningsforslaget godkjennes og kjører anlegget, og typiske koblingsfeil fanges.
   Kjør: node tests/skap.test.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const EV = { el() {}, svg() {}, clear() {}, sym: { text() {} }, store: { get: (k, d) => d, set() {} } };
const ctx = { window: { EV }, performance: { now: () => 0 }, setTimeout, clearTimeout, Proxy };
for (const f of ['pls-kjerne.js', 'pls-skap.js', 'pls-anlegg.js', 'pls-anlegg2.js']) vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), ctx);
const P = EV.PLS, K = P.skap;
let fail = 0;
const sc = id => P.scenarios.find(s => s.id === id);
function expect(name, r, wantOk, re) {
  const good = r.ok === wantOk && (!re || r.items.some(i => !i.ok && re.test(i.text)));
  if (!good) { fail++; console.log('FEIL:', name); r.items.filter(i => !i.ok).forEach(i => console.log('     -', i.text)); if (wantOk === false && r.ok) console.log('     (ble godkjent)'); }
  else console.log('ok  ', name);
}
const without = (w, a, b) => w.filter(x => !(x[0] === a && x[1] === b));
const swap = (w, a, b, a2, b2) => w.map(x => (x[0] === a && x[1] === b ? [a2, b2, x[2]] : x));

for (const s of P.scenarios) {
  expect(s.id + ': fasit godkjent', K.check(s, s.skap.fasit, 'all'), true);
  const res = P.runTests(s, s.solution(), { wires: s.skap.fasit });
  const bad = res.filter(x => !x.ok);
  if (bad.length) { fail++; console.log('FEIL:', s.id, 'fasitprogram gjennom fasitkobling', bad); } else console.log('ok  ', s.id + ': alle krav går gjennom koblingen');
  const e = P.runTests(s, s.solution(), { wires: [] });
  if (e.some(x => x.ok)) { fail++; console.log('FEIL:', s.id, 'uten ledninger består noe'); } else console.log('ok  ', s.id + ': uten ledninger stryker alt');
}
const L = sc('lampe'), lf = L.skap.fasit;
expect('lampe: S2 med NO avvises', K.check(L, swap(swap(lf, 'S1.13', 'S2.11', 'S1.13', 'S2.13'), 'S2.12', 'A1.I0.1', 'S2.14', 'A1.I0.1'), 'all'), false, /NO-kontakten/);
expect('lampe: mangler 1M', K.check(L, without(lf, 'A1.M', 'A1.1M'), 'all'), false, /1M/);
expect('lampe: mangler 3L+', K.check(L, without(lf, 'G1.+', 'A1.3L+'), 'all'), false, /3L\+/);
expect('lampe: S1 på feil inngang', K.check(L, swap(lf, 'S1.14', 'A1.I0.0', 'S1.14', 'A1.I0.2'), 'all'), false, /I0\.2/);
expect('lampe: kortslutning 24 V', K.check(L, lf.concat([['G1.+', 'G1.-', 'mbla']]), 'all'), false, /Kortslutning/);
expect('lampe: lampe til 0 V mangler', K.check(L, without(lf, 'H1.X2', 'A1.3M'), 'all'), false, /H1|Lampe/);

const G = sc('garasje'), gf = G.skap.fasit;
expect('garasje: uten forrigling i hardware', K.check(G, swap(swap(gf, 'A1.Q0.0', 'K2.21', 'A1.Q0.0', 'K1.A1'), 'A1.Q0.1', 'K1.21', 'A1.Q0.1', 'K2.A1'), 'all'), false, /forriglet|21–22/);
expect('garasje: K2 samme fasefølge', K.check(G, swap(swap(gf, 'K2.2', 'M1.W', 'K2.2', 'M1.U'), 'K2.6', 'M1.U', 'K2.6', 'M1.W'), 'ac'), false, /samme vei|feil vei/);
expect('garasje: forbi motorvernet', K.check(G, swap(swap(swap(gf, 'Q1.2', 'K1.1', 'L.L1', 'K1.1'), 'Q1.4', 'K1.3', 'L.L2', 'K1.3'), 'Q1.6', 'K1.5', 'L.L3', 'K1.5'), 'ac'), false, /motorvernet/);
expect('garasje: to faser', K.check(G, without(gf, 'K1.6', 'M1.W'), 'ac'), false, /to faser/);
expect('garasje: PE mangler', K.check(G, without(gf, 'L.PE', 'M1.PE'), 'ac'), false, /jordet|PE/);
expect('garasje: stopp med NO', K.check(G, swap(swap(gf, 'S2.13', 'S0.11', 'S2.13', 'S0.13'), 'S0.12', 'A1.I0.2', 'S0.14', 'A1.I0.2'), 'dc'), false, /NC/);
expect('garasje: fotocelle uten 0 V', K.check(G, without(gf, 'B3.BU', 'G1.-'), 'dc'), false, /Fotocell|BU/);
expect('garasje: 400 V på styrestrøm', K.check(G, gf.concat([['L.L1', 'A1.Q0.3', 'brun']]), 'all'), false, /400 V/);
expect('garasje: kortslutning når begge trekker uten forrigling', K.check(G, gf.concat([['K1.1', 'K1.2', 'brun']]), 'all'), false, /Kortslutning|spenning uten/);
expect('garasje: gulgrønn til fase', K.check(G, gf.map(w => w[0] === 'L.L1' ? [w[0], w[1], 'gg'] : w), 'all'), false, /Gulgrønn/);
// Kjøring: K1 gjennom koblingen går opp, med S1 kort
const sim = new P.Sim(G, G.solution(), { pos: 0, wires: gf });
sim.press('S1', 0.3); sim.run(2);
if (!(sim.plant.pos > 0.1 && sim.plant.skapEv().cont.K1)) { fail++; console.log('FEIL: garasje går ikke opp gjennom koblingen', sim.plant.pos, sim.plant.fault); } else console.log('ok   garasje: porten går opp, K1 trukket i skapet');
console.log(fail ? `\n${fail} feil` : '\nAlle skaptester ok');
process.exit(fail ? 1 : 0);
