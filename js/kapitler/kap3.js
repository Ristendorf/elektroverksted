/* Kapittel 3 – Teoremer som gjelder likestrømskretser */
(function (EV) {
  'use strict';
  const el = EV.el, svg = EV.svg, num = EV.num, si = EV.si, Y = EV.sym;
  const par = (a, b) => a * b / (a + b);
  const v = t => el('span', { class: 'v', text: t });

  /* ================================================================
     Figur 1: ems, indre resistans og klemmespenning
     ================================================================ */
  function sourceFigure(host) {
    const f = EV.figure('Inne i batteriet', 'Et ekte batteri oppfører seg som en ideell spenningskilde E i serie med en indre resistans R<sub>i</sub>. Jo mer strøm du tar ut, jo mer spenning faller inne i batteriet.');
    let E = 12, Ri = 0.5, Ry = 5;
    const W = 600, H = 300;
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'fig', role: 'img', 'aria-label': 'Batteri med indre resistans og last, og graf over klemmespenning mot strøm' });
    // Skjema til venstre
    s.append(
      svg('rect', { x: 18, y: 28, width: 120, height: 210, rx: 12, fill: 'none', stroke: 'var(--accent)', 'stroke-dasharray': '6 5' }),
      svg('text', { x: 24, y: 22, text: 'batteriet', style: 'fill:var(--accent);font-size:13px' }),
      Y.wire([[60, 140], [60, 60], [80, 60]]), Y.wire([[132, 60], [170, 60], [210, 60], [210, 100]]),
      Y.wire([[60, 150], [60, 220], [210, 220], [210, 160]]),
      Y.battery(60, 145, 'E', {}), Y.terminal(150, 60, ''), Y.terminal(150, 220, ''),
      svg('text', { x: 144, y: 48, text: '+', style: 'font-weight:700' }), svg('text', { x: 146, y: 244, text: '−', style: 'font-weight:700' })
    );
    const dynS = svg('g');
    s.appendChild(dynS);
    // Graf til høyre
    const gx0 = 300, gy0 = 260, gw = 280, gh = 220;
    const graph = svg('g');
    s.appendChild(graph);

    const outs = { I: v(''), Uk: v(''), Ui: v(''), Ik: v('') };
    const sRy = EV.slider({ label: 'Last R<sub>y</sub>', min: 0.05, max: 1000, log: true, value: Ry, unit: 'Ω', oninput: x => { Ry = x; draw(); } });
    const ctrls = el('div', { class: 'controls' }, [
      EV.slider({ label: 'Ems E', min: 1, max: 24, step: 0.5, value: E, unit: 'V', oninput: x => { E = x; draw(); } }).el,
      EV.slider({ label: 'Indre resistans R<sub>i</sub>', min: 0.01, max: 10, log: true, value: Ri, unit: 'Ω', oninput: x => { Ri = x; draw(); } }).el,
      sRy.el,
      el('div', { class: 'row' }, [
        el('button', { type: 'button', class: 'btn ghost', onclick: () => sRy.set(1000) }, 'Nesten tomgang'),
        el('button', { type: 'button', class: 'btn ghost', onclick: () => sRy.set(0.05) }, 'Nesten kortslutning')
      ]),
      el('div', { class: 'stats' }, [EV.stat('Strøm I = E/(R<sub>i</sub> + R<sub>y</sub>)', outs.I, 'hi'), EV.stat('Klemmespenning U<sub>k</sub>', outs.Uk), EV.stat('Fall inne i batteriet I·R<sub>i</sub>', outs.Ui), EV.stat('Kortslutningsstrøm I<sub>k</sub> = E/R<sub>i</sub>', outs.Ik)])
    ]);
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, s), ctrls]));
    host.appendChild(f);

    function draw() {
      const I = E / (Ri + Ry), Uk = E - I * Ri, Ik = E / Ri;
      outs.I.textContent = si(I, 'A'); outs.Uk.textContent = si(Uk, 'V'); outs.Ui.textContent = si(I * Ri, 'V'); outs.Ik.textContent = si(Ik, 'A');
      EV.clear(dynS);
      dynS.append(
        Y.resistor(106, 60, true, 'Rᵢ', null), Y.resistor(210, 130, false, 'Rᵧ', si(Ry, 'Ω')),
        Y.arrow(160, 76, 200, 76, null),
        svg('text', { x: 170, y: 96, text: 'I', style: 'fill:var(--hot);font-weight:700' }),
        svg('text', { x: 18, y: 270, text: `Uk = E − I·Ri = ${num(E)} − ${num(I * Ri, 3)} = ${num(Uk, 3)} V`, style: 'font-size:13px' })
      );
      // Graf: Uk mot I
      EV.clear(graph);
      const xmax = Ik * 1.05;
      const gx = i => gx0 + i / xmax * gw, gy = u => gy0 - u / (E * 1.1) * gh;
      graph.append(
        svg('line', { x1: gx0, y1: gy0, x2: gx0 + gw, y2: gy0, class: 'axis' }), svg('line', { x1: gx0, y1: gy0, x2: gx0, y2: gy0 - gh, class: 'axis' }),
        svg('text', { x: gx0 + gw, y: gy0 + 18, 'text-anchor': 'end', text: 'I (A)', style: 'font-size:13px' }), svg('text', { x: gx0 + 4, y: gy0 - gh - 4, text: 'Uk (V)', style: 'font-size:13px' }),
        svg('line', { x1: gx(0), y1: gy(E), x2: gx(Ik), y2: gy(0), class: 'curve' }),
        svg('text', { x: gx(0) + 6, y: gy(E) - 6, text: 'E = ' + num(E) + ' V (tomgang)', style: 'font-size:12px' }),
        svg('text', { x: gx(Ik), y: gy(0) - 8, 'text-anchor': 'end', text: 'Ik = ' + si(Ik, 'A'), style: 'font-size:12px' }),
        // Lastlinje U = I·Ry
        svg('line', { x1: gx(0), y1: gy(0), x2: gx(Math.min(xmax, E * 1.1 / Ry)), y2: gy(Math.min(E * 1.1, xmax * Ry)), stroke: 'var(--good)', 'stroke-width': 2, 'stroke-dasharray': '6 4' }),
        svg('circle', { cx: gx(I), cy: gy(Uk), r: 6, fill: 'var(--hot)' }),
        svg('text', { x: gx(I) + 8, y: gy(Uk) - 8, text: 'driftspunkt', style: 'font-size:12px;fill:var(--hot)' })
      );
    }
    draw();
  }

  /* ================================================================
     Figur 2: celler i serie og parallell
     ================================================================ */
  function cellsFigure(host) {
    const f = EV.figure('Celler i serie og parallell', 'Seriekobling gir høyere spenning. Parallellkobling gir lavere indre resistans, slik at batteriet kan levere mer strøm. Prøv å snu én celle feil.');
    let n = 4, E1 = 1.5, Ri1 = 0.2, mode = 'serie', flip = false, Ry = 10;
    const W = 600, H = 210;
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'fig', role: 'img', 'aria-label': 'Celler koblet i serie eller parallell' });
    const outs = { E: v(''), Ri: v(''), I: v(''), Uk: v('') };
    const flipBox = el('input', { type: 'checkbox', onchange: () => { flip = flipBox.checked; draw(); } });
    const flipLbl = el('label', { class: 'small' }, [flipBox, ' Én celle er snudd feil vei']);
    const ctrls = el('div', { class: 'controls' }, [
      EV.segmented([{ value: 'serie', label: 'Serie' }, { value: 'parallell', label: 'Parallell' }], mode, x => { mode = x; draw(); }),
      EV.slider({ label: 'Antall celler n', min: 1, max: 6, step: 1, value: n, fmt: x => String(x), oninput: x => { n = x; draw(); } }).el,
      EV.slider({ label: 'Ems per celle', min: 1, max: 4, step: 0.1, value: E1, unit: 'V', oninput: x => { E1 = x; draw(); } }).el,
      EV.slider({ label: 'R<sub>i</sub> per celle', min: 0.01, max: 2, log: true, value: Ri1, unit: 'Ω', oninput: x => { Ri1 = x; draw(); } }).el,
      EV.slider({ label: 'Last R<sub>y</sub>', min: 0.1, max: 100, log: true, value: Ry, unit: 'Ω', oninput: x => { Ry = x; draw(); } }).el,
      flipLbl,
      el('div', { class: 'stats' }, [EV.stat('Samlet ems E', outs.E, 'hi'), EV.stat('Samlet R<sub>i</sub>', outs.Ri), EV.stat('Strøm I', outs.I), EV.stat('Klemmespenning', outs.Uk)])
    ]);
    const note = el('p', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, note]), ctrls]));
    host.appendChild(f);

    function cell(x, y, reversed, i) {
      // vannrett celle: pluss til høyre (lang strek)
      const pos = reversed ? -1 : 1;
      return svg('g', {}, [
        svg('line', { x1: x - 18, y1: y, x2: x - 5, y2: y, stroke: 'var(--wire)', 'stroke-width': 2.5 }),
        svg('line', { x1: x + 5, y1: y, x2: x + 18, y2: y, stroke: 'var(--wire)', 'stroke-width': 2.5 }),
        svg('line', { x1: x + 4 * pos, y1: y - 16, x2: x + 4 * pos, y2: y + 16, stroke: 'var(--ink)', 'stroke-width': 2.5 }),
        svg('line', { x1: x - 4 * pos, y1: y - 8, x2: x - 4 * pos, y2: y + 8, stroke: 'var(--ink)', 'stroke-width': 6 }),
        svg('text', { x, y: y - 22, 'text-anchor': 'middle', text: reversed ? 'snudd!' : 'C' + (i + 1), style: 'font-size:12px' + (reversed ? ';fill:var(--bad);font-weight:700' : '') })
      ]);
    }

    function draw() {
      flipLbl.style.display = mode === 'serie' && n >= 2 ? '' : 'none';
      const reversed = mode === 'serie' && flip && n >= 2;
      const E = mode === 'serie' ? (reversed ? (n - 2) * E1 : n * E1) : E1;
      const Ri = mode === 'serie' ? n * Ri1 : Ri1 / n;
      const I = E / (Ri + Ry), Uk = E - I * Ri;
      outs.E.textContent = si(E, 'V'); outs.Ri.textContent = si(Ri, 'Ω'); outs.I.textContent = si(I, 'A'); outs.Uk.textContent = si(Uk, 'V');
      EV.clear(s);
      if (mode === 'serie') {
        const x0 = 300 - (n - 1) * 30;
        for (let i = 0; i < n; i++) s.appendChild(cell(x0 + i * 60, 70, reversed && i === 1, i));
        s.append(Y.wire([[x0 - 18, 70], [60, 70], [60, 170], [270, 170]]), Y.wire([[x0 + (n - 1) * 60 + 18, 70], [540, 70], [540, 170], [330, 170]]), Y.resistor(300, 170, true, null, 'Rᵧ'));
        note.innerHTML = reversed
          ? `Den snudde cellen trekker fra i stedet for å legge til: E = (${n} − 2)·${num(E1)} = <b>${num(E)} V</b>. Men den indre resistansen er fortsatt ${n}·${num(Ri1)} = ${num(Ri)} Ω.`
          : `E = n·E<sub>1</sub> = ${n}·${num(E1)} = <b>${num(E)} V</b>, R<sub>i</sub> = n·R<sub>i1</sub> = ${n}·${num(Ri1)} = <b>${num(Ri)} Ω</b>`;
      } else {
        const ys = Array.from({ length: n }, (_, i) => 30 + i * (130 / Math.max(n - 1, 1)) * (n > 1 ? 1 : 0) + (n === 1 ? 50 : 0));
        ys.forEach((y, i) => { s.appendChild(cell(300, y, false, i)); s.append(Y.wire([[200, y], [282, y]]), Y.wire([[318, y], [400, y]])); });
        s.append(Y.wire([[200, ys[0]], [200, ys[n - 1]]]), Y.wire([[400, ys[0]], [400, ys[n - 1]]]), Y.wire([[200, ys[n - 1]], [200, 190], [270, 190]]), Y.wire([[400, ys[n - 1]], [400, 190], [330, 190]]), Y.resistor(300, 190, true, null, null));
        note.innerHTML = `E = E<sub>1</sub> = <b>${num(E)} V</b>, R<sub>i</sub> = R<sub>i1</sub>/n = ${num(Ri1)}/${n} = <b>${si(Ri, 'Ω')}</b>. Hver celle leverer bare 1/${n} av strømmen.`;
      }
    }
    draw();
  }

  /* ================================================================
     Figur 3: ulike celler i parallell – sirkulasjonsstrøm
     ================================================================ */
  function unequalFigure(host) {
    const f = EV.figure('Ulike spenninger i parallell', 'To batterier med forskjellig ems koblet i parallell, uten last. Det sterkeste batteriet lader det svakeste, og det går en strøm rundt mellom dem.');
    let E1 = 12.6, E2 = 11.8, Ri = 0.05;
    const s = svg('svg', { viewBox: '-50 0 700 220', class: 'fig', role: 'img', 'aria-label': 'To batterier i parallell med sirkulasjonsstrøm' });
    const dyn = svg('g');
    s.append(Y.wire([[120, 100], [120, 40], [480, 40], [480, 100]]), Y.wire([[120, 110], [120, 180], [480, 180], [480, 110]]), dyn);
    const outs = { I: v(''), P: v(''), U: v('') };
    const ctrls = el('div', { class: 'controls' }, [
      EV.slider({ label: 'E<sub>1</sub> (fullt batteri)', min: 10, max: 14, step: 0.1, value: E1, unit: 'V', oninput: x => { E1 = x; draw(); } }).el,
      EV.slider({ label: 'E<sub>2</sub> (svakere batteri)', min: 10, max: 14, step: 0.1, value: E2, unit: 'V', oninput: x => { E2 = x; draw(); } }).el,
      EV.slider({ label: 'R<sub>i</sub> per batteri', min: 0.005, max: 1, log: true, value: Ri, unit: 'Ω', oninput: x => { Ri = x; draw(); } }).el,
      el('div', { class: 'stats' }, [EV.stat('Sirkulasjonsstrøm', outs.I, 'hi'), EV.stat('Felles klemmespenning', outs.U), EV.stat('Varme i batteriene', outs.P)])
    ]);
    const calc = el('p', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      const I = (E1 - E2) / (2 * Ri), U = E1 - I * Ri;
      outs.I.textContent = si(Math.abs(I), 'A'); outs.U.textContent = si(U, 'V'); outs.P.textContent = si(I * I * 2 * Ri, 'W');
      EV.clear(dyn);
      dyn.append(Y.battery(120, 105, 'E₁ = ' + num(E1) + ' V'), Y.battery(480, 105, 'E₂ = ' + num(E2) + ' V', { labelRight: true }));
      if (Math.abs(I) > 1e-6) {
        const dir = I > 0 ? 1 : -1;
        dyn.append(Y.arrow(300 - 60 * dir, 28, 300 + 60 * dir, 28, 'I = ' + si(Math.abs(I), 'A')));
      }
      calc.innerHTML = `I = (E<sub>1</sub> − E<sub>2</sub>)/(R<sub>i1</sub> + R<sub>i2</sub>) = (${num(E1)} − ${num(E2)})/(${num(Ri)} + ${num(Ri)}) = <b>${si(Math.abs(I), 'A')}</b>. ` +
        (Math.abs(I) > 2 ? 'Det er mye, selv uten last! Derfor skal batterier i parallell ha lik spenning og helst være like gamle.' : '');
    }
    draw();
  }

  /* ================================================================
     Figur 4: superposisjon
     ================================================================ */
  function superFigure(host) {
    const f = EV.figure('Superposisjon – én kilde om gangen', 'To kilder driver strøm gjennom R3. Regn ut bidraget fra hver kilde for seg, med den andre kortsluttet, og legg sammen med fortegn.');
    let E1 = 12, E2 = 6, R1 = 100, R2 = 220, R3 = 470, mode = 'begge';
    const W = 600, H = 260;
    const s = svg('svg', { viewBox: `-50 0 ${W + 100} ${H}`, class: 'fig', role: 'img', 'aria-label': 'Krets med to spenningskilder' });
    const dyn = svg('g');
    s.appendChild(dyn);
    const table = el('div', { class: 'table-wrap' });
    const ctrls = el('div', { class: 'controls' }, [
      EV.segmented([{ value: 'begge', label: 'Begge kildene' }, { value: 'e1', label: 'Bare E1' }, { value: 'e2', label: 'Bare E2' }], mode, x => { mode = x; draw(); }),
      EV.slider({ label: 'E<sub>1</sub>', min: 0, max: 24, step: 0.5, value: E1, unit: 'V', oninput: x => { E1 = x; draw(); } }).el,
      EV.slider({ label: 'E<sub>2</sub>', min: 0, max: 24, step: 0.5, value: E2, unit: 'V', oninput: x => { E2 = x; draw(); } }).el,
      EV.slider({ label: 'R1', min: 10, max: 1000, log: true, value: R1, unit: 'Ω', oninput: x => { R1 = x; draw(); } }).el,
      EV.slider({ label: 'R2', min: 10, max: 1000, log: true, value: R2, unit: 'Ω', oninput: x => { R2 = x; draw(); } }).el,
      EV.slider({ label: 'R3', min: 10, max: 1000, log: true, value: R3, unit: 'Ω', oninput: x => { R3 = x; draw(); } }).el
    ]);
    const steps = el('div', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, table, steps]), ctrls]));
    host.appendChild(f);

    const solve = (e1, e2) => {
      const Vn = (e1 / R1 + e2 / R2) / (1 / R1 + 1 / R2 + 1 / R3);
      return { V: Vn, I1: (e1 - Vn) / R1, I2: (e2 - Vn) / R2, I3: Vn / R3 };
    };
    function draw() {
      const a = solve(E1, 0), b = solve(0, E2), c = solve(E1, E2);
      const cur = mode === 'e1' ? a : mode === 'e2' ? b : c;
      EV.clear(dyn);
      const xN = 300, yT = 50, yB = 220;
      const on1 = mode !== 'e2', on2 = mode !== 'e1';
      dyn.append(
        Y.wire([[60, 125], [60, yT], [124, yT]]), Y.wire([[176, yT], [424, yT]]), Y.wire([[476, yT], [540, yT], [540, 125]]),
        Y.wire([[xN, yT], [xN, 109]]), Y.wire([[xN, 161], [xN, yB]]), Y.wire([[60, 135], [60, yB], [540, yB], [540, 135]]), Y.dot(xN, yT), Y.dot(xN, yB),
        Y.resistor(150, yT, true, 'R1', si(R1, 'Ω')), Y.resistor(450, yT, true, 'R2', si(R2, 'Ω')), Y.resistor(xN, 135, false, 'R3', si(R3, 'Ω'))
      );
      if (on1) dyn.append(Y.battery(60, 130, 'E₁ ' + num(E1) + ' V'));
      else dyn.append(Y.wire([[60, 120], [60, 140]], { color: 'var(--accent)', width: 4 }), svg('text', { x: 50, y: 135, 'text-anchor': 'end', text: 'kortsluttet', style: 'fill:var(--accent);font-size:12px' }));
      if (on2) dyn.append(Y.battery(540, 130, 'E₂ ' + num(E2) + ' V', { labelRight: true }));
      else dyn.append(Y.wire([[540, 120], [540, 140]], { color: 'var(--accent)', width: 4 }), svg('text', { x: 550, y: 135, text: 'kortsluttet', style: 'fill:var(--accent);font-size:12px' }));
      // Strømpiler (teknisk retning)
      const arr = (I, x1, y1, x2, y2, name) => Math.abs(I) > 1e-9 ? (I > 0 ? Y.arrow(x1, y1, x2, y2, name + ' = ' + si(Math.abs(I), 'A')) : Y.arrow(x2, y2, x1, y1, name + ' = ' + si(Math.abs(I), 'A'))) : null;
      dyn.append(arr(cur.I1, 190, yT + 18, 260, yT + 18, 'I1') || svg('g'), arr(cur.I2, 410, yT + 18, 340, yT + 18, 'I2') || svg('g'), arr(cur.I3, xN + 24, 172, xN + 24, 208, 'I3') || svg('g'));
      EV.clear(table);
      const row = (name, x, cls) => el('tr', { class: cls || '' }, [el('td', { html: name }), el('td', { text: si(x.I1, 'A') }), el('td', { text: si(x.I2, 'A') }), el('td', { text: si(x.I3, 'A') })]);
      table.appendChild(el('table', {}, [
        el('thead', {}, el('tr', {}, ['', 'I1 (fra E1)', 'I2 (fra E2)', 'I3 (ned i R3)'].map(t => el('th', { text: t })))),
        el('tbody', {}, [row('Bare E1', a, mode === 'e1' ? 'hl' : ''), row('Bare E2', b, mode === 'e2' ? 'hl' : ''), row('<b>Sum = begge</b>', c, mode === 'begge' ? 'hl' : '')])
      ]));
      const Ra = R1 + par(R2, R3), I1a = E1 / Ra, I3a = I1a * R2 / (R2 + R3);
      const Rb = R2 + par(R1, R3), I2b = E2 / Rb, I3b = I2b * R1 / (R1 + R3);
      steps.innerHTML = '<b>Bare E1</b> (E2 kortsluttet): R = R1 + R2∥R3 = ' + si(Ra, 'Ω') + ', I1 = ' + si(I1a, 'A') + ', I3′ = I1·R2/(R2 + R3) = <b>' + si(I3a, 'A') + '</b><br>' +
        '<b>Bare E2</b> (E1 kortsluttet): R = R2 + R1∥R3 = ' + si(Rb, 'Ω') + ', I2 = ' + si(I2b, 'A') + ', I3″ = I2·R1/(R1 + R3) = <b>' + si(I3b, 'A') + '</b><br>' +
        '<b>Begge:</b> I3 = I3′ + I3″ = ' + si(I3a, 'A') + ' + ' + si(I3b, 'A') + ' = <b>' + si(I3a + I3b, 'A') + '</b>';
    }
    draw();
  }

  /* ================================================================
     Figur 5: Thevenin og Norton steg for steg
     ================================================================ */
  function theveninFigure(host) {
    const f = EV.figure('Thevenin og Norton steg for steg', 'Alt til venstre for klemmene A og B kan byttes ut med én kilde og én resistans. Følg stegene, og flytt deretter R<sub>L</sub>: originalen og ekvivalenten gir alltid samme strøm.');
    let E = 24, R1 = 100, R2 = 150, R3 = 40, RL = 100, step = 0;
    const STEPS = [
      { t: 'Kretsen', d: 'Vi vil finne strømmen i lasten R<sub>L</sub>. Resten av kretsen (E, R1, R2 og R3) skal erstattes med noe enklere.' },
      { t: '1. Fjern lasten', d: 'Ta R<sub>L</sub> ut av kretsen. Nå står klemmene A og B åpne.' },
      { t: '2. Finn E<sub>th</sub>', d: 'Mål eller regn ut spenningen over de åpne klemmene. Det går ingen strøm i R3, så spenningen er den samme som over R2.' },
      { t: '3. Finn r', d: 'Bytt spenningskilden ut med sin indre resistans (her: kortslutt den). Finn resistansen sett inn fra klemmene A–B.' },
      { t: '4. Thevenin-ekvivalent', d: 'En spenningskilde E<sub>th</sub> i serie med r. Koble R<sub>L</sub> på igjen og regn I = E<sub>th</sub>/(r + R<sub>L</sub>).' },
      { t: '5. Norton-ekvivalent', d: 'Samme krets, men som en strømkilde I<sub>k</sub> = E<sub>th</sub>/r parallelt med r. Strømmen i lasten blir I = I<sub>k</sub>·r/(r + R<sub>L</sub>), som er en vanlig strømdeler.' }
    ];
    const W = 760, H = 300;
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'fig', role: 'img', 'aria-label': 'Thevenin-ekvivalent steg for steg' });
    const dyn = svg('g');
    s.appendChild(dyn);
    const stepTitle = el('h4'), stepText = el('p', { class: 'small' }), calc = el('div', { class: 'small calc' });
    const prev = el('button', { type: 'button', class: 'btn ghost', onclick: () => { step = Math.max(0, step - 1); draw(); } }, '← Forrige');
    const next = el('button', { type: 'button', class: 'btn', onclick: () => { step = Math.min(STEPS.length - 1, step + 1); draw(); } }, 'Neste steg →');
    const dots = el('div', { class: 'step-dots' });
    const cmp = { o: v(''), e: v('') };
    const ctrls = el('div', { class: 'controls' }, [
      EV.slider({ label: 'E', min: 1, max: 48, step: 1, value: E, unit: 'V', oninput: x => { E = x; draw(); } }).el,
      EV.slider({ label: 'R1', min: 10, max: 1000, log: true, value: R1, unit: 'Ω', oninput: x => { R1 = x; draw(); } }).el,
      EV.slider({ label: 'R2', min: 10, max: 1000, log: true, value: R2, unit: 'Ω', oninput: x => { R2 = x; draw(); } }).el,
      EV.slider({ label: 'R3', min: 1, max: 1000, log: true, value: R3, unit: 'Ω', oninput: x => { R3 = x; draw(); } }).el,
      EV.slider({ label: 'Last R<sub>L</sub>', min: 1, max: 2000, log: true, value: RL, unit: 'Ω', oninput: x => { RL = x; draw(); } }).el,
      el('div', { class: 'stats' }, [EV.stat('I i R<sub>L</sub>, original krets', cmp.o), EV.stat('I i R<sub>L</sub>, ekvivalent', cmp.e, 'hi')])
    ]);
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, el('div', { class: 'stepper' }, [dots, stepTitle, stepText, calc, el('div', { class: 'row' }, [prev, next])])]), ctrls]));
    host.appendChild(f);

    function draw() {
      const Eth = E * R2 / (R1 + R2), r = par(R1, R2) + R3, Ik = Eth / r;
      // Originalen løst direkte: R1 i serie med (R2 ∥ (R3 + RL))
      const Rpar = par(R2, R3 + RL), Itot = E / (R1 + Rpar), IL0 = Itot * R2 / (R2 + R3 + RL);
      const ILe = Eth / (r + RL);
      cmp.o.textContent = si(IL0, 'A'); cmp.e.textContent = si(ILe, 'A');
      EV.clear(dots);
      STEPS.forEach((st, i) => dots.appendChild(el('button', { type: 'button', class: i === step ? 'on' : '', 'aria-label': 'Steg ' + i, onclick: () => { step = i; draw(); } })));
      stepTitle.innerHTML = STEPS[step].t;
      stepText.innerHTML = STEPS[step].d;
      prev.disabled = step === 0; next.disabled = step === STEPS.length - 1;

      EV.clear(dyn);
      const yT = 50, yB = 250, xE = 50, xN = 190, xA = 330;
      const fadeL = step >= 1 && step <= 3;
      // Original krets
      dyn.append(
        Y.wire([[xE, 145], [xE, yT], [84, yT]]), Y.wire([[136, yT], [xN, yT], [234, yT]]), Y.wire([[286, yT], [xA, yT]]),
        Y.wire([[xN, yT], [xN, 124]]), Y.wire([[xN, 176], [xN, yB]]), Y.wire([[xE, 155], [xE, yB], [xA, yB]]), Y.dot(xN, yT), Y.dot(xN, yB),
        Y.resistor(110, yT, true, 'R1', si(R1, 'Ω')), Y.resistor(xN, 150, false, 'R2', si(R2, 'Ω')), Y.resistor(260, yT, true, 'R3', si(R3, 'Ω')),
        Y.terminal(xA, yT, 'A'), Y.terminal(xA, yB, 'B')
      );
      if (step === 3) dyn.append(Y.wire([[xE, 135], [xE, 160]], { color: 'var(--accent)', width: 4 }), svg('text', { x: xE + 8, y: 150, text: 'kortsluttet', style: 'fill:var(--accent);font-size:12px' }));
      else dyn.append(Y.battery(xE, 150, 'E'));
      // Last
      const lastOpacity = step === 1 ? 0.18 : fadeL ? 0 : 1;
      dyn.append(Y.wire([[xA, yT], [380, yT], [380, 124]], { opacity: lastOpacity }), Y.wire([[380, 176], [380, yB], [xA, yB]], { opacity: lastOpacity }), Y.resistor(380, 150, false, 'Rₗ', si(RL, 'Ω'), { opacity: lastOpacity }));
      if (step === 2) dyn.append(svg('g', {}, [svg('line', { x1: xA, y1: yT + 6, x2: xA, y2: 128, stroke: 'var(--accent)', 'stroke-dasharray': '4 4', 'stroke-width': 2 }), svg('line', { x1: xA, y1: 172, x2: xA, y2: yB - 6, stroke: 'var(--accent)', 'stroke-dasharray': '4 4', 'stroke-width': 2 }), svg('circle', { cx: xA, cy: 150, r: 20, fill: 'var(--surface)', stroke: 'var(--accent)', 'stroke-width': 2 }), svg('text', { x: xA, y: 156, 'text-anchor': 'middle', text: 'V', style: 'font-weight:700;fill:var(--accent)' }), svg('text', { x: xA + 26, y: 156, text: 'Eₜₕ = ' + si(Eth, 'V'), style: 'font-weight:700;fill:var(--accent)' })]));
      if (step === 3) dyn.append(svg('g', {}, [svg('line', { x1: xA, y1: yT + 6, x2: xA, y2: 128, stroke: 'var(--accent)', 'stroke-dasharray': '4 4', 'stroke-width': 2 }), svg('line', { x1: xA, y1: 172, x2: xA, y2: yB - 6, stroke: 'var(--accent)', 'stroke-dasharray': '4 4', 'stroke-width': 2 }), svg('circle', { cx: xA, cy: 150, r: 20, fill: 'var(--surface)', stroke: 'var(--accent)', 'stroke-width': 2 }), svg('text', { x: xA, y: 156, 'text-anchor': 'middle', text: 'Ω', style: 'font-weight:700;fill:var(--accent)' }), svg('text', { x: xA + 26, y: 156, text: 'r = ' + si(r, 'Ω'), style: 'font-weight:700;fill:var(--accent)' })]));

      // Ekvivalent til høyre
      const eq = svg('g', { transform: 'translate(90,0)' }); dyn.appendChild(eq);
      if (step >= 4) {
        const x0 = 450, xa = 600;
        eq.append(svg('text', { x: x0, y: 22, text: step === 4 ? 'Thevenin-ekvivalent' : 'Norton-ekvivalent', style: 'font-weight:700;fill:var(--accent)' }));
        if (step === 4) {
          eq.append(Y.wire([[x0, 145], [x0, yT], [494, yT]]), Y.wire([[546, yT], [xa, yT]]), Y.wire([[x0, 155], [x0, yB], [xa, yB]]),
            Y.battery(x0, 150, 'Eₜₕ'), svg('text', { x: x0 + 20, y: 175, text: si(Eth, 'V'), style: 'font-size:12px' }), Y.resistor(520, yT, true, 'r', si(r, 'Ω')));
        } else {
          eq.append(Y.wire([[x0, 134], [x0, yT], [xa, yT]]), Y.wire([[x0, 166], [x0, yB], [xa, yB]]), Y.wire([[525, yT], [525, 124]]), Y.wire([[525, 176], [525, yB]]),
            Y.currentSource(x0, 150, 'Iₖ'), svg('text', { x: x0 - 22, y: 172, 'text-anchor': 'end', text: si(Ik, 'A'), style: 'font-size:12px' }), Y.resistor(525, 150, false, 'r', si(r, 'Ω')), Y.dot(525, yT), Y.dot(525, yB));
        }
        eq.append(Y.terminal(xa, yT, 'A'), Y.terminal(xa, yB, 'B'), Y.wire([[xa, yT], [640, yT], [640, 124]]), Y.wire([[640, 176], [640, yB], [xa, yB]]), Y.resistor(640, 150, false, null, null));
        eq.append(svg('text', { x: 628, y: 112, 'text-anchor': 'end', text: 'Rₗ', style: 'font-size:12px;font-weight:600' }));
      }
      // Utregning per steg
      const lines = [];
      if (step >= 2) lines.push(`E<sub>th</sub> = E·R2/(R1 + R2) = ${num(E)}·${num(R2)}/(${num(R1)} + ${num(R2)}) = <b>${si(Eth, 'V')}</b>`);
      if (step >= 3) lines.push(`r = R1∥R2 + R3 = ${num(R1)}·${num(R2)}/(${num(R1)} + ${num(R2)}) + ${num(R3)} = <b>${si(r, 'Ω')}</b>`);
      if (step === 4) lines.push(`I = E<sub>th</sub>/(r + R<sub>L</sub>) = ${num(Eth, 4)}/(${num(r, 4)} + ${num(RL)}) = <b>${si(ILe, 'A')}</b>`);
      if (step === 5) lines.push(`I<sub>k</sub> = E<sub>th</sub>/r = <b>${si(Ik, 'A')}</b>`, `I = I<sub>k</sub>·r/(r + R<sub>L</sub>) = ${num(Ik, 4)}·${num(r, 4)}/(${num(r, 4)} + ${num(RL)}) = <b>${si(Ik * r / (r + RL), 'A')}</b>`);
      calc.innerHTML = lines.join('<br>');
    }
    draw();
  }

  /* ================================================================
     Labb: superposisjon og Thevenin målt
     ================================================================ */
  function labSection(host) {
    const E1 = 12, E2 = 6, R1 = 100, R2 = 220, R3 = 470, Ri = 0.001;
    const r1 = R1 + Ri, r2 = R2 + Ri;
    const node = (e1, e2) => (e1 / r1 + e2 / r2) / (1 / r1 + 1 / r2 + 1 / R3);
    const I3both = node(E1, E2) / R3, I3a = node(E1, 0) / R3, I3b = node(0, E2) / R3;
    const Eth = (E1 / r1 + E2 / r2) / (1 / r1 + 1 / r2), rth = par(r1, r2);

    host.appendChild(el('p', { html: `Kretsen har to batterier (E1 = ${E1} V og E2 = ${E2} V) og tre motstander. Du skal finne strømmen i R3 på tre måter: direkte, med superposisjon og med Thevenin. Batteriene kan slettes og byttes ut med en ledning. Motstandene er låst.` }));
    const C = EV.circuit()
      .add('battery', [1, 7], [1, 2], { E: E1, Ri }, 'E1')
      .wire([1, 2], [1, 1], [3, 1])
      .add('resistor', [3, 1], [5, 1], { R: R1, Pmax: 5, fixed: true }, 'R1')
      .wire([5, 1], [9, 1], [9, 3])
      .add('resistor', [9, 3], [9, 5], { R: R3, Pmax: 5, fixed: true }, 'R3')
      .wire([9, 5], [9, 7])
      .wire([9, 1], [13, 1])
      .add('resistor', [13, 1], [15, 1], { R: R2, Pmax: 5, fixed: true }, 'R2')
      .wire([15, 1], [17, 1], [17, 2])
      .add('battery', [17, 7], [17, 2], { E: E2, Ri }, 'E2')
      .wire([17, 7], [1, 7]);
    const h = el('div'); host.appendChild(h);
    new EV.Bench(h, {
      cols: 19, rows: 8, circuit: C.done(),
      tools: ['select', 'wire', 'battery', 'voltmeter', 'ammeter', 'ohmmeter', 'delete'],
      tasks: [
        { text: `Mål strømmen I3 gjennom R3 med <b>begge</b> batteriene i kretsen.`, hint: 'Slett to ledningsbiter over eller under R3 og sett inn amperemeteret.', check: c => c.shows('ammeter', I3both, 0.01) },
        { text: `Superposisjon: mål I3 med <b>bare E1</b>. Bytt E2 ut med en ledning.`, hint: 'Slett E2 og tegn en ledning mellom punktene der den satt. Et ideelt batteri byttes med sin indre resistans, som er nesten null.', check: c => c.shows('ammeter', I3a, 0.01) },
        { text: `Superposisjon: mål I3 med <b>bare E2</b>. Stemmer det at I3′ + I3″ = I3?`, hint: 'Bruk «Angre» eller «Tilbakestill» for å få E2 tilbake, og bytt så E1 ut med en ledning.', check: c => c.shows('ammeter', I3b, 0.01) },
        { text: `Thevenin: koble fra R3 og mål <b>tomgangsspenningen E<sub>th</sub></b> mellom toppen av R3-greinen og bunnledningen.`, hint: 'Slett en ledningsbit i R3-greinen slik at det ikke går strøm i R3. Mål så med voltmeteret fra knutepunktet øverst til bunnledningen. Begge batteriene skal være med.', check: c => c.shows('voltmeter', Eth, 0.01) },
        { text: `Thevenin: mål <b>r</b> med ohmmeteret, med R3 frakoblet og begge batteriene byttet ut med ledninger.`, hint: 'Ohmmeteret må stå mellom det samme punktet og bunnledningen. Da ser det R1 og R2 i parallell.', check: c => c.shows('ohmmeter', rth, 0.01) }
      ]
    });
    host.appendChild(EV.callout('aha', 'Sjekk at alt stemmer', `Med E<sub>th</sub> og r kan du regne I3 = E<sub>th</sub>/(r + R3). Du skal få det samme som du målte i første oppgave, og det samme som I3′ + I3″. Tre metoder, ett svar.`));
  }

  /* ================================================================
     Oppgaver
     ================================================================ */
  const R = EV.rnd;
  const GEN = [
    { id: 'klemme', title: 'Klemmespenning', gen() {
      const E = R.pick([1.5, 6, 9, 12, 24]), Ri = R.pick([0.05, 0.1, 0.2, 0.5, 1]), I = R.pick([0.5, 1, 2, 4, 5]);
      const Uk = E - I * Ri;
      return { q: `Et batteri har ems <b>${num(E)} V</b> og indre resistans <b>${si(Ri, 'Ω')}</b>. Hva er klemmespenningen når det leverer <b>${num(I)} A</b>?`,
        ask: [{ label: 'U<sub>k</sub>', unit: 'V', value: Uk }],
        solution: EV.steps([`U<sub>k</sub> = E − I·R<sub>i</sub>`, `U<sub>k</sub> = ${num(E)} − ${num(I)}·${num(Ri)} = <b>${si(Uk, 'V')}</b>`]) };
    } },
    { id: 'indre', title: 'Finn indre resistans', gen() {
      const E = R.pick([6, 9, 12, 24]), Ri = R.pick([0.05, 0.1, 0.25, 0.4, 0.8]), I = R.pick([1, 2, 3, 5]);
      const Uk = +(E - I * Ri).toFixed(3);
      return { q: `Et voltmeter viser <b>${num(E)} V</b> over et batteri uten last. Med en last som trekker <b>${num(I)} A</b>, viser det <b>${num(Uk)} V</b>. Hva er den indre resistansen?`,
        ask: [{ label: 'R<sub>i</sub>', unit: 'Ω', value: (E - Uk) / I }],
        solution: EV.steps([`Uten last er U = E = ${num(E)} V (nesten ingen strøm, så ingen spenningsfall inne i batteriet).`, `Indre spenningsfall: U<sub>i</sub> = E − U<sub>k</sub> = ${num(E - Uk, 4)} V`, `R<sub>i</sub> = U<sub>i</sub>/I = ${num(E - Uk, 4)}/${num(I)} = <b>${si((E - Uk) / I, 'Ω')}</b>`]) };
    } },
    { id: 'kortslutning', title: 'Kortslutningsstrøm', gen() {
      const E = R.pick([1.5, 12, 24, 48]), Ri = R.pick([0.005, 0.01, 0.02, 0.1, 0.3]);
      return { q: `Hvor stor blir kortslutningsstrømmen for en kilde med E = <b>${num(E)} V</b> og R<sub>i</sub> = <b>${si(Ri, 'Ω')}</b>?`,
        ask: [{ label: 'I<sub>k</sub>', unit: 'A', value: E / Ri }],
        solution: EV.steps([`Ved kortslutning er R<sub>y</sub> = 0, så bare R<sub>i</sub> begrenser strømmen.`, `I<sub>k</sub> = E/R<sub>i</sub> = ${num(E)}/${num(Ri)} = <b>${si(E / Ri, 'A')}</b>`]) };
    } },
    { id: 'helekretsen', title: 'Ohms lov for hele kretsen', gen() {
      const E = R.pick([6, 12, 24]), Ri = R.pick([0.1, 0.2, 0.5, 1]), Ry = R.e12(1, 100);
      const I = E / (Ri + Ry);
      return { q: `En kilde med E = <b>${num(E)} V</b> og R<sub>i</sub> = <b>${si(Ri, 'Ω')}</b> kobles til en last på <b>${si(Ry, 'Ω')}</b>. Finn strømmen og klemmespenningen.`,
        ask: [{ label: 'I', unit: 'A', value: I }, { label: 'U<sub>k</sub>', unit: 'V', value: I * Ry }],
        solution: EV.steps([`I = E/(R<sub>i</sub> + R<sub>y</sub>) = ${num(E)}/(${num(Ri)} + ${num(Ry)}) = <b>${si(I, 'A')}</b>`, `U<sub>k</sub> = I·R<sub>y</sub> = <b>${si(I * Ry, 'V')}</b> (eller E − I·R<sub>i</sub>)`]) };
    } },
    { id: 'serieceller', title: 'Celler i serie', gen() {
      const n = R.int(2, 8), E1 = R.pick([1.2, 1.5, 2, 3.7]), Ri1 = R.pick([0.05, 0.1, 0.2]), Ry = R.e12(2.2, 47);
      const E = n * E1, Ri = n * Ri1, I = E / (Ri + Ry);
      return { q: `${n} celler med ems <b>${num(E1)} V</b> og indre resistans <b>${si(Ri1, 'Ω')}</b> kobles i serie og belastes med <b>${si(Ry, 'Ω')}</b>. Finn samlet ems, samlet indre resistans og strømmen.`,
        ask: [{ label: 'E', unit: 'V', value: E }, { label: 'R<sub>i</sub>', unit: 'Ω', value: Ri }, { label: 'I', unit: 'A', value: I }],
        solution: EV.steps([`E = n·E<sub>1</sub> = ${n}·${num(E1)} = <b>${num(E)} V</b>`, `R<sub>i</sub> = n·R<sub>i1</sub> = ${n}·${num(Ri1)} = <b>${num(Ri)} Ω</b>`, `I = E/(R<sub>i</sub> + R<sub>y</sub>) = ${num(E)}/(${num(Ri)} + ${num(Ry)}) = <b>${si(I, 'A')}</b>`]) };
    } },
    { id: 'parceller', title: 'Celler i parallell', gen() {
      const n = R.int(2, 6), E1 = R.pick([1.5, 2, 12]), Ri1 = R.pick([0.1, 0.3, 0.6]), Ry = R.e12(0.47, 10);
      const Ri = Ri1 / n, I = E1 / (Ri + Ry);
      return { q: `${n} like celler med E = <b>${num(E1)} V</b> og R<sub>i</sub> = <b>${si(Ri1, 'Ω')}</b> kobles i parallell og belastes med <b>${si(Ry, 'Ω')}</b>. Finn samlet indre resistans og strømmen i lasten.`,
        ask: [{ label: 'R<sub>i</sub>', unit: 'Ω', value: Ri }, { label: 'I', unit: 'A', value: I }],
        solution: EV.steps([`I parallell er ems den samme: E = ${num(E1)} V`, `R<sub>i</sub> = R<sub>i1</sub>/n = ${num(Ri1)}/${n} = <b>${si(Ri, 'Ω')}</b>`, `I = ${num(E1)}/(${num(Ri, 4)} + ${num(Ry)}) = <b>${si(I, 'A')}</b>`]) };
    } },
    { id: 'sirkulasjon', title: 'Ulike batterier i parallell', gen() {
      const E1 = R.pick([12.6, 12.8, 13.0]), E2 = R.pick([11.6, 11.9, 12.1]), Ri = R.pick([0.02, 0.05, 0.1]);
      const I = (E1 - E2) / (2 * Ri);
      return { q: `Et batteri med E<sub>1</sub> = <b>${num(E1)} V</b> kobles parallelt med et med E<sub>2</sub> = <b>${num(E2)} V</b>. Begge har R<sub>i</sub> = <b>${si(Ri, 'Ω')}</b>. Hvor stor strøm går mellom dem uten last?`,
        ask: [{ label: 'I', unit: 'A', value: I }],
        solution: EV.steps([`Det er bare de indre resistansene som begrenser strømmen.`, `I = (E<sub>1</sub> − E<sub>2</sub>)/(R<sub>i1</sub> + R<sub>i2</sub>) = (${num(E1)} − ${num(E2)})/(${num(Ri)} + ${num(Ri)}) = <b>${si(I, 'A')}</b>`]) };
    } },
    { id: 'feilvendt', title: 'Feilvendt celle', gen() {
      const n = R.int(3, 8), E1 = R.pick([1.2, 1.5, 2]);
      return { q: `${n} celler på <b>${num(E1)} V</b> skal kobles i serie, men én av dem står feil vei. Hvor stor blir samlet ems?`,
        ask: [{ label: 'E', unit: 'V', value: (n - 2) * E1 }],
        solution: EV.steps([`Den feilvendte cellen bidrar ikke bare med null, den trekker fra: (n − 1)·E<sub>1</sub> − E<sub>1</sub> = (n − 2)·E<sub>1</sub>`, `E = (${n} − 2)·${num(E1)} = <b>${num((n - 2) * E1)} V</b>`]) };
    } },
    { id: 'thevenin', title: 'Thevenin', gen() {
      const E = R.pick([12, 24, 48]), R1 = R.e12(10, 470), R2 = R.e12(10, 470), RL = R.e12(10, 1000);
      const Eth = E * R2 / (R1 + R2), r = par(R1, R2), I = Eth / (r + RL);
      return { q: `En kilde på <b>${E} V</b> er koblet til en spenningsdeler med R1 = <b>${si(R1, 'Ω')}</b> (øverst) og R2 = <b>${si(R2, 'Ω')}</b>. En last R<sub>L</sub> = <b>${si(RL, 'Ω')}</b> kobles over R2. Finn E<sub>th</sub>, r og strømmen i lasten med Thevenin.`,
        ask: [{ label: 'E<sub>th</sub>', unit: 'V', value: Eth }, { label: 'r', unit: 'Ω', value: r }, { label: 'I<sub>L</sub>', unit: 'A', value: I }],
        solution: EV.steps([`Fjern lasten. E<sub>th</sub> = spenningen over R2 = ${E}·${num(R2)}/(${num(R1)} + ${num(R2)}) = <b>${si(Eth, 'V')}</b>`, `Kortslutt kilden. Sett inn fra klemmene ser du R1 og R2 i parallell: r = <b>${si(r, 'Ω')}</b>`, `I = E<sub>th</sub>/(r + R<sub>L</sub>) = ${num(Eth, 4)}/(${num(r, 4)} + ${num(RL)}) = <b>${si(I, 'A')}</b>`]) };
    } },
    { id: 'norton', title: 'Norton', gen() {
      const Ik = R.pick([0.1, 0.25, 0.5, 1, 2]), r = R.e12(10, 470), RL = R.e12(10, 470);
      const I = Ik * r / (r + RL);
      return { q: `En Norton-ekvivalent har I<sub>k</sub> = <b>${si(Ik, 'A')}</b> og r = <b>${si(r, 'Ω')}</b>. Hvor stor strøm går i en last på <b>${si(RL, 'Ω')}</b>? Hva er Thevenin-spenningen?`,
        ask: [{ label: 'I<sub>L</sub>', unit: 'A', value: I }, { label: 'E<sub>th</sub>', unit: 'V', value: Ik * r }],
        solution: EV.steps([`Strømdeler: I = I<sub>k</sub>·r/(r + R<sub>L</sub>) = ${num(Ik)}·${num(r)}/(${num(r)} + ${num(RL)}) = <b>${si(I, 'A')}</b>`, `E<sub>th</sub> = I<sub>k</sub>·r = <b>${si(Ik * r, 'V')}</b> (samme r i begge ekvivalentene)`]) };
    } },
    { id: 'superposisjon', title: 'Superposisjon', gen() {
      const E1 = R.pick([6, 12, 24]), E2 = R.pick([3, 6, 9, 12]), R1 = R.e12(10, 220), R2 = R.e12(10, 220), R3 = R.e12(22, 470);
      const Ra = R1 + par(R2, R3), I3a = E1 / Ra * R2 / (R2 + R3);
      const Rb = R2 + par(R1, R3), I3b = E2 / Rb * R1 / (R1 + R3);
      return { q: `E1 = <b>${E1} V</b> driver strøm gjennom R1 = ${si(R1, 'Ω')} inn i et knutepunkt. E2 = <b>${E2} V</b> driver strøm gjennom R2 = ${si(R2, 'Ω')} inn i det samme knutepunktet. Fra knutepunktet går R3 = ${si(R3, 'Ω')} til minus. Finn strømmen i R3 med superposisjon.`,
        ask: [{ label: 'I3′ (bare E1)', unit: 'A', value: I3a }, { label: 'I3″ (bare E2)', unit: 'A', value: I3b }, { label: 'I3', unit: 'A', value: I3a + I3b }],
        solution: EV.steps([`Bare E1: R = R1 + R2∥R3 = ${si(Ra, 'Ω')}, I1 = ${si(E1 / Ra, 'A')}, I3′ = I1·R2/(R2 + R3) = <b>${si(I3a, 'A')}</b>`, `Bare E2: R = R2 + R1∥R3 = ${si(Rb, 'Ω')}, I2 = ${si(E2 / Rb, 'A')}, I3″ = I2·R1/(R1 + R3) = <b>${si(I3b, 'A')}</b>`, `Begge strømmer går samme vei i R3: I3 = I3′ + I3″ = <b>${si(I3a + I3b, 'A')}</b>`]) };
    } }
  ];

  /* ================================================================
     Kapittelet
     ================================================================ */
  function render(main, ch) {
    EV.chapterPage(main, ch, [
      { id: 'ems', kicker: '3.1', title: 'Ems og indre resistans', render(s) {
        s.append(
          el('p', { html: 'En spenningskilde lager en spenning inni seg, den <b>elektromotoriske spenningen (ems), E</b>. Men ingen kilde er perfekt. Elektrolytten i et batteri, viklingene i en generator og ledningene inni har resistans. Den kalles <b>indre resistans, R<sub>i</sub></b>.' }),
          el('p', { html: 'Når kilden leverer strøm, faller en del av spenningen over R<sub>i</sub>. Det som er igjen på polene, er <b>klemmespenningen</b>:' }),
          EV.formula('U<sub>k</sub> = E − I · R<sub>i</sub>', 'Ohms lov for hele kretsen: I = E / (R<sub>i</sub> + R<sub>y</sub>)')
        );
        sourceFigure(s);
        s.append(
          el('ul', {}, [
            el('li', { html: '<b>Tomgang</b> (ingen last): I = 0, så U<sub>k</sub> = E. Derfor kan du måle ems med et voltmeter når batteriet ikke er belastet.' }),
            el('li', { html: '<b>Kortslutning</b> (R<sub>y</sub> = 0): bare R<sub>i</sub> begrenser strømmen, I<sub>k</sub> = E/R<sub>i</sub>. Et bilbatteri med R<sub>i</sub> ≈ 0,01 Ω kan gi over 1000 A.' })
          ]),
          EV.callout('aha', 'Den grønne linja', 'Den stiplede linja i grafen er lasten: U = I·R<sub>y</sub>. Der den krysser batterilinja, er <b>driftspunktet</b>, altså strømmen og spenningen du faktisk får. Liten last-resistans gir bratt linje og stor strøm.'),
          EV.callout('safety', 'Kortslutning av batterier', 'Kortslutningsstrømmen fra store batterier (bil, UPS, batteribanker offshore) kan smelte verktøy og gi lysbue. Bruk isolert verktøy og ta av smykker før du jobber på batterier.')
        );
      } },
      { id: 'serie-kilder', kicker: '3.2', title: 'Spenningskilder i serie og parallell', render(s) {
        s.append(
          el('p', { html: 'Ett batteri består ofte av flere <b>celler</b>. Et 12 V bilbatteri har seks celler på ca. 2,1 V i serie.' }),
          el('ul', {}, [
            el('li', { html: '<b>Serie:</b> ems og indre resistans legges sammen. E = E<sub>1</sub> + E<sub>2</sub> + …, R<sub>i</sub> = R<sub>i1</sub> + R<sub>i2</sub> + …' }),
            el('li', { html: '<b>Parallell (like celler):</b> ems er den samme som for én celle, men den indre resistansen deles på antallet: R<sub>i</sub> = R<sub>i1</sub>/n. Batteriet kan da levere mer strøm.' })
          ])
        );
        cellsFigure(s);
        unequalFigure(s);
        s.append(EV.callout('trap', 'Parallellkobling krever lik spenning', 'Celler eller batterier i parallell må ha <b>samme ems</b>. Ellers går det en strøm rundt mellom dem, selv uten last, som tapper og varmer dem.'));
      } },
      { id: 'superposisjon', kicker: '3.3', title: 'Superposisjonsteoremet', render(s) {
        s.append(
          el('p', { html: 'Når en krets har flere kilder, kan vi regne ut virkningen av <b>én kilde om gangen</b> og legge sammen resultatene. Det kalles superposisjon og virker fordi motstander er lineære.' }),
          el('ol', {}, [
            el('li', { html: 'Behold én kilde. Bytt alle de andre ut med sin indre resistans. En ideell spenningskilde blir en <b>kortslutning</b>, og en ideell strømkilde blir et <b>brudd</b>.' }),
            el('li', { html: 'Regn ut strømmene med vanlig serie-, parallell- og strømdelerregning.' }),
            el('li', { html: 'Gjenta for hver kilde.' }),
            el('li', { html: 'Legg sammen strømmene <b>med fortegn</b>. Strømmer som går motsatt vei, trekkes fra.' })
          ])
        );
        superFigure(s);
        s.append(EV.callout('trap', 'Ikke for effekt', 'Superposisjon gjelder strøm og spenning, men <b>ikke effekt</b>. Effekt er I²·R, og (I′ + I″)² er ikke det samme som I′² + I″². Regn ut total strøm først, og så effekten.'));
      } },
      { id: 'thevenin', kicker: '3.4', title: 'Thevenins og Nortons teorem', render(s) {
        s.append(
          el('p', { html: '<b>Thevenins teorem</b> sier at et hvilket som helst lineært nettverk, sett fra to klemmer, kan byttes ut med <b>én spenningskilde E<sub>th</sub> i serie med én resistans r</b>. Det er nyttig når du vil vite hva som skjer med én bestemt last, eller prøve flere laster uten å regne hele kretsen på nytt.' }),
          el('p', { html: '<b>Nortons teorem</b> er det samme, men med en <b>strømkilde I<sub>k</sub> parallelt med r</b>. De to ekvivalentene har samme r, og de henger sammen slik: I<sub>k</sub> = E<sub>th</sub>/r.' })
        );
        theveninFigure(s);
        s.append(
          el('div', { class: 'table-wrap' }, el('table', {}, [
            el('thead', {}, el('tr', {}, ['Steg', 'Thevenin', 'Norton'].map(t => el('th', { text: t })))),
            el('tbody', {}, [
              ['1', 'Fjern lasten', 'Fjern lasten'],
              ['2', 'E<sub>th</sub> = spenningen over de åpne klemmene', 'I<sub>k</sub> = strømmen når klemmene kortsluttes'],
              ['3', 'r = resistansen inn fra klemmene, kildene kortsluttet', 'Samme r'],
              ['4', 'I = E<sub>th</sub>/(r + R<sub>L</sub>)', 'I = I<sub>k</sub>·r/(r + R<sub>L</sub>)']
            ].map(r => el('tr', {}, r.map(c => el('td', { html: c })))))
          ])),
          EV.callout('note', 'Boka og formelsamlingen', 'I Norton-formelen kaller boka den indre resistansen <b>R</b>. Formelsamlingen bruker <b>r</b>. Det er samme størrelse.'),
          EV.callout('tip', 'Kobling til praksis', 'Når du måler tomgangsspenning og kortslutningsstrøm på en kilde, har du funnet Thevenin- og Norton-ekvivalenten: r = U<sub>tomgang</sub>/I<sub>k</sub>. Det er samme metode som brukes til å finne sløyfeimpedansen i et anlegg (kapittel 12).')
        );
      } },
      { id: 'labb', kicker: 'Labb', title: 'Tre metoder, ett svar', kind: 'lab', render: labSection },
      { id: 'fallgruver', kicker: 'Fallgruver', title: 'Dette går ofte galt', render(s) {
        s.appendChild(EV.traps([
          ['Klemmespenning er ikke ems', 'Under last er U<sub>k</sub> mindre enn E. Ems måler du bare ved tomgang.'],
          ['Indre resistans i serie', 'Når celler kobles i serie, legges også de indre resistansene sammen. Glem dem ikke når du regner strømmen.'],
          ['Superposisjon: hva gjør du med kilden?', 'En spenningskilde som tas ut, erstattes med en <b>kortslutning</b> (eller sin R<sub>i</sub>). Den skal ikke fjernes og stå åpen.'],
          ['Superposisjon: fortegn', 'Bidragene legges sammen med fortegn. Tegn strømretningen for hvert bidrag før du summerer.'],
          ['Thevenin: rekkefølgen', 'Fjern lasten <b>før</b> du finner E<sub>th</sub>. Spenningen skal måles over <b>åpne</b> klemmer.'],
          ['Thevenin: r', 'Når du finner r, skal kildene være kortsluttet. Se inn fra klemmene, ikke fra kilden.'],
          ['Norton', 'Samme r som Thevenin, og I<sub>k</sub> = E<sub>th</sub>/r. Lasten får strøm etter strømdelerregelen.']
        ]));
      } },
      { id: 'oppgaver', kicker: 'Øving', title: 'Regneoppgaver', render(s) {
        const q = el('div'); s.appendChild(q);
        new EV.Quiz(q, { key: 'kap3', generators: GEN });
      } },
      { id: 'formler', kicker: 'Oppsummering', title: 'Formler i kapittel 3', render(s) {
        s.append(EV.formulaTable([
          ['Klemmespenning', 'U<sub>k</sub> = E − I·R<sub>i</sub> = I·R<sub>y</sub>', 'V'],
          ['Indre spenningsfall', 'U<sub>i</sub> = I·R<sub>i</sub>', 'V'],
          ['Ohms lov, hele kretsen', 'I = E/(R<sub>i</sub> + R<sub>y</sub>)', 'A'],
          ['Kortslutningsstrøm', 'I<sub>k</sub> = E/R<sub>i</sub>', 'A'],
          ['Celler i serie', 'E = E<sub>1</sub> + E<sub>2</sub> + …,  R<sub>i</sub> = R<sub>i1</sub> + R<sub>i2</sub> + …', 'V, Ω'],
          ['n like celler i parallell', 'E = E<sub>1</sub>,  R<sub>i</sub> = R<sub>i1</sub>/n', 'V, Ω'],
          ['Sirkulasjonsstrøm', 'I = (E<sub>1</sub> − E<sub>2</sub>)/(R<sub>i1</sub> + R<sub>i2</sub>)', 'A'],
          ['Thevenin', 'I = E<sub>th</sub>/(r + R<sub>L</sub>)', 'A'],
          ['Norton', 'I = I<sub>k</sub>·r/(r + R<sub>L</sub>)', 'A'],
          ['Thevenin ↔ Norton', 'I<sub>k</sub> = E<sub>th</sub>/r,  E<sub>th</sub> = I<sub>k</sub>·r', '–']
        ]));
      } }
    ]);
  }

  EV.registerChapter('kap3', {
    generators: GEN,
    lead: 'Ekte spenningskilder har indre resistans, og mange kretser har flere kilder. Her lærer du verktøyene som gjør slike kretser enkle: superposisjon, Thevenin og Norton.',
    question: 'Hvorfor synker spenningen på bilbatteriet når du starter motoren, og hvordan kan en hel krets byttes ut med bare én kilde og én motstand?',
    render
  });
})(window.EV);
