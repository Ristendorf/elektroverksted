/* Kapittel 2 – Seriekretser og parallellkretser */
(function (EV) {
  'use strict';
  const el = EV.el, svg = EV.svg, num = EV.num, si = EV.si;

  function figure(title, cap) {
    const f = el('div', { class: 'figure' });
    if (title) f.appendChild(el('h3', { html: title }));
    if (cap) f.appendChild(el('div', { class: 'cap', html: cap }));
    return f;
  }
  const v = t => el('span', { class: 'v', text: t });
  const par = (a, b) => a * b / (a + b);

  /* Tegnehjelp for skjemaer i figurene */
  function resistorSym(x, y, horiz, label, value, color) {
    const g = svg('g');
    if (horiz) g.appendChild(svg('rect', { x: x - 26, y: y - 10, width: 52, height: 20, rx: 2, fill: color || 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2 }));
    else g.appendChild(svg('rect', { x: x - 10, y: y - 26, width: 20, height: 52, rx: 2, fill: color || 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2 }));
    if (label) g.appendChild(svg('text', horiz ? { x, y: y - 18, 'text-anchor': 'middle', text: label, style: 'font-weight:600' } : { x: x + 18, y: y - 4, text: label, style: 'font-weight:600' }));
    if (value) g.appendChild(svg('text', horiz ? { x, y: y + 30, 'text-anchor': 'middle', text: value } : { x: x + 18, y: y + 16, text: value }));
    return g;
  }
  function batterySym(x, y, label) {
    return svg('g', {}, [
      svg('line', { x1: x - 16, y1: y - 5, x2: x + 16, y2: y - 5, stroke: 'var(--ink)', 'stroke-width': 2.5 }),
      svg('line', { x1: x - 9, y1: y + 5, x2: x + 9, y2: y + 5, stroke: 'var(--ink)', 'stroke-width': 6 }),
      svg('text', { x: x + 22, y: y - 8, text: '+', style: 'font-weight:700' }),
      label ? svg('text', { x: x - 22, y: y + 5, 'text-anchor': 'end', text: label }) : null
    ]);
  }
  const wire = (pts, cls) => svg('polyline', { points: pts.map(p => p.join(',')).join(' '), fill: 'none', stroke: 'var(--wire)', 'stroke-width': 2.5, class: cls || '' });
  const dot = (x, y) => svg('circle', { cx: x, cy: y, r: 4, fill: 'var(--ink)' });

  /* ================================================================
     Figur: seriekrets med potensialtrapp
     ================================================================ */
  function seriesFigure(host) {
    const f = figure('Seriekrets og potensialtrapp', 'Den samme strømmen går gjennom alle motstandene. Spenningen deles i forhold til resistansene. Velg referansepunkt (0 V) og se potensialet i hvert punkt.');
    let U = 24, R = [100, 220, 470], ref = 'D';
    const W = 560, H = 430;
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'fig', role: 'img', 'aria-label': 'Seriekrets med tre motstander og potensialdiagram' });
    const dyn = svg('g');
    // Skjema: batteri til venstre, R1 R2 R3 langs toppen, retur langs bunnen
    const yT = 50, yB = 170, xL = 50, xs = [140, 280, 420], xR = 510;
    s.append(
      wire([[xL, 105], [xL, yT], [xs[0] - 26, yT]]), wire([[xs[0] + 26, yT], [xs[1] - 26, yT]]), wire([[xs[1] + 26, yT], [xs[2] - 26, yT]]),
      wire([[xs[2] + 26, yT], [xR, yT], [xR, yB], [xL, yB], [xL, 115]]),
      batterySym(xL, 110, 'U')
    );
    const ptsX = { A: xL + 40, B: (xs[0] + xs[1]) / 2, C: (xs[1] + xs[2]) / 2, D: xR };
    const ptsY = { A: yT, B: yT, C: yT, D: yB };
    for (const k in ptsX) s.append(dot(ptsX[k], ptsY[k]), svg('text', { x: ptsX[k] + (k === 'D' ? 10 : -4), y: ptsY[k] + (k === 'D' ? 4 : -12), 'text-anchor': k === 'D' ? 'start' : 'end', text: k, style: 'font-weight:700;fill:var(--accent)' }));
    s.appendChild(dyn);
    // Potensialtrapp under
    const gx0 = 70, gy0 = 400, gH = 170, gW = 440;
    s.append(svg('line', { x1: gx0, y1: gy0, x2: gx0 + gW, y2: gy0, class: 'axis' }), svg('text', { x: 10, y: gy0 - gH - 10, text: 'Potensial (V)' }));
    const stair = svg('g');
    s.appendChild(stair);

    const ctrls = el('div', { class: 'controls' });
    const outs = { R: v(''), I: v(''), sum: v('') };
    const refSeg = el('div', { class: 'seg', role: 'group', 'aria-label': 'Referansepunkt' });
    'ABCD'.split('').forEach(k => refSeg.appendChild(el('button', { type: 'button', 'aria-pressed': String(k === ref), 'aria-label': '0 V i punkt ' + k, onclick: () => { ref = k; refSeg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === k))); draw(); }, 'data-k': k }, 'Punkt ' + k)));
    ctrls.append(
      EV.slider({ label: 'Spenning U', min: 1, max: 48, step: 1, value: U, unit: 'V', oninput: x => { U = x; draw(); } }).el,
      EV.slider({ label: 'R1', min: 10, max: 1000, log: true, value: R[0], unit: 'Ω', oninput: x => { R[0] = x; draw(); } }).el,
      EV.slider({ label: 'R2', min: 10, max: 1000, log: true, value: R[1], unit: 'Ω', oninput: x => { R[1] = x; draw(); } }).el,
      EV.slider({ label: 'R3', min: 10, max: 1000, log: true, value: R[2], unit: 'Ω', oninput: x => { R[2] = x; draw(); } }).el,
      el('div', { class: 'small muted', text: 'Hvilket punkt er referanse (0 V)?' }), refSeg,
      el('div', { class: 'stats' }, [EV.stat('R = R1 + R2 + R3', outs.R), EV.stat('I = U / R', outs.I, 'hi')]),
      EV.stat('Kirchhoffs 2. lov', outs.sum)
    );
    const grid = el('div', { class: 'fig-grid' }, [el('div', {}, s), ctrls]);
    f.appendChild(grid);
    host.appendChild(f);

    function draw() {
      const Rt = R[0] + R[1] + R[2], I = U / Rt;
      const Uk = R.map(r => r * I);
      const Vabs = { A: U, B: U - Uk[0], C: U - Uk[0] - Uk[1], D: 0 };
      const V = {}; for (const k in Vabs) V[k] = Vabs[k] - Vabs[ref];
      outs.R.textContent = si(Rt, 'Ω');
      outs.I.textContent = si(I, 'A');
      outs.sum.textContent = `${num(Uk[0])} + ${num(Uk[1])} + ${num(Uk[2])} = ${num(U)} V`;
      EV.clear(dyn);
      R.forEach((r, i) => {
        dyn.appendChild(resistorSym(xs[i], yT, true, 'R' + (i + 1) + ' = ' + si(r, 'Ω'), null));
        dyn.appendChild(svg('text', { x: xs[i], y: yT + 30, 'text-anchor': 'middle', text: 'U' + (i + 1) + ' = ' + si(Uk[i], 'V'), style: 'font-size:13px;fill:var(--hot)' }));
      });
      dyn.appendChild(svg('text', { x: 280, y: yB + 24, 'text-anchor': 'middle', text: 'I = ' + si(I, 'A') + ' overalt i kretsen' }));
      for (const k in ptsX) if (k !== 'D') dyn.appendChild(svg('text', { x: ptsX[k], y: ptsY[k] - 28, 'text-anchor': 'middle', text: num(V[k]) + ' V', style: 'font-size:13px;fill:var(--accent)' }));
      dyn.appendChild(svg('text', { x: ptsX.D + 10, y: ptsY.D + 22, text: num(V.D) + ' V', style: 'font-size:13px;fill:var(--accent)' }));
      // Trapp
      EV.clear(stair);
      const vmin = Math.min(0, ...Object.values(V)), vmax = Math.max(0.001, ...Object.values(V));
      const y = val => gy0 - 10 - (val - vmin) / (vmax - vmin) * (gH - 20);
      stair.appendChild(svg('line', { x1: gx0, y1: y(0), x2: gx0 + gW, y2: y(0), stroke: 'var(--muted)', 'stroke-dasharray': '4 4' }));
      stair.appendChild(svg('text', { x: gx0 - 6, y: y(0) + 4, 'text-anchor': 'end', text: '0' }));
      const keys = ['A', 'B', 'C', 'D'];
      const xk = keys.map((k, i) => gx0 + 30 + i * (gW - 60) / 3);
      let d = `M${gx0},${y(V.A)} L${xk[0]},${y(V.A)}`;
      keys.forEach((k, i) => {
        if (i > 0) d += ` L${xk[i] - 40},${y(V[keys[i - 1]])} L${xk[i]},${y(V[k])}`;
        stair.appendChild(svg('circle', { cx: xk[i], cy: y(V[k]), r: 5, fill: 'var(--accent)' }));
        stair.appendChild(svg('text', { x: xk[i], y: y(V[k]) - 10, 'text-anchor': 'middle', text: k + ': ' + num(V[k]) + ' V', style: 'font-weight:600' }));
        if (i > 0) stair.appendChild(svg('text', { x: xk[i] - 20, y: (y(V[keys[i - 1]]) + y(V[k])) / 2 + 4, 'text-anchor': 'end', text: 'U' + i, style: 'font-size:12px;fill:var(--hot)' }));
      });
      stair.appendChild(svg('path', { d, class: 'curve' }));
    }
    draw();
  }

  /* ================================================================
     Figur: parallellkrets
     ================================================================ */
  function parallelFigure(host) {
    const f = figure('Parallellkrets og strømgreining', 'Alle greinene har samme spenning. Strømmen deler seg, og summen av greinstrømmene er lik hovedstrømmen. Slå greiner av og på.');
    let U = 12; const R = [100, 220, 470], on = [true, true, true];
    const W = 560, H = 300;
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'fig', role: 'img', 'aria-label': 'Parallellkrets med tre greiner' });
    const yT = 40, yB = 220, xL = 50, xs = [200, 320, 440];
    s.append(wire([[xL, 125], [xL, yT], [xs[2], yT]]), wire([[xL, 135], [xL, yB], [xs[2], yB]]), batterySym(xL, 130, 'U'));
    const dyn = svg('g');
    s.appendChild(dyn);
    const bars = svg('g');
    s.appendChild(bars);

    const ctrls = el('div', { class: 'controls' });
    const outs = { R: v(''), I: v(''), min: v('') };
    const sliders = R.map((r, i) => {
      const cb = el('input', { type: 'checkbox', checked: true, 'aria-label': 'Grein ' + (i + 1) + ' på', onchange: () => { on[i] = cb.checked; draw(); } });
      const sl = EV.slider({ label: 'R' + (i + 1), min: 10, max: 1000, log: true, value: r, unit: 'Ω', oninput: x => { R[i] = x; draw(); } });
      return el('div', { class: 'branch-row' }, [cb, sl.el]);
    });
    ctrls.append(EV.slider({ label: 'Spenning U', min: 1, max: 48, step: 1, value: U, unit: 'V', oninput: x => { U = x; draw(); } }).el, ...sliders,
      el('div', { class: 'stats' }, [EV.stat('Erstatningsresistans R', outs.R, 'hi'), EV.stat('Hovedstrøm I', outs.I)]),
      el('p', { class: 'small', html: '' }, [outs.min]));
    f.appendChild(el('div', { class: 'fig-grid' }, [el('div', {}, s), ctrls]));
    host.appendChild(f);

    function draw() {
      EV.clear(dyn); EV.clear(bars);
      const I = R.map((r, i) => on[i] ? U / r : 0);
      const It = I.reduce((a, b) => a + b, 0);
      const G = R.reduce((a, r, i) => a + (on[i] ? 1 / r : 0), 0);
      const Rt = G ? 1 / G : Infinity;
      xs.forEach((x, i) => {
        if (on[i]) {
          dyn.append(wire([[x, yT], [x, 104]]), wire([[x, 156], [x, yB]]), resistorSym(x, 130, false, 'R' + (i + 1), si(R[i], 'Ω')), dot(x, yT), dot(x, yB));
          dyn.appendChild(svg('text', { x: x + 6, y: yT + 26, text: 'I' + (i + 1) + ' = ' + si(I[i], 'A'), style: 'font-size:13px;fill:var(--hot);font-weight:600' }));
        } else {
          dyn.append(wire([[x, yT], [x, 90]], 'off'), svg('text', { x, y: 130, 'text-anchor': 'middle', text: 'brudd', style: 'font-size:12px' }), dot(x, yT));
        }
      });
      dyn.appendChild(svg('text', { x: 90, y: yT - 12, text: 'I = ' + si(It, 'A'), style: 'font-weight:700;fill:var(--hot)' }));
      // Stabel: I1 + I2 + I3 = I
      const bx = 60, by = 262, bw = 460;
      const max = Math.max(It, 1e-9);
      let x = bx;
      const cols = ['#e5372b', '#f2a900', '#1f9d74'];
      I.forEach((ii, i) => {
        const w = ii / max * bw;
        if (w > 0) bars.appendChild(svg('rect', { x, y: by, width: Math.max(w - 1, 0), height: 18, fill: cols[i], rx: 3 }));
        if (w > 40) bars.appendChild(svg('text', { x: x + w / 2, y: by + 14, 'text-anchor': 'middle', text: 'I' + (i + 1), style: 'font-size:12px;fill:#fff;font-weight:700' }));
        x += w;
      });
      bars.appendChild(svg('text', { x: bx, y: by - 6, text: 'Kirchhoffs 1. lov: I1 + I2 + I3 = I', style: 'font-size:13px' }));
      outs.R.textContent = isFinite(Rt) ? si(Rt, 'Ω') : '∞ (brudd)';
      outs.I.textContent = si(It, 'A');
      const rmin = Math.min(...R.filter((r, i) => on[i]));
      outs.min.innerHTML = isFinite(Rt) ? `R = ${si(Rt, 'Ω')} er mindre enn den minste motstanden (${si(rmin, 'Ω')}). Slik er det alltid i en parallellkobling.` : 'Alle greinene er brutt. Ingen strøm.';
    }
    draw();
  }

  /* ================================================================
     Figur: kombinert krets, steg for steg
     ================================================================ */
  function combinedFigure(host) {
    const f = figure('Kombinert krets steg for steg', 'R1 ligger i serie med parallellkoblingen av R2 og R3. Regn alltid ut parallelldelene først.');
    let U = 24, R1 = 100, R2 = 220, R3 = 330;
    const W = 560, H = 250;
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'fig', role: 'img', 'aria-label': 'Kombinert krets' });
    const dyn = svg('g');
    s.append(
      wire([[50, 115], [50, 40], [104, 40]]), wire([[156, 40], [380, 40], [380, 94]]), wire([[260, 40], [260, 94]]),
      wire([[260, 146], [260, 210], [50, 210], [50, 125]]), wire([[380, 146], [380, 210], [260, 210]]),
      batterySym(50, 120, 'U'), dot(260, 40), dot(260, 210),
      svg('rect', { x: 225, y: 20, width: 190, height: 205, rx: 12, fill: 'none', stroke: 'var(--accent)', 'stroke-dasharray': '6 5' }),
      svg('text', { x: 420, y: 36, text: 'R23', style: 'fill:var(--accent);font-weight:700' }),
      dyn
    );
    const steps = el('ol', { class: 'steps calc-steps' });
    const ctrls = el('div', { class: 'controls' }, [
      EV.slider({ label: 'Spenning U', min: 1, max: 48, step: 1, value: U, unit: 'V', oninput: x => { U = x; draw(); } }).el,
      EV.slider({ label: 'R1', min: 10, max: 1000, log: true, value: R1, unit: 'Ω', oninput: x => { R1 = x; draw(); } }).el,
      EV.slider({ label: 'R2', min: 10, max: 1000, log: true, value: R2, unit: 'Ω', oninput: x => { R2 = x; draw(); } }).el,
      EV.slider({ label: 'R3', min: 10, max: 1000, log: true, value: R3, unit: 'Ω', oninput: x => { R3 = x; draw(); } }).el
    ]);
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, steps]), ctrls]));
    host.appendChild(f);
    function draw() {
      const R23 = par(R2, R3), Rt = R1 + R23, I = U / Rt, U1 = I * R1, U23 = I * R23, I2 = U23 / R2, I3 = U23 / R3;
      EV.clear(dyn);
      dyn.append(resistorSym(130, 40, true, 'R1', si(R1, 'Ω')), resistorSym(260, 120, false, 'R2', si(R2, 'Ω')), resistorSym(380, 120, false, 'R3', si(R3, 'Ω')),
        svg('text', { x: 70, y: 30, text: 'I = ' + si(I, 'A'), style: 'fill:var(--hot);font-weight:600;font-size:13px' }),
        svg('text', { x: 266, y: 70, text: 'I2 = ' + si(I2, 'A'), style: 'fill:var(--hot);font-size:12px' }),
        svg('text', { x: 386, y: 70, text: 'I3 = ' + si(I3, 'A'), style: 'fill:var(--hot);font-size:12px' }));
      steps.innerHTML = [
        `Parallelldelen: R23 = R2·R3/(R2 + R3) = ${num(R2)}·${num(R3)}/(${num(R2)} + ${num(R3)}) = <b>${si(R23, 'Ω')}</b>`,
        `Serie med R1: R = R1 + R23 = ${num(R1)} + ${num(R23)} = <b>${si(Rt, 'Ω')}</b>`,
        `Hovedstrøm: I = U/R = ${num(U)}/${num(Rt)} = <b>${si(I, 'A')}</b>`,
        `Spenninger: U1 = I·R1 = <b>${si(U1, 'V')}</b>, U23 = I·R23 = <b>${si(U23, 'V')}</b> (sum ${num(U1 + U23)} V)`,
        `Greinstrømmer: I2 = U23/R2 = <b>${si(I2, 'A')}</b>, I3 = U23/R3 = <b>${si(I3, 'A')}</b> (sum ${si(I2 + I3, 'A')})`
      ].map(t => '<li>' + t + '</li>').join('');
    }
    draw();
  }

  /* ================================================================
     Figur: belastet spenningsdeler
     ================================================================ */
  function dividerFigure(host) {
    const f = figure('Belastet spenningsdeler', 'En last R<sub>L</sub> over R2 ligger parallelt med R2. Da synker den totale resistansen nederst, og U2 faller. Jo lavere lastresistans, jo mer faller spenningen.');
    let U = 100, R1 = 10, R2 = 10, RL = 10, loaded = true;
    const W = 560, H = 300, X0 = 70, Y0 = 250, XW = 460, YH = 210;
    const lmin = 0.1, lmax = 1e5;
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'fig', role: 'img', 'aria-label': 'U2 som funksjon av lastresistansen' });
    const gx = r => X0 + Math.log10(r / lmin) / Math.log10(lmax / lmin) * XW;
    const gy = u => Y0 - u / U * YH;
    const axes = svg('g'); const dyn = svg('g');
    s.append(axes, dyn);
    const ctrls = el('div', { class: 'controls' });
    const outs = { u0: v(''), u: v(''), drop: v('') };
    const cb = el('input', { type: 'checkbox', checked: true, onchange: () => { loaded = cb.checked; draw(); } });
    ctrls.append(
      EV.slider({ label: 'Spenning U', min: 10, max: 230, step: 1, value: U, unit: 'V', oninput: x => { U = x; draw(); } }).el,
      EV.slider({ label: 'R1', min: 1, max: 1000, log: true, value: R1, unit: 'Ω', oninput: x => { R1 = x; draw(); } }).el,
      EV.slider({ label: 'R2', min: 1, max: 1000, log: true, value: R2, unit: 'Ω', oninput: x => { R2 = x; draw(); } }).el,
      EV.slider({ label: 'Lastresistans R<sub>L</sub>', min: lmin, max: lmax, log: true, value: RL, unit: 'Ω', oninput: x => { RL = x; draw(); } }).el,
      el('label', { class: 'small' }, [cb, ' Last tilkoblet']),
      el('div', { class: 'stats' }, [EV.stat('U2 ubelastet', outs.u0), EV.stat('U2 med last', outs.u, 'hi'), EV.stat('Fall', outs.drop)])
    );
    const calc = el('div', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      const u0 = U * R2 / (R1 + R2);
      const Rp = loaded ? par(R2, RL) : R2;
      const u = U * Rp / (R1 + Rp);
      outs.u0.textContent = si(u0, 'V'); outs.u.textContent = si(u, 'V'); outs.drop.textContent = num((1 - u / u0) * 100, 3) + ' %';
      EV.clear(axes); EV.clear(dyn);
      for (let d = -1; d <= 5; d++) { const r = Math.pow(10, d); axes.append(svg('line', { x1: gx(r), y1: Y0, x2: gx(r), y2: Y0 - YH, class: 'grid-l' }), svg('text', { x: gx(r), y: Y0 + 18, 'text-anchor': 'middle', text: si(r, 'Ω', 2).replace(' ', '') })); }
      for (let k = 0; k <= 4; k++) axes.append(svg('text', { x: X0 - 6, y: gy(U * k / 4) + 4, 'text-anchor': 'end', text: num(U * k / 4, 3) }));
      axes.append(svg('line', { x1: X0, y1: Y0, x2: X0 + XW, y2: Y0, class: 'axis' }), svg('text', { x: X0 + XW, y: Y0 + 38, 'text-anchor': 'end', text: 'Lastresistans R_L (logaritmisk)' }), svg('text', { x: 8, y: 18, text: 'U2 (V)' }));
      let d = '';
      for (let i = 0; i <= 120; i++) { const r = lmin * Math.pow(lmax / lmin, i / 120); const rp = par(R2, r); const uu = U * rp / (R1 + rp); d += (i ? ' L' : 'M') + gx(r).toFixed(1) + ',' + gy(uu).toFixed(1); }
      dyn.append(svg('line', { x1: X0, y1: gy(u0), x2: X0 + XW, y2: gy(u0), stroke: 'var(--good)', 'stroke-dasharray': '6 4' }), svg('text', { x: X0 + 6, y: gy(u0) - 6, text: 'ubelastet', style: 'fill:var(--good);font-size:12px' }), svg('path', { d, class: 'curve' }));
      if (loaded) dyn.append(svg('circle', { cx: gx(RL), cy: gy(u), r: 6, fill: 'var(--hot)' }));
      // 10 × R2-regelen
      dyn.append(svg('line', { x1: gx(10 * R2), y1: Y0, x2: gx(10 * R2), y2: Y0 - YH, stroke: 'var(--muted)', 'stroke-dasharray': '2 3' }), svg('text', { x: gx(10 * R2) + 4, y: Y0 - YH + 12, text: 'R_L = 10·R2', style: 'font-size:11px' }));
      calc.innerHTML = loaded
        ? `R<sub>p</sub> = R2·R<sub>L</sub>/(R2 + R<sub>L</sub>) = ${si(Rp, 'Ω')}<br>U2 = U·R<sub>p</sub>/(R1 + R<sub>p</sub>) = ${num(U)}·${num(Rp)}/(${num(R1)} + ${num(Rp)}) = <b>${si(u, 'V')}</b>`
        : `U2 = U·R2/(R1 + R2) = ${num(U)}·${num(R2)}/(${num(R1)} + ${num(R2)}) = <b>${si(u0, 'V')}</b>`;
    }
    draw();
  }

  /* ================================================================
     Figur: Wheatstones bru (finn den ukjente motstanden)
     ================================================================ */
  function bridgeFigure(host) {
    const f = figure('Wheatstones bru – finn R<sub>x</sub>', 'R<sub>x</sub> er ukjent. Still dekaden R2 til galvanometeret viser null. Da er brua i balanse, og R<sub>x</sub> = R2·R3/R4.');
    const U = 10;
    let Rx = 0, R2 = 500, ratio = 0;
    const ratios = [{ R3: 1000, R4: 1000, t: 'R3/R4 = 1' }, { R3: 100, R4: 1000, t: 'R3/R4 = 0,1' }, { R3: 1000, R4: 100, t: 'R3/R4 = 10' }];
    const newRx = () => { Rx = Math.round((40 + Math.random() * 4900) * 10) / 10; };
    newRx();
    const W = 560, H = 330;
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'fig', role: 'img', 'aria-label': 'Wheatstones bru med galvanometer' });
    const T = [280, 30], Bm = [280, 300], L = [150, 165], Rr = [410, 165];
    s.append(
      wire([T, L]), wire([L, Bm]), wire([T, Rr]), wire([Rr, Bm]),
      wire([[280, 30], [40, 30], [40, 160]]), wire([[40, 170], [40, 300], [280, 300]]), batterySym(40, 165, null),
      svg('text', { x: 48, y: 200, text: 'U = 10 V' }),
      wire([L, [245, 165]]), wire([[315, 165], Rr]), dot(...L), dot(...Rr)
    );
    const arm = (p, q, label, val) => {
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, ang = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI;
      return svg('g', {}, [
        svg('rect', { x: -24, y: -10, width: 48, height: 20, fill: 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2, transform: `translate(${mx} ${my}) rotate(${ang})` }),
        svg('text', { x: mx + (mx < 280 ? -30 : 30), y: my - 6, 'text-anchor': mx < 280 ? 'end' : 'start', text: label, style: 'font-weight:700' }),
        svg('text', { x: mx + (mx < 280 ? -30 : 30), y: my + 12, 'text-anchor': mx < 280 ? 'end' : 'start', text: val })
      ]);
    };
    const dyn = svg('g');
    // Galvanometer
    const gal = svg('g', {}, [svg('circle', { cx: 280, cy: 165, r: 34, fill: 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2 }), svg('text', { x: 280, y: 196, 'text-anchor': 'middle', text: 'G', style: 'font-size:11px' }), svg('line', { x1: 260, y1: 150, x2: 300, y2: 150, stroke: 'var(--line)' })]);
    const needle = svg('line', { x1: 280, y1: 180, x2: 280, y2: 140, stroke: 'var(--hot)', 'stroke-width': 3, 'stroke-linecap': 'round' });
    s.append(dyn, gal, needle);

    const ctrls = el('div', { class: 'controls' });
    // Dekademotstand: fem hjul
    const decades = [1000, 100, 10, 1, 0.1];
    const digits = [0, 5, 0, 0, 0];
    const dial = el('div', { class: 'decade' });
    const r2out = v('');
    decades.forEach((d, i) => {
      const val = el('span', { class: 'dec-val', text: digits[i] });
      const up = el('button', { type: 'button', class: 'dec-btn', 'aria-label': 'Øk ×' + num(d), onclick: () => { digits[i] = (digits[i] + 1) % 10; val.textContent = digits[i]; upd(); } }, '▲');
      const dn = el('button', { type: 'button', class: 'dec-btn', 'aria-label': 'Senk ×' + num(d), onclick: () => { digits[i] = (digits[i] + 9) % 10; val.textContent = digits[i]; upd(); } }, '▼');
      dial.appendChild(el('div', { class: 'dec' }, [up, val, dn, el('small', { text: '×' + num(d) })]));
    });
    function upd() { R2 = decades.reduce((a, d, i) => a + d * digits[i], 0); draw(); }
    const ratioSeg = el('div', { class: 'seg' });
    ratios.forEach((r, i) => ratioSeg.appendChild(el('button', { type: 'button', 'aria-pressed': String(i === ratio), onclick: () => { ratio = i; ratioSeg.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); draw(); } }, r.t)));
    const ug = v(''), status = el('p', { class: 'small' });
    const ans = el('input', { type: 'text', inputmode: 'decimal', 'aria-label': 'Ditt svar for Rx' });
    const fb = el('span', { class: 'fb' });
    ctrls.append(el('div', { class: 'small muted', text: 'Dekademotstand R2' }), dial, EV.stat('R2', r2out), el('div', { class: 'small muted', text: 'Forholdsarmer' }), ratioSeg,
      EV.stat('Spenning over galvanometeret', ug), status,
      el('div', { class: 'quiz-field' }, [el('span', { html: 'Regn ut R<sub>x</sub>:' }), el('span', { class: 'inp' }, [ans, el('em', { text: 'Ω' })]), fb]),
      el('div', { class: 'row' }, [
        el('button', { type: 'button', class: 'btn', onclick: () => { const x = EV.parseNum(ans.value); const ok = Math.abs(x - Rx) / Rx < 0.005; fb.textContent = ok ? '✓ Riktig! Rx = ' + si(Rx, 'Ω', 4) : '✗ Ikke helt. Er brua i balanse?'; ans.classList.toggle('right', ok); ans.classList.toggle('wrong', !ok); } }, 'Sjekk'),
        el('button', { type: 'button', class: 'btn ghost', onclick: () => { newRx(); ans.value = ''; fb.textContent = ''; ans.classList.remove('right', 'wrong'); draw(); } }, 'Ny ukjent motstand')
      ]));
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, s), ctrls]));
    host.appendChild(f);

    function draw() {
      const { R3, R4 } = ratios[ratio];
      // Venstre arm: Rx øverst, R2 nederst. Høyre arm: R3 øverst, R4 nederst.
      const VL = U * R2 / (Rx + R2), VR = U * R4 / (R3 + R4);
      const Ug = VL - VR;
      EV.clear(dyn);
      dyn.append(arm(T, L, 'Rx', '?'), arm(L, Bm, 'R2', si(R2, 'Ω', 5)), arm(T, Rr, 'R3', si(R3, 'Ω')), arm(Rr, Bm, 'R4', si(R4, 'Ω')));
      const ang = 65 * Math.tanh(Ug / 0.02);
      needle.setAttribute('transform', `rotate(${ang} 280 180)`);
      r2out.textContent = si(R2, 'Ω', 5);
      ug.textContent = si(Ug, 'V', 3);
      const bal = Math.abs(Ug) < 0.0005;
      status.innerHTML = bal ? '<b style="color:var(--good)">Brua er i balanse!</b> Regn ut R<sub>x</sub> = R2·R3/R4.' : (Ug > 0 ? 'Viseren slår ut til høyre: R2 er for stor.' : 'Viseren slår ut til venstre: R2 er for liten.');
    }
    draw();
  }

  /* ================================================================
     Labb
     ================================================================ */
  function labSection(host) {
    host.appendChild(el('p', { html: 'R1 ligger i serie med parallellkoblingen av R2 og R3. Mål strømmer og spenninger, og kontroller Kirchhoffs lover. Delene er låst, men du kan slette ledningsbiter og sette inn instrumenter.' }));
    const C = EV.circuit()
      .add('battery', [1, 7], [1, 2], { E: 24, Ri: 0.01, fixed: true }, 'B1')
      .wire([1, 2], [1, 1], [3, 1])
      .add('resistor', [3, 1], [5, 1], { R: 100, Pmax: 5, fixed: true }, 'R1')
      .wire([5, 1], [9, 1], [9, 3])
      .add('resistor', [9, 3], [9, 5], { R: 220, Pmax: 5, fixed: true }, 'R2')
      .wire([9, 5], [9, 7])
      .wire([9, 1], [14, 1], [14, 3])
      .add('resistor', [14, 3], [14, 5], { R: 330, Pmax: 5, fixed: true }, 'R3')
      .wire([14, 5], [14, 7], [1, 7]);
    const h = el('div'); host.appendChild(h);
    const I = (c, n) => { const r = c.r(n); return r ? Math.abs(r.I) : 0; };
    const U = (c, n) => { const r = c.r(n); return r ? Math.abs(r.Va - r.Vb) : 0; };
    new EV.Bench(h, {
      cols: 17, rows: 8, circuit: C.done(),
      tools: ['select', 'wire', 'voltmeter', 'ammeter', 'ohmmeter', 'delete'],
      tasks: [
        { text: 'Mål <b>hovedstrømmen</b> I (gjennom R1).', hint: 'Slett to ledningsbiter mellom batteriet og R1, og sett amperemeteret inn i bruddet.', check: c => I(c, 'R1') > 1e-3 && c.shows('ammeter', I(c, 'R1')) },
        { text: 'Mål <b>greinstrømmen</b> I2 gjennom R2.', hint: 'Bryt R2-greinen over eller under motstanden, og sett amperemeteret der.', check: c => I(c, 'R2') > 1e-3 && Math.abs(I(c, 'R2') - I(c, 'R1')) > 1e-3 && c.shows('ammeter', I(c, 'R2')) },
        { text: 'Mål <b>greinstrømmen</b> I3 gjennom R3. Stemmer I = I2 + I3?', check: c => I(c, 'R3') > 1e-3 && Math.abs(I(c, 'R3') - I(c, 'R1')) > 1e-3 && c.shows('ammeter', I(c, 'R3')) },
        { text: 'Mål spenningen <b>over R1</b>.', check: c => U(c, 'R1') > 0.1 && c.shows('voltmeter', U(c, 'R1')) },
        { text: 'Mål spenningen <b>over parallellkoblingen</b>. Stemmer U1 + U23 = 24 V?', hint: 'R2 og R3 har samme spenning fordi de ligger parallelt. Sett voltmeteret over en av dem.', check: c => U(c, 'R2') > 0.1 && c.shows('voltmeter', U(c, 'R2')) },
        { text: 'Mål <b>erstatningsresistansen</b> for R2 og R3 med ohmmeteret.', hint: 'Kretsen må være spenningsløs. Slett for eksempel en ledningsbit ved batteriet, og mål over R2 (som nå ligger parallelt med R3).', check: c => c.shows('ohmmeter', par(220, 330), 0.01) }
      ]
    });
  }

  /* ================================================================
     Oppgaver
     ================================================================ */
  const R = EV.rnd;
  const GEN = [
    { id: 'serie', title: 'Seriekrets', gen() {
      const r = [R.e12(10, 470), R.e12(10, 470), R.e12(10, 470)], U = R.pick([12, 24, 48]);
      const Rt = r[0] + r[1] + r[2], I = U / Rt;
      return { q: `Tre motstander på ${r.map(x => si(x, 'Ω')).join(', ')} er koblet i serie til <b>${U} V</b>. Finn total resistans, strømmen og spenningen over den første motstanden.`,
        ask: [{ label: 'Total resistans R', unit: 'Ω', value: Rt }, { label: 'Strøm I', unit: 'A', value: I }, { label: 'U1', unit: 'V', value: I * r[0] }],
        solution: EV.steps([`R = ${r.map(x => num(x)).join(' + ')} = <b>${si(Rt, 'Ω')}</b>`, `I = U/R = ${U}/${num(Rt)} = <b>${si(I, 'A')}</b>`, `U1 = I·R1 = ${num(I, 4)} · ${num(r[0])} = <b>${si(I * r[0], 'V')}</b>`]) };
    } },
    { id: 'spdeler', title: 'Spenningsdeler', gen() {
      const R1 = R.e12(100, 10000), R2 = R.e12(100, 10000), U = R.pick([5, 10, 12, 24]);
      const U2 = U * R2 / (R1 + R2);
      return { q: `En spenningsdeler har R1 = <b>${si(R1, 'Ω')}</b> og R2 = <b>${si(R2, 'Ω')}</b> på <b>${U} V</b>. Hva er spenningen over R2 uten last?`,
        ask: [{ label: 'U2', unit: 'V', value: U2 }],
        solution: EV.steps([`U2 = U · R2/(R1 + R2)`, `U2 = ${U} · ${num(R2)}/(${num(R1)} + ${num(R2)}) = <b>${si(U2, 'V')}</b>`]) };
    } },
    { id: 'par2', title: 'To motstander i parallell', gen() {
      const R1 = R.e12(10, 1000), R2 = R.e12(10, 1000);
      const Rp = par(R1, R2);
      return { q: `Hva blir erstatningsresistansen når <b>${si(R1, 'Ω')}</b> og <b>${si(R2, 'Ω')}</b> kobles i parallell?`,
        ask: [{ label: 'R', unit: 'Ω', value: Rp }],
        solution: EV.steps([`R = R1·R2/(R1 + R2) = ${num(R1)}·${num(R2)}/(${num(R1)} + ${num(R2)}) = <b>${si(Rp, 'Ω')}</b>`, `Kontroll: svaret er mindre enn ${si(Math.min(R1, R2), 'Ω')}.`]) };
    } },
    { id: 'par3', title: 'Tre greiner i parallell', gen() {
      const r = [R.e12(10, 470), R.e12(10, 470), R.e12(10, 470)], U = R.pick([12, 24, 230]);
      const G = r.reduce((a, x) => a + 1 / x, 0), Rp = 1 / G, I = U / Rp;
      return { q: `Tre motstander på ${r.map(x => si(x, 'Ω')).join(', ')} er koblet i parallell til <b>${U} V</b>. Finn erstatningsresistansen og hovedstrømmen.`,
        ask: [{ label: 'R', unit: 'Ω', value: Rp }, { label: 'Hovedstrøm I', unit: 'A', value: I }],
        solution: EV.steps([`1/R = ${r.map(x => '1/' + num(x)).join(' + ')} = ${num(G, 4)} S`, `R = 1/${num(G, 4)} = <b>${si(Rp, 'Ω')}</b>`, `I = U/R = ${U}/${num(Rp, 4)} = <b>${si(I, 'A')}</b>`, `Kontroll: ${r.map(x => si(U / x, 'A')).join(' + ')} = ${si(I, 'A')}`]) };
    } },
    { id: 'stromdeler', title: 'Strømdeler', gen() {
      const R1 = R.e12(10, 470), R2 = R.e12(10, 470), I = R.pick([0.5, 1, 2, 3, 5]);
      const I1 = I * R2 / (R1 + R2);
      return { q: `En strøm på <b>${num(I)} A</b> deler seg mellom R1 = <b>${si(R1, 'Ω')}</b> og R2 = <b>${si(R2, 'Ω')}</b> i parallell. Hvor stor strøm går gjennom R1?`,
        ask: [{ label: 'I1', unit: 'A', value: I1 }],
        solution: EV.steps([`I1 = I · R2/(R1 + R2). Legg merke til at det er <b>R2</b> som står i telleren.`, `I1 = ${num(I)} · ${num(R2)}/(${num(R1)} + ${num(R2)}) = <b>${si(I1, 'A')}</b>`, `Den minste motstanden får den største strømmen.`]) };
    } },
    { id: 'kombinert', title: 'Kombinert krets', gen() {
      const R1 = R.e12(10, 330), R2 = R.e12(22, 470), R3 = R.e12(22, 470), U = R.pick([12, 24, 48]);
      const R23 = par(R2, R3), Rt = R1 + R23, I = U / Rt, U23 = I * R23;
      return { q: `R1 = <b>${si(R1, 'Ω')}</b> ligger i serie med R2 = <b>${si(R2, 'Ω')}</b> og R3 = <b>${si(R3, 'Ω')}</b> i parallell. Kretsen er koblet til <b>${U} V</b>. Finn total resistans, hovedstrøm og spenningen over parallellkoblingen.`,
        ask: [{ label: 'R', unit: 'Ω', value: Rt }, { label: 'I', unit: 'A', value: I }, { label: 'U23', unit: 'V', value: U23 }],
        solution: EV.steps([`R23 = ${num(R2)}·${num(R3)}/(${num(R2)} + ${num(R3)}) = ${si(R23, 'Ω')}`, `R = R1 + R23 = <b>${si(Rt, 'Ω')}</b>`, `I = ${U}/${num(Rt, 4)} = <b>${si(I, 'A')}</b>`, `U23 = I·R23 = <b>${si(U23, 'V')}</b>`]) };
    } },
    { id: 'belastet', title: 'Belastet spenningsdeler', gen() {
      const R1 = R.e12(10, 1000), R2 = R.e12(10, 1000), RL = R.e12(10, 1000), U = R.pick([12, 24, 100]);
      const Rp = par(R2, RL), U2 = U * Rp / (R1 + Rp);
      return { q: `En spenningsdeler med R1 = <b>${si(R1, 'Ω')}</b> og R2 = <b>${si(R2, 'Ω')}</b> ligger på <b>${U} V</b>. En last på <b>${si(RL, 'Ω')}</b> kobles over R2. Hva blir U2?`,
        ask: [{ label: 'U2 med last', unit: 'V', value: U2 }],
        solution: EV.steps([`Lasten ligger parallelt med R2: R<sub>p</sub> = ${num(R2)}·${num(RL)}/(${num(R2)} + ${num(RL)}) = ${si(Rp, 'Ω')}`, `U2 = U·R<sub>p</sub>/(R1 + R<sub>p</sub>) = ${U}·${num(Rp, 4)}/(${num(R1)} + ${num(Rp, 4)}) = <b>${si(U2, 'V')}</b>`, `Uten last ville U2 vært ${si(U * R2 / (R1 + R2), 'V')}.`]) };
    } },
    { id: 'potensial', title: 'Potensial', gen() {
      const r = [R.e12(10, 100), R.e12(10, 100), R.e12(10, 100)], U = R.pick([12, 24]);
      const I = U / (r[0] + r[1] + r[2]);
      const VB = U - I * r[0], VC = I * r[2];
      return { q: `Tre motstander R1 = ${si(r[0], 'Ω')}, R2 = ${si(r[1], 'Ω')} og R3 = ${si(r[2], 'Ω')} er i serie på <b>${U} V</b>. Punkt A er ved plusspolen, B mellom R1 og R2, C mellom R2 og R3, og D ved minuspolen. Minuspolen er referanse (0 V). Finn potensialet i B og spenningen U<sub>BC</sub>.`,
        ask: [{ label: 'V<sub>B</sub>', unit: 'V', value: VB }, { label: 'U<sub>BC</sub> = V<sub>B</sub> − V<sub>C</sub>', unit: 'V', value: VB - VC }],
        solution: EV.steps([`I = ${U}/(${num(r[0])} + ${num(r[1])} + ${num(r[2])}) = ${si(I, 'A')}`, `V<sub>B</sub> = U − I·R1 = ${U} − ${num(I * r[0], 4)} = <b>${si(VB, 'V')}</b>`, `V<sub>C</sub> = I·R3 = ${si(VC, 'V')}`, `U<sub>BC</sub> = V<sub>B</sub> − V<sub>C</sub> = <b>${si(VB - VC, 'V')}</b> (= I·R2)`]) };
    } },
    { id: 'wheatstone', title: 'Wheatstones bru', gen() {
      const R2 = R.e12(10, 1000), R3 = R.pick([100, 1000, 470]), R4 = R.pick([100, 1000, 220]);
      const Rx = R2 * R3 / R4;
      return { q: `En Wheatstones bru er i balanse når R2 = <b>${si(R2, 'Ω')}</b>, R3 = <b>${si(R3, 'Ω')}</b> og R4 = <b>${si(R4, 'Ω')}</b>. Hva er den ukjente motstanden R<sub>x</sub>?`,
        ask: [{ label: 'R<sub>x</sub>', unit: 'Ω', value: Rx }],
        solution: EV.steps([`I balanse er R<sub>x</sub>/R2 = R3/R4`, `R<sub>x</sub> = R2·R3/R4 = ${num(R2)}·${num(R3)}/${num(R4)} = <b>${si(Rx, 'Ω')}</b>`]) };
    } },
    { id: 'like', title: 'Like motstander i parallell', gen() {
      const n = R.int(2, 8), Rv = R.e12(10, 2200);
      return { q: `<b>${n}</b> like varmeelementer på <b>${si(Rv, 'Ω')}</b> hver kobles i parallell. Hva blir erstatningsresistansen?`,
        ask: [{ label: 'R', unit: 'Ω', value: Rv / n }],
        solution: EV.steps([`For n like motstander i parallell: R = R1/n = ${num(Rv)}/${n} = <b>${si(Rv / n, 'Ω')}</b>`]) };
    } }
  ];

  /* ================================================================
     Kapittelet
     ================================================================ */
  function render(main, ch) {
    EV.chapterPage(main, ch, [
      { id: 'serie', kicker: '2.1', title: 'Seriekretser', render(s) {
        s.append(
          el('p', { html: 'I en <b>seriekrets</b> ligger komponentene etter hverandre, slik at strømmen bare har én vei. Det gir tre regler:' }),
          el('ul', {}, [
            el('li', { html: '<b>Strømmen er lik overalt.</b> Det som går inn i R1, må komme ut og gå videre inn i R2.' }),
            el('li', { html: '<b>Resistansene legges sammen:</b> R = R1 + R2 + R3 + …' }),
            el('li', { html: '<b>Spenningen deles.</b> Summen av delspenningene er lik kildespenningen. Det er <b>Kirchhoffs 2. lov</b> (spenningsloven).' })
          ])
        );
        seriesFigure(s);
        s.append(
          el('p', { html: 'Den største motstanden får den største delspenningen, fordi U = I·R og I er lik for alle. Det gir <b>spenningsdelerformelen</b>:' }),
          EV.formula('U<sub>1</sub> = U · R<sub>1</sub> / (R<sub>1</sub> + R<sub>2</sub>)', 'Spenningen over én motstand i en seriekrets med to motstander'),
          EV.callout('tip', 'Brudd i en seriekrets', 'Ryker én lampe i en seriekobling, slokner alle, fordi strømmen bare har én vei. Over bruddet ligger hele kildespenningen. Det kan du bruke til feilsøking: mål med voltmeteret over hver komponent, og der du finner full spenning, er bruddet.')
        );
      } },
      { id: 'parallell', kicker: '2.2', title: 'Parallellkretser', render(s) {
        s.append(
          el('p', { html: 'I en <b>parallellkrets</b> er alle komponentene koblet mellom de samme to punktene. Det er slik stikkontakter og lys i et hus er koblet. Reglene er motsatt av seriekretsen:' }),
          el('ul', {}, [
            el('li', { html: '<b>Spenningen er lik</b> over alle greinene.' }),
            el('li', { html: '<b>Strømmen deler seg.</b> Summen av greinstrømmene er lik hovedstrømmen. Det er <b>Kirchhoffs 1. lov</b> (strømloven): det som går inn i et knutepunkt, må komme ut.' }),
            el('li', { html: '<b>Konduktansene legges sammen:</b> 1/R = 1/R1 + 1/R2 + 1/R3 + …' })
          ])
        );
        parallelFigure(s);
        s.append(
          el('p', { html: 'For to motstander i parallell finnes en snarvei, «produkt over sum»:' }),
          EV.formula('R = R<sub>1</sub> · R<sub>2</sub> / (R<sub>1</sub> + R<sub>2</sub>)', 'n like motstander i parallell: R = R<sub>1</sub>/n'),
          el('p', { html: 'Strømmen deler seg slik at den minste motstanden får den største strømmen. Det gir <b>strømdelerformelen</b>:' }),
          EV.formula('I<sub>1</sub> = I · R<sub>2</sub> / (R<sub>1</sub> + R<sub>2</sub>)', 'Legg merke til at det er R<sub>2</sub> som står i telleren'),
          EV.callout('aha', 'Hvorfor blir R mindre?', 'Hver ny grein gir strømmen en ekstra vei å gå. Flere veier betyr at det er lettere for strømmen å komme fram, og da blir erstatningsresistansen mindre. Den er alltid mindre enn den minste motstanden.')
        );
      } },
      { id: 'kombinert', kicker: '2.3', title: 'Kombinerte kretser', render(s) {
        s.append(el('p', { html: 'De fleste virkelige kretser er en blanding av serie og parallell. Oppskriften er alltid den samme: <b>finn de enkleste delene først</b> (som regel parallellkoblingene), og erstatt dem med én motstand. Fortsett til hele kretsen er én resistans. Regn deretter baklengs for å finne strømmer og spenninger.' }));
        combinedFigure(s);
      } },
      { id: 'potensial', kicker: '2.4', title: 'Potensial', render(s) {
        s.append(
          el('p', { html: 'Når vi velger ett punkt i kretsen som <b>referanse (0 V)</b>, kan vi gi hvert annet punkt et <b>potensial</b>: spenningen fra referansen til punktet. Spenningen mellom to punkter er forskjellen i potensial:' }),
          EV.formula('U<sub>AB</sub> = V<sub>A</sub> − V<sub>B</sub>'),
          el('p', { html: 'Bruk figuren i 2.1 og flytt referansepunktet. Potensialene endrer seg, men spenningene <b>mellom</b> punktene er de samme. Velger du et punkt midt i kretsen som referanse, får noen punkter negativt potensial. Slik lager man for eksempel ±15 V i elektronikk.' }),
          EV.callout('tip', 'Jord som referanse', 'I anlegg er jord (PE) som regel referansen. Når vi sier at en fase har 230 V, mener vi spenningen mellom fasen og nøytral/jord.')
        );
      } },
      { id: 'spenningsdeler', kicker: '2.5', title: 'Belastet spenningsdeler', render(s) {
        s.append(el('p', { html: 'En spenningsdeler brukes til å hente ut en lavere spenning. Men når du kobler en last på utgangen, ligger lasten <b>parallelt</b> med R2. Den nederste delen får lavere resistans, og U2 synker.' }));
        dividerFigure(s);
        s.append(EV.callout('tip', 'Tommelfingerregel', 'Er lasten minst <b>10 ganger større</b> enn R2, synker spenningen bare noen få prosent. Derfor brukes spenningsdelere mest der lasten er høyohmig, for eksempel inngangen på et måleinstrument eller en PLS.'));
      } },
      { id: 'bru', kicker: '2.6', title: 'Brukobling (Wheatstones bru)', render(s) {
        s.append(
          el('p', { html: 'En <b>Wheatstones bru</b> er to spenningsdelere ved siden av hverandre, med et følsomt instrument (galvanometer) mellom midtpunktene. Når forholdet er likt på begge sider, er potensialet likt i midtpunktene. Da går det ingen strøm i galvanometeret, og brua er i <b>balanse</b>.' }),
          EV.formula('R<sub>x</sub> / R<sub>2</sub> = R<sub>3</sub> / R<sub>4</sub>  →  R<sub>x</sub> = R<sub>2</sub> · R<sub>3</sub> / R<sub>4</sub>')
        );
        bridgeFigure(s);
        s.append(
          EV.callout('book', 'Boka s. 36', 'Fra R<sub>x</sub>/R2 = R3/R4 får du R<sub>x</sub> = R2·R3/<b>R4</b>. Står det R4/R3 i siste linje, er det en trykkfeil.'),
          EV.callout('tip', 'Hvor brukes det?', 'Brua er svært nøyaktig fordi den bare sammenligner. Prinsippet brukes i strekklapper (vekter og lastceller), temperaturfølere (PT100) og feilsøking på kabler.')
        );
      } },
      { id: 'labb', kicker: 'Labb', title: 'Kirchhoffs lover i praksis', kind: 'lab', render: labSection },
      { id: 'fallgruver', kicker: 'Fallgruver', title: 'Dette går ofte galt', render(s) {
        s.appendChild(EV.traps([
          ['Parallell blir mindre', 'Erstatningsresistansen i en parallellkobling er <b>alltid mindre</b> enn den minste motstanden. Får du noe større, har du regnet feil.'],
          ['1/R er ikke R', 'Med 1/R = 1/R1 + 1/R2 må du huske å snu svaret til slutt: R = 1/(…).'],
          ['Strømdeleren', 'I I1 = I·R2/(R1 + R2) står den <b>andre</b> motstanden i telleren. Den minste motstanden får mest strøm.'],
          ['Belastet spenningsdeler', 'Lasten ligger parallelt med R2. Regn ut R2 ∥ R<sub>L</sub> først, og bruk den i spenningsdeleren.'],
          ['Kombinerte kretser', 'Regn parallelldelene først, deretter serie. Ikke legg sammen motstander som ikke ligger i serie.'],
          ['Potensial og spenning', 'Potensial er alltid i forhold til et referansepunkt. Spenning er forskjellen mellom to potensialer: U<sub>AB</sub> = V<sub>A</sub> − V<sub>B</sub>.'],
          ['Celler i parallell', 'Celler eller batterier i parallell må ha <b>lik spenning</b>. Ellers går det en strøm rundt mellom dem som tapper dem.', 'note']
        ]));
      } },
      { id: 'oppgaver', kicker: 'Øving', title: 'Regneoppgaver', render(s) {
        const q = el('div'); s.appendChild(q);
        new EV.Quiz(q, { key: 'kap2', generators: GEN });
      } },
      { id: 'formler', kicker: 'Oppsummering', title: 'Formler i kapittel 2', render(s) {
        s.append(EV.formulaTable([
          ['Serie: total resistans', 'R = R1 + R2 + R3 + …', 'Ω'],
          ['Serie: strøm', 'Lik overalt i kretsen', 'A'],
          ['Kirchhoffs 2. lov', 'U = U1 + U2 + U3 + …', 'V'],
          ['Spenningsdeler', 'U1 = U·R1/(R1 + R2)', 'V'],
          ['Parallell: total resistans', '1/R = 1/R1 + 1/R2 + 1/R3 + …', 'Ω'],
          ['To i parallell', 'R = R1·R2/(R1 + R2)', 'Ω'],
          ['n like i parallell', 'R = R1/n', 'Ω'],
          ['Kirchhoffs 1. lov', 'I = I1 + I2 + I3 + …', 'A'],
          ['Strømdeler', 'I1 = I·R2/(R1 + R2)', 'A'],
          ['Potensialforskjell', 'U<sub>AB</sub> = V<sub>A</sub> − V<sub>B</sub>', 'V'],
          ['Belastet spenningsdeler', 'R<sub>p</sub> = R2·R<sub>L</sub>/(R2 + R<sub>L</sub>),  U2 = U·R<sub>p</sub>/(R1 + R<sub>p</sub>)', 'V'],
          ['Wheatstones bru i balanse', 'R<sub>x</sub> = R2·R3/R4', 'Ω']
        ]));
      } }
    ]);
  }

  EV.registerChapter('kap2', {
    generators: GEN,
    lead: 'Nesten alle kretser er bygd av serie- og parallellkoblinger. Når du forstår hvordan strømmen og spenningen fordeler seg, kan du regne ut og feilsøke det meste.',
    question: 'Hvorfor er lysene i et hus koblet i parallell og ikke i serie, og hva skjer med strømmen i tilførselen når du slår på flere lys?',
    render
  });
})(window.EV);
