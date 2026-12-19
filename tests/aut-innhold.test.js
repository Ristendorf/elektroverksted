/* Sjekker innholdet i automasjonsdelen:
   - alle oppdrag og steg er gyldige, og alle kompetansemål som nevnes finnes
   - regneoppgavene: fasiten er et endelig tall og stemmer med siste uthevede tall i løsningsforslaget
   - sløyfeoppgavene: riktig oppsett består kravene, feil virkning stryker, og tuningoppgavene stryker med startverdiene
   - PLS-oppdragene peker på anlegg som finnes
   - alle 69 kompetansemålene i AUT02-03 og AUT03-05 er dekket av minst ett oppdrag
   - eksamenscasene og fagprøvecasene viser til gyldige mål
   Kjør: node tests/aut-innhold.test.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const EV = { el() {}, svg() {}, clear() {}, sym: { text() {} }, store: { get: (k, d) => d, set() {} } };
const ctx = { window: { EV }, performance: { now: () => 0 }, setTimeout, clearTimeout, console };
const files = ['pls-kjerne.js', 'pls-anlegg.js', 'pls-anlegg2.js', 'aut-sim.js', 'aut-maal.js', 'aut-innhold1.js', 'aut-innhold2.js', 'aut-innhold3.js', 'aut-eksamen.js'];
for (const f of files) {
  const p = path.join(__dirname, '../js', f);
  if (fs.existsSync(p)) vm.runInNewContext(fs.readFileSync(p, 'utf8'), ctx);
  else console.log('(mangler ' + f + ')');
}
const A = EV.AUT, S = A.sim;
let fail = 0, n = 0;
function expect(name, cond, extra) { n++; if (!cond) { fail++; console.log('FEIL:', name, extra !== undefined ? JSON.stringify(extra).slice(0, 400) : ''); } }

expect('69 kompetansemål', Object.keys(A.MAAL).length === 69, Object.keys(A.MAAL).length);
const ids = new Set(), covered = new Set();
const parseNo = s => parseFloat(String(s).replace(/\s| /g, '').replace('−', '-').replace(',', '.'));

function sjekkSteg(st, t) {
      if (st.type === 'mc') {
        const rounds = st.gen ? 60 : 1;
        for (let k = 0; k < rounds; k++) {
          const q = st.gen ? st.gen() : { q: st.q, opts: st.opts, fasit: 0, forkl: st.forkl };
          const fa = q.fasit == null ? 0 : q.fasit;
          expect(t + ': spørsmål og minst to alternativer', q.q && q.opts && q.opts.length >= 2, q);
          expect(t + ': fasit innenfor alternativene', fa >= 0 && fa < q.opts.length, q);
          expect(t + ': alternativene er ulike', new Set(q.opts).size === q.opts.length, q.opts);
          expect(t + ': har forklaring', !!q.forkl);
        }
      } else if (st.type === 'flere') {
        expect(t + ': fasit gyldig', st.fasit.length > 0 && st.fasit.every(i => i >= 0 && i < st.opts.length), st.fasit);
        expect(t + ': minst ett galt alternativ', st.fasit.length < st.opts.length);
        expect(t + ': alternativene er ulike', new Set(st.opts).size === st.opts.length);
        expect(t + ': har forklaring', !!st.forkl);
      } else if (st.type === 'tall') {
        for (let k = 0; k < 200; k++) {
          const q = st.gen();
          expect(t + ': fasit er et endelig tall', typeof q.svar === 'number' && isFinite(q.svar), q);
          expect(t + ': har spørsmål og løsning', q.q && Array.isArray(q.steg) && q.steg.length > 0);
          expect(t + ': toleranse', q.tol == null || q.tol >= 0);
          // Siste uthevede tall i løsningen skal stemme med fasiten (innenfor toleransen, minst 0,5 %)
          const bolds = q.steg.join(' ').match(/<b>([^<]*)<\/b>/g) || [];
          if (bolds.length) {
            const last = bolds[bolds.length - 1].replace(/<\/?b>/g, '');
            const v = parseNo(last);
            if (isFinite(v)) {
              const tol = Math.max(q.tol || 0.01, 0.005);
              const okv = q.svar === 0 ? Math.abs(v) < 1e-9 : Math.abs(v - q.svar) <= Math.abs(q.svar) * tol + 1e-9;
              expect(t + ': løsningen viser fasiten', okv, { last, svar: q.svar, q: q.q });
            }
          }
          if (k === 0 && q.tol === 0) expect(t + ': tol 0 krever heltallssvar', Number.isInteger(q.svar), q.svar);
        }
      } else if (st.type === 'rekke') {
        expect(t + ': minst tre ulike elementer', st.items.length >= 3 && new Set(st.items).size === st.items.length);
        expect(t + ': har forklaring', !!st.forkl);
      } else if (st.type === 'par') {
        expect(t + ': minst to par', st.par.length >= 2);
        expect(t + ': venstresidene er ulike', new Set(st.par.map(p => p[0])).size === st.par.length);
        expect(t + ': har forklaring', !!st.forkl);
      } else if (st.type === 'koble') {
        const nid = new Set(st.noder.map(x => x.id));
        expect(t + ': fasitkoblingene finnes', st.fasit.every(([a, b]) => nid.has(a) && nid.has(b)));
      } else if (st.type === 'pls') {
        expect(t + ': PLS-anlegget finnes', EV.PLS.scenarios.some(s => s.id === st.anlegg), st.anlegg);
      } else if (st.type === 'sloyfe') {
        const m = S.MODELS[st.model];
        expect(t + ': modellen finnes', !!m, st.model);
        if (!m) return;
        expect(t + ': fasit for måleområde', st.omrFasit >= 0 && st.omrFasit < st.omrValg.length);
        const [lo, hi] = st.omrValg[st.omrFasit];
        expect(t + ': riktig måleområde = modellens område', lo === m.omr[0] && hi === m.omr[1], [lo, hi, m.omr]);
        const act = S.rightAction(m);
        const pid = st.pid || st.losning;
        expect(t + ': har PID-verdier eller løsning', !!pid);
        const events = [{ t: st.stegVed, sp: st.til }];
        if (st.luftVed) events.push({ t: st.luftVed, luft: false });
        const scen = { dur: st.dur, events };
        const base = { model: st.model, lo, hi, action: act, fail: st.fail || 'FC', sp: st.sp, pv0: st.sp };
        const good = S.run(Object.assign({}, base, pid), scen);
        const chk = S.check(good.metrics, st.krit);
        expect(t + ': riktig oppsett består kravene', chk.every(c => c.ok), chk);
        const bad = S.run(Object.assign({}, base, pid, { action: act === 'direkte' ? 'omvendt' : 'direkte' }), scen);
        expect(t + ': feil virkning stryker', !S.check(bad.metrics, st.krit).every(c => c.ok), bad.metrics);
        if (st.tune) {
          const start = S.run(Object.assign({}, base, st.tune), scen);
          expect(t + ': startverdiene stryker (det er noe å tune)', !S.check(start.metrics, st.krit).every(c => c.ok), start.metrics);
        }
        if (st.luftVed && st.fail) {
          const last = good.pos[good.pos.length - 1];
          expect(t + ': ventilen går til sikker stilling ved lufttest', st.fail === 'FO' ? last > 95 : last < 5, last);
        }
        expect(t + ': har forklaring', !!st.forkl);
      } else if (st.type === 'tekst') {
        expect(t + ': har spørsmål, minimumslengde og hjelpespørsmål', st.q && st.min > 0 && Array.isArray(st.hjelp) && st.hjelp.length >= 2);
      } else if (st.type === 'protokoll') {
        expect(t + ': har rader', Array.isArray(st.rader) && st.rader.length >= 2);
        expect(t + ': hver rad har test, verdi, krav og fasit', st.rader.every(x => x.test && x.verdi && x.krav && typeof x.ok === 'boolean'));
        expect(t + ': har forklaring', !!st.forkl);
      } else expect(t + ': kjent stegtype', false, st.type);
}

for (const o of A.omrader) {
  expect(o.id + ': har navn og fire oppdrag', o.navn && o.oppdrag.length >= 4, o.oppdrag.length);
  for (const op of o.oppdrag) {
    const tag = o.id + '/' + op.id;
    expect(tag + ': unik id', !ids.has(op.id)); ids.add(op.id);
    expect(tag + ': har tittel, ordre og fagstoff', op.tittel && op.ordre && Array.isArray(op.fag) && op.fag.length >= 2);
    expect(tag + ': har kompetansemål', op.maal && op.maal.length > 0);
    for (const m of op.maal || []) { expect(tag + ': målet ' + m + ' finnes', !!A.MAAL[m]); covered.add(m); }
    expect(tag + ': har steg', op.steg && op.steg.length > 0);
    op.steg.forEach((st, si) => sjekkSteg(st, tag + ' steg ' + (si + 1) + ' (' + st.type + ')'));
  }
}
const missing = Object.keys(A.MAAL).filter(k => !covered.has(k));
expect('alle 69 kompetansemål er dekket av minst ett oppdrag', missing.length === 0, missing);

// Eksamenscaser og fagprøvecaser (hvis lastet)
for (const c of (A.eksamenCaser || [])) {
  expect('eksamenscase ' + c.id + ': gyldig eksamen', !!A.EKSAMEN[c.eksamen]);
  expect('eksamenscase ' + c.id + ': har oppgaver', c.oppgaver && c.oppgaver.length >= 3);
  expect('eksamenscase ' + c.id + ': har forberedelsesdel', Array.isArray(c.forberedelse) && c.forberedelse.length >= 2);
  for (const oppg of c.oppgaver) expect('eksamenscase ' + c.id + ' oppg ' + oppg.nr + ': har tekst og sjekkliste', oppg.tekst && Array.isArray(oppg.sjekk) && oppg.sjekk.length >= 2);
  for (const oppg of c.oppgaver) for (const m of oppg.maal) expect('eksamenscase ' + c.id + ': mål ' + m + ' finnes', !!A.MAAL[m]);
}
for (const c of (A.fagproveCaser || [])) {
  expect('fagprøvecase ' + c.id + ': har fire faser', c.faser && c.faser.length === 4);
  for (const m of c.maal || []) expect('fagprøvecase ' + c.id + ': mål ' + m + ' finnes', !!A.MAAL[m]);
  for (const fa of c.faser || []) {
    expect('fagprøvecase ' + c.id + '/' + fa.id + ': har navn, om og steg', fa.navn && fa.om && fa.steg && fa.steg.length > 0);
    (fa.steg || []).forEach((st, si) => sjekkSteg(st, 'fagprøvecase ' + c.id + '/' + fa.id + ' steg ' + (si + 1) + ' (' + st.type + ')'));
  }
  expect('fagprøvecase ' + c.id + ': har muntlige spørsmål med svar', Array.isArray(c.muntlig) && c.muntlig.length >= 2 && c.muntlig.every(x => x[0] && x[1]));
  if (c.pls) expect('fagprøvecase ' + c.id + ': PLS-anlegget finnes', EV.PLS.scenarios.some(s => s.id === c.pls));
}

const antOpp = A.omrader.reduce((s, o) => s + o.oppdrag.length, 0);
console.log(A.omrader.length + ' områder, ' + antOpp + ' oppdrag, ' + covered.size + ' av 69 mål dekket, ' + n + ' sjekker');
if (missing.length) console.log('Ikke dekket:', missing.join(', '));
console.log(fail ? '\n' + fail + ' FEIL' : '\nAlle tester bestått');
process.exit(fail ? 1 : 0);
