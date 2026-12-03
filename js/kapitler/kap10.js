/* Kapittel 10 – Trefasede vekselstrømskretser */
(function (EV) {
  'use strict';
  const el = EV.el, svg = EV.svg, num = EV.num, si = EV.si, Y = EV.sym, T = Y.text, C = EV.cx;
  const v = t => el('span', { class: 'v', text: t });
  const S3 = Math.sqrt(3), RAD = Math.PI / 180;
  // Lederfarger: L1 brun, L2 sort (her: tekstfarge), L3 grå, N blå
  const COL = ['#b0703c', 'var(--ink)', '#8a8f98'], NCOL = '#3b82f6';

  /** Tegner fire samleskinner (L1, L2, L3, N) og en last i stjerne eller trekant. */
  function drawNet(g, mode, o) {
    o = o || {};
    const ys = [40, 100, 160], yN = 215, end = mode === 'stjerne' ? 360 : 400;
    ['L1', 'L2', 'L3'].forEach((n, i) => g.append(T(48, ys[i] + 5, n, 'font-weight:700;fill:' + COL[i], 'end'), Y.wire([[56, ys[i]], [mode === 'stjerne' ? 200 : end, ys[i]]], { color: COL[i] })));
    if (o.showN !== false) g.append(T(48, yN + 5, 'N', 'font-weight:700;fill:' + NCOL, 'end'));
    const op = i => (o.on && !o.on[i]) ? 0.2 : 1, lab = i => (o.labels ? o.labels[i] : null);
    if (mode === 'stjerne') {
      ys.forEach((y, i) => g.append(Y.wire([[200, y], [254, y]], { opacity: op(i) }), Y.resistor(280, y, true, lab(i) ? lab(i)[0] : 'Z', lab(i) ? lab(i)[1] : null, { opacity: op(i) }), Y.wire([[306, y], [360, y]], { opacity: op(i) })));
      g.append(Y.wire([[360, 40], [360, 160]]), Y.dot(360, 100), T(368, 104, 'stjernepunkt', 'font-size:11px;fill:var(--muted)'));
      if (o.showN !== false && !o.sw) g.append(Y.wire([[360, 160], [360, yN], [56, yN]], { color: NCOL }));
      if (o.showN !== false && o.sw) {
        const nOn = o.nOn !== false;
        g.append(Y.wire([[360, 160], [360, yN], [326, yN]], { color: NCOL }), Y.wire([[56, yN], [290, yN]], { color: NCOL }), Y.dot(290, yN), Y.dot(326, yN),
          svg('line', { x1: 290, y1: yN, x2: nOn ? 326 : 322, y2: nOn ? yN : yN - 16, stroke: NCOL, 'stroke-width': 2.5 }));
        if (!nOn) g.append(T(308, yN + 18, 'N brutt', 'font-size:11px;font-weight:700;fill:var(--hot)', 'middle'));
      }
    } else {
      g.append(Y.wire([[240, 40], [240, 44]]), Y.resistor(240, 70, false, 'Z₁₂', null), Y.wire([[240, 96], [240, 100]]), Y.dot(240, 40), Y.dot(240, 100),
        Y.wire([[310, 100], [310, 104]]), Y.resistor(310, 130, false, 'Z₂₃', null), Y.wire([[310, 156], [310, 160]]), Y.dot(310, 100), Y.dot(310, 160),
        Y.wire([[380, 40], [380, 74]]), Y.resistor(380, 100, false, 'Z₃₁', null), Y.wire([[380, 126], [380, 160]]), Y.dot(380, 40), Y.dot(380, 160));
    }
  }

  /* ================================================================
     Figur 1: tre faser
     ================================================================ */
  function waveFigure(host) {
    const f = EV.figure('Tre spenninger, 120° forskjøvet', 'En trefasegenerator har tre viklinger plassert 120° fra hverandre. De gir tre like store sinusspenninger som er forskjøvet en tredjedels periode. Summen av de tre er <b>null</b> i hvert eneste øyeblikk.');
    let a = 60, playing = false;
    const Uh = 325;
    const s = svg('svg', { viewBox: '0 0 600 260', class: 'fig', role: 'img', 'aria-label': 'Tre faseforskjøvne sinuskurver og roterende visere' });
    const g = svg('g'); s.appendChild(g);
    const outs = [v(''), v(''), v(''), v('')];
    const aS = EV.slider({ label: 'Vinkel α (tid)', min: 0, max: 360, step: 1, value: a, unit: '°', oninput: x => { a = x; draw(); } });
    const play = el('button', { type: 'button', class: 'btn', onclick: () => { playing = !playing; play.textContent = playing ? 'Pause' : 'Spill av'; } }, 'Spill av');
    const ctrls = el('div', { class: 'controls' }, [aS.el, el('div', { class: 'row' }, [play]),
      el('div', { class: 'stats' }, [EV.stat('u<sub>1</sub> (L1)', outs[0]), EV.stat('u<sub>2</sub> (L2)', outs[1]), EV.stat('u<sub>3</sub> (L3)', outs[2]), EV.stat('u<sub>1</sub> + u<sub>2</sub> + u<sub>3</sub>', outs[3], 'hi')])]);
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s]), ctrls]));
    host.appendChild(f);
    EV.animate(s, dt => { if (!playing) return; a = (a + dt * 60) % 360; aS.set(a, true); draw(); });
    function draw() {
      EV.clear(g);
      const { fx, fy } = EV.plot(g, { x0: 40, y0: 230, w: 360, h: 200, xs: [0, 360], ys: [-1.15, 1.15], curves: [0, 1, 2].map(k => ({ fn: x => Math.sin((x - 120 * k) * RAD), color: COL[k] })) });
      [90, 180, 270, 360].forEach(x => g.appendChild(T(fx(x), fy(0) + 16, x + '°', 'font-size:10px', 'middle')));
      g.append(T(36, fy(1) + 4, '+325', 'font-size:10px', 'end'), T(36, fy(-1) + 4, '−325', 'font-size:10px', 'end'),
        svg('line', { x1: fx(a), y1: fy(1.15), x2: fx(a), y2: fy(-1.15), stroke: 'var(--muted)', 'stroke-dasharray': '3 3' }));
      const cx = 510, cy = fy(0), r = 70;
      g.append(svg('circle', { cx, cy, r, fill: 'none', stroke: 'var(--line)', 'stroke-dasharray': '3 4' }));
      let sum = 0;
      [0, 1, 2].forEach(k => {
        const ang = (a - 120 * k) * RAD, u0 = Uh * Math.sin(ang), u = Math.abs(u0) < 1e-6 ? 0 : u0; sum += u;
        outs[k].textContent = num(u, 3) + ' V';
        g.append(Y.arrow(cx, cy, cx + r * Math.cos(ang), cy - r * Math.sin(ang), null, COL[k]), T(cx + (r + 14) * Math.cos(ang), cy - (r + 14) * Math.sin(ang) + 4, 'U' + (k + 1), 'font-size:12px;font-weight:700;fill:' + COL[k], 'middle'),
          svg('circle', { cx: fx(a), cy: fy(u / Uh), r: 4.5, fill: COL[k] }),
          svg('line', { x1: cx + r * Math.cos(ang), y1: cy - r * Math.sin(ang), x2: fx(360), y2: cy - r * Math.sin(ang), stroke: COL[k], 'stroke-dasharray': '1 4', opacity: 0.6 }));
      });
      outs[3].textContent = num(Math.abs(sum) < 1e-6 ? 0 : sum, 3) + ' V';
    }
    draw();
  }

  /* ================================================================
     Figur 2: √3 – linjespenning fra fasespenninger
     ================================================================ */
  function sqrt3Figure(host) {
    const f = EV.figure('Hvorfor √3?', 'Linjespenningen U<sub>12</sub> er forskjellen mellom to fasespenninger: U<sub>12</sub> = U<sub>1</sub> − U<sub>2</sub>. Fordi de står 120° fra hverandre, blir forskjellen √3 ganger så lang som én fasespenning.');
    let Uf = 230, all = false;
    const s = svg('svg', { viewBox: '0 0 600 280', class: 'fig', role: 'img', 'aria-label': 'Viserdiagram med fase- og linjespenninger' });
    const g = svg('g'); s.appendChild(g);
    const outs = { UL: v('') };
    const ctrls = el('div', { class: 'controls' }, [
      EV.slider({ label: 'Fasespenning U<sub>f</sub>', min: 100, max: 400, step: 1, value: Uf, unit: 'V', oninput: x => { Uf = x; draw(); } }).el,
      el('label', { class: 'small' }, [el('input', { type: 'checkbox', onchange: e => { all = e.target.checked; draw(); } }), ' Vis alle tre linjespenningene']),
      el('div', { class: 'stats' }, [EV.stat('U<sub>L</sub> = √3 · U<sub>f</sub>', outs.UL, 'hi')])
    ]);
    const calc = el('p', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      EV.clear(g);
      const cx = 260, cy = 160, k = 100 / 230 * 0.95;
      const P = [90, -30, 210].map(d => [cx + Uf * k * Math.cos(d * RAD), cy - Uf * k * Math.sin(d * RAD)]);
      P.forEach((p, i) => g.append(Y.arrow(cx, cy, p[0], p[1], null, COL[i]), T(p[0] + (i === 2 ? -10 : 10), p[1] + (i === 0 ? -6 : 14), 'U' + (i + 1), 'font-weight:700;fill:' + COL[i], i === 2 ? 'end' : null)));
      const pairs = all ? [[1, 0, 'U₁₂'], [2, 1, 'U₂₃'], [0, 2, 'U₃₁']] : [[1, 0, 'U₁₂']];
      pairs.forEach(([from, to, lb]) => {
        const a = P[from], b = P[to];
        g.append(Y.arrow(a[0], a[1], b[0], b[1], null, 'var(--accent)'), T((a[0] + b[0]) / 2 + 10, (a[1] + b[1]) / 2, lb, 'font-weight:700;fill:var(--accent)'));
      });
      if (!all) {
        // hjelpelinje: halve linjespenningen = Uf · cos 30°
        const m = [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2];
        g.append(svg('line', { x1: cx, y1: cy, x2: m[0], y2: m[1], stroke: 'var(--muted)', 'stroke-dasharray': '3 3' }),
          T(cx + 22, cy - 22, '30°', 'font-size:11px;fill:var(--muted)'));
      }
      const UL = S3 * Uf;
      outs.UL.textContent = num(UL, 3) + ' V';
      calc.innerHTML = `Halve linjespenningen er U<sub>f</sub>·cos 30° = U<sub>f</sub>·(√3/2). Hele linjespenningen blir U<sub>L</sub> = 2·U<sub>f</sub>·(√3/2) = √3·U<sub>f</sub> = √3·${num(Uf)} = <b>${num(UL, 3)} V</b>.`;
    }
    draw();
  }

  /* ================================================================
     Figur 3: stjerne og trekant
     ================================================================ */
  function starDeltaFigure(host) {
    const f = EV.figure('Stjerne- og trekantkobling', 'Tre like laster (impedans Z per fase) kan kobles i stjerne eller trekant. Sammenlign hva fasen får av spenning og strøm, og hvor stor effekt lasten tar.');
    let mode = 'stjerne', UL = 400, Z = 40, cos = 1;
    const s = svg('svg', { viewBox: '0 0 460 240', class: 'fig', role: 'img', 'aria-label': 'Last i stjerne eller trekant' });
    const g = svg('g'); s.appendChild(g);
    const outs = { Uf: v(''), If: v(''), IL: v(''), P: v(''), S: v('') };
    const ctrls = el('div', { class: 'controls' }, [
      EV.segmented([{ value: 'stjerne', label: 'Stjerne (Y)' }, { value: 'trekant', label: 'Trekant (Δ)' }], mode, x => { mode = x; draw(); }),
      EV.segmented([{ value: 230, label: '230 V' }, { value: 400, label: '400 V' }, { value: 690, label: '690 V' }], UL, x => { UL = +x; draw(); }),
      EV.slider({ label: 'Impedans Z per fase', min: 5, max: 200, step: 1, value: Z, unit: 'Ω', oninput: x => { Z = x; draw(); } }).el,
      EV.slider({ label: 'cos φ for lasten', min: 0.5, max: 1, step: 0.01, value: cos, fmt: x => num(x, 3), oninput: x => { cos = x; draw(); } }).el,
      el('div', { class: 'stats' }, [EV.stat('Fasespenning U<sub>f</sub>', outs.Uf), EV.stat('Fasestrøm I<sub>f</sub>', outs.If), EV.stat('Linjestrøm I<sub>L</sub>', outs.IL, 'hi'), EV.stat('P = √3·U<sub>L</sub>·I<sub>L</sub>·cos φ', outs.P, 'hi'), EV.stat('S = √3·U<sub>L</sub>·I<sub>L</sub>', outs.S)])
    ]);
    const calc = el('div', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      const Y_ = mode === 'stjerne', Uf = Y_ ? UL / S3 : UL, If = Uf / Z, IL = Y_ ? If : S3 * If, P = S3 * UL * IL * cos;
      outs.Uf.textContent = num(Uf, 3) + ' V'; outs.If.textContent = si(If, 'A'); outs.IL.textContent = si(IL, 'A'); outs.P.textContent = si(P, 'W'); outs.S.textContent = si(S3 * UL * IL, 'VA');
      EV.clear(g);
      drawNet(g, mode, { showN: Y_, nOn: true });
      g.append(Y.arrow(80, 28, 150, 28, null, 'var(--hot)'), T(160, 32, 'Linjestrøm ' + si(IL, 'A'), 'font-size:12px;font-weight:700;fill:var(--hot)'));
      if (Y_) g.append(T(280, 66, 'fasespenning ' + num(Uf, 3) + ' V', 'font-size:11px;fill:var(--muted)', 'middle'));
      else g.append(Y.arrow(226, 50, 226, 90, null, 'var(--accent)'), T(222, 120, 'fasestrøm ' + si(If, 'A'), 'font-size:11px;font-weight:700;fill:var(--accent)', 'end'));
      const other = Y_ ? 3 * UL * UL / Z * cos : UL * UL / Z * cos;
      calc.innerHTML = EV.steps(Y_ ? [
        `Stjerne: U<sub>f</sub> = U<sub>L</sub>/√3 = ${num(UL)}/√3 = ${num(Uf, 4)} V`,
        `I<sub>f</sub> = U<sub>f</sub>/Z = ${num(If, 4)} A, og I<sub>L</sub> = I<sub>f</sub>`,
        `P = √3·${num(UL)}·${num(IL, 4)}·${num(cos, 3)} = <b>${si(P, 'W')}</b>. I trekant ville den samme lasten tatt <b>${si(other, 'W')}</b>, altså 3 ganger mer.`
      ] : [
        `Trekant: U<sub>f</sub> = U<sub>L</sub> = ${num(UL)} V`,
        `I<sub>f</sub> = U<sub>f</sub>/Z = ${num(If, 4)} A, og I<sub>L</sub> = √3·I<sub>f</sub> = ${num(IL, 4)} A`,
        `P = √3·${num(UL)}·${num(IL, 4)}·${num(cos, 3)} = <b>${si(P, 'W')}</b>. I stjerne ville den samme lasten tatt <b>${si(other, 'W')}</b>, altså en tredjedel.`
      ]);
    }
    draw();
  }

  /* ================================================================
     Labb: usymmetrisk last og brudd i nøytrallederen
     ================================================================ */
  function labSection(host) {
    host.appendChild(el('p', { html: 'Tre ovner er koblet i stjerne på et 400/230 V TN-nett. Hver ovn er laget for 230 V. Still effekten på hver fase, og se hva som skjer med strømmen i N. Prøv så å <b>bryte nøytrallederen</b>.' }));
    const P = [2000, 1000, 500];
    let nOn = true;
    const E = [90, -30, 210].map(d => C.polar(230, d * RAD));
    const f = EV.figure('Trefasetavla', null);
    const s = svg('svg', { viewBox: '0 0 640 250', class: 'fig', role: 'img', 'aria-label': 'Usymmetrisk stjernelast med nøytralleder' });
    const g = svg('g'); s.appendChild(g);
    const outs = { U: [v(''), v(''), v('')], I: [v(''), v(''), v('')], IN: v(''), UN: v('') };
    const sl = [0, 1, 2].map(i => EV.slider({ label: 'Ovn på L' + (i + 1), min: 0, max: 3000, step: 250, value: P[i], unit: 'W', oninput: x => { P[i] = x; update(); } }));
    const ctrls = el('div', { class: 'controls' }, [
      ...sl.map(x => x.el),
      EV.segmented([{ value: 'on', label: 'N tilkoblet' }, { value: 'off', label: 'N brutt' }], 'on', x => { nOn = x === 'on'; update(); }),
      el('div', { class: 'stats' }, [EV.stat('U over ovn 1', outs.U[0]), EV.stat('U over ovn 2', outs.U[1]), EV.stat('U over ovn 3', outs.U[2]), EV.stat('I<sub>1</sub>', outs.I[0]), EV.stat('I<sub>2</sub>', outs.I[1]), EV.stat('I<sub>3</sub>', outs.I[2]), EV.stat('Strøm i N', outs.IN, 'hi'), EV.stat('Forskyvning av stjernepunktet', outs.UN)])
    ]);
    const note = el('p', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, note]), ctrls]));
    host.appendChild(f);
    const tasks = EV.taskList([
      { text: 'Gjør lasten <b>symmetrisk</b> (like stor effekt på alle tre faser) med N tilkoblet. Hva blir strømmen i N?', hint: 'Still alle tre ovnene på samme effekt. Strømmene er like store og 120° forskjøvet, så summen blir null.', check: st => st.sym && st.nOn && st.IN < 0.05 },
      { text: 'Bruk bare <b>én</b> ovn, med N tilkoblet. Hvor stor blir strømmen i N?', hint: 'Sett to av ovnene til 0 W. Hele strømmen går da tilbake i N.', check: st => st.nOn && st.count === 1 },
      { text: '<b>Bryt N</b> med usymmetrisk last, og få spenningen over én ovn opp i <b>over 253 V</b> (230 V + 10 %).', hint: 'Velg N brutt. Gi én fase stor effekt og en annen liten effekt. Ovnen med minst effekt (størst resistans) får mest spenning.', check: st => !st.nOn && st.Umax > 253 },
      { text: 'Bryt N med <b>symmetrisk</b> last. Hva skjer med spenningene?', hint: 'Med lik last på alle faser ligger stjernepunktet fortsatt i midten. Ingenting skjer, fordi det ikke gikk strøm i N.', check: st => !st.nOn && st.sym }
    ], 'Oppgaver i labben');
    host.appendChild(tasks.el);
    function update() {
      const Yv = P.map(p => p / (230 * 230));
      const sumY = Yv.reduce((a, b) => a + b, 0);
      let VN = C.c(0, 0);
      if (!nOn && sumY > 0) VN = C.scale(E.reduce((acc, e, i) => C.add(acc, C.scale(e, Yv[i])), C.c(0, 0)), 1 / sumY);
      const U = E.map(e => C.sub(e, VN)), I = U.map((u, i) => C.scale(u, Yv[i]));
      const IN = nOn ? C.abs(I.reduce((a, b) => C.add(a, b), C.c(0, 0))) : 0;
      U.forEach((u, i) => { outs.U[i].textContent = P[i] ? num(C.abs(u), 3) + ' V' : '–'; outs.I[i].textContent = si(C.abs(I[i]), 'A'); });
      outs.IN.textContent = nOn ? (IN < 1e-6 ? '0 A' : si(IN, 'A')) : '0 A (brutt)'; outs.UN.textContent = C.abs(VN) < 1e-6 ? '0 V' : num(C.abs(VN), 3) + ' V';
      const loaded = P.filter(p => p > 0);
      const st = { nOn, IN, count: loaded.length, sym: loaded.length === 3 && P[0] === P[1] && P[1] === P[2], Umax: Math.max(...U.map((u, i) => P[i] ? C.abs(u) : 0)) };
      EV.clear(g);
      drawNet(g, 'stjerne', { sw: true, nOn, on: P.map(p => p > 0), labels: P.map(p => [p + ' W', null]) });
      [40, 100, 160].forEach((y, i) => { if (P[i]) { const uu = C.abs(U[i]); g.append(T(333, y - 7, num(uu, 3) + ' V', 'font-size:12px;font-weight:700;fill:' + (uu > 253 ? 'var(--hot)' : uu < 207 ? 'var(--accent)' : 'var(--good)'), 'middle')); } });
      g.append(T(160, 232, nOn ? 'strøm i N: ' + si(IN, 'A') : '', 'font-size:12px;font-weight:700;fill:' + NCOL, 'middle'));
      // Viserdiagram: nettets fasespenninger (tynne) og spenningen over ovnene
      const cx = 540, cy = 120, k = 75 / 230;
      g.append(T(cx, 18, 'Spenningsvisere', 'font-size:12px;font-weight:600', 'middle'));
      E.forEach((e, i) => g.append(svg('line', { x1: cx, y1: cy, x2: cx + e.re * k, y2: cy - e.im * k, stroke: COL[i], 'stroke-width': 1, 'stroke-dasharray': '3 3' })));
      const sx = cx + VN.re * k, sy = cy - VN.im * k;
      U.forEach((u, i) => { if (P[i]) g.append(Y.arrow(sx, sy, sx + u.re * k, sy - u.im * k, null, COL[i])); });
      g.append(svg('circle', { cx: sx, cy: sy, r: 4.5, fill: 'var(--hot)' }), svg('circle', { cx, cy, r: 3, fill: NCOL }));
      if (!nOn && C.abs(VN) > 2) g.append(T(sx + 8, sy + 16, 'stjernepunktet', 'font-size:10px;fill:var(--hot)'));
      note.innerHTML = nOn
        ? (st.sym ? 'Symmetrisk last: strømmene opphever hverandre i N.' : 'N fører tilbake differansen mellom fasestrømmene. Spenningen over hver ovn er 230 V uansett last.')
        : (st.sym ? 'N er brutt, men lasten er symmetrisk. Stjernepunktet ligger fortsatt i midten.' : '<b>N er brutt.</b> Stjernepunktet flytter seg mot fasen med størst last. Fasen med minst last får for høy spenning, og utstyr kan bli ødelagt. Derfor skal N aldri sikres eller brytes alene i et TN-anlegg.');
      tasks.update(st);
    }
    update();
  }

  /* ================================================================
     Oppgaver
     ================================================================ */
  const R = EV.rnd;
  const GEN = [
    { id: 'stjerne', title: 'Stjernekobling', gen() {
      const UL = R.pick([230, 400, 690]), Z = R.pick([20, 23, 40, 46, 100]);
      const Uf = UL / S3, I = Uf / Z;
      return { q: `Tre like laster på <b>${Z} Ω</b> er koblet i <b>stjerne</b> på et nett med linjespenning <b>${UL} V</b>. Finn fasespenningen og linjestrømmen.`,
        ask: [{ label: 'U<sub>f</sub>', unit: 'V', value: Uf }, { label: 'I<sub>L</sub>', unit: 'A', value: I }],
        solution: EV.steps([`U<sub>f</sub> = U<sub>L</sub>/√3 = ${UL}/1,732 = <b>${num(Uf, 4)} V</b>`, `I<sub>f</sub> = U<sub>f</sub>/Z = ${num(Uf, 4)}/${Z} = ${num(I, 4)} A`, `I stjerne er I<sub>L</sub> = I<sub>f</sub> = <b>${num(I, 4)} A</b>`]) };
    } },
    { id: 'trekant', title: 'Trekantkobling', gen() {
      const UL = R.pick([230, 400]), Z = R.pick([20, 40, 50, 80]);
      const If = UL / Z, IL = S3 * If;
      return { q: `Tre like laster på <b>${Z} Ω</b> er koblet i <b>trekant</b> på <b>${UL} V</b>. Finn fasestrømmen og linjestrømmen.`,
        ask: [{ label: 'I<sub>f</sub>', unit: 'A', value: If }, { label: 'I<sub>L</sub>', unit: 'A', value: IL }],
        solution: EV.steps([`I trekant er U<sub>f</sub> = U<sub>L</sub> = ${UL} V`, `I<sub>f</sub> = U<sub>f</sub>/Z = <b>${num(If, 4)} A</b>`, `I<sub>L</sub> = √3·I<sub>f</sub> = <b>${num(IL, 4)} A</b>`]) };
    } },
    { id: 'p3', title: 'Trefaseeffekt', gen() {
      const U = R.pick([230, 400]), I = R.pick([8, 10, 16, 25, 32]), c = R.pick([0.8, 0.85, 0.9]);
      const S = S3 * U * I, P = S * c, Q = S * Math.sqrt(1 - c * c);
      return { q: `En trefaselast på <b>${U} V</b> trekker <b>${I} A</b> med cos φ = <b>${num(c)}</b>. Finn S, P og Q.`,
        ask: [{ label: 'S', unit: 'VA', value: S }, { label: 'P', unit: 'W', value: P }, { label: 'Q', unit: 'VAr', value: Q }],
        solution: EV.steps([`S = √3·U·I = √3·${U}·${I} = <b>${num(S, 4)} VA</b>`, `P = S·cos φ = <b>${num(P, 4)} W</b>`, `Q = S·sin φ = <b>${num(Q, 4)} VAr</b>`]) };
    } },
    { id: 'imotor', title: 'Motorstrøm', gen() {
      const Pn = R.pick([2200, 4000, 5500, 7500, 11000]), eta = R.pick([0.84, 0.86, 0.88, 0.9]), c = R.pick([0.8, 0.82, 0.85, 0.86]), U = 400;
      const P1 = Pn / eta, I = P1 / (S3 * U * c);
      return { q: `En trefasemotor på <b>${num(Pn / 1000)} kW</b> (avgitt effekt) har η = <b>${num(eta)}</b> og cos φ = <b>${num(c)}</b> på <b>400 V</b>. Hvor stor er tilført effekt og strømmen?`,
        ask: [{ label: 'P<sub>tilført</sub>', unit: 'W', value: P1 }, { label: 'I', unit: 'A', value: I }],
        solution: EV.steps([`P<sub>tilført</sub> = P<sub>avgitt</sub>/η = ${num(Pn)}/${num(eta)} = <b>${num(P1, 4)} W</b>`, `I = P<sub>tilført</sub>/(√3·U·cos φ) = ${num(P1, 4)}/(1,732·400·${num(c)}) = <b>${num(I, 4)} A</b>`, 'Merkeskiltets effekt er alltid den <b>avgitte</b> (mekaniske) effekten.']) };
    } },
    { id: 'ydelta', title: 'Stjerne mot trekant', gen() {
      const Rr = R.pick([23, 40, 53, 80]), U = 400;
      const PY = U * U / Rr, PD = 3 * U * U / Rr;
      return { q: `Tre varmeelementer på <b>${Rr} Ω</b> kobles til <b>400 V</b>. Hvor stor er effekten i stjerne og i trekant?`,
        ask: [{ label: 'P<sub>Y</sub>', unit: 'W', value: PY }, { label: 'P<sub>Δ</sub>', unit: 'W', value: PD }],
        solution: EV.steps([`Stjerne: hvert element får 400/√3 = 230,9 V. P<sub>Y</sub> = 3·U<sub>f</sub>²/R = U<sub>L</sub>²/R = <b>${num(PY, 4)} W</b>`, `Trekant: hvert element får 400 V. P<sub>Δ</sub> = 3·U<sub>L</sub>²/R = <b>${num(PD, 4)} W</b>`, 'Trekant gir 3 ganger så stor effekt som stjerne.']) };
    } },
    { id: 'noytral', title: 'Strøm i nøytrallederen', gen() {
      const I1 = R.pick([6, 8, 10, 12]), I2 = R.pick([2, 4, 6]), I3 = R.pick([0, 3, 5]);
      const IN = Math.sqrt(I1 * I1 + I2 * I2 + I3 * I3 - I1 * I2 - I2 * I3 - I3 * I1);
      return { q: `En stjernelast med bare resistanser trekker <b>I<sub>1</sub> = ${I1} A</b>, <b>I<sub>2</sub> = ${I2} A</b> og <b>I<sub>3</sub> = ${I3} A</b>. Hvor stor er strømmen i N?`,
        ask: [{ label: 'I<sub>N</sub>', unit: 'A', value: IN }],
        solution: EV.steps([`Strømmene er i fase med hver sin fasespenning, altså 120° forskjøvet. De summeres som visere.`, `For rent resistiv last: I<sub>N</sub> = √(I<sub>1</sub>² + I<sub>2</sub>² + I<sub>3</sub>² − I<sub>1</sub>I<sub>2</sub> − I<sub>2</sub>I<sub>3</sub> − I<sub>3</sub>I<sub>1</sub>)`, `I<sub>N</sub> = √(${I1 * I1} + ${I2 * I2} + ${I3 * I3} − ${I1 * I2} − ${I2 * I3} − ${I3 * I1}) = <b>${num(IN, 4)} A</b>`]) };
    } },
    { id: 'ystart', title: 'Stjerne-trekantstart', gen() {
      const ID = R.pick([60, 90, 120, 150]), M = R.pick([60, 80, 100]);
      return { q: `En motor trekker <b>${ID} A</b> i startøyeblikket når den kobles direkte i trekant, og gir <b>${M} Nm</b> startmoment. Hvor stor blir startstrømmen og startmomentet med stjerne-trekantstart?`,
        ask: [{ label: 'I<sub>start,Y</sub>', unit: 'A', value: ID / 3 }, { label: 'M<sub>start,Y</sub>', unit: 'Nm', value: M / 3 }],
        solution: EV.steps(['I stjerne får hver vikling U/√3. Viklingsstrømmen blir 1/√3, og linjestrømmen faller med enda en faktor √3 fordi I<sub>L</sub> = I<sub>f</sub> i stjerne.', `I<sub>Y</sub> = I<sub>Δ</sub>/3 = <b>${num(ID / 3, 4)} A</b>`, `Momentet følger U², så også det blir en tredjedel: <b>${num(M / 3, 4)} Nm</b>`]) };
    } },
    { id: 'varmer', title: 'Varmeelement i trekant', gen() {
      const P = R.pick([3000, 4500, 6000, 9000]), U = R.pick([230, 400]);
      const Rr = 3 * U * U / P;
      return { q: `En varmtvannsbereder på <b>${num(P)} W</b> har tre like elementer i <b>trekant</b> på <b>${U} V</b>. Hvor stor er resistansen i hvert element, og hvor stor er linjestrømmen?`,
        ask: [{ label: 'R', unit: 'Ω', value: Rr }, { label: 'I<sub>L</sub>', unit: 'A', value: P / (S3 * U) }],
        solution: EV.steps([`Hvert element tar P/3 = ${num(P / 3)} W ved ${U} V`, `R = U²/(P/3) = ${U}²/${num(P / 3)} = <b>${num(Rr, 4)} Ω</b>`, `I<sub>L</sub> = P/(√3·U) = <b>${num(P / (S3 * U), 4)} A</b>`]) };
    } },
    { id: 'toppverdi', title: 'Fase- og linjespenning', gen() {
      const Uf = R.pick([127, 230, 400]);
      const UL = S3 * Uf;
      return { q: `Fasespenningen i et stjernekoblet nett er <b>${Uf} V</b>. Hva er linjespenningen, og hva er toppverdien av linjespenningen?`,
        ask: [{ label: 'U<sub>L</sub>', unit: 'V', value: UL }, { label: 'Û<sub>L</sub>', unit: 'V', value: UL * Math.SQRT2 }],
        solution: EV.steps([`U<sub>L</sub> = √3·U<sub>f</sub> = <b>${num(UL, 4)} V</b>`, `Û<sub>L</sub> = √2·U<sub>L</sub> = <b>${num(UL * Math.SQRT2, 4)} V</b>. Isolasjon og komponenter må tåle toppverdien.`]) };
    } },
    { id: 'fasevis', title: 'Effekt per fase', gen() {
      const Pf = R.pick([1000, 1500, 2000, 3000]), c = R.pick([0.8, 0.9, 1]);
      const I = Pf / (230 * c);
      return { q: `Tre like laster på <b>${num(Pf)} W</b> hver, med cos φ = <b>${num(c)}</b>, er koblet i stjerne på 400/230 V. Hva er samlet effekt og linjestrømmen?`,
        ask: [{ label: 'P', unit: 'W', value: 3 * Pf }, { label: 'I<sub>L</sub>', unit: 'A', value: I }],
        solution: EV.steps([`P = 3·P<sub>f</sub> = <b>${num(3 * Pf)} W</b>`, `I<sub>L</sub> = I<sub>f</sub> = P<sub>f</sub>/(U<sub>f</sub>·cos φ) = ${num(Pf)}/(230·${num(c)}) = <b>${num(I, 4)} A</b>`, `Kontroll: P = √3·400·${num(I, 4)}·${num(c)} = ${num(S3 * 400 * I * c, 4)} W (400 V er avrundet fra √3·230 = 398 V)`]) };
    } }
  ];

  /* ================================================================
     Kapittelet
     ================================================================ */
  function render(main, ch) {
    EV.chapterPage(main, ch, [
      { id: 'trefase', kicker: '10.1', title: 'Trefasesystemet', render(s) {
        s.append(el('p', { html: 'Nesten all elektrisk energi produseres og overføres som trefase. Tre ledere kan overføre mer effekt enn tre separate enfasekretser, og trefase lager et roterende magnetfelt som får motorer til å gå av seg selv.' }));
        waveFigure(s);
        s.append(
          EV.callout('note', 'Lederfarger', 'L1 er <b>brun</b>, L2 er <b>sort</b>, L3 er <b>grå</b>, N er <b>blå</b>, og PE er <b>grønn/gul</b>. Fargene i figurene følger dette (L2 vises i tekstfargen).'),
          EV.callout('aha', 'Summen er null', 'Når én fase er på topp (+325 V), er de to andre på −162,5 V hver. Ved symmetrisk last er derfor summen av strømmene også null, og en stjernelast trenger egentlig ingen N.')
        );
      } },
      { id: 'kvadrat3', kicker: '10.2', title: 'Fase- og linjespenning', render(s) {
        s.append(
          el('ul', {}, [
            el('li', { html: '<b>Fasespenning U<sub>f</sub></b> er spenningen over én vikling eller én fase av lasten. I stjerne er det spenningen mellom en fase og N.' }),
            el('li', { html: '<b>Linjespenning U<sub>L</sub></b> (hovedspenning) er spenningen mellom to faseledere. Den oppgis når man sier «400 V-nett».' })
          ])
        );
        sqrt3Figure(s);
        s.append(el('div', { class: 'table-wrap' }, el('table', {}, [el('thead', {}, el('tr', {}, ['Nett i Norge', 'Linjespenning', 'Fase til N', 'Typisk bruk'].map(t => el('th', { text: t })))),
          el('tbody', {}, [['230 V IT/TT', '230 V', 'ingen N', 'Eldre boliger. Enfaselast kobles mellom to faser.'], ['400 V TN', '400 V', '230 V', 'Nye boligfelt, næring. Enfaselast mellom fase og N.'], ['690 V IT', '690 V', '–', 'Industri, store motorer.']].map(r => el('tr', {}, r.map(c => el('td', { html: c })))))])));
      } },
      { id: 'stjernetrekant', kicker: '10.3', title: 'Stjerne og trekant', render(s) {
        s.append(EV.formulaTable([
          ['Stjerne (Y)', 'U<sub>L</sub> = √3·U<sub>f</sub> &nbsp; I<sub>L</sub> = I<sub>f</sub>', ''],
          ['Trekant (Δ)', 'U<sub>L</sub> = U<sub>f</sub> &nbsp; I<sub>L</sub> = √3·I<sub>f</sub>', ''],
          ['Effekt (begge)', 'P = √3·U<sub>L</sub>·I<sub>L</sub>·cos φ = 3·U<sub>f</sub>·I<sub>f</sub>·cos φ', 'W']
        ]));
        starDeltaFigure(s);
        s.append(
          EV.callout('tip', 'Stjerne-trekantstart', 'En motor som skal gå i trekant, kan startes i stjerne. Da får viklingene bare U/√3, og startstrømmen og startmomentet blir en tredjedel. Når motoren har fått opp farten, kobles den om til trekant.'),
          EV.callout('note', 'Merkeskilt «230/400 V Δ/Y»', 'Viklingene tåler 230 V. På et 230 V-nett kobles motoren i trekant, og på et 400 V-nett i stjerne. Begge gir samme effekt.')
        );
      } },
      { id: 'usymmetri', kicker: '10.4', title: 'Usymmetrisk last og nøytrallederen', render(s) {
        s.append(
          el('p', { html: 'I et 400/230 V TN-nett kobles enfaselast mellom fase og N. Lasten blir sjelden helt lik på de tre fasene. Da går differansen tilbake i N. N holder stjernepunktet fast på 0 V, slik at hver last får 230 V.' }),
          EV.formula('I<sub>N</sub> = I<sub>1</sub> + I<sub>2</sub> + I<sub>3</sub> &nbsp;(som visere)', 'For ren resistiv last: I<sub>N</sub> = √(I<sub>1</sub>² + I<sub>2</sub>² + I<sub>3</sub>² − I<sub>1</sub>I<sub>2</sub> − I<sub>2</sub>I<sub>3</sub> − I<sub>3</sub>I<sub>1</sub>)'),
          EV.callout('safety', 'Brudd i N er farlig', 'Brytes N i et anlegg med usymmetrisk last, kan noen kurser få nesten 400 V og andre nesten 0 V. Utstyr kan brenne, og det kan oppstå brann. Prøv det i labben under.')
        );
      } },
      { id: 'labb', kicker: 'Labb', title: 'Bryt nøytrallederen', kind: 'lab', render: labSection },
      { id: 'fallgruver', kicker: 'Fallgruver', title: 'Dette går ofte galt', render(s) {
        s.appendChild(EV.traps([
          ['Hvilken spenning?', '«400 V-nett» betyr linjespenningen. Fasespenningen i stjerne er 230 V.'],
          ['√3 på feil sted', 'Stjerne: √3 på spenningen. Trekant: √3 på strømmen.'],
          ['P = √3·U·I·cos φ', 'Bruk linjeverdiene i denne formelen, uansett kobling. Bruker du faseverdier, er det 3·U<sub>f</sub>·I<sub>f</sub>·cos φ.'],
          ['Strømmer i N summeres ikke vanlig', '10 A + 10 A + 10 A i tre faser gir 0 A i N, ikke 30 A.'],
          ['Avgitt og tilført effekt', 'Merkeskiltet på en motor viser avgitt effekt. Strømmen regnes fra tilført effekt P/η.'],
          ['Trekant gir 3 ganger effekt', 'Samme last i trekant tar 3 ganger mer effekt enn i stjerne, ikke √3 ganger.']
        ]));
      } },
      { id: 'oppgaver', kicker: 'Øving', title: 'Regneoppgaver', render(s) {
        const q = el('div'); s.appendChild(q);
        new EV.Quiz(q, { key: 'kap10', generators: GEN });
      } },
      { id: 'formler', kicker: 'Oppsummering', title: 'Formler i kapittel 10', render(s) {
        s.append(EV.formulaTable([
          ['Stjerne', 'U<sub>L</sub> = √3·U<sub>f</sub>, I<sub>L</sub> = I<sub>f</sub>', 'V, A'],
          ['Trekant', 'U<sub>L</sub> = U<sub>f</sub>, I<sub>L</sub> = √3·I<sub>f</sub>', 'V, A'],
          ['Aktiv effekt', 'P = √3·U<sub>L</sub>·I<sub>L</sub>·cos φ', 'W'],
          ['Tilsynelatende effekt', 'S = √3·U<sub>L</sub>·I<sub>L</sub>', 'VA'],
          ['Reaktiv effekt', 'Q = √3·U<sub>L</sub>·I<sub>L</sub>·sin φ', 'VAr'],
          ['Strøm fra effekt', 'I = P/(√3·U·cos φ)', 'A'],
          ['Motorstrøm', 'I = P<sub>avgitt</sub>/(√3·U·cos φ·η)', 'A'],
          ['Stjerne mot trekant', 'P<sub>Δ</sub> = 3·P<sub>Y</sub>, I<sub>start,Y</sub> = I<sub>start,Δ</sub>/3', ''],
          ['N-strøm (resistiv last)', 'I<sub>N</sub> = √(I<sub>1</sub>² + I<sub>2</sub>² + I<sub>3</sub>² − I<sub>1</sub>I<sub>2</sub> − I<sub>2</sub>I<sub>3</sub> − I<sub>3</sub>I<sub>1</sub>)', 'A']
        ]));
      } }
    ]);
  }

  EV.registerChapter('kap10', {
    generators: GEN,
    lead: 'Tre spenninger, 120° forskjøvet. Her ser du hvorfor √3 dukker opp, kobler laster i stjerne og trekant, og finner ut hva som skjer når nøytrallederen ryker.',
    question: 'Hvorfor kan 10 A i hver av tre faser gi 0 A i nøytrallederen?',
    render
  });
})(window.EV);
