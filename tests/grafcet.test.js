/* Sjekker GRAFCET: parser, kjøring mot anleggene, og at oversettingen til stigediagram oppfører seg likt.
   Kjør: node tests/grafcet.test.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const EV = { el() {}, svg() {}, clear() {}, sym: { text() {} }, store: { get: (k, d) => d, set() {} } };
const ctx = { window: { EV }, performance: { now: () => 0 }, setTimeout, clearTimeout, Proxy };
for (const f of ['pls-kjerne.js', 'pls-skap.js', 'pls-grafcet.js', 'pls-anlegg.js', 'pls-anlegg2.js']) vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), ctx);
const P = EV.PLS, G = P.grafcet;
let fail = 0;
function expect(name, cond, extra) { if (!cond) { fail++; console.log('FEIL:', name, extra !== undefined ? JSON.stringify(extra, null, 1) : ''); } else console.log('ok  ', name); }
const sc = id => P.scenarios.find(s => s.id === id);
const asG = (g, s) => Object.assign({ kind: 'grafcet', symbols: [] }, g);

// Parser
const ok = s => { try { G.parse(s); return true; } catch (e) { return false; } };
expect('parser: OG, ELLER, IKKE, parentes', ok('/S0 + (B1 · ↑S1) * t/X3/2,5s'));
expect('parser: avviser «S1 S2»', !ok('S1 S2'));
expect('parser: avviser tom', !ok(''));
expect('parser: avviser «S1 +»', !ok('S1 +'));
const d = G.dnf(G.parse('/(A + B) · C'));
expect('dnf: /(A+B)·C = /A·/B·C', d.length === 1 && d[0].length === 3 && d[0][0].neg && d[0][1].neg && !d[0][2].neg, d);
expect('dnf: (A+B)·(C+D) gir 4 produkter', G.dnf(G.parse('(A + B) · (C + D)')).length === 4);

for (const s of P.scenarios.filter(x => x.grafcet)) {
  const g = s.grafcet();
  const c = G.compile(g, s.io, []);
  expect(s.id + ': fasit-GRAFCET uten feil', !c.errors.length, c.errors);
  const r = P.runTests(s, asG(g));
  expect(s.id + ': fasit-GRAFCET består alle krav', r.every(x => x.ok), r.filter(x => !x.ok));
  const lad = G.toLadder(g, s.io, []);
  expect(s.id + ': oversettes til stigediagram', !lad.error, lad.error);
  if (!lad.error) {
    const ce = P.compile(lad, s.io).errors;
    expect(s.id + ': oversatt stigediagram kompilerer', !ce.length, ce);
    const r2 = P.runTests(s, lad);
    expect(s.id + ': oversatt stigediagram består alle krav (' + lad.networks.length + ' nettverk)', r2.every(x => x.ok), r2.filter(x => !x.ok));
  }
  if (s.skap) { const r3 = P.runTests(s, asG(g), { wires: s.skap.fasit }); expect(s.id + ': GRAFCET gjennom skapkoblingen', r3.every(x => x.ok), r3.filter(x => !x.ok)); }
}
// Typiske GRAFCET-feil på garasjen
const gs = sc('garasje');
const g1 = gs.grafcet(); g1.trans[1].cond = 'S2_Ned · S0_Stopp · B2_Nede · B3_Fotocelle';
let r = P.runTests(gs, asG(g1));
expect('garasje: valg som ikke utelukker hverandre stryker forriglingen', !r[3].ok, r.map(x => x.ok));
const g2 = gs.grafcet(); g2.trans = g2.trans.filter(t => t.id !== 5);
r = P.runTests(gs, asG(g2));
expect('garasje: uten snu-overgang stryker fotocellekravet', !r[4].ok && r[0].ok, r.map(x => x.ok));
const g3 = gs.grafcet(); g3.steps.forEach(s => { s.init = false; });
expect('garasje: uten initialtrinn gir feil', G.compile(g3, gs.io, []).errors.some(e => /initialtrinn/.test(e.msg)));
const g4 = gs.grafcet(); g4.trans[0].cond = 'S1_Opp · Tull';
expect('garasje: ukjent signal gir feil', G.compile(g4, gs.io, []).errors.some(e => /Tull/.test(e.msg)));
// Flanke: ↑S1 i lampa
const gl = sc('lampe').grafcet(); gl.trans[0].cond = '↑S1_Paa · S2_Av';
r = P.runTests(sc('lampe'), asG(gl));
expect('lampe: med flanke består', r.every(x => x.ok), r);
const lad = G.toLadder(gl, sc('lampe').io, []);
expect('lampe: flanke oversettes til P-kontakt', !lad.error && JSON.stringify(lad.networks).includes('"t":"p"'), lad.error);

console.log(fail ? `\n${fail} feil` : '\nAlle GRAFCET-tester ok');
process.exit(fail ? 1 : 0);
