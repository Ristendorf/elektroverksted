// Kjør: node tests/solver.test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { window: {}, performance: { now: () => 0 }, console, Math, isFinite, Map, Set, Array, Float64Array };
ctx.window = ctx; vm.createContext(ctx);
for (const f of ['core.js', 'solver.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), ctx);
const { solve } = ctx.EV.solver;
let fails = 0, n = 0;
function near(name, got, want, tol = 1e-3) {
  n++; const ok = Math.abs(got - want) <= tol * Math.max(1, Math.abs(want));
  if (!ok) { fails++; console.log('FEIL', name, 'fikk', got, 'ventet', want); } else console.log('ok  ', name, +got.toPrecision(6));
}
function is(name, got, want) { n++; if (got !== want) { fails++; console.log('FEIL', name, got, '≠', want); } else console.log('ok  ', name, got); }
let id = 0;
const E = (type, a, b, props = {}, name) => ({ id: 'e' + (++id), type, a, b, props, name });

// 1. Batteri 12 V (Ri 0,1) + motstand 24 Ω + lampe 12 V/3 W (48 Ω) i serie, amperemeter og voltmeter
{
  const c = { elements: [
    E('battery', [0, 4], [0, 0], { E: 12, Ri: 0.1 }, 'B1'),
    E('wire', [0, 0], [2, 0]),
    E('ammeter', [2, 0], [4, 0], { range: 10 }, 'A1'),      // COM i a? strøm går fra a til b her
    E('resistor', [4, 0], [6, 0], { R: 24 }, 'R1'),
    E('wire', [6, 0], [6, 4]),
    E('lamp', [6, 4], [2, 4], { U: 12, P: 3 }, 'L1'),
    E('wire', [2, 4], [0, 4]),
    E('voltmeter', [2, 4], [6, 4], {}, 'V1'),               // rød (b) på lampas + side
    E('voltmeter', [0, 4], [0, 0], {}, 'V2'),               // over batteriet
  ] };
  const r = solve(c);
  const I = 12 / (0.1 + 24 + 48);
  near('seriestrøm i motstand', r.el.get('e4').I, I);
  near('amperemeter (strøm går a→b, viser negativt)', r.el.get('e3').reading, -I);
  near('voltmeter over lampa', r.el.get('e8').reading, I * 48, 1e-3);
  near('klemmespenning', r.el.get('e9').reading, 12 - I * 0.1, 1e-3);
  is('ingen advarsler', r.warnings.length, 0);
}
// 2. Amperemeter direkte over batteriet → sikring går
{
  const c = { elements: [E('battery', [0, 2], [0, 0], { E: 12, Ri: 0.1 }), E('ammeter', [0, 2], [0, 0], { range: 10 })] };
  const r = solve(c);
  is('sikring gått', c.elements[1].props.blown, true);
  is('status blown', r.el.get(c.elements[1].id).status, 'blown');
}
// 3. Parallell: 3 Ω ∥ 6 Ω på 12 V (Ri liten) → 6 A, greiner 4 A og 2 A
{
  const c = { elements: [
    E('battery', [0, 2], [0, 0], { E: 12, Ri: 1e-4 }),
    E('wire', [0, 0], [2, 0]), E('wire', [2, 0], [4, 0]),
    E('resistor', [2, 0], [2, 2], { R: 3 }), E('resistor', [4, 0], [4, 2], { R: 6 }),
    E('wire', [4, 2], [2, 2]), E('wire', [2, 2], [0, 2]),
  ] };
  const r = solve(c);
  near('gren 3 Ω', r.el.get(c.elements[3].id).I, 4, 1e-3);
  near('gren 6 Ω', r.el.get(c.elements[4].id).I, 2, 1e-3);
  near('ledning før forgrening', r.el.get(c.elements[1].id).I, 6, 1e-3);
  near('ledning mellom greinene', r.el.get(c.elements[2].id).I, 2, 1e-3);
  near('batteristrøm', r.el.get(c.elements[0].id).I, 6, 1e-3);
}
// 4. Ohmmeter: spenningsløst (åpen bryter) gir R, med lukket bryter gir advarsel
{
  const mk = closed => ({ elements: [
    E('battery', [0, 2], [0, 0], { E: 12, Ri: 0.1 }),
    E('switch', [0, 0], [2, 0], { closed }),
    E('resistor', [2, 0], [4, 0], { R: 100 }),
    E('lamp', [4, 0], [4, 2], { U: 12, P: 3 }),
    E('wire', [4, 2], [0, 2]),
    E('ohmmeter', [2, 0], [4, 0]),
  ] });
  let c = mk(false), r = solve(c);
  near('ohmmeter, åpen bryter', r.el.get(c.elements[5].id).reading, 100, 1e-3);
  c = mk(true); r = solve(c);
  is('ohmmeter, spenning på', r.el.get(c.elements[5].id).status, 'live');
}
// 5. Ohmmeter over 100 Ω i parallell med 100 Ω (frakoblet krets) → 50 Ω, og løs motstand → OL
{
  const c = { elements: [E('resistor', [0, 0], [2, 0], { R: 100 }), E('resistor', [0, 0], [2, 0], { R: 100 }), E('ohmmeter', [0, 0], [2, 0]), E('ohmmeter', [5, 5], [7, 5]), E('resistor', [5, 5], [5, 7], { R: 1 })] };
  const r = solve(c);
  near('parallelle veier', r.el.get(c.elements[2].id).reading, 50, 1e-3);
  is('ikke koblet → uendelig', r.el.get(c.elements[3].id).reading, Infinity);
}
// 6. Kortslutning av batteri med ledning
{
  const c = { elements: [E('battery', [0, 2], [0, 0], { E: 12, Ri: 0.1 }), E('wire', [0, 0], [0, 2])] };
  const r = solve(c);
  near('kortslutningsstrøm Ik = E/Ri', r.el.get(c.elements[0].id).I, 120, 1e-3);
  is('status short', r.el.get(c.elements[0].id).status, 'short');
}
// 7. Voltmeter i serie med lampe
{
  const c = { elements: [E('battery', [0, 2], [0, 0], { E: 12, Ri: 0.1 }), E('voltmeter', [0, 0], [2, 0]), E('lamp', [2, 0], [2, 2], { U: 12, P: 3 }), E('wire', [2, 2], [0, 2])] };
  const r = solve(c);
  near('voltmeter i serie viser ≈ E', Math.abs(r.el.get(c.elements[1].id).reading), 12, 1e-3);
  is('advarsel serie', r.el.get(c.elements[1].id).status, 'series');
}
// 8. Amperemeter parallelt med lampe (bak seriemotstand): ingen sikring, men advarsel
{
  const c = { elements: [E('battery', [0, 2], [0, 0], { E: 12, Ri: 0.1 }), E('resistor', [0, 0], [2, 0], { R: 100 }), E('lamp', [2, 0], [2, 2], { U: 12, P: 3 }), E('wire', [2, 2], [0, 2]), E('ammeter', [2, 0], [2, 2], { range: 10 })] };
  const r = solve(c);
  is('advarsel parallell', r.el.get(c.elements[4].id).status, 'parallel');
  near('lampa er kortsluttet', r.el.get(c.elements[2].id).I, 0, 1e-6);
}
// 9. Belastet spenningsdeler: 10+10 Ω på 100 V, last 10 Ω over R2 → 33,3 V
{
  const c = { elements: [E('battery', [0, 4], [0, 0], { E: 100, Ri: 1e-4 }), E('resistor', [0, 0], [0, 2], { R: 10 }), E('resistor', [0, 2], [0, 4], { R: 10 }), E('resistor', [0, 2], [2, 2], { R: 10 }), E('wire', [2, 2], [2, 4]), E('wire', [2, 4], [0, 4]), E('voltmeter', [0, 4], [0, 2])] };
  const r = solve(c);
  near('belastet spenningsdeler', r.el.get(c.elements[6].id).reading, 100 / 3, 2e-3);
}
console.log(`\n${n - fails}/${n} tester ok`);
process.exit(fails ? 1 : 0);
