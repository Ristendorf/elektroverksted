/* Kapittel 6 – Elektrostatikk og kondensatorer */
(function (EV) {
  'use strict';
  const el = EV.el, svg = EV.svg, num = EV.num, si = EV.si, Y = EV.sym, T = Y.text;
  const v = t => el('span', { class: 'v', text: t });
  const E0 = 8.85e-12, K = 8.99e9;
  const MATS = [{ n: 'Luft', er: 1 }, { n: 'Transformatorolje', er: 2.3 }, { n: 'Vokset papir', er: 2.2 }, { n: 'Porselen', er: 5.5 }, { n: 'Glimmer', er: 6 }];

  /* ================================================================
     Figur 1: platekondensator – felt og kapasitans
     ================================================================ */
  function plateFigure(host) {
    const f = EV.figure('Platekondensatoren', 'To plater med et isolerende stoff (dielektrikum) mellom. Spenningen gir et elektrisk felt mellom platene. Større plater, mindre avstand og høyere ε<sub>r</sub> gir større kapasitans.');
    let U = 100, A = 0.1, dmm = 1, mi = 0;
    const s = svg('svg', { viewBox: '0 0 600 250', class: 'fig', role: 'img', 'aria-label': 'Platekondensator med feltlinjer' });
    const dyn = svg('g'); s.appendChild(dyn);
    const outs = { E: v(''), C: v(''), Q: v(''), W: v('') };
    const ctrls = el('div', { class: 'controls' }, [
      EV.slider({ label: 'Spenning U', min: 1, max: 1000, log: true, value: U, unit: 'V', oninput: x => { U = x; draw(); } }).el,
      EV.slider({ label: 'Plateareal A', min: 0.001, max: 1, log: true, value: A, fmt: x => num(x, 3) + ' m²', oninput: x => { A = x; draw(); } }).el,
      EV.slider({ label: 'Avstand l', min: 0.05, max: 10, log: true, value: dmm, fmt: x => num(x, 3) + ' mm', oninput: x => { dmm = x; draw(); } }).el,
      el('label', { class: 'field' }, [el('span', { text: 'Dielektrikum' }), el('select', { onchange: e => { mi = +e.target.value; draw(); } }, MATS.map((m, i) => el('option', { value: i, text: `${m.n} (εr ≈ ${num(m.er)})` })))]),
      el('div', { class: 'stats' }, [EV.stat('Feltstyrke E = U/l', outs.E), EV.stat('Kapasitans C = ε<sub>r</sub>·ε<sub>0</sub>·A/l', outs.C, 'hi'), EV.stat('Ladning Q = C·U', outs.Q), EV.stat('Energi W = ½·C·U²', outs.W)])
    ]);
    const calc = el('div', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      const l = dmm / 1000, er = MATS[mi].er, C = er * E0 * A / l, E = U / l, Q = C * U;
      outs.E.textContent = num(E / 1000, 3) + ' kV/m'; outs.C.textContent = si(C, 'F'); outs.Q.textContent = si(Q, 'C'); outs.W.textContent = si(0.5 * C * U * U, 'J');
      EV.clear(dyn);
      const gap = 30 + Math.log10(dmm / 0.05) / Math.log10(200) * 120, w = 80 + Math.log10(A / 0.001) / 3 * 300;
      const x1 = 300 - w / 2, yT = 125 - gap / 2, yB = 125 + gap / 2;
      if (er > 1) dyn.appendChild(svg('rect', { x: x1, y: yT, width: w, height: gap, fill: 'color-mix(in oklab, var(--good) 25%, transparent)' }));
      const nLines = Math.max(3, Math.min(14, Math.round(w / 28)));
      for (let k = 0; k < nLines; k++) {
        const x = x1 + (k + 0.5) * w / nLines;
        dyn.append(svg('line', { x1: x, y1: yT + 4, x2: x, y2: yB - 4, stroke: 'var(--accent)', 'stroke-width': EV.clamp(0.6 + Math.log10(E) / 3, 0.6, 3), opacity: 0.8 }), svg('path', { d: `M${x - 4},${125 - 3} L${x},${125 + 5} L${x + 4},${125 - 3} Z`, fill: 'var(--accent)' }));
      }
      dyn.append(
        svg('rect', { x: x1, y: yT - 8, width: w, height: 8, fill: 'var(--hot)' }), svg('rect', { x: x1, y: yB, width: w, height: 8, fill: 'var(--accent)' }),
        T(x1 - 10, yT, '+', 'font-size:20px;font-weight:800;fill:var(--hot)', 'end'), T(x1 - 10, yB + 10, '−', 'font-size:20px;font-weight:800;fill:var(--accent)', 'end'),
        T(x1 + w + 10, 130, 'l = ' + num(dmm, 3) + ' mm', 'font-size:12px'),
        T(300, 240, 'feltet går fra + til −', 'font-size:12px;fill:var(--accent)', 'middle')
      );
      calc.innerHTML = EV.steps([
        `E = U/l = ${num(U, 3)}/${num(l, 3)} = <b>${num(E, 3)} V/m</b> = ${num(U / dmm, 3)} V/mm`,
        `C = ε<sub>r</sub>·ε<sub>0</sub>·A/l = ${num(er)}·8,85·10⁻¹²·${num(A, 3)}/${num(l, 3)} = <b>${si(C, 'F')}</b>`,
        `Q = C·U = <b>${si(Q, 'C')}</b>`
      ]);
    }
    draw();
  }

  /* ================================================================
     Figur 2: kondensatorer i serie og parallell
     ================================================================ */
  function comboFigure(host) {
    const f = EV.figure('Kondensatorer i serie og parallell', 'Kondensatorer kobles motsatt av motstander. I parallell legges de sammen. I serie blir total kapasitans <b>mindre</b> enn den minste, og den minste kondensatoren får <b>størst spenning</b>.');
    const C = [5, 10, 12];
    let U = 24, mode = 'serie';
    const s = svg('svg', { viewBox: '0 0 600 220', class: 'fig', role: 'img', 'aria-label': 'Tre kondensatorer koblet i serie eller parallell' });
    const dyn = svg('g'); s.appendChild(dyn);
    const outs = { C: v(''), Q: v('') };
    const tbl = el('div', { class: 'table-wrap' });
    const ctrls = el('div', { class: 'controls' }, [
      EV.segmented([{ value: 'serie', label: 'Serie' }, { value: 'parallell', label: 'Parallell' }], mode, x => { mode = x; draw(); }),
      ...C.map((c, i) => EV.slider({ label: `C${i + 1}`, min: 1, max: 100, step: 1, value: c, fmt: x => num(x) + ' µF', oninput: x => { C[i] = x; draw(); } }).el),
      EV.slider({ label: 'Spenning U', min: 1, max: 400, step: 1, value: U, unit: 'V', oninput: x => { U = x; draw(); } }).el,
      el('div', { class: 'stats' }, [EV.stat('C<sub>tot</sub>', outs.C, 'hi'), EV.stat('Total ladning Q = C<sub>tot</sub>·U', outs.Q)])
    ]);
    const calc = el('p', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, tbl, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      const Cs = C.map(c => c * 1e-6);
      const Ct = mode === 'serie' ? 1 / Cs.reduce((a, c) => a + 1 / c, 0) : Cs.reduce((a, c) => a + c, 0);
      const Q = Ct * U;
      outs.C.textContent = si(Ct, 'F'); outs.Q.textContent = si(Q, 'C');
      const rows = Cs.map((c, i) => mode === 'serie' ? { n: 'C' + (i + 1), c, U: Q / c, Q } : { n: 'C' + (i + 1), c, U, Q: c * U });
      EV.clear(dyn);
      if (mode === 'serie') {
        dyn.append(Y.wire([[60, 105], [60, 40], [130, 40]]), Y.wire([[60, 115], [60, 180], [540, 180], [540, 40], [470, 40]]), Y.battery(60, 110, num(U) + ' V'));
        [[130, 205], [235, 365], [395, 470]].forEach(([a, b], i) => { const x = (a + b) / 2; dyn.append(Y.wire([[a, 40], [x - 5, 40]]), Y.wire([[x + 5, 40], [b, 40]]), Y.capacitor(x, 40, true, 'C' + (i + 1), num(rows[i].U, 3) + ' V')); });
        dyn.append(Y.wire([[205, 40], [235, 40]]), Y.wire([[365, 40], [395, 40]]));
      } else {
        dyn.append(Y.wire([[60, 105], [60, 40], [480, 40]]), Y.wire([[60, 115], [60, 180], [480, 180]]), Y.battery(60, 110, num(U) + ' V'));
        [200, 340, 480].forEach((x, i) => { dyn.append(Y.wire([[x, 40], [x, 105]]), Y.wire([[x, 115], [x, 180]]), Y.capacitor(x, 110, false, 'C' + (i + 1), si(rows[i].Q, 'C')), Y.dot(x, 40), Y.dot(x, 180)); });
      }
      EV.clear(tbl);
      tbl.appendChild(el('table', {}, [el('thead', {}, el('tr', {}, ['', 'C', 'U', 'Q = C·U'].map(t => el('th', { text: t, style: 'text-transform:none' })))),
        el('tbody', {}, rows.map(r => el('tr', {}, [r.n, si(r.c, 'F'), si(r.U, 'V'), si(r.Q, 'C')].map(t => el('td', { text: t })))))]));
      calc.innerHTML = mode === 'serie'
        ? `1/C<sub>tot</sub> = 1/${C[0]} + 1/${C[1]} + 1/${C[2]} → C<sub>tot</sub> = <b>${num(Ct * 1e6, 3)} µF</b>. Alle får samme ladning Q, så U = Q/C blir størst der C er minst. Summen av spenningene er ${num(rows.reduce((a, r) => a + r.U, 0), 4)} V.`
        : `C<sub>tot</sub> = ${C[0]} + ${C[1]} + ${C[2]} = <b>${num(Ct * 1e6, 3)} µF</b>. Alle har samme spenning, og den største kondensatoren tar mest ladning.`;
    }
    draw();
  }

  /* ================================================================
     Figur 3: kodeleser for små kondensatorer
     ================================================================ */
  function codeFigure(host) {
    const f = EV.figure('Les koden på en kondensator', 'Små keramiske kondensatorer er merket med tre siffer. De to første er sifre, det tredje er antall nuller. Svaret er i pikofarad (pF).');
    const inp = el('input', { type: 'text', value: '104', maxlength: 3, inputmode: 'numeric', style: 'width:5em;font-size:1.3rem;text-align:center', 'aria-label': 'Tresifret kode' });
    const out = el('div', { class: 'calc' });
    const run = () => {
      const c = inp.value.trim();
      if (!/^\d{3}$/.test(c)) { out.innerHTML = 'Skriv tre siffer, for eksempel 104, 472 eller 220.'; return; }
      const pf = (+c.slice(0, 2)) * Math.pow(10, +c[2]);
      out.innerHTML = `${c} = ${c.slice(0, 2)}·10<sup>${c[2]}</sup> pF = ${num(pf)} pF = <b>${si(pf * 1e-12, 'F')}</b>`;
    };
    inp.addEventListener('input', run);
    f.append(el('div', { class: 'row' }, [el('span', { text: 'Kode:' }), inp, ...['104', '472', '220', '334'].map(c => el('button', { type: 'button', class: 'btn ghost', onclick: () => { inp.value = c; run(); } }, c))]), out);
    host.appendChild(f); run();
  }

  /* ================================================================
     Labb: opplading og utlading
     ================================================================ */
  function labSection(host) {
    let U = 12, Rk = 47, Cu = 10, tc = 1, mode = 'lad';
    host.appendChild(el('p', { html: 'En kondensator lades opp gjennom en motstand fra en likespenning. Spenningen stiger raskt i starten og så saktere og saktere. Strømmen er størst i starten og faller mot null. Bytt til utlading for å se det motsatte.' }));
    const f = EV.figure('RC-kretsen', null);
    const s = svg('svg', { viewBox: '0 0 600 300', class: 'fig', role: 'img', 'aria-label': 'Graf over spenning og strøm i RC-krets' });
    const g = svg('g'); s.appendChild(g);
    const outs = { tau: v(''), u: v(''), i: v(''), p: v('') };
    const ctrls = el('div', { class: 'controls' }, [
      EV.segmented([{ value: 'lad', label: 'Opplading' }, { value: 'utlad', label: 'Utlading' }], mode, x => { mode = x; update(); }),
      EV.slider({ label: 'Resistans R', min: 1, max: 1000, log: true, value: Rk, fmt: x => si(x * 1000, 'Ω'), oninput: x => { Rk = x; update(); } }).el,
      EV.slider({ label: 'Kapasitans C', min: 1, max: 1000, log: true, value: Cu, fmt: x => si(x * 1e-6, 'F'), oninput: x => { Cu = x; update(); } }).el,
      EV.slider({ label: 'Markør, tid t', min: 0, max: 10, step: 0.02, value: tc, fmt: x => num(x, 3) + ' s', oninput: x => { tc = x; update(); } }).el,
      el('div', { class: 'stats' }, [EV.stat('τ = R·C', outs.tau, 'hi'), EV.stat('u<sub>C</sub> ved markøren', outs.u), EV.stat('i ved markøren', outs.i), EV.stat('t/τ', outs.p)])
    ]);
    const note = el('p', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, note]), ctrls]));
    host.appendChild(f);
    const tasks = EV.taskList([
      { text: 'Still inn R og C slik at <b>τ = 1 s</b>.', hint: 'τ = R·C. For eksempel 100 kΩ og 10 µF.', check: st => Math.abs(st.tau - 1) < 0.02 },
      { text: 'Opplading: flytt markøren dit kondensatoren er <b>95 %</b> oppladet.', hint: 'Etter 3·τ er den 95 % oppladet.', check: st => st.mode === 'lad' && st.tau <= 3.4 && Math.abs(st.t / st.tau - 3) < 0.08 },
      { text: 'Utlading: flytt markøren dit det er <b>36,8 %</b> av spenningen igjen.', hint: 'Bytt til «Utlading». Etter 1·τ er 36,8 % igjen.', check: st => st.mode === 'utlad' && st.tau <= 10 && Math.abs(st.t / st.tau - 1) < 0.04 },
      { text: 'Lag en krets som er «ferdig» oppladet etter <b>5 s</b>.', hint: 'Ferdig etter 5·τ, altså τ = 1 s. Samme som første oppgave, men nå skal markøren stå på 5 s under opplading.', check: st => st.mode === 'lad' && Math.abs(st.tau - 1) < 0.02 && Math.abs(st.t - 5) < 0.1 }
    ], 'Oppgaver i labben');
    host.appendChild(tasks.el);
    host.appendChild(el('div', { class: 'table-wrap' }, el('table', {}, [el('thead', {}, el('tr', {}, ['Tid', 'Oppladet', 'Igjen ved utlading'].map(t => el('th', { text: t })))),
      el('tbody', {}, [1, 2, 3, 5].map(n => el('tr', {}, [n + '·τ', num((1 - Math.exp(-n)) * 100, 3) + ' %', num(Math.exp(-n) * 100, 2) + ' %'].map(t => el('td', { text: t })))))])));
    function update() {
      const R = Rk * 1000, C = Cu * 1e-6, tau = R * C;
      const k = Math.exp(-tc / tau), u = mode === 'lad' ? U * (1 - k) : U * k, i = U / R * k;
      outs.tau.textContent = si(tau, 's'); outs.u.textContent = si(u, 'V') + ' (' + num(u / U * 100, 3) + ' %)'; outs.i.textContent = si(i, 'A'); outs.p.textContent = num(tc / tau, 3);
      EV.clear(g);
      const { fx, fy } = EV.plot(g, { x0: 50, y0: 250, w: 520, h: 200, xs: [0, 10], ys: [0, 1.1], xl: 't (s)', curves: [
        { fn: t => mode === 'lad' ? 1 - Math.exp(-t / tau) : Math.exp(-t / tau), color: 'var(--accent)' }, { fn: t => Math.exp(-t / tau), color: 'var(--hot)', dash: '6 4' }] });
      for (let t = 0; t <= 10; t += 2) g.appendChild(T(fx(t), 268, String(t), 'font-size:11px', 'middle'));
      for (let n = 1; n <= 5; n++) if (n * tau <= 10) g.append(svg('line', { x1: fx(n * tau), y1: fy(0), x2: fx(n * tau), y2: fy(1.05), stroke: 'var(--line)', 'stroke-dasharray': '2 4' }), T(fx(n * tau), 288, n + 'τ', 'font-size:11px;font-weight:600', 'middle'));
      g.append(svg('line', { x1: fx(tc), y1: fy(0), x2: fx(tc), y2: fy(1.08), stroke: 'var(--good)', 'stroke-width': 2 }), svg('circle', { cx: fx(tc), cy: fy(u / U), r: 5, fill: 'var(--accent)' }),
        T(60, 32, 'u_C (andel av U = ' + U + ' V)', 'font-size:12px;fill:var(--accent)'), T(60, 48, 'i (andel av U/R), både ved opp- og utlading', 'font-size:12px;fill:var(--hot)'));
      note.innerHTML = mode === 'lad'
        ? `u<sub>C</sub> = U·(1 − e<sup>−t/τ</sup>) = ${U}·(1 − e<sup>−${num(tc, 3)}/${num(tau, 3)}</sup>) = <b>${si(u, 'V')}</b>`
        : `u<sub>C</sub> = U·e<sup>−t/τ</sup> = ${U}·e<sup>−${num(tc, 3)}/${num(tau, 3)}</sup> = <b>${si(u, 'V')}</b>. Strømmen går nå motsatt vei.`;
      tasks.update({ tau, t: tc, mode });
    }
    update();
  }

  /* ================================================================
     Oppgaver
     ================================================================ */
  const R = EV.rnd;
  const GEN = [
    { id: 'felt', title: 'Feltstyrke', gen() {
      const U = R.pick([500, 1000, 2000, 5000, 10000]), mm = R.pick([1, 2, 5, 10]);
      return { q: `Mellom to plater med <b>${mm} mm</b> avstand er det <b>${num(U)} V</b>. Hvor stor er feltstyrken i V/m?`,
        ask: [{ label: 'E', unit: 'V/m', value: U / (mm / 1000) }],
        solution: EV.steps([`E = U/l = ${num(U)}/${num(mm / 1000)} = <b>${num(U / (mm / 1000))} V/m</b> (= ${num(U / mm)} V/mm)`]) };
    } },
    { id: 'kraftQ', title: 'Kraft på ladning', gen() {
      const E = R.pick([1e4, 5e4, 1e5, 4e5]), Q = R.pick([1e-6, 2e-6, 5e-6, 1e-5]);
      return { q: `En ladning på <b>${si(Q, 'C')}</b> er i et felt på <b>${num(E)} V/m</b>. Hvor stor kraft virker på den?`,
        ask: [{ label: 'F', unit: 'N', value: E * Q }],
        solution: EV.steps([`F = E·Q = ${num(E)}·${num(Q)} = <b>${si(E * Q, 'N')}</b>`, 'Uten /2: det er en fri ladning. F = E·Q/2 gjelder kraften mellom to plater.']) };
    } },
    { id: 'coulomb', title: 'Coulombs lov', gen() {
      const Q1 = R.pick([1e-6, 2e-6, 5e-6]), Q2 = R.pick([1e-6, 3e-6, 4e-6]), r = R.pick([0.05, 0.1, 0.2, 0.5]);
      const F = K * Q1 * Q2 / (r * r);
      return { q: `To ladninger på <b>${si(Q1, 'C')}</b> og <b>${si(Q2, 'C')}</b> er <b>${num(r * 100)} cm</b> fra hverandre. Hvor stor kraft virker mellom dem? (k = 8,99·10⁹ Nm²/C²)`,
        ask: [{ label: 'F', unit: 'N', value: F }],
        solution: EV.steps([`F = k·Q<sub>1</sub>·Q<sub>2</sub>/r² = 8,99·10⁹·${num(Q1)}·${num(Q2)}/${num(r)}² = <b>${si(F, 'N')}</b>`]) };
    } },
    { id: 'plate', title: 'Kapasitans fra plater', gen() {
      const er = R.pick([1, 2.3, 5, 6]), A = R.pick([0.01, 0.05, 0.1, 0.5]), mm = R.pick([0.1, 0.5, 1, 2]);
      const C = er * E0 * A / (mm / 1000);
      return { q: `En platekondensator har plateareal <b>${num(A)} m²</b>, avstand <b>${num(mm)} mm</b> og et dielektrikum med ε<sub>r</sub> = <b>${num(er)}</b>. Hvor stor er kapasitansen?`,
        ask: [{ label: 'C', unit: 'F', value: C }],
        solution: EV.steps([`C = ε<sub>r</sub>·ε<sub>0</sub>·A/l = ${num(er)}·8,85·10⁻¹²·${num(A)}/${num(mm / 1000)} = <b>${si(C, 'F')}</b>`]) };
    } },
    { id: 'ladning', title: 'Ladning og energi', gen() {
      const C = R.pick([10, 47, 100, 470, 2200]) * 1e-6, U = R.pick([12, 24, 50, 400]);
      return { q: `En kondensator på <b>${si(C, 'F')}</b> lades til <b>${U} V</b>. Finn ladningen og energien.`,
        ask: [{ label: 'Q', unit: 'C', value: C * U }, { label: 'W', unit: 'J', value: 0.5 * C * U * U }],
        solution: EV.steps([`Q = C·U = ${num(C)}·${U} = <b>${si(C * U, 'C')}</b>`, `W = ½·C·U² = 0,5·${num(C)}·${U}² = <b>${si(0.5 * C * U * U, 'J')}</b>`]) };
    } },
    { id: 'serie', title: 'Kondensatorer i serie', gen() {
      const a = R.pick([2, 5, 10, 22]), b = R.pick([5, 10, 12, 47]), c = R.pick([10, 12, 15, 33]);
      const Ct = 1 / (1 / a + 1 / b + 1 / c);
      return { q: `Tre kondensatorer på <b>${a} µF</b>, <b>${b} µF</b> og <b>${c} µF</b> kobles i serie. Hva blir total kapasitans? Og i parallell?`,
        ask: [{ label: 'C<sub>serie</sub>', unit: 'F', value: Ct * 1e-6 }, { label: 'C<sub>parallell</sub>', unit: 'F', value: (a + b + c) * 1e-6 }],
        solution: EV.steps([`Serie: 1/C = 1/${a} + 1/${b} + 1/${c} → C = <b>${num(Ct, 3)} µF</b>`, `Parallell: C = ${a} + ${b} + ${c} = <b>${a + b + c} µF</b>`]) };
    } },
    { id: 'seriespenning', title: 'Spenning i serie', gen() {
      const C1 = R.pick([2, 4, 5, 10]), C2 = R.pick([6, 8, 20, 40]), U = R.pick([100, 200, 300]);
      const Ct = C1 * C2 / (C1 + C2), Q = Ct * 1e-6 * U;
      return { q: `To kondensatorer på <b>${C1} µF</b> og <b>${C2} µF</b> i serie kobles til <b>${U} V</b>. Hvor stor spenning får hver av dem?`,
        ask: [{ label: 'U<sub>1</sub>', unit: 'V', value: Q / (C1 * 1e-6) }, { label: 'U<sub>2</sub>', unit: 'V', value: Q / (C2 * 1e-6) }],
        solution: EV.steps([`C<sub>tot</sub> = C<sub>1</sub>·C<sub>2</sub>/(C<sub>1</sub> + C<sub>2</sub>) = ${num(Ct, 4)} µF`, `Q = C<sub>tot</sub>·U = ${si(Q, 'C')}, og den er lik for begge`, `U<sub>1</sub> = Q/C<sub>1</sub> = <b>${num(Q / (C1 * 1e-6), 4)} V</b>, U<sub>2</sub> = Q/C<sub>2</sub> = <b>${num(Q / (C2 * 1e-6), 4)} V</b>. Den minste får størst spenning.`]) };
    } },
    { id: 'tau', title: 'Tidskonstant RC', gen() {
      const Rr = R.pick([1e3, 10e3, 100e3, 1e6]), C = R.pick([1, 10, 47, 100]) * 1e-6;
      return { q: `En kondensator på <b>${si(C, 'F')}</b> lades gjennom <b>${si(Rr, 'Ω')}</b>. Finn tidskonstanten og tiden til den er praktisk talt fullt oppladet.`,
        ask: [{ label: 'τ', unit: 's', value: Rr * C }, { label: '5·τ', unit: 's', value: 5 * Rr * C }],
        solution: EV.steps([`τ = R·C = ${num(Rr)}·${num(C)} = <b>${si(Rr * C, 's')}</b>`, `Fullt oppladet (99,3 %) etter 5·τ = <b>${si(5 * Rr * C, 's')}</b>`]) };
    } },
    { id: 'opplad', title: 'Spenning under opplading', gen() {
      const U = R.pick([12, 24, 100, 230]), tau = R.pick([0.5, 1, 2, 10]), n = R.pick([0.5, 1, 1.5, 2, 3]);
      const t = n * tau, u = U * (1 - Math.exp(-n));
      return { q: `En kondensator lades fra 0 V mot <b>${U} V</b> med τ = <b>${num(tau)} s</b>. Hvor stor er spenningen etter <b>${num(t)} s</b>?`,
        ask: [{ label: 'u<sub>C</sub>', unit: 'V', value: u }],
        solution: EV.steps([`u<sub>C</sub> = U·(1 − e<sup>−t/τ</sup>) = ${U}·(1 − e<sup>−${num(t)}/${num(tau)}</sup>) = ${U}·(1 − ${num(Math.exp(-n), 4)}) = <b>${si(u, 'V')}</b>`]) };
    } },
    { id: 'utlad', title: 'Utlading', gen() {
      const U = R.pick([325, 400, 560, 700]), tau = R.pick([1, 5, 10, 30]), n = R.pick([1, 2, 3, 5]);
      return { q: `En kondensator i en frekvensomformer står på <b>${U} V</b> og lades ut gjennom en motstand. τ = <b>${tau} s</b>. Hvor mye spenning er igjen etter <b>${n * tau} s</b>?`,
        ask: [{ label: 'u<sub>C</sub>', unit: 'V', value: U * Math.exp(-n) }],
        solution: EV.steps([`u<sub>C</sub> = U·e<sup>−t/τ</sup> = ${U}·e<sup>−${n}</sup> = <b>${si(U * Math.exp(-n), 'V')}</b>`, n < 5 ? 'Det er fortsatt farlig. Vent, og mål før du tar på!' : 'Etter 5·τ er det under 1 % igjen. Mål likevel før du tar på.']) };
    } },
    { id: 'kode', title: 'Kondensatorkode', gen() {
      const a = R.pick([10, 22, 33, 47, 68]), z = R.int(1, 5), code = String(a) + z;
      return { q: `En kondensator er merket <b>${code}</b>. Hva er kapasitansen?`,
        ask: [{ label: 'C', unit: 'F', value: a * Math.pow(10, z) * 1e-12 }],
        solution: EV.steps([`${code} = ${a}·10<sup>${z}</sup> pF = ${num(a * Math.pow(10, z))} pF = <b>${si(a * Math.pow(10, z) * 1e-12, 'F')}</b>`]) };
    } }
  ];

  /* ================================================================
     Kapittelet
     ================================================================ */
  function render(main, ch) {
    EV.chapterPage(main, ch, [
      { id: 'ladning', kicker: '6.1', title: 'Ladning og elektrisk felt', render(s) {
        s.append(
          el('p', { html: 'Like ladninger frastøter hverandre, og ulike ladninger tiltrekker hverandre. Kraften mellom to punktladninger følger <b>Coulombs lov</b>. Rundt ladninger er det et <b>elektrisk felt</b>. Mellom to plater med spenning er feltet jevnt:' }),
          EV.formula('F = k·Q<sub>1</sub>·Q<sub>2</sub>/r² &nbsp;&nbsp;&nbsp; E = U/l &nbsp;&nbsp;&nbsp; F = E·Q', 'k ≈ 8,99·10⁹ Nm²/C². E er feltstyrke i V/m.'),
          EV.callout('book', 'Boka s. 88', 'F = E·Q/2 gjelder kraften mellom to ladde plater. Kraften på en fri ladning i et felt er F = E·Q, uten /2. Hver plate merker bare feltet fra den andre platen, som er halve feltet mellom dem.'),
          el('ul', {}, [
            el('li', { html: '<b>Influens:</b> et ladet legeme kan flytte ladningene i et nøytralt legeme i nærheten, slik at det får en ladet side mot seg.' }),
            el('li', { html: '<b>Spissvirkning:</b> ladning samler seg og lekker ut ved spisser. Derfor har lynavledere spiss og jordes med grov kobberledning uten skarpe knekker.' })
          ]),
          EV.callout('book', 'Boka s. 89', 'Som regel er undersiden av en tordensky <b>negativt</b> ladd, og bakken under blir positivt ladd ved influens. De fleste lynnedslag fører negativ ladning fra sky til jord. Prinsippet om influens står likevel.'),
          EV.callout('safety', 'Statisk elektrisitet offshore', 'Gnister fra statisk utlading kan antenne gass og støv. Derfor kreves jording og potensialutjevning av tanker, rør og utstyr i Ex-områder.')
        );
      } },
      { id: 'kapasitans', kicker: '6.2', title: 'Kondensatoren og kapasitans', render(s) {
        s.append(
          el('p', { html: 'En kondensator lagrer ladning. Hvor mye den lagrer per volt, kalles <b>kapasitans C</b>, og enheten er farad (F). I praksis bruker vi µF, nF og pF.' }),
          EV.formula('C = Q/U &nbsp;&nbsp;&nbsp; C = ε<sub>r</sub>·ε<sub>0</sub>·A/l &nbsp;&nbsp;&nbsp; W = ½·C·U²', 'ε<sub>0</sub> = 8,85·10⁻¹² F/m')
        );
        plateFigure(s);
        s.append(
          el('p', { html: 'Relativ permittivitet ε<sub>r</sub>: luft ca. 1, transformatorolje 2,2–2,5, vokset papir 2–2,5, porselen 5–6, glimmer 5–7.' }),
          EV.callout('trap', 'Elektrolyttkondensatoren er polarisert', 'Den har pluss og minus. Feil polaritet kan få den til å eksplodere. Sjekk også merket arbeidsspenning.')
        );
        codeFigure(s);
      } },
      { id: 'kobling', kicker: '6.3', title: 'Serie- og parallellkobling', render(s) {
        s.append(
          el('ul', {}, [
            el('li', { html: '<b>Parallell:</b> C<sub>tot</sub> = C<sub>1</sub> + C<sub>2</sub> + … Spenningen er lik for alle.' }),
            el('li', { html: '<b>Serie:</b> 1/C<sub>tot</sub> = 1/C<sub>1</sub> + 1/C<sub>2</sub> + … Ladningen Q er lik for alle.' })
          ])
        );
        comboFigure(s);
        s.append(EV.callout('note', 'Bokas eksempel', 'Med 5, 10 og 12 µF gir serie 2,6 µF og parallell 27 µF. Det er standardverdiene i figuren over.'));
      } },
      { id: 'tid', kicker: '6.4', title: 'Opplading og utlading', render(s) {
        s.append(
          el('p', { html: 'Gjennom en motstand tar det tid å lade en kondensator. Tidskonstanten τ = R·C forteller hvor fort det går:' }),
          EV.formula('u<sub>C</sub> = U·(1 − e<sup>−t/τ</sup>) &nbsp;&nbsp; (opplading) &nbsp;&nbsp;&nbsp; u<sub>C</sub> = U·e<sup>−t/τ</sup> &nbsp;&nbsp; (utlading)'),
          el('p', { html: 'Strømmen er størst i starten, i = (U/R)·e<sup>−t/τ</sup>, og faller mot null. Når kondensatoren er oppladet, går det ingen strøm. På likespenning er en oppladet kondensator et <b>brudd</b>.' }),
          EV.callout('book', 'Boka s. 95', '«Helt oppladet etter 5·τ» betyr ca. 99,3 %. Ved utlading er det 36,8 % igjen etter 1·τ.'),
          EV.callout('safety', 'Utlad før du jobber', 'Store kondensatorer i frekvensomformere og kompenseringsanlegg kan holde farlig spenning lenge etter at anlegget er frakoblet. Vent den tiden produsenten oppgir, og mål før du tar på.')
        );
      } },
      { id: 'labb', kicker: 'Labb', title: 'Lade opp og lade ut', kind: 'lab', render: labSection },
      { id: 'fallgruver', kicker: 'Fallgruver', title: 'Dette går ofte galt', render(s) {
        s.appendChild(EV.traps([
          ['Motsatt av motstander', 'Kondensatorer i parallell legges sammen. I serie bruker du 1/C-formelen.'],
          ['Prefiksene', 'µF = 10⁻⁶, nF = 10⁻⁹, pF = 10⁻¹². Gjør om før du regner τ = R·C.'],
          ['mm til m', 'I C = ε·A/l og E = U/l skal l være i meter.'],
          ['C og C', 'C er kapasitans (farad), men også enheten coulomb for ladning.'],
          ['E og E', 'E er elektrisk feltstyrke (V/m) her, men ems i kapittel 3.'],
          ['Ikke helt null', 'Etter 5·τ er det 0,7 % igjen. Av en høy spenning kan det fortsatt være nok til å skade.']
        ]));
      } },
      { id: 'oppgaver', kicker: 'Øving', title: 'Regneoppgaver', render(s) {
        const q = el('div'); s.appendChild(q);
        new EV.Quiz(q, { key: 'kap6', generators: GEN });
      } },
      { id: 'formler', kicker: 'Oppsummering', title: 'Formler i kapittel 6', render(s) {
        s.append(EV.formulaTable([
          ['Elektrisk feltstyrke', 'E = U/l', 'V/m'],
          ['Kraft på ladning i felt', 'F = E·Q', 'N'],
          ['Kraft mellom plater', 'F = E·Q/2', 'N'],
          ['Coulombs lov', 'F = k·Q<sub>1</sub>·Q<sub>2</sub>/r², k ≈ 8,99·10⁹', 'N'],
          ['Permittivitet', 'ε = ε<sub>r</sub>·ε<sub>0</sub>, ε<sub>0</sub> = 8,85·10⁻¹²', 'F/m'],
          ['Platekondensator', 'C = ε·A/l', 'F'],
          ['Ladning', 'Q = C·U = I·t', 'C'],
          ['Energi', 'W = ½·C·U²', 'J'],
          ['Parallell', 'C<sub>tot</sub> = C<sub>1</sub> + C<sub>2</sub> + …', 'F'],
          ['Serie', '1/C<sub>tot</sub> = 1/C<sub>1</sub> + 1/C<sub>2</sub> + …', 'F'],
          ['Spenning over én i serie', 'U<sub>1</sub> = Q/C<sub>1</sub>', 'V'],
          ['Tidskonstant', 'τ = R·C', 's'],
          ['Opplading', 'u<sub>C</sub> = U·(1 − e<sup>−t/τ</sup>)', 'V'],
          ['Utlading', 'u<sub>C</sub> = U·e<sup>−t/τ</sup>', 'V'],
          ['Strøm', 'i = (U/R)·e<sup>−t/τ</sup>', 'A']
        ]));
      } }
    ]);
  }

  EV.registerChapter('kap6', {
    generators: GEN,
    lead: 'Ladninger, elektriske felt og kondensatoren: komponenten som lagrer energi i et felt og bestemmer tiden i timere, filtre og frekvensomformere.',
    question: 'Hvorfor kan en frekvensomformer gi deg støt lenge etter at du har slått den av?',
    render
  });
})(window.EV);
