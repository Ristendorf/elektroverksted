/* Feilsøking i koblingsskap: skjulte feil (brudd, defekte komponenter, utløst vern), multimeter og diagnose.
   Brukes av PLS-anleggene (#/pls/<id>/feil) og av motorstart-oppdraget på feilsøkingssiden. */
(function (EV) {
  'use strict';
  const P = EV.PLS, el = EV.el;

  /** Lager et skap med feilen lagt inn: ledninger fjernes (cut), byttes (swap) eller komponenter blir defekte. */
  function applyFault(sk, wires, f) {
    const devs = sk.devices.map(d => Object.assign({}, d, { defect: f.defect && f.defect[d.id] }));
    let w = wires.filter(x => !(f.cut || []).some(([a, b]) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a)));
    (f.swap || []).forEach(([from, to]) => { w = w.map(x => (x[0] === from[0] && x[1] === from[1] ? [to[0], to[1], x[2]] : x)); });
    return { sk: Object.assign({}, sk, { devices: devs, trip: f.trip || {} }), wires: w };
  }

  /* ---------- Feil i PLS-anleggene ---------- */
  const HUM = '«Motoren brummer, porten rikker seg ikke, og etter litt løser motorvernet ut.»';
  P.faults = {
    lampe: [
      { id: 'S1-ledning', name: 'Brudd i ledningen fra S1 til I0.0', symptom: '«Lampa tenner ikke når jeg trykker På.»', cut: [['S1.14', 'A1.I0.0']],
        why: 'I0.0 lyser ikke når du trykker S1. Med knappen inne er det 24 V mellom S1.14 og 0 V, men 0 V på I0.0. Ledningen mellom dem er brutt.' },
      { id: 'S2-NC', name: 'NC-kontakten i S2 Av leder ikke', symptom: '«Lampa tenner ikke når jeg trykker På.»', defect: { S2: 'nc-open' },
        why: 'I0.1 er mørk selv om ingen trykker Av. PLS-en tror Av er trykket hele tiden, og Tilbakestill vinner over Sett. Det er 24 V på S2.11, men 0 V på S2.12.' },
      { id: 'H1', name: 'Lampa H1 er defekt', symptom: '«Lampa tenner ikke når jeg trykker På.»', defect: { H1: 'open' },
        why: 'Q0.0 lyser, og det er 24 V mellom X1 og X2 på lampa, men den lyser ikke. Spenningsløst måler du OL over X1–X2.' },
      { id: '3L+', name: 'Utgangene mangler forsyning (3L+ ikke tilkoblet)', symptom: '«Lampa tenner ikke når jeg trykker På.»', cut: [['G1.+', 'A1.3L+']],
        why: 'Inngangene virker og Q0.0 lyser, men det er 0 V på Q0.0. Lysdioden viser bare hva programmet vil. Utgangen trenger 24 V på 3L+ for å gi spenning ut.' }
    ],
    garasje: [
      { id: 'S0-ledning', name: 'Brudd i ledningen fra S0 Stopp til I0.2', symptom: '«Porten reagerer ikke på noen av knappene.»', cut: [['S0.12', 'A1.I0.2']],
        why: 'I0.2 er mørk selv om ingen trykker stopp. S0 er NC, så inngangen skal være 1 i ro. Det er 24 V mellom S0.12 og 0 V, men 0 V på I0.2.' },
      { id: '1M', name: '1M (felles 0 V for inngangene) er ikke tilkoblet', symptom: '«Ingenting skjer. PLS-en står i RUN, men porten rikker seg ikke.»', cut: [['A1.M', 'A1.1M']],
        why: 'Alle inngangslysdiodene er mørke, også stopp, endebryterne og fotocella, som skal lyse i ro. Det er 24 V mellom I0.2 og 0 V på G1, men 0 V mellom I0.2 og 1M.' },
      { id: 'B1', name: 'Endebryter B1 er defekt (NC-kontakten leder ikke)', symptom: '«Porten går ned, men ikke opp.»', defect: { B1: 'nc-open' },
        why: 'I0.3 er mørk selv om porten ikke er oppe. Det er 24 V på B1.11, men 0 V på B1.12. Spenningsløst gir B1.11–B1.12 OL.' },
      { id: 'K2-spole', name: 'Spolen i K2 har brudd', symptom: '«Porten går opp, men ikke ned.»', defect: { K2: 'coil-open' },
        why: 'Q0.1 lyser, og det er 24 V mellom K2.A1 og K2.A2, men K2 trekker ikke. Spenningsløst måler du OL over A1–A2. En hel spole har noen hundre ohm.' },
      { id: 'K1-NC', name: 'Forriglingskontakten 21–22 i K1 leder ikke', symptom: '«Porten går opp, men ikke ned.»', defect: { K1: 'nc-open' },
        why: 'Q0.1 lyser, og det er 24 V på K1.21, men 0 V på K1.22 og K2.A1. NC-hjelpekontakten i K1 er defekt, så K2 får aldri spenning.' },
      { id: 'B3-0V', name: 'Fotocella mangler 0 V (brudd i blå leder)', symptom: '«Porten går opp, men ikke ned.»', cut: [['B3.BU', 'G1.-']],
        why: 'I0.5 er mørk selv om ingen står i porten. Det er 24 V på BN, men 0 V mellom BN og BU. Fotocella har ikke forsyning, og den gir ikke signal.' },
      { id: 'H1', name: 'Lyspæra H1 er defekt', symptom: '«Lyset i garasjen tenner ikke, men porten virker.»', defect: { H1: 'open' },
        why: 'Q0.2 lyser, og det er 24 V over X1–X2, men lampa lyser ikke. Spenningsløst gir X1–X2 OL.' },
      { id: 'fase', name: 'Brudd i L2 mellom motorvernet og kontaktorene', symptom: HUM, cut: [['Q1.4', 'K1.3']],
        why: 'Det er 400 V mellom Q1.2, Q1.4 og Q1.6, men 0 V mellom K1.3 og de andre fasene. Motoren får bare to faser.' },
      { id: 'vikling', name: 'Brudd i viklingen U i motoren', symptom: HUM, defect: { M1: 'U-open' },
        why: 'Når K1 trekker, er det 400 V mellom alle tre motorklemmene. Spenningsløst måler du 12 Ω mellom V og W, men OL mellom U og V og mellom U og W.' }
    ]
  };

  /* ---------- Felles feilsøkingsvisning: skapet, multimeter, logg og diagnose ---------- */
  P.feilView = function (cfg) {
    let mode = 'u', probes = [], count = 0, solved = false, log = [];
    const termName = t => {
      const [id, k] = [t.slice(0, t.indexOf('.')), t.slice(t.indexOf('.') + 1)];
      const d = cfg.sk.devices.find(x => x.id === id), lab = (d && (d.labels || P.skap.TYPES[d.type].label) || {})[k];
      return id + ' ' + (lab || k);
    };
    const root = el('div', { class: 'feil' });
    const probeTxt = el('p', { class: 'small' }), help = el('p', { class: 'small muted' });
    const disp = el('div', { class: 'lcd', text: '– – –' });
    const counter = el('span', { class: 'badge now', text: '0' });
    const logBox = el('div', { class: 'table-wrap' });
    const diagSel = el('select', {}, [el('option', { value: '', text: 'Velg diagnose …' })].concat(cfg.faults.map(x => el('option', { value: x.id, text: x.name }))));
    const diagMsg = el('div');
    const view = P.skapView(cfg.sc, { sk: cfg.sk, press: cfg.press, onChange() {}, measure: { wires: cfg.wires, probes: () => probes, pick: t => { if (probes.length >= 2) probes = []; if (!probes.includes(t)) probes.push(t); upd(); } } });
    const measureBtn = el('button', { type: 'button', class: 'btn', onclick: doMeasure }, 'Mål');
    const MODES = { u: 'Anlegget er på. Mål spenningen mellom to klemmer. Trykk på knappene for å prøve anlegget mens du måler.', r: 'Anlegget er spenningsløst. Kontaktorene er falt ut. Mål motstanden mellom to klemmer.' };
    root.append(el('div', { class: 'callout note' }, [el('b', { text: 'Oppdraget' }), el('p', { text: cfg.fault.symptom }), cfg.note ? el('p', { class: 'small muted', html: cfg.note }) : null]),
      view.el,
      el('div', { class: 'feil-meter' }, [
        el('div', {}, [el('div', { class: 'row' }, [el('b', { text: 'Multimeter' }), EV.segmented([{ value: 'u', label: 'Spenning' }, { value: 'r', label: 'Kontinuitet' }], 'u', v => { mode = v; upd(); }), el('span', { class: 'small muted', text: 'Målinger:' }), counter]),
          help, probeTxt, el('div', { class: 'row' }, [measureBtn, el('button', { type: 'button', class: 'btn ghost', onclick: () => { probes = []; upd(); view.redraw(); } }, 'Nullstill pinnene')]), disp]),
        el('div', {}, [el('b', { text: 'Diagnose' }), el('div', { class: 'row' }, [diagSel, el('button', { type: 'button', class: 'btn', onclick: diagnose }, 'Svar')]), diagMsg,
          cfg.newJob ? el('div', { class: 'row' }, [el('button', { type: 'button', class: 'btn ghost', onclick: cfg.newJob }, 'Nytt oppdrag')]) : null])]),
      el('h3', { text: 'Måleloggen' }), logBox);
    function upd() {
      counter.textContent = String(count);
      help.textContent = MODES[mode];
      probeTxt.innerHTML = probes.length ? 'Rød pinne: <b>' + termName(probes[0]) + '</b>' + (probes[1] ? ', sort pinne: <b>' + termName(probes[1]) + '</b>' : '. Klikk på en klemme til.') : 'Klikk på to klemmer i skapet.';
      measureBtn.disabled = probes.length < 2;
      EV.clear(logBox);
      if (log.length) logBox.append(el('table', {}, [el('thead', {}, el('tr', {}, ['#', 'Måling', 'Mellom', 'Resultat', 'Situasjon'].map(t => el('th', { text: t })))),
        el('tbody', {}, log.map((r, i) => el('tr', {}, [el('td', { text: String(i + 1) }), el('td', { text: r.mode }), el('td', { text: r.pts }), el('td', { text: r.val }), el('td', { class: 'small', text: r.sit })])))]));
      else logBox.append(el('p', { class: 'small muted', text: 'Ingen målinger ennå.' }));
    }
    function doMeasure() {
      if (probes.length < 2) return;
      const live = cfg.live();
      const val = mode === 'u' ? P.skap.voltage(cfg.sk, live.ev, probes[0], probes[1]) : P.skap.resistance(cfg.sk, cfg.wires, live.phys, live.trip, probes[0], probes[1]);
      count++;
      disp.textContent = val;
      log.push({ mode: mode === 'u' ? 'Spenning' : 'Kontinuitet', pts: termName(probes[0]) + ' – ' + termName(probes[1]), val, sit: cfg.situation ? cfg.situation(live) : '' });
      upd();
    }
    function diagnose() {
      if (!diagSel.value || solved) return;
      EV.clear(diagMsg);
      if (diagSel.value === cfg.fault.id) {
        solved = true;
        if (cfg.onSolved) cfg.onSolved(count);
        diagMsg.append(EV.callout('aha', 'Riktig: ' + cfg.fault.name + '. Du brukte ' + count + ' måling' + (count === 1 ? '' : 'er') + '.', cfg.fault.why));
      } else {
        count += 2;
        diagMsg.append(EV.callout('trap', 'Ikke riktig. Det koster 2 målinger.', 'Se på måleloggen og lysdiodene igjen. Hva skulle du ha målt hvis anlegget var feilfritt?'));
      }
      upd();
    }
    upd();
    return { el: root, update: live => view.update(live) };
  };

  /* ---------- Motorstart (direktestart med selvhold) for feilsøkingssiden ---------- */
  const MOTOR_SK = {
    view: '0 0 860 610', ctrlVolt: 230, ctrlPhase: 0,
    devices: [
      { id: 'L', type: 'net3', x: 100, y: 80, name: '400 V TN-S' },
      { id: 'G1', type: 'psu', x: 620, y: 110, name: 'Styrestrøm', sub: '230 V (L1–N), egen sikring', labels: { '+': 'L', '-': 'N' } },
      { id: 'Q1', type: 'mv', x: 250, y: 220, name: 'Q1' },
      { id: 'S0', type: 'btn', x: 520, y: 260, name: 'S0 Stopp', color: '#d4372c', press: 'S0', act: p => p.btn.S0 },
      { id: 'S1', type: 'btn', x: 640, y: 260, name: 'S1 Start', color: '#2fa35a', press: 'S1', act: p => p.btn.S1 },
      { id: 'K1', type: 'cont', x: 430, y: 420, name: 'K1' },
      { id: 'H1', type: 'lamp24', x: 760, y: 420, name: 'H1 Drift', sub: '230 V', ohm: 2600 },
      { id: 'M1', type: 'motor', x: 430, y: 560, name: 'M1 Pumpe', dirLabels: { pos: '↻ går med klokka', neg: '↺ går mot klokka' } }
    ],
    drive: () => ({})
  };
  const B = c => w => w.concat(c);
  const MOTOR_WIRES = [].concat(
    [['L.L1', 'Q1.1'], ['Q1.2', 'K1.1'], ['K1.2', 'M1.U']].map(B('brun')),
    [['L.L2', 'Q1.3'], ['Q1.4', 'K1.3'], ['K1.4', 'M1.V']].map(B('svart')),
    [['L.L3', 'Q1.5'], ['Q1.6', 'K1.5'], ['K1.6', 'M1.W']].map(B('gra')),
    [['L.PE', 'M1.PE', 'gg']],
    [['G1.+', 'Q1.95'], ['Q1.96', 'S0.11'], ['S0.12', 'S1.13'], ['S1.14', 'K1.A1'], ['S0.12', 'K1.13'], ['K1.14', 'K1.A1'], ['K1.A1', 'H1.X1']].map(B('rod')),
    [['K1.A2', 'G1.-'], ['H1.X2', 'G1.-']].map(B('lbla')));
  const HUMM = '«Pumpa brummer når jeg trykker Start, men den går ikke rundt. Etter litt løser motorvernet ut.»';
  const NOTHING = '«Ingenting skjer når jeg trykker Start.»';
  const MOTOR_FAULTS = [
    { id: 'L3', name: 'Ingen spenning på L3 inn til motorvernet (sikring gått)', symptom: HUMM, cut: [['L.L3', 'Q1.5']],
      why: 'Det er 400 V mellom Q1.1 og Q1.3, men 0 V mellom Q1.5 og de andre fasene. Motoren får bare to faser og brummer uten å starte. Sjekk sikringene i tavla, og finn ut hvorfor sikringen gikk.' },
    { id: 'K1-34', name: 'Hovedkontakten 3–4 i K1 er brent', symptom: HUMM, defect: { K1: 'main-3' },
      why: 'Når K1 trekker, er det 400 V mellom K1.1, K1.3 og K1.5, men 0 V mellom K1.4 og de andre. Kontakten 3–4 slutter ikke. Bytt kontaktoren.' },
    { id: 'vikling', name: 'Brudd i viklingen U i motoren', symptom: HUMM, defect: { M1: 'U-open' },
      why: 'Med K1 inne er det 400 V mellom alle tre motorklemmene. Spenningsløst gir V–W 12 Ω, men U–V og U–W viser OL. Motoren må til vikling.' },
    { id: 'selvhold', name: 'Selvholdskontakten 13–14 i K1 slutter ikke', symptom: '«Pumpa går bare så lenge jeg holder inne Start.»', defect: { K1: 'no-open' },
      why: 'Når K1 har trukket, skal det være 230 V på K1.14. Det er 230 V på K1.13, men 0 V på K1.14 når du slipper Start. Hjelpekontakten som holder K1 inne, er defekt.' },
    { id: 'spole', name: 'Spolen i K1 har brudd', symptom: NOTHING, defect: { K1: 'coil-open' },
      why: 'Driftslampa lyser mens du holder Start, og det er 230 V over A1–A2, men K1 trekker ikke. Spenningsløst måler du 2,6 kΩ over A1–A2. Det er bare lampa, som står parallelt med spolen. Med en hel spole skulle du målt rundt 460 Ω.' },
    { id: 'stopp', name: 'NC-kontakten i S0 Stopp leder ikke', symptom: NOTHING, defect: { S0: 'nc-open' },
      why: 'Det er 230 V på S0.11 (mot N), men 0 V på S0.12, selv om ingen trykker stopp. Spenningsløst gir S0.11–S0.12 OL.' },
    { id: 'mv', name: 'Motorvernet Q1 har løst ut', symptom: NOTHING, trip: { Q1: true },
      why: 'Det er 230 V på Q1.95, men 0 V på Q1.96. Hjelpekontakten i motorvernet har brutt styrestrømmen fordi vernet har løst ut. Finn årsaken (overlast, to faser, tung pumpe) før du tilbakestiller det.' },
    { id: 'faser', name: 'To faser er byttet om til motoren', symptom: '«Etter at pumpa ble flyttet, går den feil vei. Den skal gå med klokka (↻).»', swap: [[['K1.2', 'M1.U'], ['K1.2', 'M1.V']], [['K1.4', 'M1.V'], ['K1.4', 'M1.U']]],
      why: 'Faserekkefølgen bestemmer dreieretningen. Bytt to av fasene (for eksempel U og V) på motorklemmene, så går motoren riktig vei.' },
    { id: 'PE', name: 'Motoren mangler PE', symptom: 'Periodisk kontroll: kunden merker ingenting, men det er en feil i kursen.', cut: [['L.PE', 'M1.PE']],
      why: 'Alt virker, men kontinuitetsmåling mellom PE i tavla og PE på motoren gir OL. Får motoren en isolasjonsfeil, blir kapslingen spenningsførende uten at noe kobler ut.' }
  ];
  MOTOR_SK.fasit = MOTOR_WIRES; MOTOR_SK.inputs = []; MOTOR_SK.outputs = [];
  const motorSc = { id: 'motorstart', skap: MOTOR_SK };

  /** Motorstart-oppdraget. host: element det tegnes i. */
  EV.motorMission = function (host) {
    let last = null;
    function job() {
      EV.clear(host);
      let f; do { f = EV.rnd.pick(MOTOR_FAULTS); } while (f === last && MOTOR_FAULTS.length > 1);
      last = f;
      const fx = applyFault(MOTOR_SK, MOTOR_WIRES, f);
      const base = { btn: { S0: false, S1: false }, set(k, v) { this.btn[k] = v; } };
      const st = { cont: {}, photo: {}, trip: Object.assign({}, fx.sk.trip), two: 0 };
      let ev = null;
      const state = el('div', { class: 'feil-state' });
      const live = () => ({ ev, phys: P.skap.physOf(fx.sk, base), trip: st.trip, q: {} });
      const fv = P.feilView({
        sc: motorSc, sk: fx.sk, wires: fx.wires, faults: MOTOR_FAULTS, fault: f, press: (k, v) => base.set(k, v), live, newJob: job,
        note: 'Hovedstrømmen går fra tavla gjennom motorvernet Q1 og kontaktoren K1 til motoren. Styrestrømmen (230 V) går gjennom hjelpekontakten 95–96 i Q1, stoppknappen S0 og startknappen S1 til spolen i K1. K1 holder seg selv inne med hjelpekontakten 13–14 (selvhold). Trykk og hold på knappene i skapet.',
        situation: () => (st.trip.Q1 ? 'Q1 utløst' : ev && ev.cont.K1 ? 'K1 inne' : 'K1 ute') + (base.btn.S1 ? ', Start holdt inne' : ''),
        onSolved: n => { const s = EV.store.get('feilsok', { solved: 0, measures: 0, best: {} }); s.solved++; s.measures += n; s.best['motor-' + f.id] = Math.min(s.best['motor-' + f.id] || 99, n); EV.store.set('feilsok', s); }
      });
      const resetBtn = el('button', { type: 'button', class: 'btn ghost small', onclick: () => { st.trip = {}; st.two = 0; } }, 'Tilbakestill motorvernet');
      host.append(el('div', { class: 'row feil-status' }, [state, resetBtn]), fv.el);
      let lastT = performance.now();
      (function frame(now) {
        if (!host.isConnected || !fv.el.isConnected) return;
        const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
        ev = P.skap.evalSkap(fx.sk, fx.wires, P.skap.physOf(fx.sk, base), {}, st, true);
        st.two = ev.twoPh ? st.two + dt : 0;
        if (st.two > 1.5) st.trip.Q1 = true;
        const txt = (ev.motor ? (ev.motor > 0 ? 'Pumpa går med klokka ↻' : 'Pumpa går mot klokka ↺') : ev.twoPh ? 'Pumpa brummer!' : 'Pumpa står') + ' · Q1 ' + (st.trip.Q1 ? 'utløst' : 'inne') + ' · K1 ' + (ev.cont.K1 ? 'inne' : 'ute');
        if (state.textContent !== txt) state.textContent = txt;
        state.classList.toggle('bad', !!ev.twoPh || !!st.trip.Q1);
        fv.update({ ev, phys: P.skap.physOf(fx.sk, base), q: {} });
        requestAnimationFrame(frame);
      })(lastT);
    }
    job();
  };

  P.feil = { applyFault, MOTOR_SK, MOTOR_WIRES, MOTOR_FAULTS };
})(window.EV);
