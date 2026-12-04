/* Sjekker PLS-kjernen og scenarioene: løsningsforslaget skal bestå alle krav, og tomme eller naive program skal stryke.
   Kjør: node tests/pls.test.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const EV = { el() {}, svg() {}, clear() {}, sym: { text() {} }, store: { get: (k, d) => d, set() {} } };
const ctx = { window: { EV }, performance: { now: () => 0 }, setTimeout, clearTimeout };
for (const f of ['pls-kjerne.js', 'pls-anlegg.js', 'pls-anlegg2.js']) vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), ctx);
const P = EV.PLS, N = P.N;
let fail = 0;
function expect(name, cond, extra) { if (!cond) { fail++; console.log('FEIL:', name, extra ? JSON.stringify(extra, null, 1) : ''); } else console.log('ok  ', name); }
const sc = id => P.scenarios.find(s => s.id === id);
const prog = nets => ({ symbols: [], networks: nets });

// Adresser
expect('parseAddr I0.0', P.parseAddr('I0.0') && P.parseAddr('%Q1.7'));
expect('parseAddr avviser I2.0 og Q0.8', !P.parseAddr('I2.0') && !P.parseAddr('Q0.8'));
expect('parseAddr T16 ok, T17 nei', P.parseAddr('T16') && !P.parseAddr('T17'));

// Kompilator fanger feil
let c = P.compile(prog([N('x', [{ c: ['no:Tull'], o: 'coil:Q0.0' }])]), []);
expect('ukjent operand gir feil', c.errors.length > 0, c.errors);
c = P.compile(prog([N('x', [{ c: ['no:Q0.0'], o: 'coil:I0.0' }])]), []);
expect('skrive til inngang gir feil', c.errors.some(e => /inngang/i.test(e.msg)), c.errors);
c = P.compile(prog([N('x', [{ c: ['no:I0.0'], o: 'ton:Q0.0:5' }])]), []);
expect('TON på Q gir feil', c.errors.length > 0, c.errors);

// Fasit består, tomt og naivt stryker
for (const s of P.scenarios) {
  const sol = s.solution();
  const ce = P.compile(sol, s.io).errors;
  expect(s.id + ': fasit kompilerer', ce.length === 0, ce);
  const r = P.runTests(s, sol);
  expect(s.id + ': fasit består alle ' + r.length + ' krav', r.every(x => x.ok), r.filter(x => !x.ok));
  const e = P.runTests(s, P.emptyProgram());
  expect(s.id + ': tomt program stryker alle', e.every(x => !x.ok), e.filter(x => x.ok).map(x => x.title));
}
// Lampe: rekkefølgen avgjør prioritet
let r = P.runTests(sc('lampe'), prog([N('a', [{ c: ['nc:S2_Av'], o: 'reset:H1_Lampe' }]), N('b', [{ c: ['no:S1_Paa'], o: 'set:H1_Lampe' }])]));
expect('lampe: sett etter reset stryker på prioritet', r[0].ok && r[1].ok && !r[2].ok, r);
r = P.runTests(sc('lampe'), prog([N('a', [{ c: ['no:S1_Paa'], o: 'set:H1_Lampe' }]), N('b', [{ c: ['no:S2_Av'], o: 'reset:H1_Lampe' }])]));
expect('lampe: NO-kontakt på NC-knapp stryker', !r[0].ok, r[0]);
// Lampe med selvhold i stedet for S/R
r = P.runTests(sc('lampe'), prog([N('a', [{ c: ['no:S1_Paa', 'no:S2_Av'], o: 'coil:H1_Lampe' }, { c: ['no:H1_Lampe'] }], [[0, 1]])]));
expect('lampe: selvhold er også godkjent', r.every(x => x.ok), r);

// Garasje: uten forrigling og uten fotocelle
const g = sc('garasje'), sol = g.solution();
const noInter = JSON.parse(JSON.stringify(sol));
noInter.networks[1].cells[0][4] = { t: 'wire' }; noInter.networks[2].cells[0][3] = { t: 'wire' };
r = P.runTests(g, noInter);
expect('garasje: uten forrigling stryker forriglingskravet', !r[3].ok && r[0].ok, r.map(x => x.ok + ' ' + (x.detail || '')));
const noPhoto = JSON.parse(JSON.stringify(sol));
noPhoto.networks[1].cells[0][3] = { t: 'wire' };
r = P.runTests(g, noPhoto);
expect('garasje: uten fotocelle stryker fotocellekravene', !r[4].ok && !r[5].ok && r[1].ok, r.map(x => x.ok + ' ' + (x.detail || '')));
const noLim = JSON.parse(JSON.stringify(sol));
noLim.networks[2].cells[0][2] = { t: 'wire' };
r = P.runTests(g, noLim);
expect('garasje: uten endebryter oppe gir motorvern', !r[0].ok && /motorvern/.test(r[0].detail), r[0]);
const ton = JSON.parse(JSON.stringify(sol));
ton.networks[3].cells[0][P.W].t = 'ton';
r = P.runTests(g, ton);
expect('garasje: TON i stedet for TOF stryker lyskravet', !r[6].ok, r[6]);

console.log(fail ? `\n${fail} feil` : '\nAlt ok');
process.exit(fail ? 1 : 0);
