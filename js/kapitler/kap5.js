/* Kapittel 5 – Magnetisme */
(function (EV) {
  'use strict';
  const el = EV.el, svg = EV.svg, num = EV.num, si = EV.si, Y = EV.sym, T = Y.text;
  const v = t => el('span', { class: 'v', text: t });
  const MU0 = 4 * Math.PI * 1e-7;
  /** Tall på formen 7,96·10⁵ */
  const sci = (x, unit) => { if (!x) return '0' + (unit ? ' ' + unit : ''); const e = Math.floor(Math.log10(Math.abs(x)) + 1e-9); return num(x / Math.pow(10, e), 3) + '·10' + EV.sup(e) + (unit ? ' ' + unit : ''); };
  const MATS = [{ n: 'Luft', mur: 1 }, { n: 'Ferritt', mur: 1000 }, { n: 'Transformatorblikk', mur: 4000 }];

  /** ⊗ eller ⊙ i et leder-tverrsnitt */
  function conductor(x, y, into, r) {
    r = r || 14;
    const g = svg('g', {}, [svg('circle', { cx: x, cy: y, r, fill: 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2.5 })]);
    if (into) g.append(svg('line', { x1: x - r * 0.6, y1: y - r * 0.6, x2: x + r * 0.6, y2: y + r * 0.6, stroke: 'var(--ink)', 'stroke-width': 2.5 }), svg('line', { x1: x - r * 0.6, y1: y + r * 0.6, x2: x + r * 0.6, y2: y - r * 0.6, stroke: 'var(--ink)', 'stroke-width': 2.5 }));
    else g.append(svg('circle', { cx: x, cy: y, r: r * 0.25, fill: 'var(--ink)' }));
    return g;
  }
  /** Pilspiss midt på en sirkelbue (for feltlinjer rundt leder) */
  function circleArrows(g, cx, cy, r, cw, color) {
    [0, 90, 180, 270].forEach(a => {
      const t = EV.rad(a), x = cx + r * Math.cos(t), y = cy + r * Math.sin(t);
      // tangent: med klokka (i skjermkoordinater, y nedover) er retningen (−sin, cos)
      const dx = (cw ? -Math.sin(t) : Math.sin(t)), dy = (cw ? Math.cos(t) : -Math.cos(t));
      const px = -dy * 5, py = dx * 5;
      g.appendChild(svg('path', { d: `M${x + dx * 6},${y + dy * 6} L${x - dx * 3 + px},${y - dy * 3 + py} L${x - dx * 3 - px},${y - dy * 3 - py} Z`, fill: color || 'var(--accent)' }));
    });
  }

  /* ================================================================
     Figur 1: fluks gjennom en flate
     ================================================================ */
  function fluxFigure(host) {
    const f = EV.figure('Fluks gjennom en flate', 'Feltet B er hvor tett feltlinjene ligger. Fluksen Φ er hvor mange av dem som går <b>gjennom</b> flaten. Vri flaten og se fluksen falle.');
    let B = 0.5, Acm = 100, ang = 0;
    const s = svg('svg', { viewBox: '0 0 600 240', class: 'fig', role: 'img', 'aria-label': 'Flate i et magnetfelt sett fra siden' });
    const dyn = svg('g'); s.appendChild(dyn);
    const outs = { phi: v(''), cos: v('') };
    const ctrls = el('div', { class: 'controls' }, [
      EV.slider({ label: 'Flukstetthet B', min: 0.05, max: 1.5, step: 0.05, value: B, unit: 'T', oninput: x => { B = x; draw(); } }).el,
      EV.slider({ label: 'Areal A', min: 10, max: 400, step: 10, value: Acm, fmt: x => num(x) + ' cm²', oninput: x => { Acm = x; draw(); } }).el,
      EV.slider({ label: 'Vinkel α (mellom feltet og normalen)', min: 0, max: 90, step: 1, value: ang, fmt: x => num(x) + '°', oninput: x => { ang = x; draw(); } }).el,
      el('div', { class: 'stats' }, [EV.stat('cos α', outs.cos), EV.stat('Fluks Φ = B·A·cos α', outs.phi, 'hi')])
    ]);
    const calc = el('p', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      const A = Acm / 1e4, c = Math.cos(EV.rad(ang)), phi = B * A * c;
      outs.cos.textContent = num(c, 3); outs.phi.textContent = si(phi, 'Wb');
      EV.clear(dyn);
      const n = Math.max(2, Math.round(B * 10));
      for (let i = 0; i < n; i++) {
        const y = 30 + (i + 0.5) * 180 / n;
        dyn.append(Y.wire([[30, y], [570, y]], { color: 'var(--accent)', width: 1.5 }), svg('path', { d: `M${150},${y - 4} L158,${y} L150,${y + 4} Z`, fill: 'var(--accent)' }), svg('path', { d: `M${470},${y - 4} L478,${y} L470,${y + 4} Z`, fill: 'var(--accent)' }));
      }
      // Flaten sett fra kanten: lengde ∝ √A
      const L = 60 + Math.sqrt(Acm) * 6, t = EV.rad(ang);
      const dx = Math.sin(t) * L / 2, dy = Math.cos(t) * L / 2;
      dyn.append(
        svg('line', { x1: 300 - dx, y1: 120 - dy, x2: 300 + dx, y2: 120 + dy, stroke: 'var(--hot)', 'stroke-width': 7, 'stroke-linecap': 'round' }),
        Y.arrow(300, 120, 300 + Math.cos(t) * 60, 120 - Math.sin(t) * 60, null, 'var(--good)'),
        T(300 + Math.cos(t) * 66, 120 - Math.sin(t) * 66 - 4, 'normal', 'font-size:12px;fill:var(--good)'),
        T(30, 228, 'feltlinjer (B) →', 'font-size:12px;fill:var(--accent)'),
        T(570, 228, 'flaten sett fra kanten', 'font-size:12px;fill:var(--hot)', 'end')
      );
      calc.innerHTML = `Φ = B·A·cos α = ${num(B)}·${num(A, 3)}·${num(c, 3)} = <b>${si(phi, 'Wb')}</b>` + (ang >= 89.5 ? '. Flaten ligger langs feltet, og ingen feltlinjer går gjennom den.' : '');
    }
    draw();
  }

  /* ================================================================
     Figur 2: felt rundt leder og spole
     ================================================================ */
  function fieldFigure(host) {
    const f = EV.figure('Feltet rundt en leder og i en spole', 'Høyrehåndsregelen: tommelen peker i strømretningen, fingrene viser feltretningen. Tvinner du lederen til en spole, legger feltene fra hver vinding seg sammen.');
    let mode = 'leder', into = true, I = 2, N = 200, lcm = 10, Acm = 4, mi = 0;
    const s = svg('svg', { viewBox: '0 0 600 260', class: 'fig', role: 'img', 'aria-label': 'Magnetfelt rundt leder eller spole' });
    const dyn = svg('g'); s.appendChild(dyn);
    const outs = { H: v(''), B: v(''), L: v('') };
    const spoleCtrls = el('div', {}, [
      EV.slider({ label: 'Antall vindinger N', min: 10, max: 1000, step: 10, value: N, fmt: x => String(x), oninput: x => { N = x; draw(); } }).el,
      EV.slider({ label: 'Spolelengde l', min: 2, max: 30, step: 1, value: lcm, unit: 'cm', fmt: x => num(x) + ' cm', oninput: x => { lcm = x; draw(); } }).el,
      EV.slider({ label: 'Tverrsnitt A', min: 1, max: 20, step: 1, value: Acm, fmt: x => num(x) + ' cm²', oninput: x => { Acm = x; draw(); } }).el,
      el('label', { class: 'field' }, [el('span', { text: 'Kjerne' }), el('select', { onchange: e => { mi = +e.target.value; draw(); } }, MATS.map((m, i) => el('option', { value: i, text: `${m.n} (µr ≈ ${num(m.mur)})` })))])
    ]);
    const ctrls = el('div', { class: 'controls' }, [
      EV.segmented([{ value: 'leder', label: 'Rett leder' }, { value: 'spole', label: 'Spole' }], mode, x => { mode = x; draw(); }),
      EV.segmented([{ value: 1, label: 'Strøm inn ⊗' }, { value: 0, label: 'Strøm ut ⊙' }], 1, x => { into = x === 1 || x === '1'; draw(); }),
      EV.slider({ label: 'Strøm I', min: 0.1, max: 10, step: 0.1, value: I, unit: 'A', oninput: x => { I = x; draw(); } }).el,
      spoleCtrls,
      el('div', { class: 'stats' }, [EV.stat('Feltstyrke H', outs.H), EV.stat('Flukstetthet B', outs.B, 'hi'), EV.stat('Induktans L = µ·N²·A/l', outs.L)])
    ]);
    const calc = el('div', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      spoleCtrls.style.display = mode === 'spole' ? '' : 'none';
      outs.L.parentNode.style.display = mode === 'spole' ? '' : 'none';
      EV.clear(dyn);
      if (mode === 'leder') {
        const r = 0.05, H = I / (2 * Math.PI * r), B = MU0 * H;
        outs.H.textContent = num(H, 3) + ' A/m'; outs.B.textContent = si(B, 'T');
        [30, 55, 85, 120].forEach((rr, k) => {
          dyn.appendChild(svg('circle', { cx: 300, cy: 130, r: rr, fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2 - k * 0.3, opacity: 1 - k * 0.18 }));
          circleArrows(dyn, 300, 130, rr, into);
        });
        dyn.append(conductor(300, 130, into, 14), T(440, 40, into ? 'Strøm inn i arket: feltet går med klokka' : 'Strøm ut av arket: feltet går mot klokka', 'font-size:13px', 'middle'));
        calc.innerHTML = `I avstand r = 5 cm: H = I/(2π·r) = ${num(I)}/(2π·0,05) = ${num(H, 3)} A/m, og B = µ<sub>0</sub>·H = <b>${si(B, 'T')}</b>. Feltet blir svakere jo lenger unna du kommer.`;
      } else {
        const mur = MATS[mi].mur, l = lcm / 100, A = Acm / 1e4, H = I * N / l, B = MU0 * mur * H, L = MU0 * mur * N * N * A / l;
        outs.H.textContent = num(H, 3) + ' A/m'; outs.B.textContent = si(B, 'T'); outs.L.textContent = si(L, 'H');
        const x1 = 180, x2 = 420, yt = 95, yb = 165;
        // Feltlinjer: inni spolen og i buer utenfor
        const dir = into ? -1 : 1; // strøm inn på toppen → feltet inni går mot venstre, N til venstre
        for (let k = 0; k < 3; k++) {
          const y = 112 + k * 18;
          dyn.appendChild(Y.wire([[x1 - 30, y], [x2 + 30, y]], { color: 'var(--accent)', width: 1.6 }));
          dyn.appendChild(Y.arrow(300 - 20 * dir, y, 300 + 20 * dir, y, null, 'var(--accent)'));
        }
        [[60, 40], [90, 20]].forEach(([h, ext]) => {
          dyn.appendChild(svg('path', { d: `M${x2 + 30},112 C${x2 + 30 + ext + 80},112 ${x2 + 80 + ext},${yt - h} 300,${yt - h} C${x1 - 80 - ext},${yt - h} ${x1 - 30 - ext - 80},112 ${x1 - 30},112`, fill: 'none', stroke: 'var(--accent)', 'stroke-width': 1.3, opacity: 0.7 }));
          dyn.appendChild(svg('path', { d: `M${x2 + 30},148 C${x2 + 30 + ext + 80},148 ${x2 + 80 + ext},${yb + h} 300,${yb + h} C${x1 - 80 - ext},${yb + h} ${x1 - 30 - ext - 80},148 ${x1 - 30},148`, fill: 'none', stroke: 'var(--accent)', 'stroke-width': 1.3, opacity: 0.7 }));
        });
        if (mur > 1) dyn.appendChild(svg('rect', { x: x1, y: 104, width: x2 - x1, height: 52, fill: 'color-mix(in oklab, var(--muted) 35%, transparent)' }));
        const turns = 10;
        for (let k = 0; k < turns; k++) {
          const x = x1 + (k + 0.5) * (x2 - x1) / turns;
          dyn.append(conductor(x, yt, into, 8), conductor(x, yb, !into, 8));
        }
        dyn.append(T(into ? x1 - 40 : x2 + 40, 90, 'N', 'font-size:22px;font-weight:800;fill:var(--hot)', 'middle'), T(into ? x2 + 40 : x1 - 40, 90, 'S', 'font-size:22px;font-weight:800;fill:var(--accent)', 'middle'));
        calc.innerHTML = EV.steps([
          `H = I·N/l = ${num(I)}·${N}/${num(l, 3)} = <b>${num(H, 4)} A/m</b>`,
          `B = µ<sub>0</sub>·µ<sub>r</sub>·H = 4π·10⁻⁷·${num(mur)}·${num(H, 4)} = <b>${si(B, 'T')}</b>` + (B > 1.8 ? ' (så høyt går det ikke i praksis: jernet blir mettet rundt 1,5–2 T)' : ''),
          `L = µ<sub>0</sub>·µ<sub>r</sub>·N²·A/l = <b>${si(L, 'H')}</b>`
        ]);
      }
    }
    draw();
  }

  /* ================================================================
     Figur 3: magnetisk krets med luftgap
     ================================================================ */
  function circuitFigure(host) {
    const f = EV.figure('Magnetisk krets med luftgap', 'En jernkjerne med vikling. Magnetomotorisk kraft driver fluksen gjennom reluktansen, slik spenning driver strøm gjennom resistans: F<sub>m</sub> = Φ·R<sub>m</sub>. Se hvor mye et lite luftgap betyr.');
    let I = 1, N = 500, gap = 0.5, mur = 2000;
    const lc = 0.4, A = 4e-4;
    const s = svg('svg', { viewBox: '0 0 600 250', class: 'fig', role: 'img', 'aria-label': 'Jernkjerne med luftgap og vikling' });
    const dyn = svg('g'); s.appendChild(dyn);
    const outs = { Fm: v(''), Rc: v(''), Rg: v(''), phi: v(''), B: v('') };
    const ctrls = el('div', { class: 'controls' }, [
      EV.slider({ label: 'Strøm I', min: 0.1, max: 5, step: 0.1, value: I, unit: 'A', oninput: x => { I = x; draw(); } }).el,
      EV.slider({ label: 'Vindinger N', min: 50, max: 2000, step: 50, value: N, fmt: x => String(x), oninput: x => { N = x; draw(); } }).el,
      EV.slider({ label: 'Luftgap', min: 0, max: 5, step: 0.1, value: gap, fmt: x => num(x) + ' mm', oninput: x => { gap = x; draw(); } }).el,
      EV.slider({ label: 'µ<sub>r</sub> for jernet', min: 200, max: 8000, step: 100, value: mur, fmt: x => num(x), oninput: x => { mur = x; draw(); } }).el,
      el('div', { class: 'stats' }, [EV.stat('F<sub>m</sub> = I·N', outs.Fm), EV.stat('R<sub>m</sub> jern', outs.Rc), EV.stat('R<sub>m</sub> luftgap', outs.Rg), EV.stat('Fluks Φ', outs.phi, 'hi'), EV.stat('B i kjernen', outs.B)])
    ]);
    const calc = el('div', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      const g = gap / 1000, Fm = I * N, Rc = lc / (MU0 * mur * A), Rg = g / (MU0 * A), phi = Fm / (Rc + Rg), B = phi / A;
      outs.Fm.textContent = num(Fm) + ' A'; outs.Rc.textContent = sci(Rc, '1/H'); outs.Rg.textContent = sci(Rg, '1/H'); outs.phi.textContent = si(phi, 'Wb'); outs.B.textContent = si(B, 'T');
      EV.clear(dyn);
      const gp = Math.max(0, gap * 6);
      const core = 'color-mix(in oklab, var(--muted) 45%, transparent)';
      dyn.append(
        svg('path', { d: `M60,30 H360 V${125 - gp / 2} H320 V70 H100 V180 H320 V${125 + gp / 2} H360 V220 H60 Z`, fill: core, stroke: 'var(--ink)', 'stroke-width': 1.5 })
      );
      if (gap > 0) dyn.append(T(372, 129, 'luftgap ' + num(gap) + ' mm', 'font-size:12px;fill:var(--hot)'));
      for (let k = 0; k < 6; k++) dyn.append(svg('ellipse', { cx: 80, cy: 95 + k * 12, rx: 30, ry: 6, fill: 'none', stroke: 'var(--hot)', 'stroke-width': 2.5 }));
      dyn.append(T(80, 88, 'N = ' + N, 'font-size:12px', 'middle'), T(80, 182, 'I = ' + num(I) + ' A', 'font-size:12px', 'middle'));
      // Fluksbane
      const w = EV.clamp(1 + B * 3, 1, 8);
      dyn.append(svg('rect', { x: 80, y: 50, width: 260, height: 150, rx: 18, fill: 'none', stroke: 'var(--accent)', 'stroke-width': w, 'stroke-dasharray': '10 6', opacity: 0.85 }));
      // Søyle: andel av reluktansen
      const share = Rg / (Rc + Rg);
      dyn.append(
        T(430, 40, 'Hvor sitter reluktansen?', 'font-size:13px;font-weight:600'),
        svg('rect', { x: 430, y: 50, width: 40, height: 170, fill: 'var(--surface-2)', stroke: 'var(--line)' }),
        svg('rect', { x: 430, y: 50, width: 40, height: 170 * share, fill: 'var(--hot)' }),
        svg('rect', { x: 430, y: 50 + 170 * share, width: 40, height: 170 * (1 - share), fill: 'var(--muted)' }),
        T(478, 50 + 170 * share / 2 + 5, 'luft ' + num(share * 100, 3) + ' %', 'font-size:12px;fill:var(--hot)'),
        T(478, 50 + 170 * share + 170 * (1 - share) / 2 + 5, 'jern ' + num((1 - share) * 100, 3) + ' %', 'font-size:12px')
      );
      calc.innerHTML = EV.steps([
        `R<sub>m,jern</sub> = l/(µ<sub>0</sub>·µ<sub>r</sub>·A) = 0,4/(4π·10⁻⁷·${num(mur)}·4·10⁻⁴) = ${sci(Rc, '1/H')}`,
        `R<sub>m,gap</sub> = l<sub>gap</sub>/(µ<sub>0</sub>·A) = ${num(g, 3)}/(4π·10⁻⁷·4·10⁻⁴) = ${sci(Rg, '1/H')}`,
        `Φ = F<sub>m</sub>/(R<sub>m,jern</sub> + R<sub>m,gap</sub>) = ${num(Fm)}/${sci(Rc + Rg, '1/H')} = <b>${si(phi, 'Wb')}</b>, B = Φ/A = <b>${si(B, 'T')}</b>` + (B > 1.8 ? '. I virkeligheten blir jernet mettet før dette, så B blir lavere.' : '')
      ]);
    }
    draw();
  }

  /* ================================================================
     Figur 4: motorprinsipp og generatorprinsipp
     ================================================================ */
  function motorGenFigure(host) {
    const f = EV.figure('Motorprinsippet og generatorprinsippet', 'Strøm i en leder i et magnetfelt gir en kraft (motor). En leder som beveges gjennom feltet, får indusert en spenning (generator). Det er samme fysikk, bare motsatt vei.');
    let mode = 'motor', B = 0.8, I = 10, lcm = 20, vel = 5, into = true, up = true;
    const s = svg('svg', { viewBox: '0 0 600 260', class: 'fig', role: 'img', 'aria-label': 'Leder mellom magnetpoler' });
    const dyn = svg('g'); s.appendChild(dyn);
    const outs = { r: v('') };
    const motorC = el('div', {}, [
      EV.segmented([{ value: 1, label: 'Strøm inn ⊗' }, { value: 0, label: 'Strøm ut ⊙' }], 1, x => { into = +x === 1; draw(); }),
      EV.slider({ label: 'Strøm I', min: 0, max: 50, step: 1, value: I, unit: 'A', oninput: x => { I = x; draw(); } }).el
    ]);
    const genC = el('div', {}, [
      EV.segmented([{ value: 1, label: 'Beveg opp ↑' }, { value: 0, label: 'Beveg ned ↓' }], 1, x => { up = +x === 1; draw(); }),
      EV.slider({ label: 'Fart v', min: 0, max: 30, step: 0.5, value: vel, unit: 'm/s', fmt: x => num(x) + ' m/s', oninput: x => { vel = x; draw(); } }).el
    ]);
    const statLabel = el('span', { class: 'stat-label' });
    const ctrls = el('div', { class: 'controls' }, [
      EV.segmented([{ value: 'motor', label: 'Motor: F = B·I·l' }, { value: 'gen', label: 'Generator: e = B·l·v' }], mode, x => { mode = x; draw(); }),
      EV.slider({ label: 'Flukstetthet B', min: 0.1, max: 1.5, step: 0.05, value: B, unit: 'T', oninput: x => { B = x; draw(); } }).el,
      EV.slider({ label: 'Lederlengde i feltet l', min: 5, max: 50, step: 1, value: lcm, fmt: x => num(x) + ' cm', oninput: x => { lcm = x; draw(); } }).el,
      motorC, genC,
      el('div', { class: 'stats' }, [el('div', { class: 'stat hi' }, [statLabel, outs.r])])
    ]);
    const calc = el('p', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      motorC.style.display = mode === 'motor' ? '' : 'none'; genC.style.display = mode === 'gen' ? '' : 'none';
      const l = lcm / 100;
      EV.clear(dyn);
      dyn.append(
        svg('rect', { x: 30, y: 60, width: 90, height: 140, rx: 8, fill: 'color-mix(in oklab, var(--hot) 75%, transparent)' }), T(75, 138, 'N', 'font-size:32px;font-weight:800;fill:#fff', 'middle'),
        svg('rect', { x: 480, y: 60, width: 90, height: 140, rx: 8, fill: 'color-mix(in oklab, var(--accent) 75%, transparent)' }), T(525, 138, 'S', 'font-size:32px;font-weight:800;fill:#fff', 'middle')
      );
      for (let k = 0; k < 5; k++) { const y = 75 + k * 27.5; dyn.append(Y.wire([[120, y], [480, y]], { color: 'var(--accent)', width: 1.4 }), svg('path', { d: `M200,${y - 4} L208,${y} L200,${y + 4} Z`, fill: 'var(--accent)' })); }
      if (mode === 'motor') {
        // F = I·l × B. B mot høyre. Strøm inn (⊗) gir kraft ned.
        const F = B * I * l, down = into;
        dyn.append(conductor(300, 130, into, 18));
        if (F > 0) dyn.append(Y.arrow(300, down ? 155 : 105, 300, down ? 155 + 15 + Math.min(60, F * 6) : 105 - 15 - Math.min(60, F * 6), 'F = ' + si(F, 'N'), 'var(--hot)'));
        statLabel.innerHTML = 'Kraft F = B·I·l'; outs.r.textContent = si(F, 'N');
        calc.innerHTML = `F = B·I·l = ${num(B)}·${num(I)}·${num(l)} = <b>${si(F, 'N')}</b>. Snu strømmen eller feltet, så snur kraften.`;
      } else {
        // e = B·l·v. Retning: v × B. Opp og B mot høyre gir strøm inn i arket.
        const e = B * l * vel, into2 = up;
        dyn.append(conductor(300, 130, into2, 18));
        if (vel > 0) dyn.append(Y.arrow(270, up ? 160 : 100, 270, up ? 100 : 160, 'v', 'var(--good)'));
        dyn.append(T(330, 125, 'indusert strøm', 'font-size:12px'), T(330, 141, into2 ? 'inn i arket' : 'ut av arket', 'font-size:12px;font-weight:700'));
        statLabel.innerHTML = 'Indusert spenning e = B·l·v'; outs.r.textContent = si(e, 'V');
        calc.innerHTML = `e = B·l·v = ${num(B)}·${num(l)}·${num(vel)} = <b>${si(e, 'V')}</b>. Lederen må krysse feltlinjene. Beveger den seg langs feltet, blir e = 0.`;
      }
      dyn.append(T(300, 240, 'feltet går fra N til S', 'font-size:12px;fill:var(--accent)', 'middle'));
    }
    draw();
  }

  /* ================================================================
     Figur 5: kraft mellom to ledere
     ================================================================ */
  function parallelFigure(host) {
    const f = EV.figure('Kraft mellom to ledere', 'To strømførende ledere påvirker hverandre. Samme strømretning gir <b>tiltrekning</b>, motsatt retning gir <b>frastøting</b>. Ved kortslutning kan kreftene bli så store at skinner og kabler bøyes.');
    let same = true, I1 = 100, I2 = 100, a = 10, l = 1;
    const s = svg('svg', { viewBox: '0 0 600 200', class: 'fig', role: 'img', 'aria-label': 'To parallelle ledere sett ovenfra' });
    const dyn = svg('g'); s.appendChild(dyn);
    const outs = { F: v('') };
    const ctrls = el('div', { class: 'controls' }, [
      EV.segmented([{ value: 1, label: 'Samme retning' }, { value: 0, label: 'Motsatt retning' }], 1, x => { same = +x === 1; draw(); }),
      EV.slider({ label: 'I<sub>1</sub> = I<sub>2</sub>', min: 1, max: 20000, log: true, value: I1, unit: 'A', oninput: x => { I1 = I2 = x; draw(); } }).el,
      EV.slider({ label: 'Avstand a', min: 1, max: 50, step: 1, value: a, fmt: x => num(x) + ' cm', oninput: x => { a = x; draw(); } }).el,
      EV.slider({ label: 'Lengde l', min: 0.1, max: 10, step: 0.1, value: l, unit: 'm', fmt: x => num(x) + ' m', oninput: x => { l = x; draw(); } }).el,
      el('div', { class: 'stats' }, [EV.stat('F = µ<sub>0</sub>·I<sub>1</sub>·I<sub>2</sub>·l/(2π·a)', outs.F, 'hi')])
    ]);
    const calc = el('p', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      const F = MU0 * I1 * I2 * l / (2 * Math.PI * a / 100);
      outs.F.textContent = si(F, 'N');
      EV.clear(dyn);
      const gap = 30 + a * 2, y1 = 100 - gap / 2, y2 = 100 + gap / 2;
      dyn.append(Y.wire([[80, y1], [520, y1]], { color: 'var(--hot)', width: 5 }), Y.wire([[80, y2], [520, y2]], { color: 'var(--hot)', width: 5 }),
        Y.arrow(110, y1 - 12, 170, y1 - 12, 'I₁'), same ? Y.arrow(110, y2 + 14, 170, y2 + 14, 'I₂') : Y.arrow(170, y2 + 14, 110, y2 + 14, 'I₂'));
      const len = EV.clamp(10 + Math.log10(F + 1) * 12, 12, 50);
      if (same) dyn.append(Y.arrow(300, y1 - 4 - len, 300, y1 - 6, null, 'var(--good)'), Y.arrow(300, y2 + 4 + len, 300, y2 + 6, null, 'var(--good)'), T(316, 100 + 5, 'tiltrekning', 'font-size:13px;fill:var(--good);font-weight:700'));
      else dyn.append(Y.arrow(300, y1 - 6, 300, y1 - 6 - len, null, 'var(--bad)'), Y.arrow(300, y2 + 6, 300, y2 + 6 + len, null, 'var(--bad)'), T(316, 100 + 5, 'frastøting', 'font-size:13px;fill:var(--bad);font-weight:700'));
      calc.innerHTML = `F = 4π·10⁻⁷·${num(I1, 4)}·${num(I2, 4)}·${num(l)}/(2π·${num(a / 100, 3)}) = <b>${si(F, 'N')}</b>. Kraften øker med <b>kvadratet</b> av strømmen: ti ganger strøm gir hundre ganger kraft.`;
    }
    draw();
  }

  /* ================================================================
     Figur 6: induksjon – magnet inn og ut av en spole
     ================================================================ */
  function faradayFigure(host) {
    const f = EV.figure('Induksjon: magnet inn og ut av en spole', 'Det er <b>endringen</b> i fluks som gir spenning, ikke fluksen i seg selv. Står magneten stille, viser instrumentet null. Lenz’ lov: den induserte strømmen prøver å motvirke endringen.');
    let N = 200, speed = 1, auto = true, pos = -1, lastPhi = 0, eNow = 0;
    const PHImax = 2e-4;
    const s = svg('svg', { viewBox: '0 0 600 260', class: 'fig', role: 'img', 'aria-label': 'Magnet som beveges inn i en spole koblet til et instrument' });
    const dyn = svg('g'); s.appendChild(dyn);
    const trace = [];
    const outs = { phi: v(''), e: v('') };
    const posS = EV.slider({ label: 'Magnetens plass (dra selv)', min: -1, max: 1, step: 0.01, value: pos, fmt: x => num(x, 2), oninput: x => { auto = false; autoBox.checked = false; pos = x; } });
    const autoBox = el('input', { type: 'checkbox', checked: true, onchange: () => { auto = autoBox.checked; } });
    const ctrls = el('div', { class: 'controls' }, [
      el('label', { class: 'small' }, [autoBox, ' Beveg magneten fram og tilbake']),
      EV.slider({ label: 'Fart', min: 0.2, max: 4, step: 0.1, value: speed, fmt: x => num(x) + '×', oninput: x => { speed = x; } }).el,
      posS.el,
      EV.slider({ label: 'Vindinger N', min: 10, max: 1000, step: 10, value: N, fmt: x => String(x), oninput: x => { N = x; } }).el,
      el('div', { class: 'stats' }, [EV.stat('Fluks i spolen Φ', outs.phi), EV.stat('Indusert e = −N·ΔΦ/Δt', outs.e, 'hi')])
    ]);
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s]), ctrls]));
    host.appendChild(f);
    let phase = Math.PI;
    const phiOf = p => PHImax / (1 + Math.pow((p - 0.35) / 0.25, 2));
    lastPhi = phiOf(pos);
    function draw() {
      EV.clear(dyn);
      // Spole
      const cx = 380, cw = 130;
      for (let k = 0; k < 9; k++) dyn.append(svg('ellipse', { cx: cx - cw / 2 + k * cw / 8, cy: 100, rx: 7, ry: 34, fill: 'none', stroke: 'var(--hot)', 'stroke-width': 2.5 }));
      dyn.append(Y.wire([[cx - cw / 2, 134], [cx - cw / 2, 200], [cx - 30, 200]]), Y.wire([[cx + cw / 2, 134], [cx + cw / 2, 200], [cx + 30, 200]]));
      // Instrument med nål
      const scale = 6 * N * PHImax; // skala for nål og spor
      const ang = EV.clamp(eNow / scale, -1, 1) * 60;
      dyn.append(svg('circle', { cx, cy: 210, r: 30, fill: 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2 }),
        svg('line', { x1: cx, y1: 222, x2: cx + 24 * Math.sin(EV.rad(ang)), y2: 222 - 24 * Math.cos(EV.rad(ang)), stroke: 'var(--hot)', 'stroke-width': 3, 'stroke-linecap': 'round' }),
        T(cx, 236, '0', 'font-size:10px', 'middle'));
      // Magnet
      const mx = 80 + (pos + 1) / 2 * 300;
      dyn.append(svg('rect', { x: mx - 60, y: 85, width: 60, height: 30, fill: 'var(--accent)' }), svg('rect', { x: mx, y: 85, width: 60, height: 30, fill: 'var(--hot)' }),
        T(mx - 30, 106, 'S', 'font-weight:800;fill:#fff', 'middle'), T(mx + 30, 106, 'N', 'font-weight:800;fill:#fff', 'middle'));
      // Spor av e
      const tx = 20, tw = 200, ty = 210;
      dyn.append(svg('line', { x1: tx, y1: ty, x2: tx + tw, y2: ty, class: 'axis' }), T(tx, ty - 34, 'e over tid', 'font-size:11px'));
      if (trace.length > 1) dyn.append(svg('polyline', { points: trace.map((e, i) => (tx + i * tw / 120).toFixed(1) + ',' + (ty - EV.clamp(e / scale, -1, 1) * 28).toFixed(1)).join(' '), fill: 'none', stroke: 'var(--hot)', 'stroke-width': 2 }));
      outs.phi.textContent = si(phiOf(pos), 'Wb'); outs.e.textContent = si(eNow, 'V');
    }
    EV.animate(s, dt => {
      if (auto) { phase += dt * speed * 2; pos = Math.cos(phase) * 0.95; posS.set(pos, true); }
      const phi = phiOf(pos);
      const target = dt > 0 ? -N * (phi - lastPhi) / dt : 0;
      eNow = eNow + (target - eNow) * Math.min(1, dt * 20);
      lastPhi = phi;
      trace.push(eNow); if (trace.length > 120) trace.shift();
      draw();
    });
    draw();
  }

  /* ================================================================
     Labb: spolen kobles inn og ut
     ================================================================ */
  function labSection(host) {
    const U = 24;
    let R = 20, L = 0.5, tc = 10, diode = false, broken = false;
    host.appendChild(el('p', { html: `En spole kobles til ${U} V likespenning gjennom en motstand. Strømmen kan ikke hoppe rett opp. Den stiger med tidskonstanten τ = L/R. Når du bryter kretsen, prøver spolen å holde strømmen oppe, og det gir høy spenning over bryteren.` }));
    const f = EV.figure('RL-kretsen', null);
    const s = svg('svg', { viewBox: '0 0 600 280', class: 'fig', role: 'img', 'aria-label': 'Graf over strøm og spenning i RL-krets' });
    const g = svg('g'); s.appendChild(g);
    const outs = { tau: v(''), i: v(''), uL: v(''), brk: v('') };
    const brkBtn = el('button', { type: 'button', class: 'btn', onclick: () => { broken = true; update(); } }, 'Bryt kretsen');
    const ctrls = el('div', { class: 'controls' }, [
      EV.slider({ label: 'Resistans R', min: 1, max: 100, step: 0.5, value: R, unit: 'Ω', oninput: x => { R = x; broken = false; update(); } }).el,
      EV.slider({ label: 'Induktans L', min: 0.01, max: 2, step: 0.01, value: L, unit: 'H', oninput: x => { L = x; broken = false; update(); } }).el,
      EV.slider({ label: 'Markør, tid t', min: 0, max: 100, step: 0.5, value: tc, fmt: x => num(x) + ' ms', oninput: x => { tc = x; update(); } }).el,
      el('label', { class: 'small' }, [el('input', { type: 'checkbox', onchange: e => { diode = e.target.checked; broken = false; update(); } }), ' Frihjulsdiode over spolen']),
      el('div', { class: 'row' }, [brkBtn]),
      el('div', { class: 'stats' }, [EV.stat('τ = L/R', outs.tau, 'hi'), EV.stat('i ved markøren', outs.i), EV.stat('u<sub>L</sub> ved markøren', outs.uL), EV.stat('Spenning over spolen ved brudd', outs.brk)])
    ]);
    const note = el('p', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, note]), ctrls]));
    host.appendChild(f);
    const tasks = EV.taskList([
      { text: 'Still inn R og L slik at <b>τ = 20 ms</b>.', hint: 'τ = L/R. For eksempel L = 0,4 H og R = 20 Ω, eller L = 1 H og R = 50 Ω.', check: st => Math.abs(st.tau - 0.02) / 0.02 < 0.02 },
      { text: 'Flytt markøren til <b>t = τ</b>. Hvor mange prosent av sluttstrømmen har du nå?', hint: 'Etter én tidskonstant er strømmen 63 % av U/R.', check: st => st.tau > 0 && Math.abs(st.t - st.tau) / st.tau < 0.04 && st.tau * 1000 < 100 },
      { text: 'Flytt markøren til tiden der strømmen er <b>99 %</b> av sluttverdien.', hint: 'Etter 5·τ regner vi spolen som ferdig oppladet (99,3 %).', check: st => st.tau > 0 && Math.abs(st.t - 5 * st.tau) / (5 * st.tau) < 0.04 },
      { text: 'Bryt kretsen <b>uten</b> frihjulsdiode og se hvor høy spenningen blir. Koble så inn dioden og bryt igjen.', hint: 'Kryss av for frihjulsdioden og trykk «Bryt kretsen». Dioden gir strømmen en vei å gå, så spenningen blir under 1 V.', check: st => st.sawHigh && st.diode && st.broken }
    ], 'Oppgaver i labben');
    host.appendChild(tasks.el);
    let sawHigh = false;
    function update() {
      const tau = L / R, If = U / R, tm = tc / 1000;
      const i = If * (1 - Math.exp(-tm / tau)), uL = U * Math.exp(-tm / tau);
      const ebr = diode ? 0.7 : L * If / 0.001;
      if (broken && !diode) sawHigh = true;
      outs.tau.textContent = si(tau, 's'); outs.i.textContent = si(i, 'A') + ' (' + num(i / If * 100, 3) + ' %)'; outs.uL.textContent = si(uL, 'V');
      outs.brk.textContent = broken ? (diode ? 'ca. 0,7 V' : si(ebr, 'V')) : '–';
      EV.clear(g);
      const { fx, fy } = EV.plot(g, { x0: 50, y0: 230, w: 520, h: 190, xs: [0, 0.1], ys: [0, 1.1], xl: 't (ms)', curves: [
        { fn: t => (1 - Math.exp(-t / tau)), color: 'var(--accent)' }, { fn: t => Math.exp(-t / tau), color: 'var(--good)', dash: '6 4' }] });
      [0, 20, 40, 60, 80, 100].forEach(ms => g.appendChild(T(fx(ms / 1000), 248, String(ms), 'font-size:11px', 'middle')));
      g.append(
        svg('line', { x1: fx(0), y1: fy(0.632), x2: fx(0.1), y2: fy(0.632), stroke: 'var(--muted)', 'stroke-dasharray': '2 4' }), T(fx(0.1), fy(0.632) - 4, '63 %', 'font-size:11px', 'end'),
        svg('line', { x1: fx(0), y1: fy(1), x2: fx(0.1), y2: fy(1), stroke: 'var(--muted)', 'stroke-dasharray': '2 4' }), T(fx(0.1), fy(1) - 4, 'I = U/R = ' + si(If, 'A'), 'font-size:11px', 'end'),
        svg('line', { x1: fx(tm), y1: fy(0), x2: fx(tm), y2: fy(1.08), stroke: 'var(--hot)', 'stroke-width': 2 }),
        svg('circle', { cx: fx(tm), cy: fy(i / If), r: 5, fill: 'var(--accent)' }),
        T(60, 30, 'strøm i (andel av U/R)', 'font-size:12px;fill:var(--accent)'), T(60, 46, 'spenning over spolen uL (andel av U)', 'font-size:12px;fill:var(--good)')
      );
      if (tau <= 0.1) g.append(svg('line', { x1: fx(tau), y1: fy(0), x2: fx(tau), y2: fy(0.632), stroke: 'var(--muted)', 'stroke-dasharray': '2 4' }), T(fx(tau), 262, 'τ', 'font-size:12px;font-weight:700', 'middle'));
      note.innerHTML = broken
        ? (diode ? 'Med frihjulsdiode går strømmen rundt i dioden og spolen og dør ut av seg selv. Spenningen over bryteren holder seg lav.' : `Uten diode: e = L·ΔI/Δt = ${num(L)}·${num(If, 3)}/0,001 = <b>${si(ebr, 'V')}</b> hvis strømmen brytes på 1 ms. Det gir gnist over bryteren.`)
        : `i = (U/R)·(1 − e<sup>−t/τ</sup>) = ${num(If, 3)}·(1 − e<sup>−${num(tm * 1000, 3)}/${num(tau * 1000, 3)}</sup>) = <b>${si(i, 'A')}</b>`;
      tasks.update({ tau, t: tm, diode, broken, sawHigh });
    }
    update();
  }

  /* ================================================================
     Oppgaver
     ================================================================ */
  const R = EV.rnd;
  const GEN = [
    { id: 'fluks', title: 'Fluks og flukstetthet', gen() {
      const B = R.pick([0.2, 0.5, 0.8, 1.2, 1.5]), a = R.pick([2, 3, 4, 5, 8]), b = R.pick([2, 3, 4, 5]);
      const A = a * b / 1e4;
      return { q: `En jernkjerne har tverrsnitt <b>${a} cm × ${b} cm</b>, og flukstettheten er <b>${num(B)} T</b>. Hvor stor er fluksen?`,
        ask: [{ label: 'Φ', unit: 'Wb', value: B * A }],
        solution: EV.steps([`A = ${a}·${b} = ${a * b} cm² = ${num(A)} m²`, `Φ = B·A = ${num(B)}·${num(A)} = <b>${si(B * A, 'Wb')}</b>`]) };
    } },
    { id: 'vinkel', title: 'Fluks på skrå', gen() {
      const B = R.pick([0.4, 0.6, 1]), A = R.pick([0.01, 0.02, 0.05]), a = R.pick([30, 45, 60]);
      const phi = B * A * Math.cos(EV.rad(a));
      return { q: `En flate på <b>${num(A)} m²</b> står i et felt på <b>${num(B)} T</b>. Vinkelen mellom feltlinjene og normalen til flaten er <b>${a}°</b>. Hvor stor er fluksen gjennom flaten?`,
        ask: [{ label: 'Φ', unit: 'Wb', value: phi }],
        solution: EV.steps([`Φ = B·A·cos α = ${num(B)}·${num(A)}·cos ${a}° = <b>${si(phi, 'Wb')}</b>`, 'Står flaten vinkelrett på feltet (α = 0°), er cos α = 1.']) };
    } },
    { id: 'spole', title: 'Felt i spole', gen() {
      const I = R.pick([0.5, 1, 2, 3]), N = R.pick([200, 400, 500, 1000]), l = R.pick([0.1, 0.2, 0.25, 0.4]), mur = R.pick([1, 500, 1000, 2000]);
      const H = I * N / l, B = MU0 * mur * H;
      return { q: `En spole har <b>${N}</b> vindinger, lengde <b>${num(l)} m</b> og fører <b>${num(I)} A</b>. Kjernen har µ<sub>r</sub> = <b>${mur}</b>. Finn feltstyrken og flukstettheten.`,
        ask: [{ label: 'H', unit: 'A/m', value: H }, { label: 'B', unit: 'T', value: B }],
        solution: EV.steps([`H = I·N/l = ${num(I)}·${N}/${num(l)} = <b>${num(H)} A/m</b>`, `B = µ<sub>0</sub>·µ<sub>r</sub>·H = 4π·10⁻⁷·${mur}·${num(H)} = <b>${si(B, 'T')}</b>`]) };
    } },
    { id: 'reluktans', title: 'Magnetisk krets', gen() {
      const N = R.pick([200, 500, 800]), I = R.pick([0.5, 1, 2]), l = R.pick([0.2, 0.3, 0.5]), Acm = R.pick([4, 6, 10]), mur = R.pick([1000, 2000, 4000]);
      const A = Acm / 1e4, Rm = l / (MU0 * mur * A), Fm = I * N, phi = Fm / Rm;
      return { q: `En jernkjerne uten luftgap har middellengde <b>${num(l)} m</b>, tverrsnitt <b>${Acm} cm²</b> og µ<sub>r</sub> = <b>${mur}</b>. Viklingen har ${N} vindinger og ${num(I)} A. Finn mmk, reluktans og fluks.`,
        ask: [{ label: 'F<sub>m</sub>', unit: 'A', value: Fm }, { label: 'R<sub>m</sub>', unit: '1/H', value: Rm }, { label: 'Φ', unit: 'Wb', value: phi }],
        solution: EV.steps([`F<sub>m</sub> = I·N = ${num(I)}·${N} = <b>${num(Fm)} A</b>`, `R<sub>m</sub> = l/(µ<sub>0</sub>·µ<sub>r</sub>·A) = ${num(l)}/(4π·10⁻⁷·${mur}·${num(A)}) = <b>${sci(Rm, '1/H')}</b>`, `Φ = F<sub>m</sub>/R<sub>m</sub> = <b>${si(phi, 'Wb')}</b>`]) };
    } },
    { id: 'kraft', title: 'Kraft på leder', gen() {
      const B = R.pick([0.3, 0.5, 0.8, 1.2]), I = R.pick([5, 10, 20, 50]), l = R.pick([0.1, 0.2, 0.3, 0.5]);
      return { q: `En leder med <b>${I} A</b> ligger vinkelrett på et felt på <b>${num(B)} T</b>. <b>${num(l)} m</b> av lederen er inne i feltet. Hvor stor er kraften?`,
        ask: [{ label: 'F', unit: 'N', value: B * I * l }],
        solution: EV.steps([`F = B·I·l = ${num(B)}·${I}·${num(l)} = <b>${si(B * I * l, 'N')}</b>`]) };
    } },
    { id: 'spolekraft', title: 'Kraft på spole', gen() {
      const N = R.pick([10, 20, 50, 100]), B = R.pick([0.5, 0.8, 1]), I = R.pick([2, 5, 10]), l = R.pick([0.05, 0.1, 0.15]);
      const F = 2 * N * B * I * l;
      return { q: `En spole med <b>${N} vindinger</b> står i et felt på <b>${num(B)} T</b> og fører <b>${I} A</b>. Hver spoleside er <b>${num(l)} m</b> lang inne i feltet. Hvor stor er den samlede kraften på spolesidene?`,
        ask: [{ label: 'F', unit: 'N', value: F }],
        solution: EV.steps([`Hver vinding har to spolesider i feltet. Med N vindinger: F = 2·N·B·I·l`, `F = 2·${N}·${num(B)}·${I}·${num(l)} = <b>${si(F, 'N')}</b>`]) };
    } },
    { id: 'blv', title: 'Generatorprinsippet', gen() {
      const B = R.pick([0.4, 0.5, 0.8, 1]), l = R.pick([0.2, 0.3, 0.5]), vv = R.pick([5, 10, 15, 20]);
      return { q: `En leder på <b>${num(l)} m</b> beveges med <b>${vv} m/s</b> vinkelrett gjennom et felt på <b>${num(B)} T</b>. Hvor stor spenning induseres?`,
        ask: [{ label: 'e', unit: 'V', value: B * l * vv }],
        solution: EV.steps([`e = B·l·v = ${num(B)}·${num(l)}·${vv} = <b>${si(B * l * vv, 'V')}</b>`]) };
    } },
    { id: 'faraday', title: 'Faradays lov', gen() {
      const N = R.pick([50, 100, 200, 500]), dphi = R.pick([0.002, 0.005, 0.01, 0.02]), dt = R.pick([0.01, 0.05, 0.1, 0.2]);
      return { q: `Fluksen gjennom en spole med <b>${N}</b> vindinger endres med <b>${si(dphi, 'Wb')}</b> på <b>${si(dt, 's')}</b>. Hvor stor spenning induseres (tallverdi)?`,
        ask: [{ label: 'e', unit: 'V', value: N * dphi / dt }],
        solution: EV.steps([`e = −N·ΔΦ/Δt = −${N}·${num(dphi)}/${num(dt)} = <b>−${si(N * dphi / dt, 'V')}</b>`, 'Minustegnet er Lenz’ lov: spenningen motvirker endringen.']) };
    } },
    { id: 'selvind', title: 'Selvinduksjon', gen() {
      const L = R.pick([0.1, 0.5, 1, 2]), I = R.pick([1, 2, 5, 10]), dt = R.pick([0.001, 0.005, 0.01]);
      return { q: `En spole på <b>${num(L)} H</b> fører <b>${I} A</b>. Strømmen brytes på <b>${si(dt, 's')}</b>. Hvor stor spenning induseres?`,
        ask: [{ label: 'e', unit: 'V', value: L * I / dt }],
        solution: EV.steps([`e = −L·ΔI/Δt = −${num(L)}·${I}/${num(dt)} = −${si(L * I / dt, 'V')}. Tallverdien er <b>${si(L * I / dt, 'V')}</b>.`, 'Derfor gnister det i bryteren. En frihjulsdiode eller RC-ledd over spolen hindrer det.']) };
    } },
    { id: 'tau', title: 'Tidskonstant RL', gen() {
      const L = R.pick([0.05, 0.2, 0.5, 1, 2]), Rr = R.pick([5, 10, 20, 50]), U = R.pick([12, 24, 48]);
      const tau = L / Rr;
      return { q: `En spole på <b>${num(L)} H</b> med resistans <b>${Rr} Ω</b> kobles til <b>${U} V</b> DC. Finn tidskonstanten, sluttstrømmen og strømmen etter én tidskonstant.`,
        ask: [{ label: 'τ', unit: 's', value: tau }, { label: 'I', unit: 'A', value: U / Rr }, { label: 'i(τ)', unit: 'A', value: U / Rr * (1 - Math.exp(-1)) }],
        solution: EV.steps([`τ = L/R = ${num(L)}/${Rr} = <b>${si(tau, 's')}</b>`, `Sluttstrøm I = U/R = ${U}/${Rr} = <b>${si(U / Rr, 'A')}</b>`, `Etter 1·τ: i = 0,632·I = <b>${si(U / Rr * 0.632, 'A')}</b>. Etter 5·τ = ${si(5 * tau, 's')} er strømmen nesten ferdig.`]) };
    } },
    { id: 'induktans', title: 'Induktans og energi', gen() {
      const N = R.pick([100, 200, 500, 1000]), Acm = R.pick([2, 4, 5, 10]), l = R.pick([0.05, 0.1, 0.2]), mur = R.pick([1, 200, 500]), I = R.pick([0.5, 1, 2]);
      const L = MU0 * mur * N * N * Acm / 1e4 / l;
      return { q: `En spole har ${N} vindinger, tverrsnitt ${Acm} cm², lengde ${num(l)} m og kjerne med µ<sub>r</sub> = ${mur}. Finn induktansen og energien som er lagret når den fører ${num(I)} A.`,
        ask: [{ label: 'L', unit: 'H', value: L }, { label: 'W', unit: 'J', value: 0.5 * L * I * I }],
        solution: EV.steps([`L = µ<sub>0</sub>·µ<sub>r</sub>·N²·A/l = 4π·10⁻⁷·${mur}·${N}²·${num(Acm / 1e4)}/${num(l)} = <b>${si(L, 'H')}</b>`, `W = ½·L·I² = 0,5·${num(L, 4)}·${num(I)}² = <b>${si(0.5 * L * I * I, 'J')}</b>`]) };
    } },
    { id: 'lkobling', title: 'Spoler i serie og parallell', gen() {
      const L1 = R.pick([10, 20, 47, 100]), L2 = R.pick([10, 22, 33, 68]);
      return { q: `To spoler på <b>${L1} mH</b> og <b>${L2} mH</b> påvirker ikke hverandre magnetisk. Hva blir induktansen i serie og i parallell?`,
        ask: [{ label: 'L<sub>serie</sub>', unit: 'H', value: (L1 + L2) / 1000 }, { label: 'L<sub>parallell</sub>', unit: 'H', value: L1 * L2 / (L1 + L2) / 1000 }],
        solution: EV.steps([`Serie: L = L<sub>1</sub> + L<sub>2</sub> = <b>${L1 + L2} mH</b>`, `Parallell: L = L<sub>1</sub>·L<sub>2</sub>/(L<sub>1</sub> + L<sub>2</sub>) = <b>${num(L1 * L2 / (L1 + L2), 4)} mH</b>`]) };
    } },
    { id: 'ledere', title: 'Kraft mellom ledere', gen() {
      const I = R.pick([100, 500, 1000, 5000, 10000]), a = R.pick([0.05, 0.1, 0.2]), l = R.pick([1, 2, 5]);
      const F = MU0 * I * I * l / (2 * Math.PI * a);
      return { q: `To parallelle skinner med <b>${a * 100} cm</b> avstand fører begge <b>${num(I)} A</b> i hver sin retning (tur og retur). Hvor stor er kraften på <b>${l} m</b> skinne, og tiltrekker eller frastøter de hverandre?`,
        ask: [{ label: 'F', unit: 'N', value: F }],
        solution: EV.steps([`F = µ<sub>0</sub>·I<sub>1</sub>·I<sub>2</sub>·l/(2π·a) = 4π·10⁻⁷·${num(I)}²·${l}/(2π·${num(a)}) = <b>${si(F, 'N')}</b>`, 'Motsatt strømretning gir <b>frastøting</b>.']) };
    } }
  ];

  /* ================================================================
     Kapittelet
     ================================================================ */
  function render(main, ch) {
    EV.chapterPage(main, ch, [
      { id: 'felt', kicker: '5.1', title: 'Magnetfelt og fluks', render(s) {
        s.append(
          el('p', { html: 'Rundt en magnet er det et <b>magnetfelt</b>. Vi tegner det med feltlinjer som går fra N til S utenfor magneten og fra S til N inni. Feltlinjene er alltid lukkede sløyfer.' }),
          el('ul', {}, [
            el('li', { html: '<b>Fluks Φ</b> (weber, Wb) er mengden feltlinjer gjennom en flate. «Hvor mye.»' }),
            el('li', { html: '<b>Flukstetthet B</b> (tesla, T = Wb/m²) er fluks per areal. «Hvor tett.»' })
          ]),
          EV.formula('Φ = B · A · cos α', 'α er vinkelen mellom feltlinjene og normalen til flaten. Står flaten vinkelrett på feltet, er Φ = B·A.')
        );
        fluxFigure(s);
        s.append(
          EV.callout('book', 'Boka s. 62', 'Magnetfelt og fluks er ikke helt det samme. Feltet er området rundt magneten. Fluksen Φ er mengden feltlinjer gjennom en bestemt flate.'),
          el('p', { html: '<b>Magnetisk harde</b> materialer holder på magnetismen og brukes i permanentmagneter. <b>Magnetisk bløte</b> materialer mister den igjen og brukes i transformatorkjerner og reléer. <b>Remanens</b> er magnetismen som blir igjen etter magnetisering.' })
        );
      } },
      { id: 'elektromagnet', kicker: '5.2', title: 'Elektromagnetisme og spolen', render(s) {
        s.append(
          el('p', { html: 'Strøm gir alltid et magnetfelt rundt lederen. Feltlinjene går i sirkler rundt den. ⊗ betyr strøm inn i arket (bakenden av en pil), og ⊙ betyr strøm ut av arket (pilspissen).' }),
          el('p', { html: 'I en spole legger feltene fra alle vindingene seg sammen. <b>Feltstyrken H</b> er årsaken, og <b>flukstettheten B</b> er virkningen. Hvor mye B du får av en gitt H, avhenger av materialet (permeabiliteten µ):' }),
          EV.formula('H = I·N / l        B = µ<sub>0</sub>·µ<sub>r</sub>·H'.replace(/        /, ' &nbsp;&nbsp;&nbsp; '), 'µ<sub>0</sub> = 4π·10⁻⁷ H/m. Luft har µ<sub>r</sub> ≈ 1, jern flere tusen.')
        );
        fieldFigure(s);
        s.append(EV.callout('trap', 'H og H', 'H er symbolet for feltstyrke (A/m), men også enheten henry for induktans. Les sammenhengen.'));
      } },
      { id: 'krets', kicker: '5.3', title: 'Magnetiske kretser', render(s) {
        s.append(
          el('p', { html: 'En magnetisk krets ligner en elektrisk krets. Den <b>magnetomotoriske kraften</b> F<sub>m</sub> = I·N driver fluksen, og <b>reluktansen</b> R<sub>m</sub> er «motstanden» mot fluksen.' }),
          EV.formula('F<sub>m</sub> = I·N = Φ·R<sub>m</sub> &nbsp;&nbsp;&nbsp; R<sub>m</sub> = l / (µ·A)', 'Ohms lov for magnetiske kretser'),
          el('div', { class: 'table-wrap' }, el('table', {}, [el('thead', {}, el('tr', {}, ['Elektrisk krets', 'Magnetisk krets'].map(t => el('th', { text: t })))),
            el('tbody', {}, [['Spenning U (V)', 'Mmk F<sub>m</sub> = I·N (A)'], ['Strøm I (A)', 'Fluks Φ (Wb)'], ['Resistans R = ρ·l/A', 'Reluktans R<sub>m</sub> = l/(µ·A)'], ['U = I·R', 'F<sub>m</sub> = Φ·R<sub>m</sub>']].map(r => el('tr', {}, r.map(c => el('td', { html: c })))))]))
        );
        circuitFigure(s);
        s.append(EV.callout('note', 'Symbolet for mmk', 'Boka bruker F<sub>m</sub>. Andre bøker og eksamensoppgaver bruker ofte Θ (theta). Det er samme størrelse.'));
      } },
      { id: 'kraft', kicker: '5.4', title: 'Motorprinsippet og generatorprinsippet', render(s) {
        s.append(
          el('p', { html: '<b>Motorprinsippet:</b> en strømførende leder i et magnetfelt får en kraft F = B·I·l. Det er dette som får elmotorer til å gå rundt.' }),
          el('p', { html: '<b>Generatorprinsippet:</b> beveges en leder gjennom et felt, induseres en spenning e = B·l·v. Det er slik generatorer lager strøm.' })
        );
        motorGenFigure(s);
        s.append(
          EV.callout('book', 'Boka s. 65', 'F = 2·B·I·l gjelder én vinding, som har to spolesider i feltet. Med N vindinger blir det <b>F = 2·N·B·I·l</b>.'),
          EV.callout('book', 'Boka s. 70', 'I forklaringen til e = B·l·v står det «b» to ganger. Riktig er B = flukstetthet og v = hastighet.')
        );
        parallelFigure(s);
        s.append(EV.callout('book', 'Boka s. 66', 'Teksten om kraft mellom to ledere er misvisende. Kreftene opphever ikke hverandre. Strøm i samme retning gir tiltrekning, og strøm i motsatt retning gir frastøting.'));
      } },
      { id: 'induksjon', kicker: '5.5', title: 'Induksjon og Lenz’ lov', render(s) {
        s.append(
          el('p', { html: 'Når fluksen gjennom en spole endrer seg, induseres en spenning. Det er grunnloven for alt som har med induksjon å gjøre: generatorer, transformatorer og spoler.' }),
          EV.formula('e = −N · ΔΦ / Δt', 'Faradays induksjonslov. e = B·l·v og e = −L·ΔI/Δt er spesialtilfeller av den.')
        );
        faradayFigure(s);
        s.append(EV.callout('aha', 'Lenz’ lov', 'Minustegnet betyr at den induserte strømmen lager et felt som <b>motvirker</b> endringen. Skyver du N-polen inn, lager spolen sin egen N-pol mot magneten og skyver tilbake. Du må gjøre et arbeid, og det arbeidet blir til elektrisk energi.'));
      } },
      { id: 'selvinduksjon', kicker: '5.6', title: 'Selvinduksjon og induktans', render(s) {
        s.append(
          el('p', { html: 'En spole induserer en spenning i seg selv når strømmen i den endrer seg. Evnen til dette kalles <b>induktans L</b>, og enheten er henry (H).' }),
          EV.formula('e = −L · ΔI / Δt &nbsp;&nbsp;&nbsp; L = µ·N²·A / l &nbsp;&nbsp;&nbsp; W = ½·L·I²'),
          el('ul', {}, [
            el('li', { html: '<b>Innkobling på DC:</b> strømmen stiger med tidskonstanten τ = L/R. Etter 1·τ er den 63 %, etter 5·τ er den ferdig (99 %).' }),
            el('li', { html: '<b>Utkobling:</b> spolen prøver å holde strømmen oppe. Rask brytning gir høy spenning og gnist. Dette motvirkes med motstand, kondensator eller <b>frihjulsdiode</b> over spolen.' }),
            el('li', { html: '<b>Spoler i serie</b> legges sammen som motstander. I <b>parallell</b>: 1/L = 1/L<sub>1</sub> + 1/L<sub>2</sub> + … Dette gjelder bare når spolene ikke påvirker hverandre magnetisk.' })
          ]),
          EV.callout('book', 'Boka s. 73', 'Formelen for parallellkobling av spoler skal ha pluss, ikke likhetstegn: 1/L = 1/L<sub>1</sub> + 1/L<sub>2</sub> + 1/L<sub>3</sub> + …'),
          EV.callout('note', 'Spoletap', 'En ekte spole har kobbertap (I²·R i tråden) og jerntap i kjernen (hysterese og virvelstrøm). Derfor lages kjerner av tynne, isolerte blikkplater.'),
          EV.callout('note', 'EMC', 'Elektromagnetisk kompatibilitet: utstyr skal ikke sende ut for mye støy (emisjon) og skal tåle støy fra andre (immunitet). CE-merket viser at kravene er oppfylt.')
        );
      } },
      { id: 'labb', kicker: 'Labb', title: 'Koble spolen inn og ut', kind: 'lab', render: labSection },
      { id: 'fallgruver', kicker: 'Fallgruver', title: 'Dette går ofte galt', render(s) {
        s.appendChild(EV.traps([
          ['Φ og B', 'Φ er fluks i Wb (hvor mye). B er flukstetthet i T (hvor tett). B = Φ/A.'],
          ['cm² til m²', '1 cm² = 10⁻⁴ m². En kjerne på 4 cm² er 0,0004 m². Feil her gir svar som er 10 000 ganger feil.'],
          ['Endring, ikke verdi', 'Det er ΔΦ/Δt som gir spenning. En sterk magnet som står stille, induserer ingenting.'],
          ['To spolesider', 'En vinding har to sider i feltet. Kraft på spole: F = 2·N·B·I·l.'],
          ['Luftgapet', 'Selv et lite luftgap kan ha mye større reluktans enn hele jernkjernen. Det bestemmer da nesten alene hvor stor fluksen blir.'],
          ['L og X<sub>L</sub>', 'L er induktansen (H), en egenskap ved spolen. X<sub>L</sub> er reaktansen (Ω), som også avhenger av frekvensen (kapittel 7).'],
          ['Spoler i parallell', 'Som motstander: 1/L = 1/L<sub>1</sub> + 1/L<sub>2</sub>. Gjelder bare uten magnetisk kobling.']
        ]));
      } },
      { id: 'oppgaver', kicker: 'Øving', title: 'Regneoppgaver', render(s) {
        const q = el('div'); s.appendChild(q);
        new EV.Quiz(q, { key: 'kap5', generators: GEN });
      } },
      { id: 'formler', kicker: 'Oppsummering', title: 'Formler i kapittel 5', render(s) {
        s.append(EV.formulaTable([
          ['Fluks', 'Φ = B·A (generelt B·A·cos α)', 'Wb'],
          ['Flukstetthet', 'B = Φ/A = µ·H', 'T'],
          ['Permeabilitet', 'µ = µ<sub>0</sub>·µ<sub>r</sub>, µ<sub>0</sub> = 4π·10⁻⁷', 'H/m'],
          ['Feltstyrke', 'H = I·N/l', 'A/m'],
          ['Mmk', 'F<sub>m</sub> = I·N = H·l (også Θ)', 'A'],
          ['Reluktans', 'R<sub>m</sub> = l/(µ·A)', '1/H'],
          ['Ohms lov, magnetisk', 'F<sub>m</sub> = Φ·R<sub>m</sub>', 'A'],
          ['Kraft på leder', 'F = B·I·l', 'N'],
          ['Kraft på spole', 'F = 2·N·B·I·l', 'N'],
          ['Kraft mellom ledere', 'F = µ<sub>0</sub>·I<sub>1</sub>·I<sub>2</sub>·l/(2π·a)', 'N'],
          ['Faradays lov', 'e = −N·ΔΦ/Δt', 'V'],
          ['Generatorprinsipp', 'e = B·l·v', 'V'],
          ['Induktans', 'L = µ·N²·A/l = N²/R<sub>m</sub>', 'H'],
          ['Selvindusert spenning', 'e = −L·ΔI/Δt', 'V'],
          ['Energi i spole', 'W = ½·L·I²', 'J'],
          ['Tidskonstant RL', 'τ = L/R', 's'],
          ['Innkobling RL', 'i = (U/R)·(1 − e<sup>−t/τ</sup>)', 'A']
        ]));
      } }
    ]);
  }

  EV.registerChapter('kap5', {
    generators: GEN,
    lead: 'Strøm lager magnetfelt, og magnetfelt kan lage strøm. Her ser du hvordan elmotorer, generatorer, transformatorer og spoler virker, helt fra feltlinjene og opp.',
    question: 'Hvorfor gnister det når du bryter strømmen til en spole, og hvorfor går en motor rundt?',
    render
  });
})(window.EV);
