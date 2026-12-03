/* Sjekker koblingsoppgavene: løsningsforslaget skal godkjennes, og typiske feil skal fanges.
   Kjør: node tests/kobling.test.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const EV = { el() {}, svg() {}, sym: { text() {} }, store: { get: (k, d) => d, set() {} } };
const ctx = { window: { EV } };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/kobling.js'), 'utf8'), ctx);
const T = EV.koblingTasks, check = EV.koblingCheck;
let fail = 0;
function expect(name, cond, r) { if (!cond) { fail++; console.log('FEIL:', name, r ? JSON.stringify(r.items) : ''); } else console.log('ok  ', name); }
const task = id => T.find(t => t.id === id);
const swap = (w, from, to) => w.map(x => x.map(v => v === from ? to : v));

T.forEach(t => expect('fasit godkjent: ' + t.id, check(t, t.fasit).ok, check(t, t.fasit)));
// Lysbryter som bryter N
let t = task('lys');
let r = check(t, [['T.L', 'LA.L', 'brun'], ['T.N', 'S1.L', 'bla'], ['S1.1', 'LA.N', 'bla'], ['T.PE', 'LA.PE', 'gg']]);
expect('lys: bryter i N avvises', !r.ok && r.items.some(i => !i.ok && /N/.test(i.text)), r);
r = check(t, [['T.L', 'LA.L', 'brun'], ['T.N', 'LA.N', 'bla'], ['T.PE', 'LA.PE', 'gg']]);
expect('lys: uten bryter avvises', !r.ok, r);
r = check(t, [['T.L', 'S1.L', 'brun'], ['S1.1', 'T.N', 'svart']]);
expect('lys: kortslutning oppdages', !r.ok && /Kortslutning/.test(r.items[0].text), r);
r = check(t, t.fasit.map(w => w[2] === 'gg' ? [w[0], w[1], 'svart'] : w));
expect('lys: PE i feil farge avvises', !r.ok, r);
// Trappekobling: korrespondenter krysset virker fortsatt (bare invertert)
t = task('trapp');
r = check(t, swap(swap(t.fasit, 'B.1', 'X'), 'B.2', 'B.1').map(w => w.map(v => v === 'X' ? 'B.2' : v)));
expect('trapp: krysset korrespondent er ok', r.ok, r);
r = check(t, swap(t.fasit, 'B.L', 'B.1').map((w, i) => i === 1 ? ['A.1', 'B.L', 'svart'] : w));
expect('trapp: felles feil plassert avvises', !r.ok, r);
// Korskobling med korsbryteren rett i serie (1-3 og 2-4 til samme side) fungerer ikke for alle
t = task('kors');
r = check(t, t.fasit.map(w => w[0] === 'K.3' ? ['K.2', 'B.1', 'svart'] : w[0] === 'K.4' ? ['K.1', 'B.2', 'gra'] : w));
expect('kors: feil på korsbryter avvises', !r.ok, r);
// Stikkontakt med L/N byttet
t = task('stikk');
r = check(t, t.fasit.map(w => w[1] === 'B.L' ? ['A.L', 'B.N', 'brun'] : w[1] === 'B.N' ? ['A.N', 'B.L', 'bla'] : w));
expect('stikk: L/N byttet avvises', !r.ok && r.items.some(i => /byttet/.test(i.text)), r);
// Motor: trekant der stjerne er ønsket
r = check(task('stjerne'), task('trekant').fasit);
expect('stjerne: trekant avvises med forklaring', !r.ok && r.items.some(i => /brenner/.test(i.text)), r);
r = check(task('trekant'), task('stjerne').fasit);
expect('trekant: stjerne avvises', !r.ok, r);
r = check(task('stjerne'), [['T.L2', 'M.U1', 'brun'], ['T.L1', 'M.V1', 'svart'], ['T.L3', 'M.W1', 'gra'], ['M.W2', 'M.U2', 'gra'], ['M.V2', 'M.U2', 'gra'], ['T.PE', 'M.PE', 'gg']]);
expect('stjerne: byttet fasefølge er fortsatt stjerne', r.ok, r);
r = check(task('stjerne'), [['T.L1', 'M.U1', 'brun'], ['T.L2', 'M.U2', 'svart']]);
expect('stjerne: ufullstendig avvises', !r.ok, r);
console.log(fail ? fail + ' feil' : 'Alle koblingstester ok');
process.exit(fail ? 1 : 0);
