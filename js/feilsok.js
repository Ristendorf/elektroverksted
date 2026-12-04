/* Feilsøkingsoppdrag: en kurs fra tavla til en stikkontakt med lampe har en skjult feil.
   Eleven måler seg fram og stiller diagnose med færrest mulig målinger. */
(function (EV) {
  'use strict';
  const el = EV.el, svg = EV.svg, num = EV.num, si = EV.si, Y = EV.sym, T = Y.text;
  const OPEN = 1e12;

  const FAULTS = [
    { id: 'sikring', name: 'Automatsikringen har løst ut', symptom: 'Kunden: «Lampa på soverommet har sluttet å lyse.»',
      why: 'Det er ingen spenning på L ved tavla (L<sub>A</sub> mot N<sub>A</sub> = 0 V). Alt etter sikringen er dødt. Finn årsaken til at den løste ut før du slår den på igjen.' },
    { id: 'bruddL', name: 'Brudd i faselederen', symptom: 'Kunden: «Lampa på soverommet har sluttet å lyse.»',
      why: 'Det er 230 V på L ved tavla, men 0 V på L ved kontakten. Mellom L<sub>A</sub> og L<sub>B</sub> måler du brudd når anlegget er spenningsløst.' },
    { id: 'bruddN', name: 'Brudd i nøytrallederen', symptom: 'Kunden: «Lampa på soverommet har sluttet å lyse.»',
      why: 'N ved kontakten har 230 V mot PE, fordi den henger på fasen gjennom lampa. Det er farlig: N regnes som «død», men er spenningsførende. Mellom L<sub>B</sub> og N<sub>B</sub> er det 0 V.' },
    { id: 'darligN', name: 'Dårlig forbindelse (høy overgangsmotstand) i N', symptom: 'Kunden: «Lampa lyser svakt, og koblingsboksen blir varm.»',
      why: 'Lampa får for lav spenning, og det ligger spenning mellom N<sub>B</sub> og PE<sub>B</sub> når lampa er på. Sløyfeimpedansen L–N er mye høyere enn L–PE. Varmen kommer fra effekten i den dårlige klemmen.' },
    { id: 'bruddPE', name: 'Brudd i beskyttelseslederen (PE)', symptom: 'Periodisk kontroll: kunden merker ingenting, men det er en feil i kursen.',
      why: 'Alt virker, så feilen merkes ikke før det blir jordfeil. Da blir kapslingen stående på 230 V uten at noe kobler ut. Du finner den med kontinuitetsmåling av PE eller sløyfeimpedans L–PE.' },
    { id: 'polaritet', name: 'L og N er byttet i stikkontakten', symptom: 'Periodisk kontroll: kunden merker ingenting, men det er en feil i kursen.',
      why: 'Lampa lyser, men det er N<sub>B</sub> som har 230 V mot PE, og L<sub>B</sub> har 0 V. En enpolet bryter i apparatet vil da bryte N, og apparatet står spenningsførende selv når det er slått av.' },
    { id: 'isolasjon', name: 'Isolasjonsfeil mellom L og PE', symptom: 'Periodisk kontroll: kunden merker ingenting, men det er en feil i kursen.',
      why: 'Isolasjonsmåling L–PE med 500 V gir bare ca. 0,15 MΩ, under kravet på 1 MΩ. Lekkasjestrømmen er for liten til å løse ut jordfeilbryteren nå, men fukt kan gjøre det verre.' }
  ];

  /** Løser et lite motstandsnett. fixed: {node: spenning}. Returnerer spenninger. */
  function solve(nodes, res, fixed) {
    const free = nodes.filter(n => !(n in fixed)), ix = {};
    free.forEach((n, i) => { ix[n] = i; });
    const N = free.length, G = Array.from({ length: N }, () => new Array(N).fill(0)), b = new Array(N).fill(0);
    for (const [a, c, r] of res) {
      const g = 1 / r;
      [[a, c], [c, a]].forEach(([p, q]) => {
        if (!(p in ix)) return;
        G[ix[p]][ix[p]] += g;
        if (q in ix) G[ix[p]][ix[q]] -= g; else b[ix[p]] += g * fixed[q];
      });
    }
    for (let i = 0; i < N; i++) {
      let p = i; for (let r = i + 1; r < N; r++) if (Math.abs(G[r][i]) > Math.abs(G[p][i])) p = r;
      [G[i], G[p]] = [G[p], G[i]]; [b[i], b[p]] = [b[p], b[i]];
      for (let r = i + 1; r < N; r++) { const f = G[r][i] / G[i][i]; for (let c = i; c < N; c++) G[r][c] -= f * G[i][c]; b[r] -= f * b[i]; }
    }
    const x = new Array(N).fill(0);
    for (let i = N - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < N; c++) s -= G[i][c] * x[c]; x[i] = s / G[i][i]; }
    const V = Object.assign({}, fixed);
    free.forEach((n, i) => { V[n] = x[i]; });
    return V;
  }

  // Målepunkter -> noder (N og PE er koblet sammen i tavla, TN-C-S)
  const POINTS = { LA: 'LA', NA: 'G', PEA: 'G', LB: 'LB', NB: 'NB', PEB: 'PEB' };
  const PLABEL = { LA: 'L ved tavla', NA: 'N ved tavla', PEA: 'PE ved tavla', LB: 'L i kontakten', NB: 'N i kontakten', PEB: 'PE i kontakten' };
  const PSHORT = { LA: 'L<sub>A</sub>', NA: 'N<sub>A</sub>', PEA: 'PE<sub>A</sub>', LB: 'L<sub>B</sub>', NB: 'N<sub>B</sub>', PEB: 'PE<sub>B</sub>' };

  function network(f, on) {
    const RL = f === 'bruddL' ? OPEN : 0.25, RN = f === 'bruddN' ? OPEN : f === 'darligN' ? 120 : 0.25, RPE = f === 'bruddPE' ? OPEN : 0.42;
    const swap = f === 'polaritet';
    const res = [[('LA'), swap ? 'NB' : 'LB', RL], ['G', swap ? 'LB' : 'NB', RN], ['G', 'PEB', RPE]];
    if (f === 'isolasjon') res.push(['LB', 'PEB', 150e3]);
    if (on) res.push(['S', 'LA', f === 'sikring' ? OPEN : 0.01], ['LB', 'NB', 529]);
    return res;
  }
  const NODES = ['S', 'G', 'LA', 'LB', 'NB', 'PEB'];

  function measure(f, mode, p1, p2) {
    if (mode === 'spenning') {
      const res = network(f, true);
      ['LA', 'LB', 'NB', 'PEB'].forEach(n => res.push([n, 'G', 1e11]));
      const a = POINTS[p1], b = POINTS[p2];
      if (a !== b) res.push([a, b, 10e6]);
      const V = solve(NODES, res, { S: 230, G: 0 });
      const u = Math.abs(V[a] - V[b]);
      return u < 0.5 ? '0 V' : num(u, 3) + ' V';
    }
    if (mode === 'motstand') {
      const a = POINTS[p1], b = POINTS[p2];
      if (a === b) return '0,00 Ω';
      const res = network(f, false);
      const nodes = NODES.filter(n => n !== 'S');
      nodes.forEach(n => { if (n !== a && n !== b) res.push([n, b, 1e12]); });
      const V = solve(nodes, res, { [a]: 1, [b]: 0 });
      let I = 0;
      res.forEach(([x, y, r]) => { if (x === a) I += (1 - V[y]) / r; else if (y === a) I += (1 - V[x]) / r; });
      const R = 1 / I;
      return R > 2e6 ? 'OL (brudd)' : R < 10 ? num(R, 3) + ' Ω' : si(R, 'Ω');
    }
    if (mode === 'isolasjon') {
      const key = [p1, p2].sort().join('-');
      if (key === 'LA-PEA') return f === 'isolasjon' ? '0,149 MΩ' : '> 500 MΩ';
      if (key === 'NA-PEA') return '> 500 MΩ';
      if (key === 'LA-NA') return '> 500 MΩ';
      return 'Velg L mot PE, N mot PE eller L mot N ved tavla';
    }
    // sløyfeimpedans målt i kontakten
    const live = f !== 'sikring' && f !== 'bruddL';
    const LP = p1 === 'LB' && p2 === 'PEB' || p1 === 'PEB' && p2 === 'LB', LN = [p1, p2].sort().join('-') === 'LB-NB';
    if (!LP && !LN) return 'Måles i kontakten: L mot PE eller L mot N';
    if (!live) return 'Ingen spenning';
    if (f === 'polaritet') return LP ? 'Ingen spenning. Advarsel: spenning på N-klemmen!' : '0,8 Ω (L og N byttet)';
    if (LP) return f === 'bruddPE' ? 'Ingen sløyfe (over 2000 Ω)' : num(0.3 + 0.25 + 0.42, 3) + ' Ω';
    if (f === 'bruddN') return 'Ingen sløyfe (over 2000 Ω)';
    return num(0.3 + 0.25 + (f === 'darligN' ? 120 : 0.25), 3) + ' Ω';
  }

  const MODES = [
    { value: 'spenning', label: 'Spenning', help: 'Anlegget er på og lampa står i. Mål spenningen mellom to punkter.' },
    { value: 'motstand', label: 'Kontinuitet', help: 'Anlegget er spenningsløst og lampa er skrudd ut. Mål motstanden mellom to punkter (med lang prøveledning mellom tavla og kontakten).' },
    { value: 'isolasjon', label: 'Isolasjon 500 V', help: 'Spenningsløst, lampa ute, N koblet fra PE-skinna. Mål ved tavla: L mot PE, N mot PE eller L mot N.' },
    { value: 'sloyfe', label: 'Sløyfeimpedans', help: 'Anlegget er på. Mål i kontakten: L mot PE eller L mot N.' }
  ];

  function page(main) {
    main.appendChild(el('section', { class: 'page-head' }, [el('h1', { text: 'Feilsøking' }),
      el('p', { class: 'lead', html: 'Du er tilkalt til et anlegg med en feil. Velg måletype, klikk på to målepunkter og trykk <b>Mål</b>. Når du vet hva feilen er, velger du diagnose. Jo færre målinger, jo bedre.' })]));
    const w = el('div', { class: 'page-body' }), motor = el('div', { class: 'page-body', hidden: true });
    main.appendChild(el('div', { class: 'row feil-pick' }, [el('span', { class: 'small muted', text: 'Oppdrag:' }),
      EV.segmented([{ value: 'kurs', label: 'Kurs 230 V' }, { value: 'motor', label: 'Motorstart 400 V' }], 'kurs', v => {
        w.hidden = v !== 'kurs'; motor.hidden = v !== 'motor';
        if (v === 'motor' && !motor.firstChild) EV.motorMission(motor);
      }),
      el('a', { class: 'small', href: '#/pls', text: 'Feilsøking i PLS-skap →' })]));
    main.appendChild(w); main.appendChild(motor);
    let fault, mode = 'spenning', probes = [], count = 0, solved = false, log = [];
    const stats = EV.store.get('feilsok', { solved: 0, measures: 0, best: {} });
    const symptom = el('div', { class: 'callout note' });
    const s = svg('svg', { viewBox: '0 0 640 250', class: 'fig', role: 'img', 'aria-label': 'Kurs fra tavle til stikkontakt med lampe' });
    const g = svg('g'); s.appendChild(g);
    const help = el('p', { class: 'small muted' });
    const probeTxt = el('p', { class: 'small' });
    const result = el('div', { class: 'lcd', text: '– – –' });
    const logBox = el('div', { class: 'table-wrap' });
    const diagSel = el('select', {}, [el('option', { value: '', text: 'Velg diagnose …' }), ...FAULTS.map(x => el('option', { value: x.id, text: x.name }))]);
    const diagMsg = el('div');
    const counter = el('span', { class: 'badge now' });
    const modeSeg = EV.segmented(MODES.map(m => ({ value: m.value, label: m.label })), mode, x => { mode = x; probes = []; draw(); });
    const measureBtn = el('button', { type: 'button', class: 'btn', onclick: doMeasure }, 'Mål');
    w.append(symptom, el('div', { class: 'fig-grid' }, [el('div', {}, [s, el('p', { class: 'small muted', text: 'N og PE er koblet sammen i tavla (TN-C-S). Lampa er en 100 W glødelampe.' })]),
      el('div', { class: 'controls' }, [el('div', { class: 'row' }, [el('b', { text: 'Målinger:' }), counter]), modeSeg, help, probeTxt, el('div', { class: 'row' }, [measureBtn, el('button', { type: 'button', class: 'btn ghost', onclick: () => { probes = []; draw(); } }, 'Nullstill prober')]), result,
        el('h3', { text: 'Diagnose' }), el('div', { class: 'row' }, [diagSel, el('button', { type: 'button', class: 'btn', onclick: diagnose }, 'Svar')]), diagMsg,
        el('button', { type: 'button', class: 'btn ghost', onclick: newJob }, 'Nytt oppdrag')])]),
      el('h2', { text: 'Måleloggen' }), logBox, el('p', { class: 'small muted', id: 'feilsok-stats' }));
    const statsEl = w.querySelector('#feilsok-stats');

    function newJob() {
      const last = fault && fault.id;
      do { fault = EV.rnd.pick(FAULTS); } while (fault.id === last);
      probes = []; count = 0; solved = false; log = [];
      symptom.innerHTML = '<b>Oppdraget</b><p>' + fault.symptom + '</p>';
      diagSel.value = ''; EV.clear(diagMsg); result.textContent = '– – –';
      draw();
    }
    function lampPower() {
      if (mode !== 'spenning' && mode !== 'sloyfe') return null;
      const res = network(fault.id, true);
      ['LA', 'LB', 'NB', 'PEB'].forEach(n => res.push([n, 'G', 1e11]));
      const V = solve(NODES, res, { S: 230, G: 0 });
      const u = V.LB - V.NB; return u * u / 529;
    }
    const PT = { LA: [190, 60], NA: [190, 120], PEA: [190, 180], LB: [450, 60], NB: [450, 120], PEB: [450, 180] };
    function draw() {
      counter.textContent = String(count);
      help.textContent = MODES.find(m => m.value === mode).help;
      probeTxt.innerHTML = probes.length ? 'Rød probe: <b>' + PLABEL[probes[0]] + '</b>' + (probes[1] ? ', sort probe: <b>' + PLABEL[probes[1]] + '</b>' : '. Klikk et punkt til.') : 'Klikk på to målepunkter i skissen.';
      measureBtn.disabled = probes.length < 2;
      EV.clear(g);
      const on = mode === 'spenning' || mode === 'sloyfe';
      g.append(svg('rect', { x: 20, y: 20, width: 190, height: 200, rx: 8, fill: 'var(--surface-2)', stroke: 'var(--ink)', 'stroke-width': 2 }), T(30, 40, 'Tavle', 'font-weight:700'),
        svg('rect', { x: 70, y: 45, width: 50, height: 30, rx: 4, fill: 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2 }), T(95, 65, on ? 'B10' : 'B10 av', 'font-size:11px;font-weight:700', 'middle'),
        Y.wire([[30, 60], [70, 60]], { color: '#b0703c' }), T(32, 55, 'inn', 'font-size:10px;fill:var(--muted)'), Y.wire([[120, 60], [190, 60]], { color: '#b0703c' }),
        Y.wire([[30, 120], [190, 120]], { color: '#3b82f6' }), Y.wire([[30, 180], [190, 180]], { color: '#4caf50' }), Y.wire([[150, 120], [150, 180]], { color: '#4caf50', dash: mode === 'isolasjon' ? '4 4' : null }),
        T(156, 155, mode === 'isolasjon' ? 'N–PE åpnet' : 'N–PE', 'font-size:10px;fill:var(--muted)'),
        Y.wire([[190, 60], [450, 60]], { color: '#b0703c' }), Y.wire([[190, 120], [450, 120]], { color: '#3b82f6' }), Y.wire([[190, 180], [450, 180]], { color: '#4caf50' }),
        T(320, 52, 'L', 'font-size:11px;fill:#b0703c', 'middle'), T(320, 112, 'N', 'font-size:11px;fill:#3b82f6', 'middle'), T(320, 172, 'PE', 'font-size:11px;fill:#4caf50', 'middle'), T(320, 205, '25 m kabel, 1,5 mm²', 'font-size:11px;fill:var(--muted)', 'middle'),
        svg('rect', { x: 430, y: 30, width: 60, height: 175, rx: 8, fill: 'none', stroke: 'var(--muted)', 'stroke-width': 2, 'stroke-dasharray': '5 3' }), T(460, 222, 'Stikkontakt', 'font-size:11px', 'middle'));
      const lampOn = mode === 'spenning' || mode === 'sloyfe';
      g.append(Y.wire([[450, 60], [580, 60], [580, 72]], { opacity: lampOn ? 1 : 0.25 }), Y.wire([[580, 108], [580, 120], [450, 120]], { opacity: lampOn ? 1 : 0.25 }));
      const P = lampPower();
      const glow = P == null ? 0 : EV.clamp(P / 100, 0, 1.2);
      g.append(svg('circle', { cx: 580, cy: 90, r: 18, fill: glow > 0.02 ? `color-mix(in oklab, #ffd23f ${Math.round(glow * 100)}%, var(--surface))` : 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2, opacity: lampOn ? 1 : 0.25 }),
        svg('path', { d: 'M568,78 L592,102 M592,78 L568,102', stroke: 'var(--ink)', 'stroke-width': 1.5, opacity: lampOn ? 1 : 0.25 }),
        T(580, 128 + 12, lampOn ? (P > 80 ? 'lyser' : P > 3 ? 'lyser svakt' : 'mørk') : 'skrudd ut', 'font-size:11px', 'middle'));
      Object.keys(PT).forEach(k => {
        const [x, y] = PT[k], pi = probes.indexOf(k);
        const c = svg('circle', { cx: x, cy: y, r: 9, fill: pi === 0 ? 'var(--hot)' : pi === 1 ? 'var(--ink)' : 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2, style: 'cursor:pointer', tabindex: 0, role: 'button', 'aria-label': PLABEL[k] });
        const pick = () => { if (probes.length >= 2) probes = []; if (!probes.includes(k)) probes.push(k); draw(); };
        c.addEventListener('click', pick); c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
        g.append(c, T(x + (x < 300 ? -14 : 14), y - 12, PSHORT[k].replace(/<\/?sub>/g, ''), 'font-size:11px;font-weight:700', x < 300 ? 'end' : null));
      });
      EV.clear(logBox);
      if (log.length) logBox.append(el('table', {}, [el('thead', {}, el('tr', {}, ['#', 'Måling', 'Mellom', 'Resultat'].map(t => el('th', { text: t })))),
        el('tbody', {}, log.map((r, i) => el('tr', {}, [el('td', { text: String(i + 1) }), el('td', { text: r.mode }), el('td', { html: r.pts }), el('td', { text: r.val })]))) ]));
      else logBox.append(el('p', { class: 'small muted', text: 'Ingen målinger ennå.' }));
      const st = EV.store.get('feilsok', stats);
      statsEl.textContent = st.solved ? `Du har løst ${st.solved} oppdrag med i snitt ${num(st.measures / st.solved, 2)} målinger.` : '';
    }
    function doMeasure() {
      if (probes.length < 2) return;
      const val = measure(fault.id, mode, probes[0], probes[1]);
      count++;
      result.textContent = val;
      log.push({ mode: MODES.find(m => m.value === mode).label, pts: PSHORT[probes[0]] + ' – ' + PSHORT[probes[1]], val });
      draw();
    }
    function diagnose() {
      if (!diagSel.value || solved) return;
      EV.clear(diagMsg);
      if (diagSel.value === fault.id) {
        solved = true;
        const st = EV.store.get('feilsok', { solved: 0, measures: 0, best: {} });
        st.solved++; st.measures += count;
        st.best[fault.id] = Math.min(st.best[fault.id] || 99, count);
        EV.store.set('feilsok', st);
        diagMsg.append(el('div', { class: 'callout tip' }, [el('b', { text: `Riktig: ${fault.name}. Du brukte ${count} måling${count === 1 ? '' : 'er'}.` }), el('p', { html: fault.why })]));
      } else {
        count += 2;
        diagMsg.append(el('div', { class: 'callout trap' }, [el('b', { text: 'Ikke riktig. Det koster 2 målinger.' }), el('p', { text: 'Se på måleloggen igjen. Hva skulle du ha målt hvis anlegget var feilfritt?' })]));
      }
      draw();
    }
    newJob();
  }

  EV.pages = EV.pages || {};
  EV.pages.feilsok = page;
  EV.feilsokMeasure = measure; // for tester
  EV.feilsokFaults = FAULTS;
})(window.EV);
