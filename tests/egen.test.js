/* Sjekker egne anlegg (fri programmering og lærermodus): skapet som lages fra I/O-lista, krav som steg,
   og deling som kode (koding og dekoding, og at ødelagt eller farlig innhold ryddes bort).
   Kjør: node tests/egen.test.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const EV = { el() {}, svg() {}, clear() {}, sym: { text() {} }, store: { get: (k, d) => d, set() {} }, num: v => String(+(+v).toPrecision(3)).replace('.', ',') };
const ctx = { window: { EV }, performance: { now: () => 0 }, setTimeout, clearTimeout, Proxy, CompressionStream, DecompressionStream, Response, Blob, TextEncoder, TextDecoder, btoa, atob, location: { href: 'http://x/#/pls', origin: 'http://x', pathname: '/' }, Uint8Array, JSON, Math, String, Object, Array, Set, Error };
for (const f of ['pls-kjerne.js', 'pls-skap.js', 'pls-anlegg.js', 'pls-anlegg2.js', 'pls-egen.js']) vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), ctx);
const P = EV.PLS, E = P.egen;
P.validProg = p => p && Array.isArray(p.networks) && Array.isArray(p.symbols) && p.networks.length > 0;
let fail = 0;
const ok = (name, c, info) => { if (c) console.log('ok  ', name); else { fail++; console.log('FEIL:', name, info === undefined ? '' : JSON.stringify(info)); } };
const N = P.N;

(async () => {
  /* Eksempeloppgaven: tomt program stryker, løsningen består, også gjennom fasitkoblingen */
  const sol = { symbols: [{ addr: 'T1', name: 'T_Etterlop', comment: '' }], networks: [
    N('Etterløp', [{ c: ['no:S1_Lys'], o: 'tof:T_Etterlop:10' }]),
    N('Vifte', [{ c: ['no:T_Etterlop'], o: 'coil:M1_Vifte' }]),
    N('Lampe', [{ c: ['no:M1_Vifte'], o: 'coil:H1_Vifte_gaar' }])] };
  const sc = E.custom(Object.assign({}, E.TEMPLATE, { solution: sol }), 'utkast');
  const empty = P.runTests(sc, P.emptyProgram());
  ok('mal: tomt program stryker på minst tre krav', empty.filter(r => !r.ok).length >= 3, empty);
  const res = P.runTests(sc, sc.solution());
  ok('mal: løsningen består alle krav', res.every(r => r.ok), res);
  const resW = P.runTests(sc, sc.solution(), { wires: sc.skap.fasit });
  ok('mal: løsningen består gjennom fasitkoblingen', resW.every(r => r.ok), resW);
  ok('mal: fasitkoblingen godkjennes', P.skap.check(sc, sc.skap.fasit, 'all').ok, P.skap.check(sc, sc.skap.fasit, 'all').items.filter(i => !i.ok));
  const coilOnly = { symbols: [], networks: [N('', [{ c: ['no:S1_Lys'], o: 'coil:M1_Vifte' }])] };
  const r2 = P.runTests(sc, coilOnly);
  ok('mal: uten etterløp stryker krav 3 med en forklaring', !r2[2].ok && /Steg 4/.test(r2[2].detail) && /TOF/.test(r2[2].detail), r2[2]);

  /* Fritt panel: alle typer, koblingen godkjennes og gir riktige innganger */
  const fr = E.custom(E.FREE, 'fri');
  const chk = P.skap.check(fr, fr.skap.fasit, 'all');
  ok('fritt panel: fasitkoblingen godkjennes', chk.ok, chk.items.filter(i => !i.ok));
  const ids = fr.skap.devices.map(d => d.id);
  ok('fritt panel: komponent-ID fra navnene', ['S1', 'S0', 'S2', 'B1', 'H1', 'H2', 'K1', 'P1'].every(x => ids.includes(x)), ids);
  const pl = fr.plant();
  ok('fritt panel: NC-knapp gir 1 i ro', pl.inputs()['I0.1'] === true && pl.inputs()['I0.0'] === false);
  const prog = { symbols: [], networks: [N('', [{ c: ['no:S2_Bryter', 'no:S0_Stopp'], o: 'coil:K1_Motor' }]), N('', [{ c: ['no:B1_Giver'], o: 'coil:P1_Summer' }])] };
  const custom2 = E.custom(Object.assign({}, E.FREE, { tests: [{ title: 'x', steps: [{ do: 'sett', sig: 'I0.2', v: 1 }, { do: 'vent', s: 0.2 }, { do: 'forvent', sig: 'Q0.2', v: 1 }, { do: 'sett', sig: 'I0.3', v: 1 }, { do: 'vent', s: 0.2 }, { do: 'forvent', sig: 'Q0.3', v: 1 }, { do: 'trykk', sig: 'I0.1', s: 0.5 }, { do: 'forvent', sig: 'Q0.2', v: 0 }] }] }), 'fri');
  const r3 = P.runTests(custom2, prog, { wires: custom2.skap.fasit });
  ok('fritt panel: bryter, giver og NC-stopp virker gjennom skapet', r3[0].ok, r3);

  /* Deling */
  const code = await E.encode({ v: 1, s: E.TEMPLATE });
  ok('deling: komprimert kode starter med Z og er kort nok for en lenke', code[0] === 'Z' && code.length < 1500, code.length);
  const back = await E.decode('https://x.no/elektroverksted/#/pls/delt/' + code);
  ok('deling: lenke dekodes til samme oppgave', back.kind === 'oppgave' && back.s.title === E.TEMPLATE.title && back.s.tests.length === 4 && back.s.inputs[0].kind === 'bryter');
  const pc = await E.encode({ v: 1, id: 'garasje', p: sol });
  const pb = await E.decode(pc);
  ok('deling: program til ferdig anlegg', pb.kind === 'program' && pb.id === 'garasje' && pb.p.networks.length === 3);
  const bad = async c => { try { await E.decode(c); return null; } catch (e) { return e.message; } };
  ok('deling: tull gir lesbar feil', /delingskode/.test(await bad('hei')));
  ok('deling: avkuttet kode gir lesbar feil', /ødelagt/.test(await bad(code.slice(0, 40))));
  ok('deling: ukjent anlegg avvises', /finnes/.test(await bad(await E.encode({ v: 1, id: 'finnesikke' }))));

  /* Rydding av farlig innhold */
  const evil = E.normalize({ title: '<img src=x onerror=alert(1)>'.repeat(20), task: 'a',
    inputs: [{ addr: 'I0.0', name: '<b>x</b>"; alert(1)', kind: 'rar' }, { addr: 'I0.0', name: 'dobbel' }, { addr: 'I9.9', name: 'z' }],
    outputs: [{ addr: 'Q0.0', name: 'x', kind: 'lampe', color: 'url(javascript:1)' }],
    tests: [{ title: 't', steps: [{ do: 'eval', sig: 'I0.0' }, { do: 'trykk', sig: 'Q0.0', s: 1e9 }, { do: 'forvent', sig: 'I0.0', v: 'ja' }] }] });
  ok('rydding: tittel kuttes', evil.title.length <= 80);
  ok('rydding: navn uten spesialtegn og unike', evil.inputs.length === 1 && /^[A-Za-z0-9_ÆØÅæøå]+$/.test(evil.inputs[0].name) && evil.outputs[0].name.toLowerCase() !== evil.inputs[0].name.toLowerCase(), [evil.inputs, evil.outputs]);
  ok('rydding: ugyldig type og farge byttes', evil.inputs[0].kind === 'no' && evil.outputs[0].color === 'gul');
  ok('rydding: steg ryddes', evil.tests[0].steps.length === 2 && evil.tests[0].steps[0].sig === 'I0.0' && evil.tests[0].steps[0].s === 60 && evil.tests[0].steps[1].sig === 'Q0.0', evil.tests[0].steps);
  const sc3 = E.custom({ title: 'x', task: '<script>alert(1)</script>\n\nb' }, 'y');
  ok('rydding: oppgavetekst escapes', !/<script/.test(sc3.task) && /&lt;script/.test(sc3.task) && sc3.skap === null);

  console.log(fail ? fail + ' feil' : 'Alle tester for egne anlegg ok');
  process.exit(fail ? 1 : 0);
})();
