/* Flere PLS-anlegg: motorstart med selvhold, trafikklys, transportbånd med teller, blandetank og stjerne–trekant.
   Samme oppbygging som pls-anlegg.js: anlegg (fysikk og tegning), I/O, skap med fasit, krav, løsning og GRAFCET. */
(function (EV) {
  'use strict';
  const P = EV.PLS, N = P.N, U = P.ui, T = U.T, button = U.button;
  const S = (tag, attrs, kids) => EV.svg(tag, attrs, kids);
  const B = c => w => w.concat(c || 'mbla');
  const SUPPLY = U.SUPPLY, PLC_DEVS = U.PLC_DEVS, HELP = U.SKAP_HELP;
  const AC = (k, mv, m) => [].concat(
    [['L.L1', mv + '.1'], [mv + '.2', k + '.1'], [k + '.2', m + '.U']].map(B('brun')),
    [['L.L2', mv + '.3'], [mv + '.4', k + '.3'], [k + '.4', m + '.V']].map(B('svart')),
    [['L.L3', mv + '.5'], [mv + '.6', k + '.5'], [k + '.6', m + '.W']].map(B('gra')),
    [['L.PE', m + '.PE', 'gg']]);
  const panel = (g, x, y, w, h, title) => g.append(S('rect', { x, y, width: w, height: h, rx: 12, fill: 'var(--surface-2)', stroke: 'var(--ink)', 'stroke-width': 2 }), T(x + w / 2, y + 22, title, 'font-size:12px;font-weight:700', 'middle'));
  function lamp(g, x, y, r, col, label) {
    const glow = S('circle', { cx: x, cy: y, r: r * 1.5, fill: col, opacity: 0 }), c = S('circle', { cx: x, cy: y, r, stroke: 'var(--ink)', 'stroke-width': 2 });
    g.append(glow, c); if (label) g.append(T(x, y + r + 16, label, 'font-size:11px;font-weight:700', 'middle'));
    return on => { c.setAttribute('fill', on ? col : 'var(--surface)'); glow.setAttribute('opacity', on ? 0.35 : 0); };
  }
  function fanMotor(g, x, y, r, label) {
    const fan = S('g');
    fan.append(S('path', { d: `M${x},${y - r + 6} L${x},${y + r - 6} M${x - r + 6},${y} L${x + r - 6},${y}`, stroke: 'var(--muted)', 'stroke-width': 5, 'stroke-linecap': 'round' }));
    g.append(S('circle', { cx: x, cy: y, r, fill: 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2.5 }), fan, S('circle', { cx: x, cy: y, r: 9, fill: 'var(--surface)', stroke: 'var(--ink)' }), T(x, y + 4, 'M', 'font-size:11px;font-weight:700', 'middle'));
    if (label) g.append(T(x, y + r + 16, label, 'font-size:11px;font-weight:700', 'middle'));
    return ang => fan.setAttribute('transform', `rotate(${ang.toFixed(1)} ${x} ${y})`);
  }
  const tripChip = plant => ({ label: 'Motorvernet Q1 utløst', get: () => plant.trip, set: v => { plant.trip = v; } });
  /** Kjør til betingelsen er sann eller tida er ute. Gir true hvis betingelsen ble sann. */
  function until(s, cond, max, each) { for (let t = 0; t < max; t += 0.1) { if (cond()) return true; s.run(0.1, each); } return cond(); }

  /* =====================================================================
     Motorstart med selvhold
     ===================================================================== */
  P.scenarios.push({
    id: 'motorstart', title: 'Motorstart med selvhold', level: 'Grunnleggende',
    blurb: 'Start, stopp, motorvern og to signallamper. Det klassiske selvholdet, nå i en PLS.',
    task: `<p>En pumpe skal startes med et kort trykk på <b>S1 Start</b> og gå til noen trykker <b>S0 Stopp</b>. Motoren styres av kontaktoren <b>K1</b> og er beskyttet av motorvernet <b>Q1</b>.</p>
      <ul><li>Motoren skal fortsette å gå når du slipper Start (selvhold).</li>
      <li>Stopp har prioritet: holder noen inne både Start og Stopp, skal motoren stå.</li>
      <li>Løser motorvernet ut, skal motoren stoppe. Den skal <b>ikke</b> starte av seg selv når vernet tilbakestilles. Noen må trykke Start igjen.</li>
      <li><b>H1 Drift</b> (grønn) lyser når motoren går. <b>H2 Feil</b> (rød) lyser når motorvernet har løst ut.</li></ul>
      <p>Stoppknappen er NC. Motorvernet har hjelpekontakten 95–96, som er sluttet i vanlig drift og åpner når vernet løser ut. Den går til I0.2. Du løser ut vernet med knappen under anlegget.</p>`,
    io: [
      { addr: 'I0.0', name: 'S1_Start', comment: 'Trykknapp Start, NO' },
      { addr: 'I0.1', name: 'S0_Stopp', comment: 'Trykknapp Stopp, NC (0 når trykket)' },
      { addr: 'I0.2', name: 'F1_Motorvern', comment: 'Motorvern Q1, hjelpekontakt 95–96 (0 når utløst)' },
      { addr: 'Q0.0', name: 'K1_Motor', comment: 'Kontaktor motor' },
      { addr: 'Q0.1', name: 'H1_Drift', comment: 'Lampe drift, grønn' },
      { addr: 'Q0.2', name: 'H2_Feil', comment: 'Lampe feil, rød' }
    ],
    plant(o) {
      o = o || {};
      return {
        btn: { S1: false, S0: false }, trip: !!o.trip, fault: null, run: false, h1: false, h2: false, speed: 0, ang: 0,
        set(k, v) { if (k in this.btn) this.btn[k] = v; else this[k] = v; },
        inputs() { return { 'I0.0': this.btn.S1, 'I0.1': !this.btn.S0, 'I0.2': !this.trip }; },
        step(dt, out) {
          this.run = !!out['Q0.0'] && !this.trip; this.h1 = !!out['Q0.1']; this.h2 = !!out['Q0.2'];
          this.speed += ((this.run ? 1 : 0) - this.speed) * Math.min(1, dt * 1.5); this.ang = (this.ang + this.speed * dt * 720) % 360;
        }
      };
    },
    draw(svg, plant) {
      svg.setAttribute('viewBox', '0 0 560 290');
      const g = S('g'); svg.append(g);
      g.append(S('rect', { x: 30, y: 110, width: 170, height: 110, rx: 14, fill: 'var(--surface-2)', stroke: 'var(--ink)', 'stroke-width': 2 }));
      const rot = fanMotor(g, 115, 165, 38, 'M1 Pumpemotor');
      const water = S('path', { d: 'M200,165 L300,165 L300,70 L350,70', fill: 'none', stroke: '#5aa9e6', 'stroke-width': 12, 'stroke-linejoin': 'round' });
      g.append(water);
      g.append(S('rect', { x: 215, y: 200, width: 120, height: 52, rx: 8, fill: 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 1.5 }), T(275, 220, 'Q1 motorvern', 'font-size:11px;font-weight:700', 'middle'));
      const q1 = T(275, 240, '', 'font-size:11px;font-weight:800', 'middle'); g.append(q1);
      const l1 = lamp(g, 225, 50, 14, '#7ee08f', 'H1 Drift'), l2 = lamp(g, 285, 50, 14, '#ff8a7a', 'H2 Feil');
      panel(g, 380, 20, 160, 250, 'Betjening');
      const u = [button(g, 420, 110, 'S1 Start', '#2fa35a', 'S1', plant, 'NO · I0.0'), button(g, 500, 110, 'S0 Stopp', '#d4372c', 'S0', plant, 'NC · I0.1')];
      return () => {
        u.forEach(f => f()); rot(plant.ang); water.setAttribute('opacity', 0.15 + 0.85 * plant.speed);
        l1(plant.h1); l2(plant.h2);
        q1.textContent = plant.trip ? 'UTLØST' : 'inne'; q1.setAttribute('fill', plant.trip ? 'var(--bad)' : 'var(--good)');
      };
    },
    extras: plant => [tripChip(plant)],
    skap: {
      view: '0 0 900 790',
      intro: '<p>Koble opp en direktestart. Styrestrømmen går på 24 V DC fra G1, hovedstrømmen på 400 V gjennom motorvernet Q1 og kontaktoren K1 til motoren.</p><ul><li>Stopp skal være NC (11–12), Start NO (13–14).</li><li>Hjelpekontakten 95–96 i motorvernet gir +24 V til I0.2 så lenge vernet ikke har løst ut.</li><li>Alle tre fasene skal gå gjennom Q1 og K1. Motoren skal jordes.</li></ul>' + HELP,
      devices: PLC_DEVS.concat([
        { id: 'S1', type: 'btn', x: 380, y: 110, name: 'S1 Start', color: '#2fa35a', press: 'S1', act: p => p.btn.S1 },
        { id: 'S0', type: 'btn', x: 480, y: 110, name: 'S0 Stopp', color: '#d4372c', press: 'S0', act: p => p.btn.S0 },
        { id: 'L', type: 'net3', x: 90, y: 330, name: '400 V TN-S' },
        { id: 'Q1', type: 'mv', x: 240, y: 420, name: 'Q1', act: p => p.trip },
        { id: 'K1', type: 'cont', x: 430, y: 520, name: 'K1 Motor' },
        { id: 'H1', type: 'lamp24', x: 640, y: 520, name: 'H1 Drift' },
        { id: 'H2', type: 'lamp24', x: 760, y: 520, name: 'H2 Feil' },
        { id: 'M1', type: 'motor', x: 430, y: 720, name: 'M1 Pumpe', dirLabels: { pos: '↻ går', neg: '↺ går feil vei' } }]),
      inputs: [{ addr: 'I0.0', dev: 'S1' }, { addr: 'I0.1', dev: 'S0', nc: true, why: 'Med NC stopper motoren også hvis ledningen til stoppknappen ryker.' }, { addr: 'I0.2', dev: 'Q1', nc: true }],
      outputs: [{ addr: 'Q0.0', dev: 'K1' }, { addr: 'Q0.1', dev: 'H1' }, { addr: 'Q0.2', dev: 'H2' }],
      motorDir: { K1: 1 },
      drive: ev => ({ 'Q0.0': ev.motor > 0, 'Q0.1': !!ev.lamps.H1, 'Q0.2': !!ev.lamps.H2 }),
      fasit: SUPPLY.concat([['G1.+', 'S1.13'], ['S1.14', 'A1.I0.0'], ['S1.13', 'S0.11'], ['S0.12', 'A1.I0.1'], ['S0.11', 'Q1.95'], ['Q1.96', 'A1.I0.2'],
        ['A1.Q0.0', 'K1.A1'], ['K1.A2', 'A1.3M'], ['A1.Q0.1', 'H1.X1'], ['H1.X2', 'K1.A2'], ['A1.Q0.2', 'H2.X1'], ['H2.X2', 'H1.X2']].map(B()), AC('K1', 'Q1', 'M1')),
      why: 'Motorvernet sitter to steder: hovedkontaktene bryter strømmen til motoren, og hjelpekontakten 95–96 forteller PLS-en at vernet har løst ut, så programmet kan bryte selvholdet og tenne feillampa.'
    },
    tests: [
      { title: 'Et kort trykk på S1 starter motoren, og den går videre når du slipper', run(s) {
        s.run(0.5); if (s.q('Q0.0')) return 'Motoren startet før noen trykket Start.';
        s.press('S1', 0.3); s.run(2);
        if (!s.q('Q0.0')) return 'Motoren gikk ikke 2 s etter trykket. K1 trenger selvhold: en K1-kontakt i parallell med S1. Husk at S0 og motorvernet er NC.';
      } },
      { title: 'S0 Stopp stopper motoren', run(s) {
        s.press('S1', 0.3); s.run(0.5); if (!s.q('Q0.0')) return 'Motoren startet ikke (se første krav).';
        s.press('S0', 0.3); s.run(0.5); if (s.q('Q0.0')) return 'Motoren gikk videre etter trykk på Stopp. S0 er NC: I0.1 blir 0 når den trykkes.';
        s.run(1); if (s.q('Q0.0')) return 'Motoren startet igjen av seg selv etter stopp.';
      } },
      { title: 'Stopp har prioritet over Start', run(s) {
        s.plant.set('S0', true); s.plant.set('S1', true); s.run(0.5);
        const on = s.q('Q0.0'); s.plant.set('S1', false); s.run(0.2); s.plant.set('S0', false); s.run(0.3);
        if (on) return 'Motoren gikk mens både Start og Stopp var inne. Stopp må stå i serie etter parallellkoblingen av Start og selvholdet.';
        if (s.q('Q0.0')) return 'Motoren startet da knappene ble sluppet.';
        s.press('S1', 0.3); s.run(0.3); if (!s.q('Q0.0')) return 'Motoren startet ikke med Start etterpå.';
      } },
      { title: 'Motorvernet stopper motoren, og den starter ikke av seg selv igjen', run(s) {
        s.press('S1', 0.3); s.run(0.5); if (!s.q('Q0.0')) return 'Motoren startet ikke (se første krav).';
        s.plant.set('trip', true); s.run(0.5);
        if (s.q('Q0.0')) return 'K1 er fortsatt på etter at motorvernet løste ut. Ta med F1_Motorvern (I0.2) i serie.';
        s.plant.set('trip', false); s.run(1);
        if (s.q('Q0.0')) return 'Motoren startet av seg selv da motorvernet ble tilbakestilt. Det er farlig. Selvholdet må brytes når vernet løser ut.';
        s.press('S1', 0.3); s.run(0.5); if (!s.q('Q0.0')) return 'Motoren gikk ikke å starte igjen etter at vernet ble tilbakestilt.';
      } },
      { title: 'H1 lyser når motoren går, og H2 lyser når motorvernet har løst ut', run(s) {
        s.run(0.3); if (s.q('Q0.1') || s.q('Q0.2')) return 'En lampe lyser før noe har skjedd.';
        s.press('S1', 0.3); s.run(0.3); if (!s.q('Q0.1')) return 'H1 Drift lyser ikke når motoren går.';
        s.plant.set('trip', true); s.run(0.3);
        if (!s.q('Q0.2')) return 'H2 Feil lyser ikke når motorvernet har løst ut.';
        if (s.q('Q0.1')) return 'H1 Drift lyser fortsatt etter at motoren har stoppet.';
        s.plant.set('trip', false); s.run(0.3); if (s.q('Q0.2')) return 'H2 Feil lyser fortsatt etter at vernet er tilbakestilt.';
      } }
    ],
    solution() {
      return { symbols: [], networks: [
        N('Motor: Start eller selvhold, deretter Stopp og motorvern i serie', [{ c: ['no:S1_Start', 'no:S0_Stopp', 'no:F1_Motorvern'], o: 'coil:K1_Motor' }, { c: ['no:K1_Motor'] }], [[0, 1]]),
        N('Driftslampe', [{ c: ['no:K1_Motor'], o: 'coil:H1_Drift' }]),
        N('Feillampe: motorvernet har løst ut (I0.2 er 0)', [{ c: ['nc:F1_Motorvern'], o: 'coil:H2_Feil' }])] };
    },
    grafcet: () => ({
      steps: [{ n: 0, init: true, act: [], c: 0, r: 0 }, { n: 1, act: ['K1_Motor', 'H1_Drift'], c: 0, r: 1 }, { n: 10, init: true, act: [], c: 2, r: 0 }, { n: 11, act: ['H2_Feil'], c: 2, r: 1 }],
      trans: [{ id: 1, from: 0, to: 1, cond: 'S1_Start · S0_Stopp · F1_Motorvern' }, { id: 2, from: 1, to: 0, cond: '/S0_Stopp + /F1_Motorvern' },
        { id: 3, from: 10, to: 11, cond: '/F1_Motorvern' }, { id: 4, from: 11, to: 10, cond: 'F1_Motorvern' }]
    })
  });

  /* =====================================================================
     Trafikklys med fotgjengerknapp
     ===================================================================== */
  const TL = s => ({ r: s.q('Q0.0'), y: s.q('Q0.1'), g: s.q('Q0.2'), pr: s.q('Q0.3'), pg: s.q('Q0.4'), w: s.q('Q0.5') });
  const SAFE = o => (o['Q0.4'] && !o['Q0.0'] ? 'Fotgjengerne fikk grønt mens bilene ikke hadde rødt!' : o['Q0.2'] && (o['Q0.0'] || o['Q0.1']) ? 'Bilene hadde grønt samtidig med rødt eller gult.' : o['Q0.3'] && o['Q0.4'] ? 'Fotgjengerne hadde rødt og grønt samtidig.' : null);
  const at = (s, t0, t) => { const d = t0 + t - s.t; if (d > 0) s.run(d, SAFE); return TL(s); };
  const pressPed = s => { const t0 = s.t; s.press('S1', 0.3, SAFE); return t0; };
  P.scenarios.push({
    id: 'trafikklys', title: 'Trafikklys med fotgjengerknapp', level: 'Middels',
    blurb: 'Et gangfelt med lysregulering. Timere i riktig rekkefølge, og fotgjengerne får aldri grønt før bilene har rødt.',
    task: `<p>Et gangfelt over en bilvei har lysregulering. I ro har bilene <b>grønt</b> og fotgjengerne <b>rødt</b>. Når en fotgjenger trykker på <b>S1</b>:</p>
      <ol><li>Lampa <b>Vent</b> på knappeboksen tennes med en gang.</li>
      <li>Etter 3 s får bilene <b>gult</b> i 3 s, og deretter <b>rødt</b>.</li>
      <li>1 s etter at bilene har fått rødt, får fotgjengerne <b>grønt</b> i 8 s. Vent slukker.</li>
      <li>Fotgjengerne får rødt. 2 s senere får bilene <b>rødt og gult</b> i 2 s, og så <b>grønt</b> igjen.</li></ol>
      <p>Fotgjengerne skal aldri ha grønt uten at bilene har rødt. Trykk mens en runde pågår, skal ikke starte en ny runde.</p>
      <p>Tips: Start alle timerne samtidig når runden starter, med forskjellig tid (3, 6, 7, 15, 17 og 19 s). Da kan hver lampe skrives med timerbitene. Eller tegn det som GRAFCET.</p>`,
    io: [
      { addr: 'I0.0', name: 'S1_Fotgjenger', comment: 'Trykknapp fotgjenger, NO' },
      { addr: 'Q0.0', name: 'H1_Rod', comment: 'Bil rødt' },
      { addr: 'Q0.1', name: 'H2_Gul', comment: 'Bil gult' },
      { addr: 'Q0.2', name: 'H3_Gronn', comment: 'Bil grønt' },
      { addr: 'Q0.3', name: 'H4_Rod_gaaende', comment: 'Fotgjenger rødt' },
      { addr: 'Q0.4', name: 'H5_Gronn_gaaende', comment: 'Fotgjenger grønt' },
      { addr: 'Q0.5', name: 'H6_Vent', comment: 'Lampe «Vent» på knappeboksen' }
    ],
    plant() {
      return {
        btn: { S1: false }, fault: null, L: {},
        set(k, v) { if (k in this.btn) this.btn[k] = v; },
        inputs() { return { 'I0.0': this.btn.S1 }; },
        step(dt, out) { this.L = Object.assign({}, out); if (!this.fault && out['Q0.4'] && !out['Q0.0']) this.fault = 'Fotgjengerne fikk grønt mens bilene ikke hadde rødt!'; }
      };
    },
    draw(svg, plant) {
      svg.setAttribute('viewBox', '0 0 560 300');
      const g = S('g'); svg.append(g);
      g.append(S('rect', { x: 10, y: 200, width: 360, height: 70, fill: '#3a3f47' }));
      for (let x = 150; x < 260; x += 22) g.append(S('rect', { x, y: 204, width: 12, height: 62, fill: '#e8e8e8' }));
      g.append(S('line', { x1: 10, y1: 235, x2: 140, y2: 235, stroke: '#e8e8e8', 'stroke-width': 3, 'stroke-dasharray': '18 12' }), S('line', { x1: 270, y1: 235, x2: 370, y2: 235, stroke: '#e8e8e8', 'stroke-width': 3, 'stroke-dasharray': '18 12' }));
      g.append(S('rect', { x: 52, y: 30, width: 56, height: 150, rx: 10, fill: '#22262c', stroke: 'var(--ink)', 'stroke-width': 2 }), S('line', { x1: 80, y1: 180, x2: 80, y2: 200, stroke: 'var(--ink)', 'stroke-width': 5 }), T(80, 22, 'Biler', 'font-size:11px;font-weight:700', 'middle'));
      const cr = lamp(g, 80, 60, 17, '#ff4d4d'), cy = lamp(g, 80, 105, 17, '#ffc233'), cg = lamp(g, 80, 150, 17, '#3fd16b');
      g.append(S('rect', { x: 280, y: 60, width: 50, height: 100, rx: 10, fill: '#22262c', stroke: 'var(--ink)', 'stroke-width': 2 }), S('line', { x1: 305, y1: 160, x2: 305, y2: 200, stroke: 'var(--ink)', 'stroke-width': 5 }), T(305, 52, 'Gående', 'font-size:11px;font-weight:700', 'middle'));
      const pr = lamp(g, 305, 88, 16, '#ff4d4d'), pg = lamp(g, 305, 132, 16, '#3fd16b');
      g.append(T(305, 93, '🚶', 'font-size:14px', 'middle'), T(305, 137, '🚶', 'font-size:14px', 'middle'));
      panel(g, 400, 40, 140, 200, 'Knappeboks');
      const wait = S('rect', { x: 430, y: 74, width: 80, height: 26, rx: 5, stroke: 'var(--ink)' }), wt = T(470, 92, 'VENT', 'font-size:12px;font-weight:800', 'middle');
      g.append(wait, wt);
      const u = button(g, 470, 160, 'S1 Trykk', '#ffc233', 'S1', plant, 'NO · I0.0');
      return () => {
        u(); const L = plant.L;
        cr(L['Q0.0']); cy(L['Q0.1']); cg(L['Q0.2']); pr(L['Q0.3']); pg(L['Q0.4']);
        wait.setAttribute('fill', L['Q0.5'] ? '#ffc233' : 'var(--surface)'); wt.setAttribute('fill', L['Q0.5'] ? '#222' : 'var(--muted)');
      };
    },
    skap: {
      view: '0 0 900 560',
      intro: '<p>Koble opp trafikklyset. Alle lampene går på 24 V fra utgangene, og tilbake til 0 V (3M). Knappen skal være NO.</p>' + HELP,
      devices: PLC_DEVS.concat([
        { id: 'S1', type: 'btn', x: 400, y: 110, name: 'S1 Trykk', color: '#ffc233', press: 'S1', act: p => p.btn.S1 },
        { id: 'H1', type: 'lamp24', x: 250, y: 480, name: 'H1 Rød' }, { id: 'H2', type: 'lamp24', x: 350, y: 480, name: 'H2 Gul' }, { id: 'H3', type: 'lamp24', x: 450, y: 480, name: 'H3 Grønn' },
        { id: 'H4', type: 'lamp24', x: 590, y: 480, name: 'H4 Rød gå' }, { id: 'H5', type: 'lamp24', x: 690, y: 480, name: 'H5 Grønn gå' }, { id: 'H6', type: 'lamp24', x: 810, y: 480, name: 'H6 Vent' }]),
      inputs: [{ addr: 'I0.0', dev: 'S1' }],
      outputs: [1, 2, 3, 4, 5, 6].map(i => ({ addr: 'Q0.' + (i - 1), dev: 'H' + i })),
      drive: ev => { const o = {}; [1, 2, 3, 4, 5, 6].forEach(i => { o['Q0.' + (i - 1)] = !!ev.lamps['H' + i]; }); return o; },
      fasit: SUPPLY.concat([['G1.+', 'S1.13'], ['S1.14', 'A1.I0.0']], [1, 2, 3, 4, 5, 6].map(i => ['A1.Q0.' + (i - 1), 'H' + i + '.X1']), [1, 2, 3, 4, 5, 6].map(i => ['H' + i + '.X2', i === 1 ? 'A1.3M' : 'H' + (i - 1) + '.X2'])).map(w => (w.length === 3 ? w : w.concat('mbla'))),
      why: 'Hver lampe har sin egen utgang, og alle går tilbake til 0 V. Felles 0 V kan kobles videre fra lampe til lampe.'
    },
    tests: [
      { title: 'I ro har bilene grønt og fotgjengerne rødt', run(s) {
        s.run(20, SAFE); const L = TL(s);
        if (!L.g || !L.pr) return 'I ro skal bilene ha grønt (H3) og fotgjengerne rødt (H4).';
        if (L.r || L.y || L.pg || L.w) return 'Andre lamper lyser også i ro. Bare H3 og H4 skal lyse.';
      } },
      { title: 'Trykk tenner «Vent» med en gang, og bilene får gult etter 3 s', run(s) {
        s.run(1, SAFE); const t0 = pressPed(s);
        let L = at(s, t0, 1.5); if (!L.w) return 'Vent-lampa (H6) tente ikke da knappen ble trykket.';
        if (!L.g) return 'Bilene mistet grønt før det hadde gått 3 s.';
        L = at(s, t0, 4.5); if (!L.y || L.g || L.r) return 'Bilene skulle hatt bare gult 4,5 s etter trykket.';
      } },
      { title: 'Bilene får rødt etter 3 s gult, og fotgjengerne får grønt 1 s senere', run(s) {
        const t0 = pressPed(s);
        let L = at(s, t0, 6.5); if (!L.r || L.y || L.g) return 'Bilene skulle hatt bare rødt 6,5 s etter trykket.';
        if (L.pg) return 'Fotgjengerne fikk grønt med en gang bilene fikk rødt. Vent 1 s, så bilene rekker å stoppe.';
        L = at(s, t0, 8); if (!L.pg || L.pr) return 'Fotgjengerne skulle hatt grønt 8 s etter trykket.';
        if (L.w) return 'Vent-lampa skal slukke når fotgjengerne får grønt.';
      } },
      { title: 'Fotgjengerne har grønt i 8 s, og bilene får rødt og gult før grønt', run(s) {
        const t0 = pressPed(s);
        let L = at(s, t0, 14.5); if (!L.pg) return 'Fotgjengerne mistet grønt før det hadde gått 8 s.';
        L = at(s, t0, 16); if (L.pg || !L.pr || !L.r || L.y) return 'Ved 16 s skal fotgjengerne ha rødt og bilene bare rødt.';
        L = at(s, t0, 18); if (!L.r || !L.y) return 'Ved 18 s skal bilene ha rødt og gult samtidig.';
        L = at(s, t0, 20.5); if (!L.g || L.r || L.y || !L.pr) return 'Etter runden skal bilene ha grønt igjen og fotgjengerne rødt.';
      } },
      { title: 'Trykk mens runden pågår, starter ikke en ny runde', run(s) {
        const t0 = pressPed(s);
        let L = at(s, t0, 10); if (!L.pg) return 'Runden gikk ikke som den skulle (se kravene over).';
        s.press('S1', 0.3, SAFE);
        L = at(s, t0, 20.5); if (!L.g) return 'Bilene fikk ikke grønt etter runden.';
        L = at(s, t0, 26); if (!L.g || L.y) return 'En ny runde startet av et trykk som kom mens den forrige pågikk.';
      } }
    ],
    solution() {
      const sym = [['M0.0', 'Syklus', 'En runde pågår'], ['T1', 'T_Gul', '3 s'], ['T2', 'T_Rod', '6 s'], ['T3', 'T_Gaa', '7 s'], ['T4', 'T_Gaa_slutt', '15 s'], ['T5', 'T_RodGul', '17 s'], ['T6', 'T_Ferdig', '19 s']];
      return {
        symbols: sym.map(([addr, name, comment]) => ({ addr, name, comment })),
        networks: [
          N('Start en runde når noen trykker og ingen runde pågår', [{ c: ['no:S1_Fotgjenger', 'nc:Syklus'], o: 'set:Syklus' }]),
          ...[['T_Gul', 3], ['T_Rod', 6], ['T_Gaa', 7], ['T_Gaa_slutt', 15], ['T_RodGul', 17], ['T_Ferdig', 19]].map(([t, pt]) => N('Tidskjede: ' + t + ' (' + pt + ' s etter trykket)', [{ c: ['no:Syklus'], o: 'ton:' + t + ':' + pt }])),
          N('Runden er ferdig. Timerne nullstilles når Syklus går av.', [{ c: ['no:T_Ferdig'], o: 'reset:Syklus' }]),
          N('Bil grønt', [{ c: ['nc:T_Gul'], o: 'coil:H3_Gronn' }]),
          N('Bil gult: 3–6 s, og sammen med rødt 17–19 s', [{ c: ['no:T_Gul', 'nc:T_Rod'], o: 'coil:H2_Gul' }, { c: ['no:T_RodGul', 'nc:T_Ferdig'] }], [[0, 2]]),
          N('Bil rødt fra 6 s til runden er ferdig', [{ c: ['no:T_Rod'], o: 'coil:H1_Rod' }]),
          N('Fotgjenger grønt 7–15 s', [{ c: ['no:T_Gaa', 'nc:T_Gaa_slutt'], o: 'coil:H5_Gronn_gaaende' }]),
          N('Fotgjenger rødt ellers', [{ c: ['nc:T_Gaa'], o: 'coil:H4_Rod_gaaende' }, { c: ['no:T_Gaa_slutt'] }], [[0, 1]]),
          N('Vent fra trykket til fotgjengerne får grønt', [{ c: ['no:Syklus', 'nc:T_Gaa'], o: 'coil:H6_Vent' }])
        ]
      };
    },
    grafcet: () => ({
      steps: [
        { n: 0, init: true, act: ['H3_Gronn'], c: 0, r: 0 }, { n: 1, act: ['H3_Gronn', 'H6_Vent'], c: 0, r: 1 },
        { n: 2, act: ['H2_Gul', 'H6_Vent'], c: 0, r: 2 }, { n: 3, act: ['H1_Rod', 'H6_Vent'], c: 0, r: 3 },
        { n: 4, act: ['H1_Rod'], c: 0, r: 4 }, { n: 5, act: ['H1_Rod'], c: 0, r: 5 }, { n: 6, act: ['H1_Rod', 'H2_Gul'], c: 0, r: 6 },
        { n: 20, init: true, act: ['H4_Rod_gaaende'], c: 2, r: 3 }, { n: 21, act: ['H5_Gronn_gaaende'], c: 2, r: 4 }],
      trans: [
        { id: 1, from: 0, to: 1, cond: 'S1_Fotgjenger' }, { id: 2, from: 1, to: 2, cond: 't/X1/3s' }, { id: 3, from: 2, to: 3, cond: 't/X2/3s' },
        { id: 4, from: 3, to: 4, cond: 't/X3/1s' }, { id: 5, from: 4, to: 5, cond: 't/X4/8s' }, { id: 6, from: 5, to: 6, cond: 't/X5/2s' }, { id: 7, from: 6, to: 0, cond: 't/X6/2s' },
        { id: 8, from: 20, to: 21, cond: 'X4' }, { id: 9, from: 21, to: 20, cond: '/X4' }]
    })
  });

  /* =====================================================================
     Transportbånd med teller
     ===================================================================== */
  const BELT = 0.2, GAP = 1.6, FALL = 0.4;
  P.scenarios.push({
    id: 'transportband', title: 'Transportbånd med teller', level: 'Middels',
    blurb: 'Tell pakkene som faller i kassa, og stopp båndet når den er full. Bruk en teller (CTU).',
    task: `<p>Et transportbånd fører pakker fram til en kasse. En giver <b>B1</b> ved kassa gir et kort signal hver gang en pakke faller ned i den.</p>
      <ul><li><b>S1 Start</b> starter båndet, <b>S0 Stopp</b> stopper det (NC).</li>
      <li>Når det har falt <b>10 pakker</b> i kassa, skal båndet stoppe, og <b>H1 Kassa full</b> skal lyse.</li>
      <li>Båndet skal ikke kunne startes mens kassa er full.</li>
      <li>Når operatøren har satt inn en tom kasse, trykker hun på <b>S2 Ny kasse</b>. Da nullstilles telleren, og H1 slukker.</li>
      <li>Stopper noen båndet underveis, skal telleren huske pakkene som allerede ligger i kassa.</li></ul>
      <p>GRAFCET-editoren har ikke tellere, så denne oppgaven løses i stigediagram.</p>`,
    io: [
      { addr: 'I0.0', name: 'S1_Start', comment: 'Trykknapp Start, NO' },
      { addr: 'I0.1', name: 'S0_Stopp', comment: 'Trykknapp Stopp, NC (0 når trykket)' },
      { addr: 'I0.2', name: 'B1_Pakke', comment: 'Giver ved kassa, 1 mens en pakke faller forbi' },
      { addr: 'I0.3', name: 'S2_Ny_kasse', comment: 'Trykknapp Ny kasse, NO' },
      { addr: 'Q0.0', name: 'K1_Baand', comment: 'Kontaktor båndmotor' },
      { addr: 'Q0.1', name: 'H1_Kasse_full', comment: 'Lampe kassa full' }
    ],
    plant() {
      return {
        btn: { S1: false, S0: false, S2: false }, fault: null, run: false, full: false, pk: [0.12, 0.44, 0.76], falls: [], box: 0, acc: 0, sensor: false, off: 0,
        set(k, v) { if (k in this.btn) { this.btn[k] = v; if (k === 'S2' && v) this.box = 0; } else this[k] = v; },
        inputs() { return { 'I0.0': this.btn.S1, 'I0.1': !this.btn.S0, 'I0.2': this.sensor, 'I0.3': this.btn.S2 }; },
        step(dt, out) {
          this.run = !!out['Q0.0']; this.full = !!out['Q0.1'];
          if (this.run) {
            this.off = (this.off + BELT * dt) % 0.08;
            this.pk = this.pk.map(x => x + BELT * dt);
            this.acc += dt; if (this.acc >= GAP) { this.acc -= GAP; this.pk.push(0); }
            this.pk = this.pk.filter(x => { if (x >= 1) { this.falls.push(0); return false; } return true; });
          }
          this.falls = this.falls.map(t => t + dt).filter(t => { if (t >= FALL) { this.box++; return false; } return true; });
          this.sensor = this.falls.some(t => t > 0.1 && t < 0.3);
          if (this.box > 10 && !this.fault) this.fault = 'Kassa ble overfylt. Båndet skulle stoppet etter 10 pakker.';
        }
      };
    },
    draw(svg, plant) {
      svg.setAttribute('viewBox', '0 0 560 280');
      const g = S('g'); svg.append(g);
      const X0 = 30, X1 = 330, Y = 120;
      g.append(S('rect', { x: X0 - 12, y: Y, width: X1 - X0 + 24, height: 22, rx: 11, fill: '#2b2f36', stroke: 'var(--ink)', 'stroke-width': 2 }));
      const marks = S('g'); g.append(marks);
      const rollers = [X0, X1].map(x => { const c = S('circle', { cx: x, cy: Y + 11, r: 9, fill: 'var(--surface-2)', stroke: 'var(--ink)' }); g.append(c); return c; });
      const pkG = S('g'); g.append(pkG);
      g.append(S('path', { d: `M${X1 + 18},178 L${X1 + 18},250 L${X1 + 92},250 L${X1 + 92},178`, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 3 }), T(X1 + 55, 270, 'Kasse', 'font-size:11px;font-weight:700', 'middle'));
      const boxFill = S('g'); g.append(boxFill);
      const boxTxt = T(X1 + 55, 172, '', 'font-size:12px;font-weight:700', 'middle'); g.append(boxTxt);
      const beam = S('line', { x1: X1 + 6, y1: 160, x2: X1 + 104, y2: 160, stroke: '#ff4d4d', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
      g.append(beam, T(X1 + 108, 156, 'B1', 'font-size:11px;font-weight:700'));
      const mot = S('rect', { x: X0 - 22, y: Y + 30, width: 50, height: 26, rx: 5, stroke: 'var(--ink)', 'stroke-width': 2 });
      g.append(mot, T(X0 + 3, Y + 48, 'M1', 'font-size:11px;font-weight:700', 'middle'));
      const full = lamp(g, 200, 220, 13, '#ffc233', 'H1 Kassa full');
      panel(g, 450, 10, 100, 260, 'Betjening');
      const u = [button(g, 500, 70, 'S1 Start', '#2fa35a', 'S1', plant, 'I0.0'), button(g, 500, 145, 'S0 Stopp', '#d4372c', 'S0', plant, 'NC · I0.1'), button(g, 500, 220, 'S2 Ny kasse', '#3b4250', 'S2', plant, 'I0.3')];
      return () => {
        u.forEach(f => f()); full(plant.full);
        EV.clear(marks); for (let x = X0 + (plant.off / 0.08) * 24; x < X1; x += 24) marks.append(S('line', { x1: x, y1: Y + 3, x2: x, y2: Y + 19, stroke: '#555', 'stroke-width': 2 }));
        EV.clear(pkG);
        plant.pk.forEach(p => pkG.append(S('rect', { x: X0 + p * (X1 - X0) - 14, y: Y - 26, width: 28, height: 26, rx: 3, fill: '#c8955b', stroke: 'var(--ink)' })));
        plant.falls.forEach(t => pkG.append(S('rect', { x: X1 + 8, y: Y - 26 + (t / FALL) * 100, width: 28, height: 26, rx: 3, fill: '#c8955b', stroke: 'var(--ink)' })));
        EV.clear(boxFill);
        for (let i = 0; i < Math.min(plant.box, 12); i++) boxFill.append(S('rect', { x: X1 + 22 + (i % 3) * 22, y: 226 - Math.floor(i / 3) * 14, width: 20, height: 12, rx: 2, fill: '#c8955b', stroke: 'var(--ink)', 'stroke-width': 0.8 }));
        boxTxt.textContent = plant.box + ' pakker';
        beam.setAttribute('stroke-width', plant.sensor ? 4 : 1.5);
        mot.setAttribute('fill', plant.run ? 'color-mix(in oklab, #4cc27d 40%, var(--surface))' : 'var(--surface)');
        rollers.forEach(c => c.setAttribute('stroke', plant.run ? 'var(--good)' : 'var(--ink)'));
      };
    },
    skap: {
      view: '0 0 900 790',
      intro: '<p>Koble opp båndet. Giveren B1 ved kassa har en NO-kontakt (13–14) som slutter når en pakke faller forbi. Båndmotoren starter direkte med K1 gjennom motorvernet Q1.</p>' + HELP,
      devices: PLC_DEVS.concat([
        { id: 'S1', type: 'btn', x: 330, y: 110, name: 'S1 Start', color: '#2fa35a', press: 'S1', act: p => p.btn.S1 },
        { id: 'S0', type: 'btn', x: 420, y: 110, name: 'S0 Stopp', color: '#d4372c', press: 'S0', act: p => p.btn.S0 },
        { id: 'S2', type: 'btn', x: 510, y: 110, name: 'S2 Ny kasse', color: '#3b4250', press: 'S2', act: p => p.btn.S2 },
        { id: 'B1', type: 'lim', x: 620, y: 110, name: 'B1 Pakke', act: p => p.sensor },
        { id: 'L', type: 'net3', x: 90, y: 330, name: '400 V TN-S' },
        { id: 'Q1', type: 'mv', x: 240, y: 420, name: 'Q1' },
        { id: 'K1', type: 'cont', x: 430, y: 520, name: 'K1 Bånd' },
        { id: 'H1', type: 'lamp24', x: 660, y: 520, name: 'H1 Kassa full' },
        { id: 'M1', type: 'motor', x: 430, y: 720, name: 'M1 Båndmotor', dirLabels: { pos: '↻ går', neg: '↺ går baklengs' } }]),
      inputs: [{ addr: 'I0.0', dev: 'S1' }, { addr: 'I0.1', dev: 'S0', nc: true, why: 'Med NC stopper båndet også hvis ledningen til stoppknappen ryker.' }, { addr: 'I0.2', dev: 'B1' }, { addr: 'I0.3', dev: 'S2' }],
      outputs: [{ addr: 'Q0.0', dev: 'K1' }, { addr: 'Q0.1', dev: 'H1' }],
      motorDir: { K1: 1 },
      drive: ev => ({ 'Q0.0': ev.motor > 0, 'Q0.1': !!ev.lamps.H1 }),
      fasit: SUPPLY.concat([['G1.+', 'S1.13'], ['S1.14', 'A1.I0.0'], ['S1.13', 'S0.11'], ['S0.12', 'A1.I0.1'], ['S0.11', 'B1.13'], ['B1.14', 'A1.I0.2'], ['B1.13', 'S2.13'], ['S2.14', 'A1.I0.3'],
        ['A1.Q0.0', 'K1.A1'], ['K1.A2', 'A1.3M'], ['A1.Q0.1', 'H1.X1'], ['H1.X2', 'K1.A2']].map(B()), AC('K1', 'Q1', 'M1')),
      why: 'B1 er koblet med NO-kontakten, så I0.2 får en puls for hver pakke. Telleren teller pulsene (positive flanker).'
    },
    tests: [
      { title: 'S1 starter båndet, og det går videre når du slipper', run(s) {
        s.run(0.5); if (s.q('Q0.0')) return 'Båndet startet før noen trykket Start.';
        s.press('S1', 0.3); s.run(1); if (!s.q('Q0.0')) return 'Båndet gikk ikke etter et kort trykk på Start. Bruk selvhold, og husk at S0 er NC.';
      } },
      { title: 'S0 Stopp stopper båndet', run(s) {
        s.press('S1', 0.3); s.run(0.5); if (!s.q('Q0.0')) return 'Båndet startet ikke (se første krav).';
        s.press('S0', 0.3); s.run(0.5); if (s.q('Q0.0')) return 'Båndet gikk videre etter trykk på Stopp.';
      } },
      { title: 'Båndet stopper når 10 pakker har falt i kassa, og H1 lyser', run(s) {
        s.press('S1', 0.3); s.run(0.3); if (!s.q('Q0.0')) return 'Båndet startet ikke (se første krav).';
        until(s, () => !s.q('Q0.0') || s.plant.fault, 60); s.run(1);
        if (s.plant.fault) return;
        if (s.plant.box < 10) return 'Båndet stoppet etter bare ' + s.plant.box + ' pakker. Tell hver pakke én gang (CTU teller positive flanker).';
        s.run(2);
        if (s.plant.box !== 10) return 'Det ble ' + s.plant.box + ' pakker i kassa, ikke 10.';
        if (!s.q('Q0.1')) return 'H1 Kassa full lyser ikke.';
      } },
      { title: 'Båndet kan ikke startes mens kassa er full', run(s) {
        s.press('S1', 0.3); until(s, () => !s.q('Q0.0') || s.plant.fault, 60); s.run(1);
        if (s.plant.box !== 10) return 'Båndet stoppet ikke ved 10 pakker (se kravet over).';
        s.press('S1', 0.3); s.run(1);
        if (s.q('Q0.0')) return 'Båndet startet igjen selv om kassa er full.';
      } },
      { title: '«Ny kasse» nullstiller telleren, og etter Start fylles en ny kasse med 10', run(s) {
        s.press('S1', 0.3); until(s, () => !s.q('Q0.0') || s.plant.fault, 60); s.run(1);
        if (s.plant.box !== 10) return 'Båndet stoppet ikke ved 10 pakker (se kravet over).';
        s.press('S2', 0.3); s.run(0.5);
        if (s.q('Q0.1')) return 'H1 slukket ikke etter trykk på Ny kasse. Nullstill telleren med R.';
        s.press('S1', 0.3); s.run(0.5); if (!s.q('Q0.0')) return 'Båndet startet ikke etter ny kasse.';
        until(s, () => !s.q('Q0.0') || s.plant.fault, 60); s.run(1);
        if (s.plant.fault) return;
        if (s.plant.box !== 10) return 'Den nye kassa fikk ' + s.plant.box + ' pakker, ikke 10.';
      } },
      { title: 'Stopper du underveis, husker telleren pakkene som ligger i kassa', run(s) {
        s.press('S1', 0.3); until(s, () => s.plant.box >= 4, 30);
        s.press('S0', 0.3); s.run(2);
        if (s.q('Q0.0')) return 'Båndet stoppet ikke på S0.';
        s.press('S1', 0.3); s.run(0.3); if (!s.q('Q0.0')) return 'Båndet startet ikke igjen etter stopp.';
        until(s, () => !s.q('Q0.0') || s.plant.fault, 60); s.run(1);
        if (s.plant.fault) return;
        if (s.plant.box !== 10) return 'Det ble ' + s.plant.box + ' pakker i kassa. Telleren må ikke nullstilles av Stopp.';
      } }
    ],
    solution() {
      return {
        symbols: [{ addr: 'C1', name: 'C_Pakker', comment: 'Pakker i kassa, PV = 10' }],
        networks: [
          N('Bånd: Start eller selvhold, Stopp, og ikke når kassa er full', [{ c: ['no:S1_Start', 'no:S0_Stopp', 'nc:C_Pakker'], o: 'coil:K1_Baand' }, { c: ['no:K1_Baand'] }], [[0, 1]]),
          N('Tell pakkene som faller i kassa', [{ c: ['no:B1_Pakke'], o: 'ctu:C_Pakker:10' }]),
          N('Ny kasse: nullstill telleren', [{ c: ['no:S2_Ny_kasse'], o: 'reset:C_Pakker' }]),
          N('Kassa er full', [{ c: ['no:C_Pakker'], o: 'coil:H1_Kasse_full' }])
        ]
      };
    }
  });

  /* =====================================================================
     Blandetank
     ===================================================================== */
  const LOW = 0.08, HIGH = 0.9;
  P.scenarios.push({
    id: 'blandetank', title: 'Blandetank', level: 'Krevende',
    blurb: 'Fyll, bland og tøm i riktig rekkefølge med nivågivere, ventiler og omrører. Et typisk sekvensforløp.',
    task: `<p>En tank skal fylles, blandes og tømmes. Et trykk på <b>S1 Start</b> starter en runde:</p>
      <ol><li><b>Fyll:</b> Fyllventilen <b>Y1</b> åpner til nivågiveren <b>B2 Høy</b> melder full tank.</li>
      <li><b>Bland:</b> Omrøreren <b>K1</b> går i 10 s.</li>
      <li><b>Tøm:</b> Tømmeventilen <b>Y2</b> åpner til nivågiveren <b>B1 Lav</b> melder at tanken er tom.</li></ol>
      <p>Så står anlegget klart for en ny runde. <b>H1 I drift</b> lyser mens en runde pågår.</p>
      <ul><li><b>S0 Stopp</b> (NC) stopper alt med en gang. Neste Start begynner med fylling.</li>
      <li>Y1 og Y2 skal aldri være åpne samtidig, og omrøreren skal aldri gå i tom tank.</li></ul>
      <p>Nivågiverne gir 1 når væsken står over dem. Tegn gjerne forløpet som GRAFCET først.</p>`,
    io: [
      { addr: 'I0.0', name: 'S1_Start', comment: 'Trykknapp Start, NO' },
      { addr: 'I0.1', name: 'S0_Stopp', comment: 'Trykknapp Stopp, NC (0 når trykket)' },
      { addr: 'I0.2', name: 'B1_Lav', comment: 'Nivågiver lav, 1 når det er væske over den' },
      { addr: 'I0.3', name: 'B2_Hoy', comment: 'Nivågiver høy, 1 når tanken er full' },
      { addr: 'Q0.0', name: 'Y1_Fyll', comment: 'Magnetventil fylling' },
      { addr: 'Q0.1', name: 'K1_Omrorer', comment: 'Kontaktor omrører' },
      { addr: 'Q0.2', name: 'Y2_Tom', comment: 'Magnetventil tømming' },
      { addr: 'Q0.3', name: 'H1_I_drift', comment: 'Lampe i drift' }
    ],
    plant(o) {
      o = o || {};
      return {
        btn: { S1: false, S0: false }, fault: null, level: o.level || 0, y1: false, y2: false, mix: false, h1: false, ang: 0,
        set(k, v) { if (k in this.btn) this.btn[k] = v; else this[k] = v; },
        inputs() { return { 'I0.0': this.btn.S1, 'I0.1': !this.btn.S0, 'I0.2': this.level > LOW, 'I0.3': this.level >= HIGH }; },
        step(dt, out) {
          this.y1 = !!out['Q0.0']; this.mix = !!out['Q0.1']; this.y2 = !!out['Q0.2']; this.h1 = !!out['Q0.3'];
          if (this.fault) return;
          this.level = Math.max(0, this.level + ((this.y1 ? 1 / 8 : 0) - (this.y2 ? 1 / 6 : 0)) * dt);
          if (this.mix) this.ang = (this.ang + dt * 400) % 360;
          if (this.level >= 1) { this.level = 1; this.fault = 'Tanken rant over. Fyllingen skal stoppe når B2 melder full tank.'; }
          if (this.mix && this.level < LOW) this.fault = 'Omrøreren gikk i tom tank, og akseltetningen ble ødelagt.';
        }
      };
    },
    draw(svg, plant) {
      svg.setAttribute('viewBox', '0 0 560 320');
      const g = S('g'); svg.append(g);
      const X = 110, Y = 60, W = 180, H = 200;
      g.append(S('path', { d: `M40,40 L${X + 60},40 L${X + 60},${Y}`, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 8 }));
      const inflow = S('rect', { x: X + 55, y: Y, width: 10, height: H, fill: '#5aa9e6', opacity: 0 });
      const liquid = S('rect', { x: X, width: W, fill: '#5aa9e6', opacity: 0.7 });
      g.append(liquid, inflow, S('path', { d: `M${X},${Y} L${X},${Y + H} L${X + W},${Y + H} L${X + W},${Y}`, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 3 }));
      g.append(S('path', { d: `M${X + W / 2},${Y + H} L${X + W / 2},${Y + H + 30} L${X + W + 60},${Y + H + 30}`, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 8 }));
      const outflow = S('rect', { x: X + W + 50, y: Y + H + 34, width: 10, height: 26, fill: '#5aa9e6', opacity: 0 }); g.append(outflow);
      const valve = (x, y, name) => { const v = S('path', { d: `M${x - 12},${y - 9} L${x + 12},${y + 9} L${x + 12},${y - 9} L${x - 12},${y + 9} Z`, stroke: 'var(--ink)', 'stroke-width': 1.5 }); g.append(v, T(x, y - 14, name, 'font-size:11px;font-weight:700', 'middle')); return on => v.setAttribute('fill', on ? '#4cc27d' : 'var(--surface)'); };
      const v1 = valve(80, 40, 'Y1'), v2 = valve(X + W + 20, Y + H + 30, 'Y2');
      const shaft = S('line', { x1: X + W / 2, y1: Y - 20, x2: X + W / 2, y2: Y + H - 40, stroke: 'var(--ink)', 'stroke-width': 4 });
      const blade = S('path', { stroke: 'var(--ink)', 'stroke-width': 5, 'stroke-linecap': 'round' });
      const mot = S('rect', { x: X + W / 2 - 22, y: Y - 44, width: 44, height: 26, rx: 5, stroke: 'var(--ink)', 'stroke-width': 2 });
      g.append(shaft, blade, mot, T(X + W / 2, Y - 26, 'K1', 'font-size:11px;font-weight:700', 'middle'));
      const sens = (y, name) => { const c = S('circle', { cx: X + W + 12, cy: y, r: 7, stroke: 'var(--ink)', 'stroke-width': 1.5 }); g.append(S('line', { x1: X + W, y1: y, x2: X + W + 5, y2: y, stroke: 'var(--ink)', 'stroke-width': 3 }), c, T(X + W + 24, y + 4, name, 'font-size:11px;font-weight:700')); return on => c.setAttribute('fill', on ? '#ffc233' : 'var(--surface)'); };
      const sHigh = sens(Y + H * (1 - HIGH), 'B2 Høy'), sLow = sens(Y + H * (1 - LOW), 'B1 Lav');
      const run = lamp(g, 360, 40, 12, '#7ee08f');
      g.append(T(380, 44, 'H1 I drift', 'font-size:11px;font-weight:700'));
      panel(g, 450, 70, 100, 200, 'Betjening');
      const u = [button(g, 500, 130, 'S1 Start', '#2fa35a', 'S1', plant, 'I0.0'), button(g, 500, 210, 'S0 Stopp', '#d4372c', 'S0', plant, 'NC · I0.1')];
      return () => {
        u.forEach(f => f());
        const lh = H * plant.level; liquid.setAttribute('y', Y + H - lh); liquid.setAttribute('height', lh);
        inflow.setAttribute('opacity', plant.y1 ? 0.6 : 0); outflow.setAttribute('opacity', plant.y2 && plant.level > 0 ? 0.8 : 0);
        v1(plant.y1); v2(plant.y2); run(plant.h1);
        sHigh(plant.level >= HIGH); sLow(plant.level > LOW);
        const a = plant.ang * Math.PI / 180, r = 40 * Math.cos(a), cx = X + W / 2, cy = Y + H - 40;
        blade.setAttribute('d', `M${cx - r},${cy} L${cx + r},${cy}`);
        mot.setAttribute('fill', plant.mix ? 'color-mix(in oklab, #4cc27d 40%, var(--surface))' : 'var(--surface)');
      };
    },
    skap: {
      view: '0 0 960 790',
      intro: '<p>Koble opp blandetanken. Nivågiverne B1 og B2 har NO-kontakter (13–14) som slutter når væsken står over dem. Magnetventilene Y1 og Y2 går på 24 V som lampene. Omrøreren starter direkte med K1 gjennom motorvernet Q1.</p>' + HELP,
      devices: PLC_DEVS.concat([
        { id: 'S1', type: 'btn', x: 330, y: 110, name: 'S1 Start', color: '#2fa35a', press: 'S1', act: p => p.btn.S1 },
        { id: 'S0', type: 'btn', x: 420, y: 110, name: 'S0 Stopp', color: '#d4372c', press: 'S0', act: p => p.btn.S0 },
        { id: 'B1', type: 'lim', x: 540, y: 110, name: 'B1 Lav', act: p => p.level > LOW },
        { id: 'B2', type: 'lim', x: 630, y: 110, name: 'B2 Høy', act: p => p.level >= HIGH },
        { id: 'L', type: 'net3', x: 90, y: 330, name: '400 V TN-S' },
        { id: 'Q1', type: 'mv', x: 240, y: 420, name: 'Q1' },
        { id: 'K1', type: 'cont', x: 430, y: 520, name: 'K1 Omrører' },
        { id: 'Y1', type: 'lamp24', x: 620, y: 520, name: 'Y1 Fyll', sub: 'ventil' },
        { id: 'Y2', type: 'lamp24', x: 730, y: 520, name: 'Y2 Tøm', sub: 'ventil' },
        { id: 'H1', type: 'lamp24', x: 850, y: 520, name: 'H1 I drift' },
        { id: 'M1', type: 'motor', x: 430, y: 720, name: 'M1 Omrører', dirLabels: { pos: '↻ går', neg: '↺ går feil vei' } }]),
      inputs: [{ addr: 'I0.0', dev: 'S1' }, { addr: 'I0.1', dev: 'S0', nc: true, why: 'Med NC stopper anlegget også hvis ledningen til stoppknappen ryker.' }, { addr: 'I0.2', dev: 'B1' }, { addr: 'I0.3', dev: 'B2' }],
      outputs: [{ addr: 'Q0.0', dev: 'Y1' }, { addr: 'Q0.1', dev: 'K1' }, { addr: 'Q0.2', dev: 'Y2' }, { addr: 'Q0.3', dev: 'H1' }],
      motorDir: { K1: 1 },
      drive: ev => ({ 'Q0.0': !!ev.lamps.Y1, 'Q0.1': ev.motor > 0, 'Q0.2': !!ev.lamps.Y2, 'Q0.3': !!ev.lamps.H1 }),
      fasit: SUPPLY.concat([['G1.+', 'S1.13'], ['S1.14', 'A1.I0.0'], ['S1.13', 'S0.11'], ['S0.12', 'A1.I0.1'], ['S0.11', 'B1.13'], ['B1.14', 'A1.I0.2'], ['B1.13', 'B2.13'], ['B2.14', 'A1.I0.3'],
        ['A1.Q0.0', 'Y1.X1'], ['Y1.X2', 'A1.3M'], ['A1.Q0.1', 'K1.A1'], ['K1.A2', 'Y1.X2'], ['A1.Q0.2', 'Y2.X1'], ['Y2.X2', 'K1.A2'], ['A1.Q0.3', 'H1.X1'], ['H1.X2', 'Y2.X2']].map(B()), AC('K1', 'Q1', 'M1')),
      why: 'Nivågiverne er NO fordi programmet skal reagere når væsken når dem. Ventilene og lampa går rett fra utgangene, omrøreren via kontaktoren K1.'
    },
    tests: [
      { title: 'Start fyller tanken til B2, og fyllingen stopper', start: { level: 0 }, run(s) {
        s.run(0.5); if (s.q('Q0.0') || s.q('Q0.1') || s.q('Q0.2')) return 'Noe startet før noen trykket Start.';
        s.press('S1', 0.3); s.run(0.5); if (!s.q('Q0.0')) return 'Fyllventilen Y1 åpnet ikke på Start. Husk at S0 er NC.';
        until(s, () => !s.q('Q0.0') || s.plant.fault, 12);
        if (s.plant.fault) return;
        if (s.plant.level < HIGH - 0.02) return 'Fyllingen stoppet før tanken var full.';
      } },
      { title: 'Når tanken er full, går omrøreren i 10 s', run(s) {
        s.press('S1', 0.3); until(s, () => !s.q('Q0.0') || s.plant.fault, 12);
        if (s.plant.fault || s.plant.level < HIGH - 0.02) return 'Tanken ble ikke fylt (se første krav).';
        s.run(0.3); if (!s.q('Q0.1')) return 'Omrøreren K1 startet ikke da tanken var full.';
        s.run(9); if (!s.q('Q0.1')) return 'Omrøreren stoppet før det hadde gått 10 s.';
        if (s.q('Q0.2')) return 'Tømmingen startet mens omrøreren gikk.';
        s.run(1.5); if (s.q('Q0.1')) return 'Omrøreren gikk mer enn 10 s.';
        if (!s.q('Q0.2')) return 'Tømmeventilen Y2 åpnet ikke etter omrøringen.';
      } },
      { title: 'Tanken tømmes til B1, og anlegget står klart for en ny runde', run(s) {
        s.press('S1', 0.3); until(s, () => s.q('Q0.2') || s.plant.fault, 30);
        if (!s.q('Q0.2')) return 'Tømmingen startet ikke (se kravene over).';
        until(s, () => !s.q('Q0.2'), 12);
        if (s.plant.level > LOW + 0.02) return 'Tømmingen stoppet før tanken var tom.';
        s.run(1); if (s.q('Q0.0') || s.q('Q0.1') || s.q('Q0.2') || s.q('Q0.3')) return 'Noe er fortsatt på etter at runden er ferdig.';
        s.press('S1', 0.3); s.run(0.5); if (!s.q('Q0.0')) return 'En ny runde startet ikke på Start.';
      } },
      { title: 'S0 Stopp stopper alt med en gang, også midt i omrøringen', run(s) {
        s.press('S1', 0.3); until(s, () => s.q('Q0.1') || s.plant.fault, 14);
        if (!s.q('Q0.1')) return 'Omrøreren startet ikke (se kravene over).';
        s.run(3); s.press('S0', 0.3); s.run(0.2);
        if (s.q('Q0.0') || s.q('Q0.1') || s.q('Q0.2')) return 'Ikke alt stoppet da S0 ble trykket.';
        s.run(12); if (s.q('Q0.0') || s.q('Q0.1') || s.q('Q0.2')) return 'Anlegget startet igjen av seg selv etter stopp.';
      } },
      { title: 'Y1 og Y2 er aldri åpne samtidig, og omrøreren går aldri i tom tank', run(s) {
        const seen = {};
        const watch = o => { if (o['Q0.0']) seen.y1 = 1; if (o['Q0.2']) seen.y2 = 1; if (o['Q0.1']) seen.k1 = 1; return o['Q0.0'] && o['Q0.2'] ? 'Y1 og Y2 var åpne samtidig.' : null; };
        s.press('S1', 0.3, watch); s.run(30, watch); s.press('S1', 0.3, watch); s.run(4, watch); s.press('S1', 0.3, watch); s.run(2, watch);
        if (!seen.y1 || !seen.y2 || !seen.k1) return 'Runden ble ikke fullført, så dette kunne ikke prøves.';
      } },
      { title: 'H1 lyser mens en runde pågår', run(s) {
        s.press('S1', 0.3); s.run(0.5); if (!s.q('Q0.3')) return 'H1 lyser ikke mens tanken fylles.';
        until(s, () => s.q('Q0.1'), 14); s.run(1); if (!s.q('Q0.3')) return 'H1 lyser ikke mens omrøreren går.';
        until(s, () => s.q('Q0.2'), 14); s.run(1); if (!s.q('Q0.3')) return 'H1 lyser ikke mens tanken tømmes.';
        until(s, () => !s.q('Q0.2'), 12); s.run(0.5); if (s.q('Q0.3')) return 'H1 lyser fortsatt etter at runden er ferdig.';
      } }
    ],
    solution() {
      return {
        symbols: [{ addr: 'M0.0', name: 'Fylling', comment: 'Trinn fyll' }, { addr: 'M0.1', name: 'Blanding', comment: 'Trinn bland' }, { addr: 'M0.2', name: 'Tomming', comment: 'Trinn tøm' }, { addr: 'T1', name: 'T_Bland', comment: 'Omrøring 10 s' }],
        networks: [
          N('Start en ny runde når anlegget står stille', [{ c: ['no:S1_Start', 'no:S0_Stopp', 'nc:Fylling', 'nc:Blanding', 'nc:Tomming'], o: 'set:Fylling' }]),
          N('Full tank: start omrøringen', [{ c: ['no:Fylling', 'no:B2_Hoy'], o: 'set:Blanding' }]),
          N('… og slutt å fylle', [{ c: ['no:Blanding'], o: 'reset:Fylling' }]),
          N('Omrør i 10 s', [{ c: ['no:Blanding'], o: 'ton:T_Bland:10' }]),
          N('Ferdig blandet: tøm tanken', [{ c: ['no:T_Bland'], o: 'set:Tomming' }]),
          N('… og stopp omrøreren', [{ c: ['no:Tomming'], o: 'reset:Blanding' }]),
          N('Tom tank: runden er ferdig', [{ c: ['no:Tomming', 'nc:B1_Lav'], o: 'reset:Tomming' }]),
          N('Stopp: alt av', [{ c: ['nc:S0_Stopp'], o: 'reset:Fylling' }]),
          N('', [{ c: ['nc:S0_Stopp'], o: 'reset:Blanding' }]),
          N('', [{ c: ['nc:S0_Stopp'], o: 'reset:Tomming' }]),
          N('Fyllventil', [{ c: ['no:Fylling'], o: 'coil:Y1_Fyll' }]),
          N('Omrører', [{ c: ['no:Blanding'], o: 'coil:K1_Omrorer' }]),
          N('Tømmeventil', [{ c: ['no:Tomming'], o: 'coil:Y2_Tom' }]),
          N('I drift', [{ c: ['no:Fylling'], o: 'coil:H1_I_drift' }, { c: ['no:Blanding'] }, { c: ['no:Tomming'] }], [[0, 1], [1, 1]])
        ]
      };
    },
    grafcet: () => ({
      steps: [{ n: 0, init: true, act: [], c: 0, r: 0 }, { n: 1, act: ['Y1_Fyll', 'H1_I_drift'], c: 0, r: 1 }, { n: 2, act: ['K1_Omrorer', 'H1_I_drift'], c: 0, r: 2 }, { n: 3, act: ['Y2_Tom', 'H1_I_drift'], c: 0, r: 3 }],
      trans: [
        { id: 1, from: 0, to: 1, cond: 'S1_Start · S0_Stopp' }, { id: 2, from: 1, to: 2, cond: 'B2_Hoy · S0_Stopp' }, { id: 3, from: 2, to: 3, cond: 't/X2/10s · S0_Stopp' },
        { id: 4, from: 3, to: 0, cond: '/B1_Lav + /S0_Stopp' }, { id: 5, from: 1, to: 0, cond: '/S0_Stopp' }, { id: 6, from: 2, to: 0, cond: '/S0_Stopp' }]
    })
  });

  /* =====================================================================
     Stjerne–trekant-start
     ===================================================================== */
  P.scenarios.push({
    id: 'stjernetrekant', title: 'Stjerne–trekant-start', level: 'Krevende',
    blurb: 'Tre kontaktorer, omkoblingstid, pause og forrigling. Start en stor motor med lavere startstrøm.',
    task: `<p>En stor vifte startes i <b>stjerne</b> og kobles om til <b>trekant</b> når den har fått opp farten. I stjerne får hver vikling 230 V i stedet for 400 V, og startstrømmen blir omtrent en tredjedel.</p>
      <ul><li><b>S1 Start</b> slår inn nettkontaktoren <b>K1</b> og stjernekontaktoren <b>K2</b>.</li>
      <li>Etter <b>5 s</b> slipper K2. Etter en kort pause (for eksempel 0,1 s) trekker trekantkontaktoren <b>K3</b>. K1 blir inne hele tiden.</li>
      <li>K2 og K3 må aldri være inne samtidig. Det gir kortslutning mellom fasene.</li>
      <li><b>S0 Stopp</b> (NC) og motorvernet (<b>F1</b>, hjelpekontakt 95–96 på I0.2) stopper alt. Neste start skal begynne i stjerne igjen, og motoren skal ikke starte av seg selv når vernet tilbakestilles.</li></ul>
      <p>Pausen trengs fordi lysbuen i K2 må slukke før K3 kobler fasene inn på viklingene.</p>`,
    io: [
      { addr: 'I0.0', name: 'S1_Start', comment: 'Trykknapp Start, NO' },
      { addr: 'I0.1', name: 'S0_Stopp', comment: 'Trykknapp Stopp, NC (0 når trykket)' },
      { addr: 'I0.2', name: 'F1_Motorvern', comment: 'Motorvern Q1, hjelpekontakt 95–96 (0 når utløst)' },
      { addr: 'Q0.0', name: 'K1_Nett', comment: 'Nettkontaktor' },
      { addr: 'Q0.1', name: 'K2_Stjerne', comment: 'Stjernekontaktor' },
      { addr: 'Q0.2', name: 'K3_Trekant', comment: 'Trekantkontaktor' }
    ],
    plant(o) {
      o = o || {};
      return {
        btn: { S1: false, S0: false }, trip: !!o.trip, fault: null, k1: false, k2: false, k3: false, speed: 0, amp: 0, ang: 0, t: 0, k2off: -1,
        set(k, v) { if (k in this.btn) this.btn[k] = v; else this[k] = v; },
        inputs() { return { 'I0.0': this.btn.S1, 'I0.1': !this.btn.S0, 'I0.2': !this.trip }; },
        step(dt, out) {
          this.t += dt;
          const k2 = !!out['Q0.1'], k3 = !!out['Q0.2'];
          if (this.k2 && !k2) this.k2off = this.t;
          if (!this.fault) {
            if (k2 && k3) this.fault = 'K2 og K3 var inne samtidig. Det ble kortslutning mellom fasene, og sikringene løste ut.';
            else if (k3 && !this.k3 && this.k2off >= 0 && this.t - this.k2off < 0.04) this.fault = 'K3 trakk før lysbuen i K2 hadde slukket. Det ble kortslutning. Legg inn en kort pause mellom K2 og K3.';
          }
          this.k1 = !!out['Q0.0'] && !this.trip; this.k2 = k2; this.k3 = k3;
          const pow = this.k1 && !this.fault && (k2 !== k3);
          if (pow && k3 && this.speed < 0.5 && !this.fault) this.fault = 'Motoren startet rett i trekant. Startstrømmen ble 6–7 ganger merkestrømmen, og vernet løste ut.';
          const target = pow ? (k2 ? 0.9 : 1) : 0;
          this.speed += (target - this.speed) * Math.min(1, dt * (pow ? 0.8 : 0.4));
          this.amp = pow ? (k2 ? 0.35 + 2.0 * Math.max(0, 1 - this.speed / 0.9) : 0.9 + 6 * Math.max(0, 0.98 - this.speed)) : 0;
          this.ang = (this.ang + this.speed * dt * 720) % 360;
        }
      };
    },
    draw(svg, plant) {
      svg.setAttribute('viewBox', '0 0 560 300');
      const g = S('g'); svg.append(g);
      const rot = fanMotor(g, 100, 130, 48, 'M1 Vifte');
      const amp = T(100, 225, '', 'font-size:12px;font-weight:700', 'middle'); g.append(amp);
      const bar = S('rect', { x: 40, y: 236, height: 12, rx: 3, fill: '#ffc233' }); g.append(S('rect', { x: 40, y: 236, width: 140, height: 12, rx: 3, fill: 'var(--surface-2)', stroke: 'var(--ink)' }), bar);
      const kbox = (x, name, sub) => { const r = S('rect', { x, y: 60, width: 64, height: 56, rx: 6, stroke: 'var(--ink)', 'stroke-width': 2 }); g.append(r, T(x + 32, 84, name, 'font-size:12px;font-weight:700', 'middle'), T(x + 32, 102, sub, 'font-size:10px;fill:var(--muted)', 'middle')); return on => r.setAttribute('fill', on ? 'color-mix(in oklab, #4cc27d 45%, var(--surface))' : 'var(--surface)'); };
      const b1 = kbox(200, 'K1', 'nett'), b2 = kbox(275, 'K2', 'stjerne'), b3 = kbox(350, 'K3', 'trekant');
      const mode = T(312, 160, '', 'font-size:14px;font-weight:800', 'middle'); g.append(mode);
      const star = S('path', { d: 'M312,185 L312,210 M312,210 L290,225 M312,210 L334,225', stroke: 'var(--ink)', 'stroke-width': 3, fill: 'none' });
      const tri = S('path', { d: 'M312,182 L338,226 L286,226 Z', stroke: 'var(--ink)', 'stroke-width': 3, fill: 'none' });
      g.append(star, tri);
      g.append(T(312, 262, 'Q1 motorvern:', 'font-size:11px', 'middle'));
      const q1 = T(312, 278, '', 'font-size:11px;font-weight:800', 'middle'); g.append(q1);
      panel(g, 440, 20, 110, 260, 'Betjening');
      const u = [button(g, 495, 90, 'S1 Start', '#2fa35a', 'S1', plant, 'I0.0'), button(g, 495, 180, 'S0 Stopp', '#d4372c', 'S0', plant, 'NC · I0.1')];
      return () => {
        u.forEach(f => f()); rot(plant.ang);
        b1(plant.k1); b2(plant.k2); b3(plant.k3);
        const m = plant.k1 && plant.k2 && !plant.k3 ? 'stjerne' : plant.k1 && plant.k3 && !plant.k2 ? 'trekant' : plant.k1 ? 'pause' : '';
        mode.textContent = m ? 'Motoren i ' + m : ''; if (m === 'pause') mode.textContent = 'Omkobling …';
        star.setAttribute('opacity', m === 'stjerne' ? 1 : 0.15); tri.setAttribute('opacity', m === 'trekant' ? 1 : 0.15);
        amp.textContent = 'Strøm: ' + EV.num(plant.amp, 2) + ' × merkestrøm';
        bar.setAttribute('width', Math.min(140, plant.amp * 20));
        q1.textContent = plant.trip ? 'UTLØST' : 'inne'; q1.setAttribute('fill', plant.trip ? 'var(--bad)' : 'var(--good)');
      };
    },
    extras: plant => [tripChip(plant)],
    skap: {
      view: '0 0 960 820',
      intro: '<p>Koble opp stjerne–trekant-starten. Motoren har seks klemmer: viklingene går fra U1 til U2, V1 til V2 og W1 til W2.</p><ul><li><b>K1</b> (nett) gir fasene til U1, V1 og W1.</li><li><b>K2</b> (stjerne) kortslutter U2, V2 og W2 til et stjernepunkt.</li><li><b>K3</b> (trekant) kobler U1–W2, V1–U2 og W1–V2.</li><li>Forrigle K2 og K3 mot hverandre med NC-hjelpekontaktene 21–22.</li><li>Hjelpekontakten 95–96 i motorvernet går til I0.2.</li></ul>' + HELP,
      devices: PLC_DEVS.concat([
        { id: 'S1', type: 'btn', x: 380, y: 110, name: 'S1 Start', color: '#2fa35a', press: 'S1', act: p => p.btn.S1 },
        { id: 'S0', type: 'btn', x: 480, y: 110, name: 'S0 Stopp', color: '#d4372c', press: 'S0', act: p => p.btn.S0 },
        { id: 'L', type: 'net3', x: 90, y: 330, name: '400 V TN-S' },
        { id: 'Q1', type: 'mv', x: 220, y: 430, name: 'Q1', act: p => p.trip },
        { id: 'K1', type: 'cont', x: 400, y: 530, name: 'K1 Nett' },
        { id: 'K2', type: 'cont', x: 820, y: 640, name: 'K2 Stjerne' },
        { id: 'K3', type: 'cont', x: 600, y: 530, name: 'K3 Trekant' },
        { id: 'M1', type: 'motor6', x: 500, y: 740, name: 'M1 Vifte' }]),
      inputs: [{ addr: 'I0.0', dev: 'S1' }, { addr: 'I0.1', dev: 'S0', nc: true, why: 'Med NC stopper motoren også hvis ledningen til stoppknappen ryker.' }, { addr: 'I0.2', dev: 'Q1', nc: true }],
      outputs: [{ addr: 'Q0.0', dev: 'K1' }, { addr: 'Q0.1', dev: 'K2' }, { addr: 'Q0.2', dev: 'K3' }],
      interlock: [['K2', 'K3']],
      motorChecks: [{ force: ['K1', 'K2'], mode: 'Y', hint: 'K1 skal gi fasene til U1, V1 og W1, og K2 skal kortslutte U2, V2 og W2.' }, { force: ['K1', 'K3'], mode: 'D', hint: 'K3 skal koble U1–W2, V1–U2 og W1–V2.' }],
      drive: ev => ({ 'Q0.0': ev.motor > 0 || (!!ev.cont.K1 && !ev.cont.K2 && !ev.cont.K3), 'Q0.1': ev.motor > 0 && ev.motorMode === 'Y', 'Q0.2': ev.motor > 0 && ev.motorMode === 'D' }),
      fasit: SUPPLY.concat([['G1.+', 'S1.13'], ['S1.14', 'A1.I0.0'], ['S1.13', 'S0.11'], ['S0.12', 'A1.I0.1'], ['S0.11', 'Q1.95'], ['Q1.96', 'A1.I0.2'],
        ['A1.Q0.0', 'K1.A1'], ['K1.A2', 'A1.3M'], ['A1.Q0.1', 'K3.21'], ['K3.22', 'K2.A1'], ['K2.A2', 'K1.A2'], ['A1.Q0.2', 'K2.21'], ['K2.22', 'K3.A1'], ['K3.A2', 'K1.A2']].map(B()),
        [['L.L1', 'Q1.1'], ['Q1.2', 'K1.1'], ['K1.2', 'M1.U1'], ['K1.2', 'K3.1'], ['K3.2', 'M1.W2']].map(B('brun')),
        [['L.L2', 'Q1.3'], ['Q1.4', 'K1.3'], ['K1.4', 'M1.V1'], ['K1.4', 'K3.3'], ['K3.4', 'M1.U2']].map(B('svart')),
        [['L.L3', 'Q1.5'], ['Q1.6', 'K1.5'], ['K1.6', 'M1.W1'], ['K1.6', 'K3.5'], ['K3.6', 'M1.V2']].map(B('gra')),
        [['M1.U2', 'K2.1'], ['M1.V2', 'K2.3'], ['M1.W2', 'K2.5'], ['K2.2', 'K2.4'], ['K2.4', 'K2.6']].map(B('svart')),
        [['L.PE', 'M1.PE', 'gg']]),
      why: 'I stjerne kortslutter K2 endene U2, V2 og W2, og hver vikling får 230 V. I trekant kobler K3 hver vikling mellom to faser, så den får 400 V. Forriglingen med 21–22 hindrer at K2 og K3 trekker samtidig, selv om en kontakt henger seg opp.'
    },
    tests: [
      { title: 'Start: K1 og K2 trekker (stjerne), og motoren går videre når du slipper', run(s) {
        s.run(0.5); if (s.q('Q0.0') || s.q('Q0.1') || s.q('Q0.2')) return 'En kontaktor trakk før noen trykket Start.';
        s.press('S1', 0.3); s.run(0.5);
        if (!s.q('Q0.0') || !s.q('Q0.1')) return 'K1 og K2 skal trekke når du trykker Start. Husk selvhold, og at S0 og motorvernet er NC.';
        if (s.q('Q0.2')) return 'K3 trakk med en gang. Motoren skal starte i stjerne.';
      } },
      { title: 'Etter 5 s kobles motoren om til trekant', run(s) {
        const t0 = s.t; s.press('S1', 0.3); s.run(4.5 - (s.t - t0));
        if (!s.q('Q0.0') || !s.q('Q0.1') || s.q('Q0.2')) return 'Motoren skal fortsatt gå i stjerne 4,5 s etter Start.';
        s.run(6 - (s.t - t0));
        if (!s.q('Q0.0') || s.q('Q0.1') || !s.q('Q0.2')) return '6 s etter Start skal K1 og K3 være inne, og K2 ute.';
      } },
      { title: 'K2 og K3 er aldri inne samtidig, og K3 venter litt etter at K2 har sluppet', run(s) {
        let k2 = false, k2off = -1, seen3 = false, err = null;
        const watch = o => {
          if (o['Q0.1'] && o['Q0.2']) return 'K2 og K3 var inne samtidig.';
          if (k2 && !o['Q0.1']) k2off = s.t;
          if (o['Q0.2'] && !seen3) { seen3 = true; if (k2off < 0) err = 'K3 trakk uten at motoren først gikk i stjerne.'; else if (s.t - k2off < 0.045) err = 'K3 trakk bare ' + Math.round((s.t - k2off) * 1000) + ' ms etter at K2 slapp. Legg inn en pause (for eksempel en TON på 0,1 s).'; }
          k2 = !!o['Q0.1']; return err;
        };
        s.press('S1', 0.3, watch); s.run(8, watch);
        if (!seen3) return 'K3 trakk aldri (se kravet over).';
      } },
      { title: 'S0 stopper motoren, og neste start begynner i stjerne', run(s) {
        s.press('S1', 0.3); s.run(1); if (!s.q('Q0.0')) return 'Motoren startet ikke (se første krav).';
        s.press('S0', 0.3); s.run(0.2); if (s.q('Q0.0') || s.q('Q0.1') || s.q('Q0.2')) return 'Ikke alle kontaktorene slapp på Stopp i stjerne.';
        s.run(2); s.press('S1', 0.3); s.run(7); if (!s.q('Q0.2')) return 'Motoren kom ikke over i trekant etter ny start.';
        s.press('S0', 0.3); s.run(0.2); if (s.q('Q0.0') || s.q('Q0.1') || s.q('Q0.2')) return 'Ikke alle kontaktorene slapp på Stopp i trekant.';
        s.run(3); s.press('S1', 0.3); s.run(0.5);
        if (!s.q('Q0.1') || s.q('Q0.2')) return 'Etter stopp startet motoren rett i trekant. Timerne må nullstilles når K1 slipper.';
      } },
      { title: 'Motorvernet stopper motoren, og den starter ikke av seg selv igjen', run(s) {
        s.press('S1', 0.3); s.run(7); if (!s.q('Q0.2')) return 'Motoren kom ikke over i trekant (se kravene over).';
        s.plant.set('trip', true); s.run(0.3);
        if (s.q('Q0.0') || s.q('Q0.1') || s.q('Q0.2')) return 'Kontaktorene slapp ikke da motorvernet løste ut. Ta med F1_Motorvern (I0.2).';
        s.plant.set('trip', false); s.run(2);
        if (s.q('Q0.0') || s.q('Q0.1') || s.q('Q0.2')) return 'Motoren startet av seg selv da motorvernet ble tilbakestilt.';
      } }
    ],
    solution() {
      return {
        symbols: [{ addr: 'T1', name: 'T_Stjerne', comment: 'Tid i stjerne, 5 s' }, { addr: 'T2', name: 'T_Pause', comment: 'Pause før trekant, 0,1 s' }],
        networks: [
          N('Nettkontaktor: Start eller selvhold, Stopp og motorvern', [{ c: ['no:S1_Start', 'no:S0_Stopp', 'no:F1_Motorvern'], o: 'coil:K1_Nett' }, { c: ['no:K1_Nett'] }], [[0, 1]]),
          N('Tid i stjerne', [{ c: ['no:K1_Nett'], o: 'ton:T_Stjerne:5' }]),
          N('Stjerne til tida er ute, forriglet mot K3', [{ c: ['no:K1_Nett', 'nc:T_Stjerne', 'nc:K3_Trekant'], o: 'coil:K2_Stjerne' }]),
          N('Pause mellom stjerne og trekant', [{ c: ['no:T_Stjerne'], o: 'ton:T_Pause:0.1' }]),
          N('Trekant etter pausen, forriglet mot K2', [{ c: ['no:T_Pause', 'nc:K2_Stjerne'], o: 'coil:K3_Trekant' }])
        ]
      };
    },
    grafcet: () => ({
      steps: [{ n: 0, init: true, act: [], c: 0, r: 0 }, { n: 1, act: ['K1_Nett', 'K2_Stjerne'], c: 0, r: 1 }, { n: 2, act: ['K1_Nett'], c: 0, r: 2 }, { n: 3, act: ['K1_Nett', 'K3_Trekant'], c: 0, r: 3 }],
      trans: [
        { id: 1, from: 0, to: 1, cond: 'S1_Start · S0_Stopp · F1_Motorvern' },
        { id: 2, from: 1, to: 2, cond: 't/X1/5s · S0_Stopp · F1_Motorvern' },
        { id: 3, from: 2, to: 3, cond: 't/X2/0,1s · S0_Stopp · F1_Motorvern' },
        { id: 4, from: 1, to: 0, cond: '/S0_Stopp + /F1_Motorvern' }, { id: 5, from: 2, to: 0, cond: '/S0_Stopp + /F1_Motorvern' }, { id: 6, from: 3, to: 0, cond: '/S0_Stopp + /F1_Motorvern' }]
    })
  });

  /* Rekkefølge på oversiden: fra enkelt til krevende */
  const ORDER = ['lampe', 'motorstart', 'garasje', 'trafikklys', 'transportband', 'blandetank', 'stjernetrekant'];
  P.scenarios.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
})(window.EV);
