/* PLS-oppkobling: koblingsskap med likeretter, PLS, knapper, givere, kontaktorer, motorvern og motor.
   Motoren regner ut nettene (union-find) hver scan, så signalene går gjennom ledningene brukeren har trukket.
   P.wire() pakker et anlegg inn slik at både simulatoren på siden og kravtestene bruker koblingen. */
(function (EV) {
  'use strict';
  const P = EV.PLS;

  const COLORS = [
    { id: 'mbla', name: 'Mørkeblå', c: '#2a52c4' },
    { id: 'svart', name: 'Svart', c: '#2b2b2b' },
    { id: 'brun', name: 'Brun', c: '#8b5a2b' },
    { id: 'gra', name: 'Grå', c: '#8a8f98' },
    { id: 'lbla', name: 'Lyseblå', c: '#5aa9e6' },
    { id: 'rod', name: 'Rød', c: '#d4372c' },
    { id: 'gg', name: 'Gulgrønn', c: '#3fa34d' }
  ];
  const colorOf = id => COLORS.find(c => c.id === id) || COLORS[0];
  const I8 = [0, 1, 2, 3, 4, 5, 6, 7].map(b => 'I0.' + b), Q8 = [0, 1, 2, 3, 4, 5, 6, 7].map(b => 'Q0.' + b);

  /* ---------- Komponenttyper: klemmer [navn, dx, dy] ---------- */
  const TYPES = {
    psu: { w: 120, h: 76, terms: [['+', -30, -48], ['-', 30, -48]], label: { '+': '+24 V', '-': '0 V' } },
    plc: { w: 560, h: 124, terms: ['L+', 'M', '1M'].concat(I8).map((t, i) => [t, -230 + i * 46, -74]).concat(['3L+', '3M'].concat(Q8).map((t, i) => [t, -230 + i * 46, 74])) },
    btn: { w: 76, h: 76, terms: [['11', -27, 48], ['12', -9, 48], ['13', 9, 48], ['14', 27, 48]], links: (on) => (on ? [['13', '14']] : [['11', '12']]) },
    lim: { w: 76, h: 76, terms: [['11', -27, 48], ['12', -9, 48], ['13', 9, 48], ['14', 27, 48]], links: (on) => (on ? [['13', '14']] : [['11', '12']]) },
    photo: { w: 76, h: 76, terms: [['BN', -20, 48], ['BU', 0, 48], ['BK', 20, 48]] },
    cont: { w: 144, h: 100, ac: ['1', '2', '3', '4', '5', '6'], terms: [['A1', -60, -62], ['1', -36, -62], ['3', -12, -62], ['5', 12, -62], ['13', 36, -62], ['21', 60, -62], ['A2', -60, 62], ['2', -36, 62], ['4', -12, 62], ['6', 12, 62], ['14', 36, 62], ['22', 60, 62]],
      links: (on) => (on ? [['1', '2'], ['3', '4'], ['5', '6'], ['13', '14']] : [['21', '22']]) },
    lamp24: { w: 56, h: 56, terms: [['X1', -14, 40], ['X2', 14, 40]] },
    net3: { w: 116, h: 60, ac: true, terms: [['L1', -39, 42], ['L2', -13, 42], ['L3', 13, 42], ['PE', 39, 42]] },
    mv: { w: 118, h: 74, ac: ['1', '2', '3', '4', '5', '6'], terms: [['1', -40, -49], ['3', -16, -49], ['5', 8, -49], ['95', 40, -49], ['2', -40, 49], ['4', -16, 49], ['6', 8, 49], ['96', 40, 49]], links: (tripped) => (tripped ? [] : [['1', '2'], ['3', '4'], ['5', '6'], ['95', '96']]) },
    motor: { w: 170, h: 90, ac: true, terms: [['U', -54, -58], ['V', -18, -58], ['W', 18, -58], ['PE', 54, -58]] },
    motor6: { w: 240, h: 90, ac: true, terms: [['U1', -100, -58], ['V1', -72, -58], ['W1', -44, -58], ['U2', 0, -58], ['V2', 28, -58], ['W2', 56, -58], ['PE', 100, -58]] }
  };
  const split = t => { const i = t.indexOf('.'); return [t.slice(0, i), t.slice(i + 1)]; };
  function isACTerm(sk, term) {
    const [id, k] = split(term), d = sk.devices.find(x => x.id === id); if (!d) return false;
    const ac = TYPES[d.type].ac;
    return ac === true || (Array.isArray(ac) && ac.includes(k));
  }
  const isACWire = (sk, w) => isACTerm(sk, w[0]) && isACTerm(sk, w[1]);
  function allTerms(sk) { const o = []; sk.devices.forEach(d => TYPES[d.type].terms.forEach(t => o.push(d.id + '.' + t[0]))); return o; }
  const byType = (sk, t) => sk.devices.filter(d => d.type === t);

  /* ---------- Motoren ---------- */
  /** Defekte kontakter: 'open' (alle), 'nc-open' (11–12 / 21–22), 'no-open' (13–14), 'main-3' (3–4) */
  function defectBlocks(def, a, b) {
    const k = [a, b].sort().join('-');
    return def === 'open' || (def === 'nc-open' && (k === '11-12' || k === '21-22')) || (def === 'no-open' && k === '13-14') || (def === 'main-3' && k === '3-4');
  }
  function build(sk, wires, phys, dyn, q, trip) {
    const parent = {};
    allTerms(sk).forEach(t => { parent[t] = t; });
    const find = a => { if (!(a in parent)) return a; while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; };
    const union = (a, b) => { if (!(a in parent) || !(b in parent)) return; const ra = find(a), rb = find(b); if (ra !== rb) parent[ra] = rb; };
    wires.forEach(w => union(w[0], w[1]));
    sk.devices.forEach(d => {
      const ty = TYPES[d.type];
      let ls = [];
      if (d.type === 'btn' || d.type === 'lim') ls = ty.links(!!phys[d.id]);
      else if (d.type === 'cont') ls = ty.links(!!dyn.cont[d.id]);
      else if (d.type === 'mv') ls = ty.links(!!(trip[d.id] || phys[d.id]));
      else if (d.type === 'photo' && dyn.photo[d.id]) ls = [['BK', 'BN']];
      else if (d.type === 'plc' && dyn.qen) ls = Q8.filter(a => q[a]).map(a => [a, '3L+']);
      if (d.defect) ls = ls.filter(([a, b]) => !defectBlocks(d.defect, a, b));
      ls.forEach(([a, b]) => union(d.id + '.' + a, d.id + '.' + b));
    });
    return find;
  }
  function derive(sk, f, phys) {
    const G = byType(sk, 'psu')[0].id, A = (byType(sk, 'plc')[0] || {}).id, N = byType(sk, 'net3')[0];
    const p = f(G + '.+'), n = f(G + '.-');
    let fault = null, twoPh = false, motor = 0, dcBad = false;
    const L = N ? ['L1', 'L2', 'L3', 'PE'].map(k => f(N.id + '.' + k)) : [];
    if (N) {
      const nm = ['L1', 'L2', 'L3', 'PE'];
      for (let i = 0; i < 4 && !fault; i++) for (let j = i + 1; j < 4 && !fault; j++) if (L[i] === L[j]) fault = (j === 3 ? 'Jordslutning ' : 'Kortslutning mellom ') + nm[i] + (j === 3 ? '–PE' : ' og ' + nm[j]) + ' i hovedstrømmen. Sikringen løste ut.';
      if (!fault) { const hit = allTerms(sk).find(t => !isACTerm(sk, t) && L.slice(0, 3).includes(f(t))); if (hit) { fault = '400 V er koblet til ' + hit.replace('.', ' ') + ' i styrestrømmen! Komponentene for 24 V ble ødelagt.'; dcBad = true; } }
    }
    if (p === n) { dcBad = true; if (!fault) fault = 'Kortslutning mellom +24 V og 0 V. Likeretteren G1 kobler ut.'; }
    const ok = !dcBad;
    const plcOn = !!A && ok && f(A + '.L+') === p && f(A + '.M') === n;
    const qen = plcOn && f(A + '.3L+') === p && f(A + '.3M') === n;
    const com = plcOn && f(A + '.1M') === n;
    const inputs = {}; I8.forEach(a => { inputs[a] = com && f(A + '.' + a) === p; });
    const across = (a, b) => ok && ((f(a) === p && f(b) === n) || (f(a) === n && f(b) === p));
    const coil = {}, lamps = {}, photo = {};
    byType(sk, 'cont').forEach(d => { coil[d.id] = d.defect !== 'coil-open' && across(d.id + '.A1', d.id + '.A2'); });
    byType(sk, 'lamp24').forEach(d => { lamps[d.id] = d.defect !== 'open' && across(d.id + '.X1', d.id + '.X2'); });
    byType(sk, 'photo').forEach(d => { photo[d.id] = ok && f(d.id + '.BN') === p && f(d.id + '.BU') === n && !phys[d.id]; });
    const M = byType(sk, 'motor')[0];
    if (M && N && !fault) {
      const ph = ['U', 'V', 'W'].map(k => { if (M.defect === k + '-open') return null; const r = f(M.id + '.' + k); const i = L.slice(0, 3).indexOf(r); return i < 0 ? null : i; });
      const present = ph.filter(x => x != null), distinct = new Set(present).size;
      if (distinct === 3) motor = [[0, 1, 2], [1, 2, 0], [2, 0, 1]].some(e => e.every((v, i) => v === ph[i])) ? 1 : -1;
      else if (distinct === 2) twoPh = true;
    }
    let motorMode = null;
    const M6 = byType(sk, 'motor6')[0];
    if (M6 && N && !fault) {
      const phOf = k => { const i = L.slice(0, 3).indexOf(f(M6.id + '.' + k)); return i < 0 ? null : i; };
      const W = [['U1', 'U2'], ['V1', 'V2'], ['W1', 'W2']].filter(([a]) => M6.defect !== a[0] + '-open');
      const one = ['U1', 'V1', 'W1'].map(phOf), two = ['U2', 'V2', 'W2'].map(phOf);
      const parity = ph => ([[0, 1, 2], [1, 2, 0], [2, 0, 1]].some(e => e.every((v, i) => v === ph[i])) ? 1 : -1);
      const energized = W.filter(([a, b]) => phOf(a) != null || phOf(b) != null);
      const starPt = f(M6.id + '.U2') === f(M6.id + '.V2') && f(M6.id + '.V2') === f(M6.id + '.W2') && two[0] == null;
      if (W.length === 3 && new Set(one).size === 3 && !one.includes(null) && starPt) { motor = parity(one); motorMode = 'Y'; }
      else if (W.length === 3 && !one.includes(null) && !two.includes(null) && one.every((v, i) => v !== two[i]) && new Set(one).size === 3 && new Set(two).size === 3) { motor = parity(one); motorMode = 'D'; }
      else if (energized.length) twoPh = W.some(([a, b]) => phOf(a) != null && phOf(b) != null && phOf(a) !== phOf(b)) || (starPt && new Set(one.filter(x => x != null)).size >= 2);
    }
    return { fault, plcOn, qen, inputs, coil, lamps, photo, motor, motorMode, twoPh, f, p, n };
  }
  /** Regner ut hele skapet. st = {cont, photo, qen, trip, force}. commit=true lagrer ny tilstand i st. */
  function evalSkap(sk, wires, phys, q, st, commit) {
    st = st || {};
    const force = st.force || {}, trip = st.trip || {};
    let dyn = { cont: Object.assign({}, st.cont, force), photo: Object.assign({}, st.photo), qen: !!st.qen }, r;
    for (let it = 0; it < 10; it++) {
      const f = build(sk, wires, phys, dyn, q || {}, trip);
      r = derive(sk, f, phys);
      const cont = Object.assign({}, r.coil, force);
      const same = (a, b) => Object.keys(Object.assign({}, a, b)).every(k => !!a[k] === !!b[k]);
      if (same(cont, dyn.cont) && same(r.photo, dyn.photo) && r.qen === dyn.qen) break;
      dyn = { cont, photo: r.photo, qen: r.qen };
    }
    r.cont = dyn.cont;
    if (commit) { st.cont = dyn.cont; st.photo = dyn.photo; st.qen = dyn.qen; }
    return r;
  }
  function physOf(sk, base) { const o = {}; sk.devices.forEach(d => { if (d.act) o[d.id] = !!d.act(base); }); return o; }

  /** Pakker anlegget inn så det går gjennom koblingen. */
  P.wire = function (sc, wires, base) {
    const sk = sc.skap, st = { cont: {}, photo: {}, trip: Object.assign({}, sk.trip), two: 0 };
    let lastQ = {}, ev = null;
    const over = {
      inputs() { const r = evalSkap(sk, wires, physOf(sk, base), lastQ, Object.assign({}, st), false); ev = ev || r; return r.inputs; },
      step(dt, out) {
        lastQ = out;
        ev = evalSkap(sk, wires, physOf(sk, base), out, st, true);
        st.two = ev.twoPh ? st.two + dt : 0;
        if (st.two > 0.5 && !base.fault) { base.fault = 'Motoren fikk bare to faser og brummet. Motorvernet Q1 løste ut.'; byType(sk, 'mv').forEach(d => { st.trip[d.id] = true; }); }
        if (ev.fault && !base.fault) base.fault = ev.fault;
        base.step(dt, base.fault ? {} : sk.drive(ev));
        const ls = byType(sk, 'lamp24'); if (ls.length && 'lamp' in base) base.lamp = !base.fault && ls.some(d => ev.lamps[d.id]);
      },
      set(k, v) { base.set(k, v); },
      skapEv() { return ev; },
      skapQ() { return lastQ; },
      skapSt() { return st; }
    };
    return new Proxy(base, { get(t, k) { return k in over ? over[k] : t[k]; }, set(t, k, v) { t[k] = v; return true; } });
  };

  /* ---------- Sjekk av koblingen ---------- */
  function check(sc, wires, part, userWires) {
    const sk = sc.skap, items = [], ok = (t) => items.push({ ok: true, text: t }), bad = (t) => items.push({ ok: false, text: t }), tip = t => items.push({ ok: true, note: true, text: t });
    const dc = part !== 'ac', ac = part !== 'dc' && byType(sk, 'net3').length;
    const A = byType(sk, 'plc')[0].id;
    const rest = {};
    const run = (phys, q, st) => evalSkap(sk, wires, phys || rest, q || {}, st || {}, false);
    const r0 = run();
    if (r0.fault) { bad(r0.fault); return { ok: false, items }; }
    sk.devices.filter(d => d.type === 'cont').forEach(d => {
      const r = run(rest, {}, { force: { [d.id]: true } });
      if (r.fault && !items.length) bad('Når ' + d.name + ' trekker: ' + r.fault);
    });
    if (items.length) return { ok: false, items };
    const dn = id => sk.devices.find(d => d.id === id).name;
    if (dc) {
      r0.plcOn ? ok('PLS-en har spenning: L+ på +24 V og M på 0 V.') : bad('PLS-en får ikke spenning. L+ skal til +24 V og M til 0 V på likeretteren G1.');
      if (r0.plcOn) r0.f(A + '.1M') === r0.n ? ok('1M (felles for inngangene) er koblet til 0 V.') : bad('1M er ikke koblet til 0 V. 1M er felles for inngangene, og uten den blir ingen innganger 1.');
      if (r0.plcOn) r0.qen ? ok('Utgangene har forsyning: 3L+ på +24 V og 3M på 0 V.') : bad('Utgangene mangler forsyning. 3L+ skal til +24 V og 3M til 0 V, ellers kan ingen utganger gi spenning.');
      if (r0.plcOn && r0.f(A + '.1M') === r0.n) sk.inputs.forEach(s => {
        const r1 = run({ [s.dev]: true });
        const v0 = r0.inputs[s.addr], v1 = r1.inputs[s.addr];
        const moved = I8.filter(a => a !== s.addr && r0.inputs[a] !== r1.inputs[a]);
        const want0 = !!s.nc;
        const d = sk.devices.find(x => x.id === s.dev);
        if (v0 === want0 && v1 === !want0 && !moved.length) ok(d.name + ' → ' + s.addr + (d.type === 'photo' ? '' : d.type === 'mv' ? ' med hjelpekontakten 95–96' : s.nc ? ' med NC-kontakt (11–12)' : ' med NO-kontakt (13–14)') + '.');
        else if (v0 !== v1 && v0 === !want0) bad(d.name + ' er koblet med ' + (s.nc ? 'NO-kontakten (13–14), men skal ha NC (11–12). ' + (s.why || 'Med NC stopper anlegget også hvis ledningen ryker.') : 'NC-kontakten (11–12), men skal ha NO (13–14).'));
        else if (v0 === v1 && moved.length) bad(d.name + ' er koblet til ' + moved.join(', ') + ', men skal til ' + s.addr + '.');
        else if (v0 === v1) bad(s.addr + ' reagerer ikke på ' + d.name + '.' + (d.type === 'photo' ? ' Fotocella trenger +24 V på BN, 0 V på BU, og signalet kommer på BK.' : ' Sjekk at kontakten får +24 V og går videre til ' + s.addr + '.'));
        else bad(d.name + ' påvirker også ' + moved.join(', ') + '. Hver giver skal bare gå til sin egen inngang.');
      });
      const Qs = {}; sk.outputs.forEach(o => { Qs[o.addr] = true; });
      if (r0.qen) sk.outputs.forEach(o => {
        const r = run(rest, { [o.addr]: true });
        const onDev = Object.keys(r.coil).filter(k => r.coil[k]).concat(Object.keys(r.lamps).filter(k => r.lamps[k]));
        const others = onDev.filter(k => k !== o.dev);
        if (onDev.includes(o.dev) && !others.length) ok(o.addr + ' styrer ' + dn(o.dev) + '.');
        else if (others.length) bad(o.addr + ' slår inn ' + others.map(dn).join(' og ') + ', men skal styre ' + dn(o.dev) + '.');
        else bad(o.addr + ' får ikke ' + dn(o.dev) + ' til å ' + (sk.devices.find(d => d.id === o.dev).type === 'lamp24' ? 'lyse' : 'trekke') + '. ' + (sk.devices.find(d => d.id === o.dev).type === 'cont' ? 'Spolen har A1 og A2: én til utgangen, én til 0 V.' : 'Lampa trenger utgangen på X1 og 0 V på X2.'));
      });
      (sk.interlock || []).forEach(([a, b]) => {
        [[a, b], [b, a]].forEach(([x, y]) => {
          const qy = sk.outputs.find(o => o.dev === y).addr;
          const r = run(rest, { [qy]: true }, { force: { [x]: true } });
          if (r.coil[y]) bad(dn(y) + ' kan trekke mens ' + dn(x) + ' er inne. Koble NC-hjelpekontakten 21–22 på ' + x + ' i serie med spolen til ' + y + '. Forrigling bare i programmet er ikke nok: en kontaktor som henger seg opp, gir kortslutning.');
          else ok(dn(y) + ' er forriglet mot ' + dn(x) + ' med hjelpekontakt.');
        });
      });
    }
    if (ac) {
      const M = (byType(sk, 'motor')[0] || byType(sk, 'motor6')[0]).id, N = byType(sk, 'net3')[0].id;
      const r = run(); if (r.motor || r.twoPh) bad('Motoren får spenning uten at noen kontaktor har trukket.');
      (sk.motorChecks || []).forEach(mc => {
        const force = Object.fromEntries(mc.force.map(k => [k, true])), names = mc.force.map(dn).join(' og ');
        const rr = run(rest, {}, { force });
        if (rr.fault) bad('Når ' + names + ' trekker: ' + rr.fault);
        else if (rr.motor === 1 && rr.motorMode === mc.mode) ok('Når ' + names + ' trekker, går motoren riktig vei i ' + (mc.mode === 'Y' ? 'stjerne' : 'trekant') + '.');
        else if (rr.motor === -1) bad('Når ' + names + ' trekker, går motoren feil vei. Bytt om to faser.');
        else if (rr.motor && rr.motorMode !== mc.mode) bad('Når ' + names + ' trekker, er motoren koblet i ' + (rr.motorMode === 'Y' ? 'stjerne' : 'trekant') + ', men skal være i ' + (mc.mode === 'Y' ? 'stjerne' : 'trekant') + '.');
        else if (rr.twoPh) bad('Når ' + names + ' trekker, får viklingene ikke tre faser riktig. Motoren brummer, og motorvernet løser ut.');
        else bad('Når ' + names + ' trekker, får ikke motoren spenning. ' + mc.hint);
        const rt = run(rest, {}, { force, trip: Object.fromEntries(byType(sk, 'mv').map(d => [d.id, true])) });
        if (rr.motor && (rt.motor || rt.twoPh)) bad('Motoren får strøm forbi motorvernet Q1 når ' + names + ' trekker. Alle tre fasene skal gå gjennom Q1 før kontaktorene.');
      });
      Object.keys(sk.motorDir || {}).forEach(k => {
        const rr = run(rest, {}, { force: { [k]: true } }), want = sk.motorDir[k];
        if (rr.motor === want) ok('Når ' + dn(k) + ' trekker, går motoren ' + (want > 0 ? 'riktig vei (opp)' : 'motsatt vei (ned)') + '.');
        else if (rr.motor === -want) bad('Når ' + dn(k) + ' trekker, går motoren feil vei.' + (want < 0 ? ' K2 må bytte om to av fasene i forhold til K1, ellers går motoren samme vei for begge.' : ' Bytt om to faser ut fra K1.'));
        else if (rr.twoPh) bad('Når ' + dn(k) + ' trekker, får motoren bare to faser. Den brummer og motorvernet løser ut.');
        else bad('Når ' + dn(k) + ' trekker, får ikke motoren spenning.');
        const rt = run(rest, {}, { force: { [k]: true }, trip: Object.fromEntries(byType(sk, 'mv').map(d => [d.id, true])) });
        if (rr.motor && (rt.motor || rt.twoPh)) bad('Motoren får strøm forbi motorvernet Q1 når ' + dn(k) + ' trekker. Alle tre fasene skal gå gjennom Q1 før kontaktorene.');
      });
      r0.f(M + '.PE') === r0.f(N + '.PE') ? ok('Motoren er jordet.') : bad('Motorens PE er ikke koblet til PE. Motoren må jordes.');
    }
    // Farger på ledningene brukeren har trukket
    const uw = userWires || wires;
    const peNet = byType(sk, 'net3').length ? r0.f(byType(sk, 'net3')[0].id + '.PE') : null;
    const ggWrong = uw.some(w => w[2] === 'gg' && r0.f(w[0]) !== peNet), peWrong = peNet && uw.some(w => w[2] !== 'gg' && r0.f(w[0]) === peNet);
    if (ggWrong) bad('Gulgrønn leder er brukt til noe annet enn PE. Det er ikke lov.');
    else if (peWrong) bad('PE skal alltid være gulgrønn.');
    else ok('Gulgrønn er bare brukt til PE.');
    const dcW = uw.filter(w => !isACWire(sk, w)), acW = uw.filter(w => isACWire(sk, w) && r0.f(w[0]) !== peNet);
    if (dcW.some(w => w[2] !== 'mbla')) tip('Tips: styrestrøm på 24 V DC trekkes vanligvis med mørkeblå leder.');
    if (acW.some(w => !['brun', 'svart', 'gra'].includes(w[2]))) tip('Tips: fasene i hovedstrømmen er brun, svart og grå (L1, L2, L3).');
    // Hele anlegget med løsningsprogrammet
    if (items.every(i => i.ok) && sc.solution && sc.tests && sc.tests.length) {
      const res = P.runTests(sc, sc.solution(), { wires });
      const n = res.filter(x => x.ok).length;
      if (n === res.length) ok('Med løsningsprogrammet i PLS-en oppfyller anlegget alle ' + res.length + ' kravene.');
      else res.filter(x => !x.ok).forEach(x => bad('Med løsningsprogrammet: «' + x.title + '» – ' + x.detail));
    }
    return { ok: items.every(i => i.ok), items };
  }

  /* ---------- Tegning og redigering ---------- */
  const S = (t, a, k) => EV.svg(t, a, k);
  const T = (x, y, t, style, anchor) => S('text', { x, y, text: t, style: style || 'font-size:11px', 'text-anchor': anchor || null });

  function drawDev(g, d, api) {
    const ty = TYPES[d.type], x = d.x, y = d.y, w = ty.w, h = ty.h;
    const body = S('rect', { x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 8, class: 'skap-dev' });
    g.append(body);
    const lab = (t, dy, st) => g.append(T(x, y + dy, t, st || 'font-size:11px;font-weight:700', 'middle'));
    let upd = () => {};
    if (d.type === 'psu') { lab(d.name || 'G1', 4); lab(d.sub || '230 V AC → 24 V DC', 20, 'font-size:9.5px;fill:var(--muted)'); }
    else if (d.type === 'plc') {
      lab(d.name, -6, 'font-size:13px;font-weight:700'); lab('DC/DC/DC · inngangene øverst, utgangene nederst', 12, 'font-size:10px;fill:var(--muted)');
      const leds = {};
      ty.terms.forEach(([k, dx, dy]) => { if (/^[IQ]0\./.test(k)) { const c = S('circle', { cx: x + dx, cy: y + (dy < 0 ? -48 : 48), r: 4, class: 'skap-led' }); leds[k] = c; g.append(c); } });
      const off = T(x, y + 30, '', 'font-size:10.5px;font-weight:700;fill:var(--bad)', 'middle'); g.append(off);
      upd = (ev, live) => {
        Object.keys(leds).forEach(k => leds[k].classList.toggle('on', !!ev && (k[0] === 'I' ? ev.inputs[k] : ev.qen && !!live.q[k])));
        off.textContent = ev && !ev.plcOn ? 'Ingen spenning – PLS-en er av' : '';
      };
    } else if (d.type === 'btn' || d.type === 'lim') {
      lab(d.name, -h / 2 - 8);
      if (d.type === 'btn') {
        const cap = S('circle', { cx: x, cy: y - 8, r: 17, fill: d.color || '#3b4250', stroke: 'var(--ink)', 'stroke-width': 2, class: 'skap-press' });
        g.append(cap);
        if (d.press) {
          const set = v => api.press(d.press, v);
          cap.addEventListener('pointerdown', e => { e.preventDefault(); set(true); });
          ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => cap.addEventListener(ev, () => set(false)));
        }
        upd = (ev, live) => { const on = !!live.phys[d.id]; cap.setAttribute('transform', on ? 'translate(0,2)' : ''); cap.setAttribute('opacity', on ? 0.6 : 1); };
      } else {
        const arm = S('path', { d: `M${x - 20},${y + 2} L${x + 6},${y - 16}`, stroke: 'var(--ink)', 'stroke-width': 3, 'stroke-linecap': 'round' });
        const roll = S('circle', { cx: x + 9, cy: y - 18, r: 6, fill: 'var(--surface-2)', stroke: 'var(--ink)', 'stroke-width': 2 });
        g.append(S('rect', { x: x - 26, y: y - 2, width: 30, height: 18, rx: 3, fill: 'var(--surface-2)', stroke: 'var(--ink)' }), arm, roll);
        upd = (ev, live) => { const on = !!live.phys[d.id]; arm.setAttribute('transform', on ? `rotate(18 ${x - 20} ${y + 2})` : ''); roll.setAttribute('transform', on ? 'translate(-3,7)' : ''); };
      }
      g.append(T(x - 18, y + 33, 'NC', 'font-size:9px;fill:var(--muted)', 'middle'), T(x + 18, y + 33, 'NO', 'font-size:9px;fill:var(--muted)', 'middle'));
    } else if (d.type === 'photo') {
      lab(d.name, -h / 2 - 8);
      const beam = S('path', { d: `M${x - 10},${y - 8} L${x + 34},${y - 8}`, stroke: '#ff4d4d', 'stroke-width': 2, 'stroke-dasharray': '4 3' });
      g.append(S('rect', { x: x - 24, y: y - 22, width: 26, height: 28, rx: 4, fill: 'var(--surface-2)', stroke: 'var(--ink)' }), beam, T(x, y + 24, 'PNP, 3-leder', 'font-size:9px;fill:var(--muted)', 'middle'));
      upd = (ev, live) => { beam.setAttribute('opacity', live.phys[d.id] ? 0.2 : 1); };
    } else if (d.type === 'cont') {
      lab(d.name, -6, 'font-size:12px;font-weight:700');
      const st = T(x, y + 12, '', 'font-size:10.5px;font-weight:700;fill:var(--good)', 'middle'); g.append(st);
      g.append(T(x - 60, y - 36, 'spole', 'font-size:9px;fill:var(--muted)', 'middle'), T(x - 12, y - 36, 'hoved', 'font-size:9px;fill:var(--muted)', 'middle'), T(x + 48, y - 36, 'hjelpe', 'font-size:9px;fill:var(--muted)', 'middle'),
        T(x + 36, y + 38, 'NO', 'font-size:9px;fill:var(--muted)', 'middle'), T(x + 60, y + 38, 'NC', 'font-size:9px;fill:var(--muted)', 'middle'));
      upd = (ev) => { const on = !!ev && !!ev.cont[d.id]; body.classList.toggle('on', on); st.textContent = on ? 'TRUKKET' : ''; };
    } else if (d.type === 'lamp24') {
      body.setAttribute('opacity', 0);
      const c = S('circle', { cx: x, cy: y, r: 22, fill: 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2 });
      g.append(c, S('path', { d: `M${x - 15},${y - 15} L${x + 15},${y + 15} M${x + 15},${y - 15} L${x - 15},${y + 15}`, stroke: 'var(--ink)', 'stroke-width': 2 }), T(x + 30, y - 12, d.name, 'font-size:11px;font-weight:700'), T(x + 30, y + 2, d.sub || '24 V', 'font-size:9.5px;fill:var(--muted)'));
      upd = (ev) => { const on = !!ev && !!ev.lamps[d.id]; c.setAttribute('fill', on ? '#ffe680' : 'var(--surface)'); c.style.filter = on ? 'drop-shadow(0 0 8px #ffd23f)' : ''; };
    } else if (d.type === 'net3') { lab(d.name, -8); lab('fra tavla (sikret)', 7, 'font-size:9.5px;fill:var(--muted)'); }
    else if (d.type === 'mv') {
      lab(d.name, -4); const tl = T(x, y + 14, 'motorvern', 'font-size:9.5px;fill:var(--muted)'); g.append(tl);
      upd = (ev, live) => { const t = live && live.phys && live.phys[d.id] ? 'UTLØST' : 'motorvern'; if (tl.textContent !== t) { tl.textContent = t; tl.setAttribute('style', t === 'UTLØST' ? 'font-size:10px;font-weight:700;fill:var(--bad)' : 'font-size:9.5px;fill:var(--muted)'); } };
    }
    else if (d.type === 'motor6') {
      lab(d.name, 0, 'font-size:12px;font-weight:700'); lab('klemmebrett: U1 V1 W1 · U2 V2 W2', 16, 'font-size:9.5px;fill:var(--muted)');
      const rot = T(x, y + 34, '', 'font-size:12px;font-weight:700;fill:var(--good)', 'middle'); g.append(rot);
      upd = (ev) => { rot.textContent = !ev ? '' : ev.motor ? (ev.motor > 0 ? '↻ ' : '↺ feil vei, ') + (ev.motorMode === 'Y' ? 'stjerne' : 'trekant') : ev.twoPh ? '⚠ brummer' : ''; };
    }
    else if (d.type === 'motor') {
      lab(d.name, 4, 'font-size:12px;font-weight:700');
      const rot = T(x, y + 26, '', 'font-size:12px;font-weight:700;fill:var(--good)', 'middle'); g.append(rot);
      upd = (ev) => { const dl = d.dirLabels || { pos: '↻ går (opp)', neg: '↺ går (ned)' }; rot.textContent = !ev ? '' : ev.motor > 0 ? dl.pos : ev.motor < 0 ? dl.neg : ev.twoPh ? '⚠ brummer' : ''; };
    }
    return upd;
  }

  /** Oppkoblingsfanen. api: {press(btn,v), live() → {ev, phys, q} | null, onChange()} */
  P.skapView = function (sc, api) {
    const sk = api.sk || sc.skap, key = 'skap:' + sc.id, M = api.measure;
    const hasAC = byType(sk, 'net3').length > 0;
    const saved = EV.store.get(key, {});
    let user = M ? M.wires : Array.isArray(saved.wires) ? saved.wires.filter(w => Array.isArray(w) && w.length === 3) : [];
    let part = M || !hasAC ? 'all' : (saved.part || 'dc'), color = 'mbla', sel = null, shown = false;
    const fasitAC = sk.fasit.filter(w => isACWire(sk, w)), fasitDC = sk.fasit.filter(w => !isACWire(sk, w));
    const inPart = w => (part === 'all' ? true : part === 'ac' ? isACWire(sk, w) : !isACWire(sk, w));
    const locked = () => (part === 'dc' ? fasitAC : part === 'ac' ? fasitDC : []);
    const mine = () => user.filter(inPart);
    const effective = () => mine().concat(locked());
    const termOk = t => part === 'all' || (part === 'ac') === isACTerm(sk, t);

    const root = EV.el('div', { class: 'skap' });
    const intro = EV.el('div', { class: 'prose', html: sk.intro });
    const partSeg = hasAC ? EV.segmented([{ value: 'dc', label: 'Styrestrøm 24 V' }, { value: 'ac', label: 'Hovedstrøm 400 V' }, { value: 'all', label: 'Hele skapet' }], part, v => { part = v; sel = null; shown = false; save(); draw(); EV.clear(result); api.onChange(); }) : null;
    const colorSeg = EV.el('div', { class: 'seg' });
    const drawColors = () => { EV.clear(colorSeg); COLORS.forEach(c => colorSeg.append(EV.el('button', { type: 'button', 'aria-pressed': String(c.id === color), onclick: () => { color = c.id; drawColors(); } }, [EV.el('span', { class: 'swatch' + (c.id === 'gg' ? ' gg' : ''), style: { background: c.c } }), c.name]))); };
    const svg = S('svg', { viewBox: sk.view, class: 'skap-board', role: 'img', 'aria-label': 'Koblingsskap' });
    const g = S('g'); svg.append(g);
    const status = EV.el('p', { class: 'small muted', role: 'status' });
    const result = EV.el('div');
    if (M) root.append(EV.el('div', { class: 'skap-scroll' }, svg), status); else EV.append(root, [intro, partSeg ? EV.el('div', { class: 'row' }, [EV.el('b', { text: 'Del:' }), partSeg]) : null,
      EV.el('div', { class: 'row' }, [EV.el('b', { text: 'Ledningsfarge:' }), colorSeg]),
      EV.el('div', { class: 'skap-scroll' }, svg), status,
      EV.el('div', { class: 'row' }, [
        EV.el('button', { type: 'button', class: 'btn', onclick: doCheck }, 'Sjekk koblingen'),
        EV.el('button', { type: 'button', class: 'btn ghost', onclick: () => { if (!mine().length || confirm('Fjerne ledningene du har trukket i denne delen?')) { user = user.filter(w => !inPart(w)); shown = false; changed(); } } }, 'Fjern ledningene'),
        EV.el('button', { type: 'button', class: 'btn ghost', onclick: () => { if (mine().length && !confirm('Erstatte ledningene dine med løsningsforslaget?')) return; user = user.filter(w => !inPart(w)).concat(sk.fasit.filter(inPart).map(w => w.slice())); shown = true; changed(); } }, 'Vis løsningsforslag')
      ]), result]);

    function save() { EV.store.set(key, { wires: user, part }); }
    function changed() { sel = null; save(); draw(); EV.clear(result); api.onChange(); }
    const pos = term => { const [id, k] = split(term), d = sk.devices.find(x => x.id === id), t = TYPES[d.type].terms.find(x => x[0] === k); return [d.x + t[1], d.y + t[2], t[2]]; };
    function path(a, b) {
      const [x1, y1, d1] = pos(a), [x2, y2, d2] = pos(b);
      if (split(a)[0] === split(b)[0] && Math.abs(y1 - y2) < 2 && Math.abs(x1 - x2) < 60) return `M${x1},${y1} Q${(x1 + x2) / 2},${y1 + Math.sign(d1) * 22} ${x2},${y2}`;
      const s = 26 + Math.hypot(x2 - x1, y2 - y1) * 0.16;
      return `M${x1},${y1} C${x1},${y1 + Math.sign(d1) * s} ${x2},${y2 + Math.sign(d2) * s} ${x2},${y2}`;
    }
    let upds = [], klemmer = [];
    function draw() {
      EV.clear(g); upds = []; klemmer = [];
      if (hasAC && sk.acTop) g.append(S('rect', { x: 8, y: sk.acTop, width: +sk.view.split(' ')[2] - 16, height: +sk.view.split(' ')[3] - sk.acTop - 8, rx: 12, class: 'skap-zone' }), T(20, sk.acTop + 18, 'Hovedstrøm 400 V', 'font-size:11px;font-weight:700;fill:var(--muted)'));
      sk.devices.forEach(d => { const dg = S('g'); upds.push(drawDev(dg, d, api)); g.append(dg); });
      const drawWire = (w, i, lock) => {
        const d = path(w[0], w[1]), col = colorOf(w[2]);
        const wg = S('g', { class: 'wire-g' + (lock ? ' locked' : '') });
        wg.append(S('path', { d, fill: 'none', stroke: 'var(--ink)', 'stroke-opacity': 0.35, 'stroke-width': 5.5 }), S('path', { d, fill: 'none', stroke: col.c, 'stroke-width': 3, 'stroke-linecap': 'round' }));
        if (w[2] === 'gg') wg.append(S('path', { d, fill: 'none', stroke: '#f2d43d', 'stroke-width': 3, 'stroke-dasharray': '6 6' }));
        if (!lock && !M) {
          const hit = S('path', { d, fill: 'none', stroke: 'transparent', 'stroke-width': 13, style: 'cursor:pointer' });
          hit.append(S('title', { text: col.name + ' ledning ' + w[0] + ' – ' + w[1] + '. Klikk for å fjerne.' }));
          hit.addEventListener('click', () => { user.splice(user.indexOf(w), 1); shown = false; changed(); });
          wg.append(hit);
        }
        g.append(wg);
      };
      locked().forEach(w => drawWire(w, -1, true));
      mine().forEach(w => drawWire(w, 0, false));
      sk.devices.forEach(d => TYPES[d.type].terms.forEach(([k, dx, dy]) => {
        const term = d.id + '.' + k, x = d.x + dx, y = d.y + dy, can = M ? true : termOk(term);
        const lbl = (d.labels || TYPES[d.type].label || {})[k] || k;
        g.append(T(x, dy < 0 ? y - 10 : y + 18, lbl, 'font-size:' + (d.type === 'plc' ? 9.5 : 10) + 'px;font-weight:700' + (can ? '' : ';opacity:.45'), 'middle'));
        const c = S('circle', { cx: x, cy: y, r: 6.5, class: 'klemme' + (M ? (M.probes()[0] === term ? ' probe1' : M.probes()[1] === term ? ' probe2' : '') : sel === term ? ' sel' : '') + (can ? '' : ' locked'), tabindex: can ? 0 : null, role: can ? 'button' : null, 'aria-label': 'Klemme ' + d.id + ' ' + lbl });
        if (can) {
          const pick = () => {
            if (M) { M.pick(term); draw(); return; }
            if (!sel) sel = term;
            else if (sel === term) sel = null;
            else {
              if (!user.some(w => (w[0] === sel && w[1] === term) || (w[1] === sel && w[0] === term))) { user.push([sel, term, color]); shown = false; }
              sel = null; save(); EV.clear(result); api.onChange();
            }
            draw();
          };
          c.addEventListener('click', pick);
          c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
        }
        klemmer.push([term, c]);
        g.append(c);
      }));
      status.textContent = M ? 'Klikk på to klemmer for å sette målepinnene.' : sel ? 'Valgt klemme: ' + sel.replace('.', ' ') + '. Klikk på klemmen du vil koble til (Esc avbryter).' : mine().length + ' ledning' + (mine().length === 1 ? '' : 'er') + ' trukket' + (locked().length ? ', ' + locked().length + ' ferdig koblet (lys).' : '.');
    }
    function doCheck() {
      const r = check(sc, effective(), part, mine());
      EV.clear(result);
      result.append(EV.el('ul', { class: 'checklist' }, r.items.map(it => EV.el('li', { class: it.note ? 'note' : it.ok ? 'ok' : 'bad', text: it.text }))));
      if (r.ok) {
        if (!shown) { const d = EV.store.get('skapDone', {}); d[sc.id] = Object.assign({}, d[sc.id], { [part]: true }); EV.store.set('skapDone', d); }
        result.append(EV.callout('aha', shown ? 'Løsningsforslaget er riktig koblet' : 'Riktig koblet!', shown ? 'Det teller ikke som løst før du kobler selv. Velg «Min kobling» ved PLS-en for å kjøre anlegget gjennom ledningene.' : sk.why));
      }
    }
    let wasIn = false;
    document.addEventListener('keydown', function esc(e) { if (!root.isConnected) { if (wasIn) document.removeEventListener('keydown', esc); return; } wasIn = true; if (e.key === 'Escape' && sel) { sel = null; draw(); } });
    drawColors(); draw();
    return {
      el: root, wires: effective, redraw: () => draw(),
      update(live) {
        upds.forEach(u => u(live ? live.ev : null, live || { phys: {}, q: {} }));
        const ev = live && live.ev;
        if (!M) klemmer.forEach(([t, c]) => {
          let pot = '';
          if (ev && !ev.fault) { const r = ev.f(t); pot = r === ev.p ? 'p24' : r === ev.n ? 'p0' : ''; }
          if (c.dataset.pot !== pot) { c.dataset.pot = pot; c.classList.toggle('p24', pot === 'p24'); c.classList.toggle('p0', pot === 'p0'); }
        });
      }
    };
  };

  /* ---------- Målinger for feilsøking ---------- */
  function voltage(sk, ev, a, b) {
    if (!ev || !ev.f) return '0 V';
    const f = ev.f, N = byType(sk, 'net3')[0], volt = sk.ctrlVolt || 24;
    const pot = t => {
      const r = f(t);
      if (ev.p !== ev.n) {
        if (r === ev.p) return sk.ctrlPhase != null ? { ph: sk.ctrlPhase } : { dc: volt };
        if (r === ev.n) return sk.ctrlPhase != null ? { pe: true } : { dc: 0 };
      }
      if (N) { const i = ['L1', 'L2', 'L3'].map(k => f(N.id + '.' + k)).indexOf(r); if (i >= 0) return { ph: i }; if (r === f(N.id + '.PE')) return { pe: true }; }
      return null;
    };
    const A = pot(a), B = pot(b);
    if (!A || !B) return '0 V';
    if (A.dc != null && B.dc != null) return EV.num(Math.abs(A.dc - B.dc), 3) + ' V';
    if (A.ph != null && B.ph != null) return A.ph === B.ph ? '0 V' : '400 V';
    if ((A.ph != null && B.pe) || (B.ph != null && A.pe)) return '230 V';
    if (A.pe && B.pe) return '0 V';
    return '0 V (ingen felles referanse)';
  }
  function resistance(sk, wires, phys, trip, a, b) {
    const f = build(sk, wires, phys, { cont: {}, photo: {}, qen: false }, {}, trip || {});
    if (f(a) === f(b)) return '0,1 Ω';
    const els = [];
    byType(sk, 'cont').forEach(d => { if (d.defect !== 'coil-open') els.push([f(d.id + '.A1'), f(d.id + '.A2'), 560]); });
    byType(sk, 'lamp24').forEach(d => { if (d.defect !== 'open') els.push([f(d.id + '.X1'), f(d.id + '.X2'), d.ohm || 48]); });
    byType(sk, 'motor').forEach(d => ['U', 'V', 'W'].forEach(x => { if (d.defect !== x + '-open') els.push([f(d.id + '.' + x), 'star:' + d.id, 6]); }));
    byType(sk, 'motor6').forEach(d => ['U', 'V', 'W'].forEach(x => { if (d.defect !== x + '-open') els.push([f(d.id + '.' + x + '1'), f(d.id + '.' + x + '2'), 6]); }));
    /* Nodeanalyse: 1 A inn i a, b er jord. Bare noder som henger sammen med a tas med. */
    const na = f(a), nb = f(b), seen = new Set([na]), q = [na];
    while (q.length) { const n = q.pop(); els.forEach(([x, y]) => { const o = x === n ? y : y === n ? x : null; if (o != null && !seen.has(o)) { seen.add(o); q.push(o); } }); }
    if (!seen.has(nb)) return 'OL (brudd)';
    const nodes = [...seen].filter(n => n !== nb), ix = new Map(nodes.map((n, i) => [n, i])), N = nodes.length;
    const G = nodes.map(() => new Array(N + 1).fill(0));
    els.forEach(([x, y, r]) => {
      if (!seen.has(x) || x === y) return;
      const g = 1 / r, i = ix.get(x), j = ix.get(y);
      if (i != null) G[i][i] += g; if (j != null) G[j][j] += g;
      if (i != null && j != null) { G[i][j] -= g; G[j][i] -= g; }
    });
    G[ix.get(na)][N] = 1;
    for (let c = 0; c < N; c++) {
      let p = c; for (let r = c + 1; r < N; r++) if (Math.abs(G[r][c]) > Math.abs(G[p][c])) p = r;
      [G[c], G[p]] = [G[p], G[c]];
      for (let r = 0; r < N; r++) if (r !== c && G[r][c]) { const m = G[r][c] / G[c][c]; for (let k = c; k <= N; k++) G[r][k] -= m * G[c][k]; }
    }
    const i = ix.get(na), R = G[i][N] / G[i][i];
    return EV.num(R, 3) + ' Ω';
  }

  P.skap = { TYPES, COLORS, evalSkap, check, isACWire, physOf, voltage, resistance, byType };
})(window.EV);
